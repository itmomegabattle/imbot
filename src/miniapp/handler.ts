import { jsonBody, BodyTooLarge } from "../jsonBody";
import { createHmac, timingSafeEqual } from "node:crypto";
import { IncomingMessage, ServerResponse } from "node:http";
import { config } from "../config";
import { backend } from "../services/backend";
import {
  Account,
  InputError,
  externalLink,
  ended,
  changeRegistration,
  code,
  field,
  catalog,
  messageFor,
  profilePatch,
  uuid,
} from "../services/participant";
import faculties from "../faculties.json";

export function telegramUser(raw: string, token: string, now = Math.floor(Date.now() / 1000)) {
  const params = new URLSearchParams(raw);
  const hash = params.get("hash") || "";
  const time = Number(params.get("auth_date"));
  if (
    !/^[a-f0-9]{64}$/.test(hash) ||
    !Number.isSafeInteger(time) ||
    time > now + 30 ||
    now - time > 3600 ||
    new Set(params.keys()).size !== Array.from(params.keys()).length
  )
    return;
  params.delete("hash");
  params.sort();
  const data = Array.from(params, ([k, v]) => k + "=" + v).join("\n");
  const key = createHmac("sha256", "WebAppData").update(token).digest();
  const signed = createHmac("sha256", key).update(data).digest();
  if (!timingSafeEqual(signed, Buffer.from(hash, "hex"))) return;
  try {
    const user = JSON.parse(params.get("user") || "null");
    if (Number.isSafeInteger(user?.id) && user.id > 0 && typeof user.first_name === "string") return user;
  } catch {
    return;
  }
}

function card(p: any) {
  return {
    id: p.id,
    nickname: p.nickname,
    bio: p.bio,
    faculty: p.faculty,
    telegram_username: p.telegram_username,
  };
}
function teamView(t: any, profileId: string) {
  if (!t) return null;
  return {
    id: t.id,
    name: t.name,
    status: t.status,
    captain: t.captain_profile_id === profileId,
    code: t.captain_profile_id === profileId ? t.join_code_hint : undefined,
    members: t.event_team_members.map((m: any) => ({
      id: m.profile_id,
      name: m.profiles?.nickname || "Участник",
      captain: m.profile_id === t.captain_profile_id,
    })),
  };
}

export async function dispatch(id: number, account: Account, input: Record<string, unknown>) {
  const { profile: p } = account;
  switch (input.action ?? "home") {
    case "home": {
      const [dashboard, { events, rank }] = await Promise.all([
        backend.dashboard(id).catch(() => null),
        catalog(id),
      ]);
      const { full_name, isu_number, onboarding_completed } = p;
      return {
        rank,
        user: {
          ...card(p),
          full_name,
          isu_number,
          onboarding_completed,
          verified: account.identities.some((x) => x.provider === "itmo_id"),
        },
        events,
        faculties,
        bot: config.botUsername,
        season: dashboard?.season,
        level: dashboard?.level,
        stats: dashboard?.stats,
        currencies: dashboard?.currencies,
        achievements: dashboard?.achievements,
        scoreHistory: dashboard?.scoreHistory,
        currencyHistory: dashboard?.currencyHistory,
      };
    }
    case "profile":
      await backend.updateProfile(id, profilePatch(input, account));
      return { message: "Профиль сохранён" };
    case "register":
    case "cancel":
      return { message: await changeRegistration(id, uuid(input.eventId), input.action === "cancel") };
    case "checkin":
      await backend.checkin(id, code(input.code));
      return { message: "Посещение отмечено" };
    case "reward": {
      const reward = await backend.redeem(id, code(input.code));
      return { message: reward.label || "Награда получена" };
    }
    case "leaderboard":
      return {
        items: (await backend.leaderboard(100)).map((r) => ({
          id: r.profile_id,
          faculty: r.faculty,
          nickname: r.nickname,
          xp: r.xp,
          place: r.place,
        })),
      };
    case "community":
      return {
        items: (await backend.community())
          .filter((e) => !ended(e))
          .map((e) => ({
            name: e.name,
            location: e.location,
            when: e.starts_at || null,
            label: e.event_date_label,
            group: e.group_key,
            link: externalLink(e),
            description: e.description,
          })),
      };
    case "info":
      return { items: await backend.info() };
    case "team":
      return { team: teamView((await backend.getTeam(id, uuid(input.eventId))).team, p.id) };
    case "create": {
      const result = await backend.createTeam(id, uuid(input.eventId), field(input.name, /^.{2,80}$/));
      return { message: "Команда создана", joinCode: result.joinCode };
    }
    case "join": {
      const result = await backend.joinTeam(id, code(input.code));
      return { message: "Ты в команде «" + result.teamName + "»" };
    }
    case "manage": {
      const action = field(
        input.operation,
        /^(rename|transfer_captain|remove_member|rotate_code|complete|cancel)$/,
      );
      const data: Record<string, string> = { action };
      if (action === "rename") data.name = field(input.name, /^.{2,80}$/);
      if (action === "transfer_captain" || action === "remove_member") data.profileId = uuid(input.profileId);
      const result = await backend.teamAction(id, uuid(input.teamId), data);
      return { message: "Команда обновлена", joinCode: result.joinCode };
    }
    case "lookup":
      return {
        person: card(await backend.publicProfile(field(input.nickname, /^[\p{L}\p{N}_. -]{2,80}$/u))),
      };
    case "transfer": {
      const amount = Number(input.amount);
      if (!Number.isSafeInteger(amount) || amount < 10 || input.profileId === p.id)
        throw new InputError("Проверь получателя и сумму от 10.");
      await backend.transfer(id, uuid(input.profileId), amount, "mini:" + id + ":" + uuid(input.key));
      return { message: "Перевод выполнен" };
    }
    case "friends": {
      const graph = await backend.friends(id, p.id);
      return { items: graph.nodes.filter((x: any) => x.id !== p.id).map(card) };
    }
    case "connect":
    case "hide":
      await backend.connection(id, uuid(input.profileId), input.action === "connect");
      return { message: input.action === "hide" ? "Связь скрыта" : "Знакомство добавлено" };
    case "tags":
      return {
        items: (await backend.tags(id)).tags.map((x: any) => ({
          id: x.id,
          label: x.label,
          is_active: x.is_active,
          scan_count: x.scan_count,
        })),
      };
    case "tag":
      return { person: card((await backend.tag(id, code(input.code))).profile) };
    case "claim":
      await backend.claim(id, code(input.code));
      return { message: "Метка привязана" };
    case "unclaim":
      await backend.unclaim(id, uuid(input.tagId));
      return { message: "Метка отвязана" };
    default:
      throw new InputError("Обнови приложение.");
  }
}

export async function handleMiniApp(req: IncomingMessage, res: ServerResponse) {
  function send(status: number, payload: unknown) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(payload));
  }
  if (req.method !== "POST") return send(405, { error: "Нужен POST" });
  try {
    const input = await jsonBody(req, 32000);
    const user = telegramUser(String(input?.initData || ""), config.botToken);
    if (!user) return send(401, { error: "Открой приложение заново из меню бота." });
    const account = await backend.account(user);
    send(200, { ok: true, ...(await dispatch(user.id, account, input)) });
  } catch (err: any) {
    if (err instanceof BodyTooLarge) return send(413, { error: "Запрос слишком большой" });
    const status =
      err instanceof InputError || err instanceof SyntaxError ? 400 : err.response?.status || 503;
    send(status, { ok: false, error: messageFor(err) });
  }
}

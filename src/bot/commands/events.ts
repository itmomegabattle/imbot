import { Bot, InlineKeyboard } from "grammy";
import { SigmaContext } from "../context";
import { requireAccess } from "../middleware/accessControl";
import { AccessLevel } from "../../api/types";
import { backend } from "../../services/backend";
import { escapeHtml } from "../utils/format";

import { appButton, nav, show } from "../utils/menu";
import { changeRegistration, labels, listEvents, uuid } from "../../services/participant";

function date(raw?: string | null) {
  return raw
    ? new Date(raw).toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Moscow",
      }) + " мск"
    : "Дата уточняется";
}
async function events(ctx: SigmaContext, page = 0, mine = false) {
  const list = (await listEvents(ctx.from!.id)).filter((e) =>
    mine ? Boolean(e.status && e.status !== "unknown") : !e.past,
  );
  const k = new InlineKeyboard(),
    prefix = mine ? "mine:" : "events:";
  const start = Math.min(page * 5, Math.max(0, Math.floor((list.length - 1) / 5) * 5));
  for (const e of list.slice(start, start + 5))
    k.text(
      (e.name || "Событие").slice(0, 34) + " · " + (labels[e.status] || date(e.starts_at)),
      "event:" + e.id,
    ).row();
  if (start > 0) k.text("← Назад", prefix + (start / 5 - 1));
  if (list.length > start + 5) k.text("Дальше →", prefix + (start / 5 + 1));
  k.row().text(mine ? "Афиша" : "Мои записи", mine ? "events:0" : "mine:0");
  if (mine) appButton(k.row(), "Мои команды", "mine");
  await show(
    ctx,
    (mine ? "<b>Мои записи</b>" : "<b>Афиша</b>") +
      (list.length ? "" : "\nПока нет событий.") +
      (mine ? "\nВнешние билеты проверяй в ITMO Events." : ""),
    nav(k),
  );
}

async function event(ctx: SigmaContext, id: string) {
  const e = (await listEvents(ctx.from!.id)).find((e) => e.id === uuid(id));
  if (!e) return show(ctx, "Событие больше недоступно.", nav());
  const k = new InlineKeyboard(),
    status = labels[e.status];
  let hint =
    status ||
    (e.past
      ? "Событие завершено"
      : e.registration_status === "soon"
        ? "Запись откроется позже"
        : "Запись закрыта");
  if (e.link) {
    hint = status || "Регистрация и билет в ITMO Events";
    k.url("Открыть ITMO Events", e.link).row();
  } else if (!e.past && e.registration_mode === "internal_team") {
    hint = status || "Командное событие";
    appButton(k, "Открыть команду", "event:" + id);
    k.text("Состав", "squad:" + id)
      .text("Вступить", "ask:join")
      .row();
  } else if (!e.past && e.registration_mode === "internal_individual") {
    if (["registered", "waitlist"].includes(e.status)) k.text("Отменить запись", "cancel:" + id).row();
    else if (e.status === "unknown") hint = "Не удалось проверить статус записи";
    else if (!status && e.registration_status === "open") {
      hint = "Регистрация открыта";
      if (ctx.account!.profile.onboarding_completed) k.text("Записаться", "event_reg:" + id).row();
      else appButton(k, "Заполнить профиль", "edit").text("Выбрать мегафакультет", "selectFaculty").row();
    }
  }
  k.text("← Афиша", "events:0").text("Мои записи", "mine:0");
  await show(
    ctx,
    [
      "<b>" + escapeHtml(e.name) + "</b>",
      date(e.starts_at),
      escapeHtml(e.location),
      escapeHtml(e.description?.slice(0, 1800)),
      "<b>" + hint + "</b>",
    ]
      .filter(Boolean)
      .join("\n\n"),
    nav(k),
  );
}
export function registerEventCommands(bot: Bot<SigmaContext>) {
  bot.command("events", (ctx) => events(ctx));
  bot.command("mine", (ctx) => events(ctx, 0, true));
  bot.callbackQuery(/^(events|mine):(\d+)$/, (ctx) =>
    events(ctx, Number(ctx.match[2]), ctx.match[1] === "mine"),
  );
  bot.callbackQuery(/^(event|event_team_help):(.+)$/, (ctx) => event(ctx, ctx.match[2]));
  bot.callbackQuery(/^(cancel|event_unreg):(.+)$/, async (ctx) => {
    const id = uuid(ctx.match[2]);
    await show(
      ctx,
      "Отменить запись? Освободившееся место может занять другой участник.",
      new InlineKeyboard()
        .text("Да, отменить", "drop:" + id)
        .row()
        .text("Сохранить запись", "event:" + id),
    );
  });
  bot.callbackQuery(/^(event_reg|drop):(.+)$/, async (ctx) => {
    const text = await changeRegistration(ctx.from!.id, ctx.match[2], ctx.match[1] === "drop");
    await show(
      ctx,
      "<b>" + text + "</b>",
      nav(new InlineKeyboard().text("К событию", "event:" + ctx.match[2]).text("Мои записи", "mine:0")),
    );
  });
  bot.callbackQuery(/^squad:(.+)$/, async (ctx) => {
    const { team } = await backend.getTeam(ctx.from!.id, uuid(ctx.match[1]));
    if (!team)
      return show(
        ctx,
        "Ты пока не в команде. Введи код капитана или создай команду в приложении.",
        nav(
          appButton(new InlineKeyboard(), "Создать команду", "event:" + ctx.match[1]).text(
            "Ввести код",
            "ask:join",
          ),
        ),
      );
    await show(
      ctx,
      "<b>" +
        escapeHtml(team.name) +
        "</b>\n" +
        team.event_team_members.map((m: any) => escapeHtml(m.profiles?.nickname)).join(", ") +
        (team.join_code_hint ? "\nКод <code>" + escapeHtml(team.join_code_hint) + "</code>" : ""),
      nav(appButton(new InlineKeyboard(), "Управление командой", "event:" + ctx.match[1])),
    );
  });

  bot.command("team_create", requireAccess(AccessLevel.USER), async (ctx) => {
    const [eventId, name] = ctx.match
      .toString()
      .split("|")
      .map((value) => value.trim());
    if (!eventId || !name)
      return void (await ctx.reply("Использование: /team_create <event_id> | Название команды"));
    const result = await backend.createTeam(ctx.from!.id, uuid(eventId), name);
    await ctx.reply(
      `Команда «${escapeHtml(name)}» создана.\nКод для сокомандников: <code>${escapeHtml(result.joinCode)}</code>\nОн действует до закрытия регистрации.`,
      { parse_mode: "HTML" },
    );
  });
  bot.command("team_join", requireAccess(AccessLevel.USER), async (ctx) => {
    const code = ctx.match.toString().trim();
    if (!code) return void (await ctx.reply("Использование: /team_join КОД"));
    const result = await backend.joinTeam(ctx.from!.id, code);
    await ctx.reply(`Ты в команде «${result.teamName}».`);
  });
  bot.command("team", requireAccess(AccessLevel.USER), async (ctx) => {
    const eventId = ctx.match.toString().trim();
    if (!eventId) return void (await ctx.reply("Использование: /team <event_id>"));
    const { team } = await backend.getTeam(ctx.from!.id, uuid(eventId));
    if (!team) return void (await ctx.reply("На этом мероприятии ты пока не в команде."));
    const members =
      team.event_team_members
        ?.map((member: any) => member.profiles?.nickname ?? member.profile_id)
        .join(", ") ?? "";
    await ctx.reply(
      `<b>${escapeHtml(team.name)}</b> · ${escapeHtml(team.status)}\n${escapeHtml(members)}${team.join_code_hint ? `\nКод: <code>${escapeHtml(team.join_code_hint)}</code>` : ""}\nID: <code>${escapeHtml(team.id)}</code>`,
      { parse_mode: "HTML" },
    );
  });
  bot.command("team_complete", requireAccess(AccessLevel.USER), async (ctx) => {
    const id = ctx.match.toString().trim();
    if (!id) return void (await ctx.reply("Использование: /team_complete <team_id>"));
    await backend.teamAction(ctx.from!.id, uuid(id), { action: "complete" });
    await ctx.reply("Команда зарегистрирована.");
  });
  bot.command("team_rotate", requireAccess(AccessLevel.USER), async (ctx) => {
    const id = ctx.match.toString().trim();
    if (!id) return void (await ctx.reply("Использование: /team_rotate <team_id>"));
    const result = await backend.teamAction(ctx.from!.id, uuid(id), { action: "rotate_code" });
    await ctx.reply(`Новый код: <code>${result.joinCode}</code>`, { parse_mode: "HTML" });
  });
}

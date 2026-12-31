import { backend, BackendEvent } from "./backend";
import { config } from "../config";
import faculties from "../faculties.json";

export interface Account {
  profile: {
    id: string;
    nickname: string;
    full_name?: string;
    bio?: string | null;
    telegram_username?: string | null;
    isu_number?: string;
    faculty?: string;
    onboarding_completed: boolean;
  };
  identities: { provider: string }[];
  roles: string[];
}

export function manager(account: Account, telegramId: number) {
  return account.roles.includes("admin") && config.megaorgIds.has(telegramId);
}

export class InputError extends Error {}
export function messageFor(err: any) {
  if (err instanceof InputError) return err.message;
  const body = err.response?.data;
  if (body?.code === "ITMO_ID_REQUIRED")
    return "Для этого события нужен ITMO.ID. Уточни условия у организаторов.";
  if (body?.code === "ONBOARDING_REQUIRED") return "Сначала заполни профиль и выбери мегафакультет.";
  const known: Record<string, string> = {
    TEAM_FULL: "Мест в команде больше нет.",
    TEAM_SIZE_INVALID: "Проверь минимальный и максимальный размер команды.",
    ALREADY_IN_TEAM: "Ты уже в команде этого события.",
    TEAM_CODE_INVALID: "Код приглашения недействителен. Запроси новый у капитана.",
    INSUFFICIENT_BALANCE: "Не хватает Балюты.",
    REGISTRATION_CLOSED: "Регистрация закрыта.",
    SELF_TRANSFER: "Нельзя перевести Балюту себе.",
  };
  if (Object.prototype.hasOwnProperty.call(known, body?.error)) return known[body.error];
  if (body?.error === "Этот никнейм уже занят") return "Проверь, не занят ли ник или номер ИСУ.";
  switch (err.response?.status) {
    case 403:
      return "Действие недоступно для этого профиля.";
    case 404:
      return "Ничего не найдено. Проверь код или ник.";
    case 400:
      return "Проверь данные и попробуй ещё раз.";
    case 409:
      return "Действие недоступно. Проверь статус, код или ограничения события.";
    case 429:
      return "Много запросов. Подожди немного и обнови экран.";
    default:
      return "Связь с сервером прервалась. Обнови данные перед повтором.";
  }
}
export function field(value: unknown, pattern: RegExp, message = "Проверь введённые данные.") {
  if (typeof value !== "string" || !pattern.test(value.trim())) throw new InputError(message);
  return value.trim();
}
export const uuid = (v: unknown) => field(v, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i);
export const code = (v: unknown) => field(v, /^[\p{L}\d_-]{3,100}$/u, "Проверь формат кода.");
export const faculty = (v: unknown) => {
  const f = faculties.find((x) => x.name === v);
  if (!f) throw new InputError("Выбери мегафакультет из списка.");
  return f.name;
};
export function profilePatch(input: Record<string, unknown>, account: Account) {
  const full_name = field(
    input.full_name,
    /^(?=.{3,120}$)[\p{L}\p{M}’'.-]+(?: +[\p{L}\p{M}’'.-]+)+$/u,
    "Укажи фамилию и имя, отчество — при наличии.",
  );
  const nickname = field(
    input.nickname,
    /^[\p{L}\p{N}_. -]{2,40}$/u,
    "Ник должен содержать от 2 до 40 букв, цифр, пробелов или знаков _ . -",
  );
  const patch: Record<string, unknown> = {
    full_name,
    nickname,
    faculty: input.faculty ? faculty(input.faculty) : null,
  };
  if (input.bio !== undefined) {
    if (typeof input.bio !== "string" || input.bio.trim().length > 600)
      throw new InputError("До 600 символов в описании.");
    patch.bio = input.bio.trim() || null;
  }
  if (!account.identities.some((x) => x.provider === "itmo_id")) {
    patch.isu_number = input.isu_number
      ? field(input.isu_number, /^\d{4,12}$/, "В ИСУ должно быть от 4 до 12 цифр.")
      : null;
  }
  return patch;
}

export function ended(e: BackendEvent) {
  if (e.ends_at) return Date.parse(e.ends_at) <= Date.now();
  return !!e.starts_at && Date.parse(e.starts_at) < Date.now() - 86400_000;
}
export function externalLink(e: BackendEvent) {
  if (e.registration_mode !== "external_itmo_events" || e.registration_status !== "open" || ended(e))
    return "";
  try {
    const url = new URL(e.registration_link || "");
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export const labels: Record<string, string> = {
  waitlist: "В листе ожидания",
  registered: "Место подтверждено",
  attended: "Посещение отмечено",
  no_show: "Пропуск",
};
export async function catalog(id: number) {
  const [events, game] = await Promise.all([backend.events(), backend.game(id).catch(() => null)]);
  const statuses = new Map(game?.registrations.map((r) => [r.project_events?.id, r.status]));
  const items = events.map((e) => ({
    ...e,
    status: statuses.get(e.id) || (game ? "" : "unknown"),
    past: ended(e),
    link: externalLink(e),
  }));
  return { events: items, rank: game?.rank ?? null };
}
export async function listEvents(id: number) {
  return (await catalog(id)).events;
}

// Serialize double taps within one process. Cross-replica atomicity remains an API concern.
const changing = new Set<string>();
export async function changeRegistration(id: number, eventId: string, cancel: boolean) {
  const key = id + ":" + uuid(eventId);
  if (changing.has(key)) throw new InputError("Запись уже обновляется. Проверь «Мои записи».");
  changing.add(key);
  try {
    return await applyRegistration(id, eventId, cancel);
  } finally {
    changing.delete(key);
  }
}
async function applyRegistration(id: number, eventId: string, cancel: boolean) {
  const e = (await listEvents(id)).find((x) => x.id === uuid(eventId));
  if (!e || e.past || e.registration_mode !== "internal_individual" || e.status === "unknown")
    throw new InputError("Обнови афишу и проверь условия записи.");
  if (cancel) {
    if (!["waitlist", "registered"].includes(e.status))
      throw new InputError("Нет активной записи для отмены.");
    await backend.unregisterEvent(id, e.id);
    return "Запись отменена";
  }
  if (e.status) return labels[e.status] || "Обнови статус записи.";
  if (e.registration_status !== "open") throw new InputError("Регистрация закрыта.");
  const result = await backend.registerEvent(id, e.id);
  return labels[result.status] || "Проверь статус в разделе «Мои записи».";
}

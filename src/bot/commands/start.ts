import { Bot, InlineKeyboard } from "grammy";
import { SigmaContext } from "../context";
import { AccessLevel } from "../../api/types";
import { backend } from "../../services/backend";
import { escapeHtml as esc } from "../utils/format";
import { appButton, nav, show } from "../utils/menu";
import faculties from "../../faculties.json";

async function home(ctx: SigmaContext) {
  const p = ctx.account!.profile;
  const ready = p.onboarding_completed;
  const k = new InlineKeyboard();
  if (!ready) {
    appButton(k, "Заполнить профиль", "edit");
    if (!k.inline_keyboard.some((row) => row.length)) k.text("Заполнить профиль", "setName").row();
  } else appButton(k, "Открыть Мегабаттл");
  k.text("Афиша", "events:0")
    .text("Мои записи", "mine:0")
    .row()
    .text("Профиль", "profile")
    .text("Ввести код", "codes")
    .row()
    .text("Как попасть в актив?", "guide")
    .text("Помощь", "help");
  if (ctx.accessLevel === AccessLevel.MANAGER) k.row().text("Мегаоргам", "admin");
  await show(
    ctx,
    `<b>ITMO MEGABATTLE</b>\n\nПривет, ${esc(ctx.from!.first_name)}!\n${
      ready
        ? "Здесь твои события, команды и награды."
        : "Начни с афиши или напиши активу своего мегафакультета. На открытые события можно прийти и без профиля."
    }`,
    k,
  );
}
async function guide(ctx: SigmaContext) {
  const k = new InlineKeyboard();
  faculties.forEach((f, i) => {
    k.text(f.name, "faculty:" + i);
    if (i === 2) k.row();
  });
  k.row()
    .url("Не знаю свой факультет", "https://megabattle.site/#/faculties")
    .row()
    .text("К афише", "events:0");
  await show(
    ctx,
    "<b>Как всё устроено</b>\n\nОсенью проходит первый раунд, весной — второй. В программе квиз, квест, гейм, спешл ивент и гала-концерт.\n\nХочешь попробовать? Выбери событие и посмотри условия. Чтобы помогать с подготовкой, напиши ответственному. Опыт не нужен.\n\nВыбери мегафакультет, чтобы найти контакты. Выпускники и студенты других вузов тоже могут участвовать.",
    nav(k),
  );
}
async function help(ctx: SigmaContext) {
  const k = appButton(new InlineKeyboard(), "Открыть гид", "guide")
    .text("Как попасть в актив?", "guide")
    .row();
  const sections = await backend.info().catch(() => []);
  for (const s of sections.slice(0, 12)) k.text(s.title, "info:" + s.key).row();
  k.url("Канал проекта", "https://t.me/itmomegabattle");
  await show(
    ctx,
    "<b>Помощь</b>\n\nБилеты на внешние события приходят от ITMO Events. На площадке открой «Ввести код» и выбери отметку организатора.\n\nДля команды попроси код у капитана или создай свою в карточке события. Если нет ИСУ, оставь поле пустым.",
    nav(k),
  );
}
export function registerStartCommands(bot: Bot<SigmaContext>) {
  bot.command("start", async (ctx) => {
    const invite = /^team_([a-zA-Z0-9_-]{4,30})$/.exec(ctx.match);
    if (!invite) return home(ctx);
    const k = appButton(new InlineKeyboard(), "Перейти к приглашению", "join:" + invite[1]);
    if (ctx.account!.profile.onboarding_completed) k.text("Вступить", "join:" + invite[1]);
    await show(
      ctx,
      `<b>Приглашение в команду</b>\nКод <code>${esc(invite[1])}</code>\nСохрани его до заполнения профиля.`,
      nav(k),
    );
  });
  bot.callbackQuery("home", home);
  bot.command("help", help);
  bot.callbackQuery("help", help);
  bot.callbackQuery("guide", guide);
  bot.command("freshman", guide);
  bot.callbackQuery(/^faculty:([0-4])$/, async (ctx) => {
    const f = faculties[Number(ctx.match[1])];
    await show(
      ctx,
      `<b>${f.name}</b>\n${esc(f.short)}\n\nНапиши ответственному, например «Привет! Хочу впервые поучаствовать. С чего начать?»`,
      nav(
        new InlineKeyboard()
          .url("Написать ответственному", f.responsibleContact)
          .row()
          .url("Канал актива", f.telegram)
          .row()
          .text("Все факультеты", "guide"),
      ),
    );
  });
  bot.command("app", home);
  bot.command("season", async (ctx) => {
    const d = await backend.dashboard(ctx.from!.id);
    await show(
      ctx,
      `<b>${esc(d.season?.title || "Мегабаттл")}</b>\nОсень · первый раунд\nВесна · второй раунд`,
      nav(),
    );
  });
  bot.callbackQuery("admin", async (ctx) => {
    if (ctx.accessLevel !== AccessLevel.MANAGER) return;
    await show(
      ctx,
      "<b>Мегаоргам</b>\n\nСезон и события\n/stats · /season_start · /event_create\n\nНаграды\n/give · /achievement · /achievements · /achievement_save · /reward_code\n\nСвязь\n/news · /set_info\n\nПрава\n/add_admin · /remove_admin\n\nКоманда без параметров покажет формат.",
      nav(),
    );
  });
}

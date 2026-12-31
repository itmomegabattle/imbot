import { Bot, InlineKeyboard } from "grammy";
import { SigmaContext } from "../context";
import { requireAccess } from "../middleware/accessControl";
import { AccessLevel } from "../../api/types";
import { backend } from "../../services/backend";
import { escapeHtml } from "../utils/format";

import { field } from "../../services/participant";
import { appButton, nav, show } from "../utils/menu";
import faculties from "../../faculties.json";
const FACULTIES = faculties.map((x) => x.name);

async function profile(ctx: SigmaContext) {
  const p = ctx.account!.profile;
  const d = await backend.dashboard(ctx.from!.id).catch(() => null);
  const k = appButton(new InlineKeyboard(), "Изменить профиль", "edit")
    .text("Указать ФИО", "setName")
    .text("Указать ИСУ", "setIsu")
    .row()
    .text("Баланс", "balance")
    .text("Рейтинг", "top")
    .row()
    .text("Выбрать мегафакультет", "selectFaculty");
  const badges = d?.achievements
    ?.map((a) => escapeHtml(a.name) + (a.amount > 1 ? " ×" + a.amount : ""))
    .join(", ");
  await show(
    ctx,
    [
      "<b>" + escapeHtml(p.nickname) + "</b> · " + (p.faculty || "Без мегафакультета"),
      d ? "Уровень " + d.level.level + " · " + escapeHtml(d.level.title) + " · " + d.level.xp + " XP" : "",
      badges ? "Достижения · " + badges : "",
      !p.onboarding_completed ? "Для внутренней записи заполни профиль." : "",
    ]
      .filter(Boolean)
      .join("\n"),
    nav(k),
  );
}

export function registerProfileCommands(bot: Bot<SigmaContext>) {
  bot.callbackQuery("profile", profile);
  bot.callbackQuery(["setName", "setIsu"], async (ctx) => {
    const name = ctx.callbackQuery.data === "setName";
    if (!name && ctx.account!.identities.some((x) => x.provider === "itmo_id"))
      return void (await ctx.reply("ИСУ связан с ITMO.ID."));
    await ctx.reply(
      name
        ? "Профиль · укажи фамилию и имя, отчество при наличии. ФИО может быть видно в публичной визитке."
        : "Профиль · укажи номер ИСУ. Если нет ИСУ, просто вернись в меню /start.",
      {
        reply_markup: {
          force_reply: true,
          input_field_placeholder: name ? "Фамилия Имя Отчество" : "Номер ИСУ",
        },
      },
    );
  });
  bot.on("message:text", async (ctx, next) => {
    const original = ctx.message.reply_to_message;
    if (
      ctx.message.text.startsWith("/") ||
      original?.from?.id !== ctx.me.id ||
      !original.text?.startsWith("Профиль · укажи ")
    )
      return next();
    const name = original.text.startsWith("Профиль · укажи фамилию");
    if (!name && ctx.account!.identities.some((x) => x.provider === "itmo_id"))
      return void (await ctx.reply("ИСУ связан с ITMO.ID."));
    const patch = name
      ? {
          full_name: field(
            ctx.message.text,
            /^(?=.{3,120}$)[\p{L}\p{M}’'.-]+(?: +[\p{L}\p{M}’'.-]+)+$/u,
            "Укажи фамилию и имя.",
          ),
        }
      : { isu_number: field(ctx.message.text, /^\d{4,12}$/, "В ИСУ должно быть от 4 до 12 цифр.") };
    await backend.updateProfile(ctx.from!.id, patch);
    const k = new InlineKeyboard();
    if (name) k.text("Указать ИСУ", "setIsu").row();
    k.text("Выбрать мегафакультет", "selectFaculty").row().text("Мой профиль", "profile");
    await show(ctx, "Данные сохранены.", nav(k));
  });
  bot.command("me", profile);
  bot.callbackQuery("selectFaculty", async (ctx) => {
    const k = new InlineKeyboard();
    FACULTIES.forEach((f, i) => {
      k.text(f, "choose:" + i);
      if (i === 2) k.row();
    });
    await show(ctx, "Выбери мегафакультет, чтобы сохранить его в профиле.", nav(k));
  });
  bot.callbackQuery(/^choose:([0-4])$/, async (ctx) => {
    await backend.updateProfile(ctx.from!.id, { faculty: FACULTIES[Number(ctx.match[1])] });
    await show(ctx, "Мегафакультет сохранён.", nav(new InlineKeyboard().text("Профиль", "profile")));
  });
  bot.command("setup", requireAccess(AccessLevel.USER), async (ctx) => {
    const [nicknameRaw, facultyRaw] = ctx.match
      .toString()
      .split("|")
      .map((value) => value.trim());
    const faculty = FACULTIES.find((item) => item.toLowerCase() === facultyRaw?.toLowerCase());
    if (!nicknameRaw || nicknameRaw.length < 2 || !faculty)
      return void (await ctx.reply(
        `Заполни профиль так:\n/setup Имя или никнейм | КТУ\n\nФакультет: ${FACULTIES.join(", ")}`,
      ));
    await backend.updateProfile(ctx.from!.id, { nickname: nicknameRaw, faculty });
    await ctx.reply("Профиль обновлён.");
  });

  bot.command("isu", requireAccess(AccessLevel.USER), async (ctx) => {
    if (ctx.account!.identities.some((x) => x.provider === "itmo_id"))
      return void (await ctx.reply("ИСУ связан с ITMO.ID."));
    const isu = ctx.match.toString().trim();
    if (isu && !/^\d{4,12}$/.test(isu))
      return void (await ctx.reply(
        "Использование: /isu 123456\nПоле необязательное; при ITMO.ID оно заполнится автоматически.",
      ));
    await backend.updateProfile(ctx.from!.id, { isu_number: isu || null });
    await ctx.reply(isu ? "Номер ИСУ сохранён." : "Номер ИСУ удалён из профиля.");
  });

  const top = async (ctx: SigmaContext) => {
    const rows = await backend.leaderboard(20);
    const lines = rows.map((r) => r.place + ". " + escapeHtml(r.nickname) + " — " + r.xp + " XP");
    await show(ctx, "<b>Рейтинг сезона</b>\n" + (lines.join("\n") || "Пока нет участников."), nav());
  };
  bot.command("top", top);
  bot.callbackQuery("top", top);
}

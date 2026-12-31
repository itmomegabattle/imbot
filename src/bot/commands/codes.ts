import { Bot, InlineKeyboard } from "grammy";
import { SigmaContext } from "../context";
import { backend } from "../../services/backend";
import { code } from "../../services/participant";
import { appButton, nav, show } from "../utils/menu";
import { escapeHtml as esc } from "../utils/format";

async function choose(ctx: SigmaContext, value = "") {
  const k = appButton(new InlineKeyboard(), "Сканировать QR", "checkin");
  for (const [type, label] of [
    ["checkin", "Отметиться на событии"],
    ["join", "Вступить в команду"],
    ["reward", "Получить награду"],
  ]) {
    k.text(label, value ? type + ":" + value : "ask:" + type).row();
  }
  await show(ctx, "<b>Для чего этот код?</b>" + (value ? "\n<code>" + esc(value) + "</code>" : ""), nav(k));
}

export function registerCodeHandler(bot: Bot<SigmaContext>) {
  bot.callbackQuery("codes", (ctx) => choose(ctx));
  bot.callbackQuery(/^ask:(checkin|join|reward)$/, async (ctx) => {
    const kind = ctx.match[1];
    await ctx.reply(
      kind === "checkin"
        ? "Отметка на событии · пришли код организатора"
        : kind === "join"
          ? "Вступление в команду · пришли код капитана"
          : "Награда · пришли код",
      { reply_markup: { force_reply: true, input_field_placeholder: "Ввести код" } },
    );
  });
  async function apply(ctx: SigmaContext, kind: string, raw: string) {
    const value = code(raw);
    let text = "";
    if (kind === "checkin") {
      await backend.checkin(ctx.from!.id, value);
      text = "Посещение отмечено";
    } else if (kind === "join") {
      const r = await backend.joinTeam(ctx.from!.id, value);
      text = "Ты в команде «" + r.teamName + "». Состав подтверждает капитан.";
    } else {
      const r = await backend.redeem(ctx.from!.id, value);
      text =
        "Награда получена · " +
        r.label +
        (r.xp ? "  +" + r.xp + " XP" : "") +
        (r.currencyAmount ? "  +" + r.currencyAmount + " Балюты" : "");
    }
    await show(ctx, esc(text), nav(new InlineKeyboard().text("Мои записи", "mine:0")));
  }
  bot.callbackQuery(/^(checkin|join|reward):(.+)$/, (ctx) => apply(ctx, ctx.match[1], ctx.match[2]));
  bot.command("checkin", (ctx) => (ctx.match ? apply(ctx, "checkin", ctx.match) : choose(ctx)));
  bot.command("reward", (ctx) => (ctx.match ? apply(ctx, "reward", ctx.match) : choose(ctx)));
  bot.on("message:text", async (ctx) => {
    const value = ctx.message.text.trim();
    const reply = ctx.message.reply_to_message;
    const prompt = reply?.from?.id === ctx.me.id ? reply.text || "" : "";
    if (prompt.startsWith("Отметка на событии ·")) return apply(ctx, "checkin", value);
    if (prompt.startsWith("Вступление в команду ·")) return apply(ctx, "join", value);
    if (prompt.startsWith("Награда ·")) return apply(ctx, "reward", value);
    if (/^[\p{L}\d_-]{3,100}$/u.test(value) && Buffer.byteLength(value) <= 50 && !/^\d+$/.test(value))
      return choose(ctx, value);
    await show(
      ctx,
      "Выбери действие в меню. Если у тебя есть код, сначала укажи его назначение.",
      nav(new InlineKeyboard().text("Ввести код", "codes")),
    );
  });
  bot.on("callback_query:data", async (ctx) => show(ctx, "Эта кнопка устарела. Вернись в меню.", nav()));
}

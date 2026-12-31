import { GrammyError, InlineKeyboard } from "grammy";
import { config } from "../../config";
import { SigmaContext } from "../context";

export function appButton(k: InlineKeyboard, text: string, path = "home") {
  if (config.miniAppUrl.startsWith("https://")) {
    const url = new URL(config.miniAppUrl);
    url.searchParams.set("screen", path);
    k.webApp(text, url.href).row();
  }
  return k;
}
export function nav(k = new InlineKeyboard()) {
  return k.row().text("← В меню", "home");
}
export async function show(ctx: SigmaContext, text: string, k: InlineKeyboard) {
  const opts = { parse_mode: "HTML" as const, reply_markup: k, link_preview_options: { is_disabled: true } };
  if (ctx.callbackQuery?.message?.text) {
    try {
      await ctx.editMessageText(text, opts);
      return;
    } catch (e) {
      if (e instanceof GrammyError && e.description.includes("not modified")) return;
    }
  }
  await ctx.reply(text, opts);
}

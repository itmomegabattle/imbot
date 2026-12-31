import { Bot, InlineKeyboard } from "grammy";
import { SigmaContext } from "../context";
import { backend } from "../../services/backend";
import { appButton, nav, show } from "../utils/menu";
import { escapeHtml } from "../utils/format";
import { uuid } from "../../services/participant";

export function registerCurrencyCommands(bot: Bot<SigmaContext>) {
  async function balance(ctx: SigmaContext) {
    const d = await backend.dashboard(ctx.from!.id);
    const lines = d.currencies.map((c) => escapeHtml(c.name) + " · " + c.amount).join("\n");
    await show(
      ctx,
      `<b>Баланс</b>\n${lines || "Пока нет начислений"}\n\nУ мегафакультета · ${d.facultyBalance ?? 0}`,
      nav(appButton(new InlineKeyboard(), "История и перевод", "wallet")),
    );
  }
  bot.command("balance", balance);
  bot.callbackQuery("balance", balance);
  bot.command("transfer", async (ctx) => {
    const parts = ctx.match.trim().split(/\s+/);
    const amount = Number(parts.pop()),
      nickname = parts.join(" ").replace(/^@/, "");
    if (!nickname || !Number.isSafeInteger(amount) || amount < 10)
      return show(ctx, "Укажи ник и целую сумму от 10. Например, /transfer alex 20", nav());
    const p = await backend.publicProfile(nickname);
    if (p.id === ctx.account!.profile.id) return show(ctx, "Выбери другого получателя.", nav());
    await show(
      ctx,
      `Перевести ${amount} Балюты участнику <b>${escapeHtml(p.nickname)}</b>?`,
      new InlineKeyboard().text("Подтвердить", `pay:${uuid(p.id)}:${amount}`).text("Отмена", "home"),
    );
  });
  bot.callbackQuery(/^pay:([^:]+):(\d+)$/, async (ctx) => {
    const amount = Number(ctx.match[2]);
    if (!ctx.callbackQuery.message || !Number.isSafeInteger(amount) || amount < 10) return;
    const key = `payment:${ctx.from.id}:${ctx.callbackQuery.message.message_id}`;
    await backend.transfer(ctx.from.id, uuid(ctx.match[1]), amount, key);
    await show(ctx, "Перевод выполнен.", nav(new InlineKeyboard().text("Баланс", "balance")));
  });
}

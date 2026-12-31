import { Bot } from "grammy";
import { SigmaContext } from "../context";
import { requireAccess } from "../middleware/accessControl";
import { AccessLevel } from "../../api/types";
import { backend } from "../../services/backend";

export function registerFreshmanCommands(bot: Bot<SigmaContext>) {
  bot.callbackQuery(/^info:(.+)$/, async (ctx) => {
    const sections = await backend.info();
    const section = sections.find((item) => item.key === ctx.match![1]);
    if (!section) return void (await ctx.reply("Раздел изменился. Открой /help."));
    const text = section.title + "\n\n" + section.body;
    for (const chunk of text.match(/[\s\S]{1,3800}/gu) || []) await ctx.reply(chunk);
  });
  bot.command("set_info", requireAccess(AccessLevel.MANAGER), async (ctx) => {
    const [key, title, ...body] = ctx.match
      .toString()
      .split("|")
      .map((value) => value.trim());
    if (!key || !title || !body.join("|").trim())
      return void (await ctx.reply("Использование: /set_info ключ | Заголовок | Текст"));
    await backend.setInfo(ctx.from!.id, key, { title, body: body.join(" | ") });
    await ctx.reply("Раздел справки обновлён.");
  });
}

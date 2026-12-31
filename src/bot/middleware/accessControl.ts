import { NextFunction } from "grammy";
import { SigmaContext } from "../context";
import { resolveAccount } from "../../services/auth";
import { AccessLevel } from "../../api/types";

export async function accessControl(ctx: SigmaContext, next: NextFunction) {
  if (!ctx.from || ctx.chat?.type !== "private") return;
  if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => undefined);
  Object.assign(ctx, await resolveAccount(ctx.from));
  return next();
}

export function requireAccess(minLevel: AccessLevel) {
  return async (ctx: SigmaContext, next: NextFunction) => {
    if (ctx.accessLevel < minLevel) {
      await ctx.reply(
        minLevel === AccessLevel.MANAGER ? "Эта команда доступна только мегаоргам." : "Открой /start.",
      );
      return;
    }
    return next();
  };
}

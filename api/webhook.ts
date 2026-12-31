import { jsonBody, BodyTooLarge } from "../src/jsonBody";
import type { IncomingMessage, ServerResponse } from "http";
import { webhookCallback } from "grammy";
import { createBot } from "../src/bot";
import { config } from "../src/config";
import { logger } from "../src/logger";

const bot = createBot();

const handle = webhookCallback(bot, "callback", { timeoutMilliseconds: 9_000 });

export default async function webhook(request: IncomingMessage, response: ServerResponse) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.statusCode = 405;
    return response.end("Method Not Allowed");
  }
  if (!config.webhookSecret || request.headers["x-telegram-bot-api-secret-token"] !== config.webhookSecret) {
    response.statusCode = 401;
    return response.end("Unauthorized");
  }
  try {
    const update = await jsonBody(request, 1024 * 1024);
    if (!Number.isSafeInteger(update?.update_id)) return response.writeHead(400).end();
    await handle(update, (json: string) =>
      response.writeHead(200, { "Content-Type": "application/json" }).end(json),
    );
    if (!response.headersSent) response.end("OK");
  } catch (error) {
    if (error instanceof BodyTooLarge) return response.writeHead(413).end();
    if (error instanceof SyntaxError) return response.writeHead(400).end();
    const message = error instanceof Error ? error.message : "Unknown webhook error";
    logger.error(`Webhook update failed: ${message}`);
    // A failed update must be acknowledged or Telegram will retry it forever
    // and starve all newer commands in the bot queue.
    if (!response.headersSent) {
      response.statusCode = 200;
      response.end("OK");
    }
    return undefined;
  }
}

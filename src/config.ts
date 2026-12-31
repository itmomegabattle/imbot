import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required env variable: ${name}`);
  }
  return value;
}

export const config = {
  megaorgIds: new Set(
    (process.env.MEGAORG_IDS || "")
      .split(",")
      .map(Number)
      .filter((x) => Number.isSafeInteger(x) && x > 0),
  ),
  botUsername: (process.env.BOT_USERNAME || "").replace(/^@/, ""),
  botToken: required("BOT_TOKEN"),
  apiBaseUrl: (process.env.API_BASE_URL ?? "http://localhost:4000").trim().replace(/\/+$/, ""),
  serviceToken: required("SERVICE_TOKEN"),
  miniAppPort: Number(process.env.MINI_APP_PORT ?? "3000"),
  miniAppHost: process.env.MINI_APP_HOST ?? "0.0.0.0",
  miniAppUrl: (process.env.MINI_APP_URL ?? "").trim().replace(/\/+$/, ""),
  webhookBaseUrl: (process.env.WEBHOOK_BASE_URL ?? "").trim().replace(/\/+$/, ""),
  webhookSecret: process.env.WEBHOOK_SECRET?.trim() ?? "",
};

export const API_PREFIX = "/api/v1/participant";

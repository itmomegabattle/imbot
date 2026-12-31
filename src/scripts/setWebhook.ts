import { Api } from "grammy";

export async function syncWebhook(
  api: Pick<Api, "getWebhookInfo" | "setWebhook">,
  base: string,
  secret: string,
  production: boolean,
) {
  const url = new URL(base);
  if (url.protocol !== "https:" || url.origin !== base) throw new Error("Expected an HTTPS origin");
  if (!/^[a-zA-Z0-9_-]{1,256}$/.test(secret)) throw new Error("Invalid webhook secret");
  const target = url.origin + "/api/webhook";
  // A production build can sync the secret, but never redirect a bot to another host.
  if (production && (await api.getWebhookInfo()).url !== target) {
    throw new Error("Existing webhook URL differs. Configure the target explicitly.");
  }
  await api.setWebhook(target, {
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: false,
  });
  if ((await api.getWebhookInfo()).url !== target) throw new Error("Webhook URL was not confirmed");
}

async function main() {
  const production = process.argv.includes("--production");
  if (production && process.env.VERCEL_ENV !== "production") return;
  const { config } = await import("../config");
  const base = config.webhookBaseUrl || config.miniAppUrl;
  await syncWebhook(new Api(config.botToken), base, config.webhookSecret, production);
  console.log("Telegram webhook confirmed");
}

if (require.main === module) {
  main().catch(() => {
    console.error(
      "Could not sync Telegram webhook. Check bot credentials, production URL and webhook secret.",
    );
    process.exitCode = 1;
  });
}

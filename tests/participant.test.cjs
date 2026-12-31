const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
Object.assign(process.env, {
  BOT_TOKEN: "1:test",
  SERVICE_TOKEN: "test",
  MEGAORG_IDS: "42",
  MINI_APP_URL: "https://example.org",
});
const { backend } = require("../dist/src/services/backend");
const {
  manager,
  profilePatch,
  changeRegistration,
  externalLink,
  InputError,
} = require("../dist/src/services/participant");
const { telegramUser, dispatch } = require("../dist/src/miniapp/handler");
const { createBot } = require("../dist/src/bot");
const uuid = "07503f84-b248-4ba7-8964-069c860f01b8";
const account = {
  profile: { nickname: "Тест", id: uuid, onboarding_completed: true },
  roles: ["participant"],
  identities: [],
};
const event = {
  id: uuid,
  registration_status: "open",
  registration_mode: "internal_individual",
  name: "Квиз",
};
const user = { id: 42, is_bot: false, first_name: "Иван & <Пётр>" };
const botUser = { id: 1, is_bot: true, username: "test_bot", first_name: "IMB" };

function fakeCatalog(t, status) {
  t.mock.method(backend, "events", async () => [event]);
  t.mock.method(backend, "game", async () => ({
    registrations: status ? [{ status, project_events: { id: uuid } }] : [],
  }));
}
function chat(t, acc = account) {
  t.mock.method(backend, "account", async () => acc);
  const bot = createBot();
  bot.botInfo = botUser;
  const calls = [];
  bot.api.config.use(async (_, method, payload) => {
    calls.push({ method, ...payload });
    return { ok: true, result: true };
  });
  const send = async (text, callback = "", type = "private") => {
    const message = { message_id: 75, date: 123, chat: { id: 42, type }, from: user, text };
    if (text.startsWith("/"))
      message.entities = [{ type: "bot_command", offset: 0, length: text.split(" ")[0].length }];
    const update = callback
      ? {
          callback_query: {
            id: "query",
            data: callback,
            message: { ...message, from: botUser },
            from: user,
            chat_instance: "1",
          },
        }
      : { message };
    await bot.handleUpdate({ update_id: 3, ...update });
    return calls;
  };
  return send;
}
test("Telegram signature, expiry, user and duplicate fields", () => {
  const params = new URLSearchParams({ auth_date: "100", user: JSON.stringify(user) });
  const secret = crypto.createHmac("sha256", "WebAppData").update("1:test").digest();
  const hash = crypto
    .createHmac("sha256", secret)
    .update("auth_date=100\nuser=" + JSON.stringify(user))
    .digest("hex");
  params.set("hash", hash);
  assert.equal(telegramUser(params.toString(), "1:test", 110).id, 42);
  assert.equal(telegramUser(params.toString(), "1:test", 4000), undefined);
  assert.equal(telegramUser(params.toString(), "2:test", 110), undefined);
  assert.equal(telegramUser(params + "&auth_date=123", "1:test", 110), undefined);
  params.set("user", '{"id":900}');
  assert.equal(telegramUser(params.toString(), "1:test", 110), undefined);
});
test("profile is not re-synced when the identity exists", async (t) => {
  t.mock.method(backend, "profile", async () => account);
  const sync = t.mock.method(backend, "upsertTelegramUser", async () => {});
  assert.equal(await backend.account(user), account);
  assert.equal(sync.mock.callCount(), 0);
});
test("requires explicit megaorg id and confirmed admin role", () => {
  assert.equal(manager(account, 42), false);
  assert.equal(manager({ ...account, roles: ["site_admin"] }, 42), false);
  assert.equal(manager({ ...account, roles: ["admin"] }, 43), false);
  assert.equal(manager({ ...account, roles: ["admin"] }, 42), true);
});
test("guest and verified ISU handling", () => {
  const form = { nickname: "Аня", full_name: "Смирнова Анна", faculty: "", isu_number: "", roles: ["admin"] };
  assert.deepEqual(profilePatch(form, account), {
    nickname: form.nickname,
    full_name: form.full_name,
    faculty: null,
    isu_number: null,
  });
  assert.equal(
    "isu_number" in
      profilePatch({ ...form, isu_number: "999999" }, { identities: [{ provider: "itmo_id" }] }),
    false,
  );
  assert.throws(() => profilePatch({ ...form, faculty: "random" }, account), InputError);
  assert.throws(() => profilePatch({ ...form, isu_number: "1234abc" }, account), InputError);
});
test("external links are open, HTTPS and external only", () => {
  const e = {
    ...event,
    registration_link: "https://events.itmo.ru/",
    registration_mode: "external_itmo_events",
  };
  assert.equal(externalLink(e), e.registration_link);
  for (const x of [
    { registration_status: "closed" },
    { registration_link: "http://example.org" },
    { registration_mode: "internal_team" },
    { ends_at: "2020-01-01" },
  ])
    assert.equal(externalLink({ ...e, ...x }), "");
});
test("repeated registration cannot downgrade a confirmed place", async (t) => {
  fakeCatalog(t, "registered");
  const post = t.mock.method(backend, "registerEvent", async () => {});
  assert.equal(await changeRegistration(42, uuid, false), "Место подтверждено");
  assert.equal(post.mock.callCount(), 0);
});
test("double tap produces one request and returns actual waitlist status", async (t) => {
  fakeCatalog(t);
  const post = t.mock.method(backend, "registerEvent", async () => ({ status: "waitlist" }));
  const results = await Promise.allSettled([
    changeRegistration(42, uuid, false),
    changeRegistration(42, uuid, false),
  ]);
  assert.equal(results[0].value, "В листе ожидания");
  assert.equal(results[1].status, "rejected");
  assert.equal(post.mock.callCount(), 1);
});
test("cannot cancel attendance", async (t) => {
  fakeCatalog(t, "attended");
  await assert.rejects(changeRegistration(42, uuid, true), InputError);
});
test("no mutation if API does not provide status", async (t) => {
  t.mock.method(backend, "events", async () => [event]);
  t.mock.method(backend, "game", async () => {
    throw Error();
  });
  await assert.rejects(changeRegistration(42, uuid, false), InputError);
});
test("only fixed Mini App operations, no role or user override", async (t) => {
  await assert.rejects(dispatch(42, account, { action: "admin" }), InputError);
  const patch = t.mock.method(backend, "updateProfile", async () => {});
  await dispatch(42, account, {
    action: "profile",
    telegramId: 7,
    nickname: "Участник",
    full_name: "Иванов Иван",
    faculty: "ТИНТ",
    roles: ["admin"],
  });
  assert.equal(patch.mock.calls[0].arguments[0], 42);
  assert.equal(patch.mock.calls[0].arguments[1].roles, undefined);
});
test("team view excludes secret and captain-only fields", async (t) => {
  t.mock.method(backend, "getTeam", async () => ({
    team: {
      id: uuid,
      captain_profile_id: "other",
      join_code_hint: "abc",
      join_code_hash: "hidden",
      event_team_members: [],
    },
  }));
  const { team } = await dispatch(42, account, { action: "team", eventId: uuid });
  assert.equal(team.code, undefined);
  assert.equal(team.join_code_hash, undefined);
});
test("chat start sends one private card with escaped name and no admin commands", async (t) => {
  const send = chat(t);
  const msgs = await send("/start");
  assert.equal(msgs.length, 1);
  assert.match(msgs[0].text, /&amp; &lt;Пётр&gt;/);
  assert.doesNotMatch(JSON.stringify(msgs[0].reply_markup), /Мегаоргам/);
  assert.equal((await send("/start", "", "group")).length, 1);
});
test("chat registration updates original card with waitlist status", async (t) => {
  const send = chat(t);
  fakeCatalog(t);
  t.mock.method(backend, "registerEvent", async () => ({ status: "waitlist" }));
  const msgs = await send("Событие", "event_reg:" + uuid);
  assert.deepEqual(
    msgs.map((m) => m.method),
    ["answerCallbackQuery", "editMessageText"],
  );
  assert.match(msgs.at(-1).text, /листе ожидания/);
});
test("chat does not spend reward codes on free text", async (t) => {
  const send = chat(t);
  const redeem = t.mock.method(backend, "redeem", async () => ({}));
  const msgs = await send("ABC-42");
  assert.equal(redeem.mock.callCount(), 0);
  assert.match(msgs[0].text, /Для чего/);
});
test("participant cannot broadcast", async (t) => {
  const send = chat(t);
  const publish = t.mock.method(backend, "broadcast", async () => {});
  const msgs = await send("/news test");
  assert.equal(publish.mock.callCount(), 0);
  assert.match(msgs[0].text, /только мегаоргам/);
});
test("check-in codes reach the attendance endpoint", async (t) => {
  const send = chat(t);
  const action = t.mock.method(backend, "checkin", async () => ({ eventId: uuid }));
  await send("/checkin CHECK-123");
  assert.deepEqual(action.mock.calls[0].arguments, [42, "CHECK-123"]);
});

const { Readable } = require("node:stream");
const { handleMiniApp } = require("../dist/src/miniapp/handler");
const { config } = require("../dist/src/config");
function mockResponse() {
  return {
    statusCode: 200,
    setHeader() {},
    writeHead(status) {
      this.statusCode = status;
      this.headersSent = true;
      return this;
    },
    end(data) {
      this.headersSent = true;
      this.data = data;
    },
  };
}

test("Mini App reads signed requests from HTTP streams and pre-parsed serverless bodies", async (t) => {
  const now = Math.floor(Date.now() / 1000);
  const secret = crypto.createHmac("sha256", "WebAppData").update(config.botToken).digest();
  const hash = crypto
    .createHmac("sha256", secret)
    .update("auth_date=" + now + "\nuser=" + JSON.stringify(user))
    .digest("hex");
  const body = {
    action: "info",
    initData: new URLSearchParams({ auth_date: String(now), user: JSON.stringify(user), hash }).toString(),
  };
  t.mock.method(backend, "account", async (u) => {
    assert.equal(u.id, user.id);
    return account;
  });
  t.mock.method(backend, "info", async () => []);
  for (const parsed of [undefined, body, JSON.stringify(body), Buffer.from(JSON.stringify(body))]) {
    const req = Object.assign(Readable.from(parsed ? [] : [Buffer.from(JSON.stringify(body))]), {
      method: "POST",
      body: parsed,
    });
    const res = mockResponse();
    await handleMiniApp(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(JSON.parse(res.data), { ok: true, items: [] });
  }
});
test("Mini App rejects unsigned, malformed and oversized bodies before backend calls", async (t) => {
  const who = t.mock.method(backend, "account", async () => account);
  for (const [body, status] of [
    [{}, 401],
    ["{", 400],
    ["x".repeat(32001), 413],
  ]) {
    const res = mockResponse();
    await handleMiniApp({ method: "POST", body }, res);
    assert.equal(res.statusCode, status);
  }
  assert.equal(who.mock.callCount(), 0);
});
test("webhook requires secret and handles parsed and streamed Telegram updates", async (t) => {
  const { Bot } = require("grammy");
  const init = t.mock.method(Bot.prototype, "init", async () => {});
  const processUpdate = t.mock.method(Bot.prototype, "handleUpdate", async () => {});
  const webhook = require("../dist/api/webhook").default;
  const previous = config.webhookSecret;
  t.after(() => {
    config.webhookSecret = previous;
  });
  for (const secret of ["", "test-secret"]) {
    config.webhookSecret = secret;
    const res = mockResponse();
    await webhook({ method: "POST", headers: {} }, res);
    assert.equal(res.statusCode, 401);
  }
  assert.equal(init.mock.callCount(), 0);
  const update = { update_id: 123 };
  for (const body of [undefined, update]) {
    const res = mockResponse();
    const req = Object.assign(Readable.from(body ? [] : [Buffer.from(JSON.stringify(update))]), {
      method: "POST",
      body,
      headers: { "x-telegram-bot-api-secret-token": "test-secret" },
    });
    await webhook(req, res);
    assert.equal(res.data, "OK");
    assert.deepEqual(processUpdate.mock.calls.at(-1).arguments[0], update);
  }
  assert.equal(processUpdate.mock.callCount(), 2);
});

test("production hook sync cannot redirect delivery or discard updates", async () => {
  const { syncWebhook } = require("../dist/src/scripts/setWebhook");
  const requests = [];
  const api = {
    getWebhookInfo: async () => ({ url: "https://bot.example.org/api/webhook" }),
    setWebhook: async (...args) => {
      requests.push(args);
      return true;
    },
  };
  await assert.rejects(syncWebhook(api, "https://preview.example.org", "test", true));
  await assert.rejects(syncWebhook(api, "https://bot.example.org", "", true));
  assert.equal(requests.length, 0);
  await syncWebhook(api, "https://bot.example.org", "test", true);
  assert.deepEqual(requests, [
    [
      "https://bot.example.org/api/webhook",
      {
        secret_token: "test",
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: false,
      },
    ],
  ]);
});

test("Telegram demo link and command have no live account side effects", async (t) => {
  const send = chat(t);
  for (const text of ["/demo", "/start demo"]) {
    const reply = (await send(text)).at(-1);
    assert.equal(
      new URL(reply.reply_markup.inline_keyboard[0][0].web_app.url).searchParams.get("screen"),
      "demo",
    );
  }
  assert.equal(backend.account.mock.callCount(), 0);
});
test("public bot card strips private fields, description can be changed or cleared", async (t) => {
  const profile = {
    id: uuid,
    nickname: "Алиса",
    faculty: "ТИНТ",
    bio: "Тест",
    isu_number: "000042",
    full_name: "Орлова Алиса",
    telegram_username: "ali",
    balance: 240,
  };
  t.mock.method(backend, "publicProfile", async () => profile);
  const { person } = await dispatch(42, account, { action: "lookup", nickname: "Алиса" });
  assert.deepEqual(Object.keys(person).sort(), ["bio", "faculty", "id", "nickname", "telegram_username"]);
  assert.equal(profilePatch({ ...profile, bio: "  " }, account).bio, null);
  assert.throws(() => profilePatch({ ...profile, bio: "A".repeat(601) }, account), InputError);
});

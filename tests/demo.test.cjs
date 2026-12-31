const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const ctx = { window: {}, structuredClone };
vm.runInNewContext(fs.readFileSync("public/miniapp/demo.js", "utf8"), ctx);
const createDemo = ctx.window.createDemo;

test("demo stats, leaderboard, friends and history reconcile", async () => {
  const api = createDemo();
  const info = await api();
  const { items } = await api("leaderboard");
  assert.equal(new Set(items.map((x) => x.nickname)).size, 31);
  assert.equal(new Set(items.map((x) => x.faculty)).size, 5);
  assert.equal(info.events.length, 10);
  assert.equal(items[info.rank - 1].id, info.user.id);
  assert.equal(
    info.level.xp,
    info.scoreHistory.reduce((s, x) => s + x.amount, 0),
  );
  assert.equal(info.stats.checkins, info.events.filter((e) => e.status === "attended").length);
  assert.equal(info.stats.friends, (await api("friends")).items.length);
  for (const p of items) {
    const { person } = await api("lookup", { nickname: p.nickname });
    assert.equal(person.id, p.id);
    assert.equal(person.isu_number, undefined);
  }
  await assert.rejects(api("lookup", { nickname: "Такого нет" }));
});
test("payments and rewards are isolated, idempotent and reflected in the ledger", async () => {
  const api = createDemo();
  const tx = { profileId: "p1", amount: 25, key: "once" };
  await api("transfer", tx);
  await api("transfer", tx);
  await api("reward", { code: "BONUS" });
  await assert.rejects(api("reward", { code: "bonus" }));
  await assert.rejects(api("transfer", { ...tx, key: "another", amount: 300 }));
  const info = await api();
  assert.equal(info.currencies[0].amount, 225);
  assert.equal(
    info.currencyHistory.reduce((s, x) => s + x.amount, 0),
    225,
  );
  assert.equal((await createDemo()()).currencies[0].amount, 240);
});
test("demo NFC, graph and check-ins reflect changes", async () => {
  const api = createDemo();
  const { person } = await api("tag", { code: "MIRA" });
  assert.equal(person.nickname, "Майя");
  await api("connect", { profileId: person.id });
  assert.equal((await api()).stats.friends, 9);
  await api("hide", { profileId: person.id });
  assert.equal((await api()).stats.friends, 8);
  await api("claim", { code: "NFC42" });
  await assert.rejects(api("claim", { code: "NFC42" }));
  await api("unclaim", { tagId: "NFC42" });
  assert.equal((await api("tags")).items.length, 1);
  await api("checkin", { code: "QUIZ" });
  await assert.rejects(api("cancel", { eventId: "event0" }));
  assert.equal((await api()).stats.checkins, 5);
});
test("captain can register, cancel, then join another team without captain privileges", async () => {
  const api = createDemo();
  const get = async () => (await api("team", { eventId: "event1" })).team;
  const team = await get();
  assert.equal(team.members.length, 4);
  await api("manage", { teamId: team.id, operation: "complete" });
  assert.equal((await api()).stats.registrations, 2);
  await api("manage", { teamId: team.id, operation: "cancel" });
  await api("join", { code: "COMET" });
  assert.equal((await get()).captain, false);
  await assert.rejects(api("manage", { teamId: team.id, operation: "cancel" }));
});
test("guest and newcomer start empty and can finish a profile to register", async () => {
  for (const mode of ["guest", "new"]) {
    const api = createDemo(mode);
    const info = await api();
    assert.equal(info.user.onboarding_completed, false);
    assert.equal(info.stats.friends, 0);
    assert.equal(info.rank, null);
    await assert.rejects(api("register", { eventId: "event2" }));
    await api("profile", {
      full_name: "Александров Алексей",
      nickname: "Алексей",
      faculty: "КТУ",
      bio: "Монтаж",
    });
    await api("register", { eventId: "event2" });
    assert.equal((await api()).events.find((e) => e.id === "event2").status, "waitlist");
  }
});

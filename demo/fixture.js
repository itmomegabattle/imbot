(() => {
  const events = ["МегаКвиз", "МегаКвест", "МегаГейм", "Спешл ивент", "Гала-концерт"].map((name, i) => ({
    id: "event" + i,
    name,
    registration_mode: i === 1 ? "internal_team" : i === 4 ? "external_itmo_events" : "internal_individual",
    starts_at: ["2027-03-11", "2027-03-21", "2027-04-04", "2027-04-22", "2027-05-21"][i] + "T18:00:00+03:00",
    registration_status: i === 3 ? "soon" : "open",
    status: "",
    min_team_size: 2,
    max_team_size: 6,
    description: [
      "Вопросы о музыке, кино и студенческой жизни. Участники собираются в зале за 15 минут до начала.",
      "Соберите команду и пройдите станции в кампусе.",
      "Игровой вечер и мини-турниры.",
      "Условия объявим ближе к событию.",
      "Выступления пяти мегафакультетов.",
    ][i],
    location: "Ломоносова, 9",
    link: i === 4 ? "https://events.itmo.ru/" : "",
  }));
  const db = {
    user: {
      nickname: "Алиса",
      full_name: "Орлова Алиса",
      faculty: "ТИНТ",
      onboarding_completed: true,
      isu_number: "",
    },
    season: { title: "Сезон 9 · весна" },
    level: {
      xp: 320,
      level: 3,
      title: "Завсегдатай",
      nextLevel: 4,
      nextMinXp: 450,
      xpToNext: 130,
      percent: 35,
    },
    achievements: [{ name: "Первый выход", description: "Участие в событии", amount: 1 }],
    stats: { checkins: 2 },
    currencies: [{ code: "credits", amount: 240 }],
    scoreHistory: [],
    currencyHistory: [{ amount: 240, reason: "Тестовое начисление", created_at: "2027-02-14T11:00:00Z" }],
    faculties: demoFaculties,
    events,
  };
  let team = null;
  const people = [
      { id: "p1", nickname: "Саша", faculty: "КТУ" },
      { id: "p3", nickname: "Миша", faculty: "ТИНТ" },
      { id: "p4", nickname: "Ника", faculty: "НОЖ" },
    ],
    tags = [];
  const redeemed = new Set();
  window.previewAPI = async (action, p) => {
    const event = events.find((e) => e.id === p.eventId);
    switch (action) {
      case "home":
        return structuredClone(db);
      case "profile":
        Object.assign(db.user, p, { onboarding_completed: Boolean(p.faculty) });
        break;
      case "community":
        return {
          items: [
            {
              name: "Выезд ТИНТ",
              group: "outings",
              label: "Весна",
              location: "ИТМО",
              description: "Демо-анонс выезда актива.",
            },
          ],
        };
      case "info":
        return { items: [] };
      case "register":
        event.status = "registered";
        return { message: "Демо · место подтверждено" };
      case "cancel":
        event.status = "";
        break;
      case "team":
        return { team: event.id === "event1" ? structuredClone(team) : null };
      case "create":
      case "join":
        if (team) throw Error("Ты уже в команде.");
        team = {
          name: p.name || "Комета",
          id: "t",
          status: "forming",
          code: "BATTLE",
          captain: action === "create",
          members: [
            { name: db.user.nickname, captain: action === "create", id: "me" },
            { id: "p1", name: "Саша", captain: action !== "create" },
          ],
        };
        break;
      case "manage":
        if (p.operation === "rename") team.name = p.name;
        if (p.operation === "rotate_code") team.code = "CODE" + Math.floor(Math.random() * 10000);
        if (p.operation === "cancel") {
          team = null;
          events[1].status = "";
        }
        if (p.operation === "remove_member") team.members = team.members.filter((m) => m.id !== p.profileId);
        if (p.operation === "transfer_captain") {
          team.captain = false;
          team.members.forEach((m) => (m.captain = m.id === p.profileId));
        }
        if (p.operation === "complete") {
          if (team.members.length < 2) throw Error("Нужны минимум два участника.");
          team.status = events[1].status = "registered";
        }
        break;
      case "leaderboard":
        return {
          items: ["Саша", "Миша", "Алиса", "Ника"].map((nickname, i) => ({
            nickname,
            place: i + 1,
            xp: 520 - i * 100,
          })),
        };
      case "checkin":
        if (events[0].status !== "attended") db.stats.checkins++;
        events[0].status = "attended";
        break;
      case "reward":
        if (redeemed.has(p.code)) throw Error("Этот демо-код уже использован.");
        redeemed.add(p.code);
        db.currencies[0].amount += 10;
        db.currencyHistory.unshift({ amount: 10, reason: "Демо-код", created_at: new Date().toISOString() });
        break;
      case "lookup":
      case "tag":
        return {
          person: people.find((x) => x.id === p.nickname) || {
            id: "p2",
            nickname: p.nickname || "Паша",
            faculty: "НОЖ",
          },
        };
      case "friends":
        return { items: people };
      case "connect":
        if (!people.some((x) => x.id === p.profileId))
          people.push({ id: p.profileId, nickname: "Паша", faculty: "НОЖ" });
        break;
      case "hide":
        people.splice(
          people.findIndex((x) => x.id === p.profileId),
          1,
        );
        break;
      case "tags":
        return { items: tags };
      case "claim":
        tags.push({ id: p.code, is_active: true, label: "Моя метка", scan_count: 0 });
        break;
      case "unclaim":
        tags.splice(
          tags.findIndex((x) => x.id === p.tagId),
          1,
        );
        break;
      case "transfer":
        if (db.currencies[0].amount < p.amount) throw Error("Недостаточно Балюты.");
        db.currencies[0].amount -= p.amount;
        db.currencyHistory.unshift({
          amount: -p.amount,
          reason: "Демо-перевод",
          created_at: new Date().toISOString(),
        });
        break;
      default:
        throw Error("Нет такого действия.");
    }
    return { message: "Готово · только в демо" };
  };
})();

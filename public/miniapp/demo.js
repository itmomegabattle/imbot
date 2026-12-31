"use strict";
// This module has no network or persistent storage. Every persona gets a fresh world.
window.createDemo = function createDemo(mode = "active") {
  const active = mode === "active";
  const guest = mode === "guest";
  const faculties = [
    ["КТУ", "Роботы, код и технологии"],
    ["ТИНТ", "Информатика и программирование"],
    ["НОЖ", "Науки о жизни"],
    ["ФТМФ", "Физика и фотоника"],
    ["ФТМИ", "Технологии и предпринимательство"],
  ].map(([name, short]) => ({ name, short }));
  const bios = [
    "Люблю квизы. В команде отвечаю за кино и музыку.",
    "Снимаю репортажи с концертов. Хочу попробовать себя на сцене.",
    "Бегаю по станциям квеста и всегда ношу с собой карту.",
    "Веду настолки по пятницам. Собираю людей на гейм.",
    "Делаю декорации для гала-концерта. Умею строить замки из картона.",
    "Впервые на Мегабаттле. Ищу компанию на следующий квиз.",
    "Собираю плейлист для танцевального номера.",
  ];
  const people = [
    "Саша",
    "Миша",
    "Ника",
    "Паша",
    "Лера",
    "Макс",
    "Аня",
    "Лев",
    "Рита",
    "Ян",
    "Майя",
    "Даня",
    "Оля",
    "Тимур",
    "Соня",
    "Глеб",
    "Кира",
    "Боря",
    "Женя",
    "Артур",
    "Ира",
    "Рома",
    "Вика",
    "Федя",
    "Слава",
    "Лиза",
    "Марк",
    "Варя",
    "Костя",
    "Нина",
  ].map((nickname, i) => ({
    id: "p" + i,
    nickname,
    faculty: faculties[i % 5].name,
    bio: bios[i % bios.length],
    xp: i < 6 ? 820 - i * 44 : Math.max(10, 550 - (i - 6) * 23),
  }));
  const user = {
    id: "me",
    nickname: active ? "Алиса" : guest ? "Луна" : "Стас",
    full_name: active ? "Орлова Алиса Игоревна" : guest ? "Лебедева Луна" : "",
    faculty: active ? "ТИНТ" : null,
    onboarding_completed: active,
    verified: false,
    isu_number: active ? "000042" : "",
    bio: active ? "Монтирую видео для ТИНТ. Ищу знатоков сериалов на весенний квиз." : "",
  };
  const known = new Set(active ? people.slice(0, 8).map((x) => x.id) : []);
  const tags = active ? [{ id: "tag1", label: "Брелок участника", scan_count: 17, is_active: true }] : [];
  const now = new Date();
  const day = (offset) => {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + offset);
    d.setUTCHours(15, 0, 0, 0);
    return d.toISOString();
  };
  const names = ["МегаКвиз", "МегаКвест", "МегаГейм", "Спешл ивент", "Гала-концерт"];
  const events = Array.from({ length: 10 }, (_, i) => {
    const n = i % 5,
      past = i < 5;
    return {
      id: "event" + (past ? i + 5 : n),
      name: names[n] + (past ? " · осень" : ""),
      past,
      starts_at: day([-146, -126, -102, -84, -67, 0, 8, 17, 29, 44][i]),
      registration_mode: n === 1 ? "internal_team" : n === 4 ? "external_itmo_events" : "internal_individual",
      registration_status: past ? "closed" : n === 3 ? "soon" : "open",
      status: active
        ? ["attended", "attended", "no_show", "attended", "attended", "registered", "", "waitlist", "", ""][i]
        : "",
      location: ["Ломоносова, 9", "Кронверкский, 49", "Биржевая линия, 14", "Новая Голландия", "Актовый зал"][
        n
      ],
      description: [
        "Шесть туров про музыку, кино и студенческую жизнь. Сбор за 15 минут до начала.",
        "Пройдите станции в кампусе и найдите шифр финала.",
        "Турнир с настолками и приставками. Мест пока нет, можно встать в лист ожидания.",
        "Формат объявят перед стартом регистрации.",
        "На одной сцене выступят все пять мегафакультетов. В демо билеты не выдаются.",
      ][n],
      min_team_size: 2,
      max_team_size: 6,
    };
  });
  const upcoming = (i) => events[i + 5];
  const operations = (rows) =>
    active ? rows.map(([amount, reason, offset]) => ({ amount, reason, created_at: day(offset) })) : [];
  const scoreHistory = operations([
    [220, "Гала-концерт", -67],
    [80, "Спешл ивент", -84],
    [160, "Квест · все станции", -126],
    [100, "МегаКвиз", -146],
  ]);
  const currencyHistory = operations([
    [-40, "Перевод · Саша", -3],
    [100, "Гала-концерт", -67],
    [60, "Спешл ивент", -84],
    [80, "МегаКвест", -126],
    [40, "МегаКвиз", -146],
  ]);
  const achievements = active
    ? [
        { name: "Первый выход", description: "Дебют на МегаКвизе", amount: 1 },
        { name: "Без карты", description: "Пройдены все станции квеста", amount: 1 },
        { name: "На сцене", description: "Выступление на гала-концерте", amount: 1 },
      ]
    : [];
  const redeemed = new Set(),
    payments = new Set();
  const sum = (rows) => rows.reduce((s, x) => s + x.amount, 0);
  const ranking = () =>
    [...people, { ...user, xp: sum(scoreHistory) }]
      .sort((a, b) => b.xp - a.xp)
      .map(({ id, nickname, faculty, xp }, i) => ({ id, nickname, faculty, xp, place: i + 1 }));
  const crew = (captain, name) => ({
    name,
    id: "t",
    status: "forming",
    code: captain ? "BATTLE" : undefined,
    captain,
    members: [
      { id: "me", name: user.nickname, captain },
      ...people.slice(0, 3).map((p, i) => ({ id: p.id, name: p.nickname, captain: !captain && i === 0 })),
    ],
  });
  let team = active ? crew(true, "Синий экран") : null;
  const assert = (ok, text = "Проверь данные.") => {
    if (!ok) throw Error(text);
  };
  const norm = (s) =>
    String(s || "")
      .trim()
      .toLowerCase();
  const card = (p) => ({
    id: p.id,
    nickname: p.nickname,
    faculty: p.faculty,
    bio: p.bio,
    friend: known.has(p.id),
  });
  const getPerson = (s) => people.find((x) => x.id === s || norm(x.nickname) === norm(s));
  function handle(action, p) {
    const event = events.find((e) => e.id === p.eventId);
    const code = norm(p.code).toUpperCase();
    if (["register", "create", "join", "manage", "reward", "checkin", "transfer", "connect"].includes(action))
      assert(user.onboarding_completed, "Для этого заполни профиль и выбери мегафакультет.");
    switch (action) {
      case "home": {
        const xp = sum(scoreHistory),
          nextMinXp = active ? 700 : 100;
        return {
          user,
          faculties,
          events,
          achievements,
          scoreHistory,
          currencyHistory,
          season: { title: "Сезон 9 · весна" },
          rank: xp ? ranking().find((x) => x.id === "me").place : null,
          level: {
            level: active ? 4 : 1,
            title: active ? "Двигатель актива" : "Новичок",
            xp,
            nextLevel: active ? 5 : 2,
            nextMinXp,
            xpToNext: nextMinXp - xp,
            percent: active ? Math.round(((xp - 450) / 250) * 100) : xp,
          },
          stats: {
            friends: known.size,
            checkins: events.filter((e) => e.status === "attended").length,
            registrations: events.filter((e) => !e.past && e.status === "registered").length,
          },
          currencies: [{ code: "credits", amount: sum(currencyHistory) }],
        };
      }
      case "profile": {
        const nick = p.nickname.trim();
        assert(
          /^[\p{L}\p{N}_. -]{2,40}$/u.test(nick) && !getPerson(nick),
          "Проверь ник. Возможно, он уже занят.",
        );
        assert(
          /^(?=.{3,120}$)[\p{L}\p{M}’'.-]+(?: +[\p{L}\p{M}’'.-]+)+$/u.test(p.full_name.trim()),
          "Укажи фамилию и имя.",
        );
        assert(!p.isu_number || /^\d{4,12}$/.test(p.isu_number), "Проверь номер ИСУ.");
        Object.assign(user, {
          nickname: nick,
          full_name: p.full_name.trim(),
          faculty: p.faculty || null,
          isu_number: p.isu_number || "",
          bio: p.bio?.trim() || "",
          onboarding_completed: !!p.faculty,
        });
        if (team) team.members.find((m) => m.id === "me").name = nick;
        break;
      }
      case "leaderboard":
        return { items: ranking().filter((r) => r.xp > 0) };
      case "info":
        return { items: [] };
      case "community":
        return {
          items: [
            {
              name: "Выезд ТИНТ",
              group: "outings",
              when: day(4),
              location: "Ягодное",
              description: "Два дня знакомств, мастерских и игр.",
            },
            {
              name: "Киноклуб",
              group: "partners",
              when: day(6),
              location: "ИТМО",
              description: "Короткий метр и разбор монтажа.",
            },
          ],
        };
      case "register":
      case "cancel":
        assert(
          event &&
            !event.past &&
            event.registration_mode === "internal_individual" &&
            event.registration_status === "open",
        );
        if (action === "cancel") {
          assert(["waitlist", "registered"].includes(event.status));
          event.status = "";
          break;
        }
        assert(!event.status, "Запись уже есть.");
        event.status = event === upcoming(2) ? "waitlist" : "registered";
        return { message: event.status === "waitlist" ? "В листе ожидания" : "Место подтверждено" };
      case "team":
        return { team: event === upcoming(1) ? team : null };
      case "create":
      case "join":
        assert(!team, "Ты уже в команде. Сначала отмени текущую заявку.");
        if (action === "join") assert(code === "COMET", "Демо-код приглашения — COMET.");
        else assert(event === upcoming(1) && p.name.trim().length >= 2);
        team = crew(action === "create", p.name?.trim() || "Комета");
        break;
      case "manage": {
        assert(
          team?.captain && team.id === p.teamId && (team.status === "forming" || p.operation === "cancel"),
        );
        const target = team.members.find((m) => m.id === p.profileId && m.id !== "me");
        switch (p.operation) {
          case "rename":
            team.name = p.name;
            break;
          case "rotate_code":
            team.code = "CODE" + Math.floor(1000 + Math.random() * 9000);
            break;
          case "cancel":
            team = null;
            upcoming(1).status = "";
            break;
          case "remove_member":
            assert(target);
            team.members = team.members.filter((m) => m !== target);
            break;
          case "transfer_captain":
            assert(target);
            team.captain = false;
            delete team.code;
            team.members.forEach((m) => (m.captain = m === target));
            break;
          case "complete":
            assert(team.members.length >= 2, "Нужны минимум два участника.");
            team.status = upcoming(1).status = "registered";
            break;
          default:
            throw Error("Действие недоступно.");
        }
        break;
      }
      case "checkin":
        assert(code === "QUIZ", "Для отметки на квизе введи QUIZ.");
        assert(upcoming(0).status === "registered", "Нужна действующая запись на квиз.");
        upcoming(0).status = "attended";
        break;
      case "reward":
        assert(code === "BONUS", "Попробуй код BONUS.");
        assert(!redeemed.has(code), "Код уже использован.");
        redeemed.add(code);
        currencyHistory.unshift({ amount: 10, reason: "Наградной код", created_at: now.toISOString() });
        break;
      case "friends":
        return { items: people.filter((x) => known.has(x.id)).map(card) };
      case "lookup":
      case "tag": {
        const person =
          action === "tag"
            ? code === "MIRA"
              ? people[10]
              : null
            : norm(p.nickname) === norm(user.nickname)
              ? user
              : getPerson(p.nickname);
        assert(person, "Нет такой визитки. Загляни в рейтинг.");
        return { person: card(person) };
      }
      case "connect":
        assert(people.some((x) => x.id === p.profileId));
        known.add(p.profileId);
        break;
      case "hide":
        known.delete(p.profileId);
        break;
      case "tags":
        return { items: tags };
      case "claim":
        assert(code === "NFC42" && !tags.some((x) => x.id === code), "Проверь код и привязанные метки.");
        tags.push({ id: code, is_active: true, label: "Новая метка", scan_count: 0 });
        break;
      case "unclaim":
        assert(tags.some((x) => x.id === p.tagId));
        tags.splice(
          tags.findIndex((x) => x.id === p.tagId),
          1,
        );
        break;
      case "transfer": {
        const person = people.find((x) => x.id === p.profileId);
        assert(person && p.key && Number.isSafeInteger(p.amount) && p.amount >= 10);
        if (payments.has(p.key)) break;
        assert(sum(currencyHistory) >= p.amount, "Не хватает Балюты.");
        payments.add(p.key);
        currencyHistory.unshift({
          amount: -p.amount,
          reason: "Перевод · " + person.nickname,
          created_at: new Date().toISOString(),
        });
        break;
      }
      default:
        throw Error("Действие недоступно в демо.");
    }
    return { message: "Сохранено в демо" };
  }
  return async (action = "home", p = {}) => structuredClone(handle(action, p));
};

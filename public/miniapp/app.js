"use strict";
const tg = window.Telegram?.WebApp;
const $ = (s) => document.querySelector(s);
const el = $("main"),
  modal = $("dialog");
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
const paths = {
  home: "M3 10 12 3 21 10V20H15V14H9V20H3Z",
  date: "M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H9M13 14H14M8 17H9",
  rank: "M4 20V12H9V20M9 20V5H15V20M15 20V9H20V20M2 20H22",
  user: "M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21V19Q4 14 12 14T20 19V21",
  scan: "M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16M3 12H21",
  next: "M9 5 16 12 9 19",
  back: "M20 12H4M11 5 4 12 11 19",
  arrow: "M4 12H20M13 5 20 12 13 19",
  out: "M5 19 19 5M6 5H19V18",
  sun: "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5 6 6M18 18 19 19M5 19 6 18M18 6 19 5",
  moon: "M21 13A9 9 0 0 1 11 3A9 9 0 1 0 21 13",
  ticket: "M3 5H21V10A2 2 0 0 0 21 14V19H3V14A2 2 0 0 0 3 10ZM15 6V9M15 12V13M15 16V18",
  book: "M3 4Q8 3 12 6Q16 3 21 4V20Q16 19 12 21Q8 19 3 20ZM12 6V21",
  gift: "M3 9H21V13H3ZM5 13V21H19V13M12 9V21M12 9C-1 9 9 -4 12 9C25 9 15 -4 12 9",
  people:
    "M13 8A3.5 3.5 0 1 1 6 8A3.5 3.5 0 1 1 13 8M3 20V19Q3 14 9 14T15 19V20M17 5Q22 8 17 11M18 15Q22 16 21 20",
  wallet: "M20 8V6H3V20H20V16H14V11H21V16M3 6L17 2V6",
  reload: "M20 7A9 9 0 1 0 20 17M20 3V8H15",
  edit: "M4 16 16 4 20 8 8 20 3 21ZM13 7 17 11",
};
const sprites = {
  home: "M7 1h2v2h2v2h2v2h2v3h-2v5H9v-5H7v5H3v-5H1V7h2V5h2V3h2z",
  user: "M6 1h4v1h1v5h-1v1H6V7H5V2h1zM4 9h8v1h2v2h1v3H1v-3h1v-2h2z",
  rank: "M4 1h8v2h3v5h-2v1h-2v1H9v3h3v2H4v-2h3v-3H5V9H3V8H1V3h3zM2 4v3h2V4zM12 4v3h2V4z",
  scan: "M0 0h6v2H2v4H0zM10 0h6v6h-2V2h-4zM0 10h2v4h4v2H0zM14 10h2v6h-6v-2h4zM3 7h10v2H3z",
  date: "M3 1h2v2h6V1h2v2h2v12H1V3h2zM3 6v7h10V6zM5 8h2v3H5zM9 8h2v3H9z",
  next: "M5 1h2v2h2v2h2v2h2v2h-2v2H9v2H7v2H5v-3h2v-2h2V6H7V4H5z",
  arrow: "M8 1h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H8v-3h2v-2h2V9H0V7h12V6h-2V4H8z",
  out: "M4 1h11v11h-2V5h-2v2H9v2H7v2H5v2H3v2H1v-3h2v-2h2V8h2V6h2V4h2V3H4z",
  sun: "M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM5 4h6v1h1v6h-1v1H5v-1H4V5h1zM2 2h2v2H2zM12 12h2v2h-2zM12 2h2v2h-2zM2 12h2v2H2z",
};
const icon = (k) =>
  sprites[k]
    ? `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges"><path fill-rule="evenodd" d="${sprites[k]}"/></svg>`
    : `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const art = {
  bolt: [
    "M8 0H14V2H13V4H12V6H15V8H13V10H11V12H9V14H7V16H5V13H6V10H2V8H4V6H5V4H6V2H8Z",
    "M8 2H10V4H8ZM6 5H8V7H6Z",
  ],
  coin: [
    "M5 1H11V2H13V4H15V12H13V14H11V15H5V14H3V12H1V4H3V2H5Z",
    "M5 4H11V5H12V11H10V7H9V10H7V7H6V11H4V5H5Z",
  ],
  quiz: ["M4 1H12V2H14V4H15V9H13V11H11V13H5V11H3V9H1V4H2V2H4ZM6 14H10V16H6Z", "M5 4H11V8H9V10H7V7H9V6H5Z"],
  quest: [
    "M5 1H11V2H13V4H14V10H12V12H10V14H9V16H7V14H6V12H4V10H2V4H3V2H5Z",
    "M6 4H10V5H11V8H10V9H6V8H5V5H6Z",
  ],
  game: [
    "M3 3H13V5H15V8H16V14H12V12H10V10H6V12H4V14H0V8H1V5H3Z",
    "M4 5H6V7H8V8H6V10H4V8H2V7H4ZM11 6H13V8H11Z",
  ],
  star: [
    "M7 0H9V3H11V5H16V8H14V10H12V13H13V16H10V14H6V16H3V13H4V10H2V8H0V5H5V3H7Z",
    "M7 5H9V7H7ZM5 7H7V9H5Z",
  ],
  music: ["M6 3H10V2H15V12H14V14H10V13H9V10H10V9H13V5H9V6H8V14H7V15H2V14H1V11H2V10H6Z", "M2 11H5V12H2Z"],
};
function pixel(name) {
  const [d, shine] = art[name];
  return `<svg class="pixel" viewBox="-1 -1 18 19" aria-hidden="true" shape-rendering="crispEdges"><path fill="var(--shade,#0035a5)" transform="translate(0 1)" d="${d}"/><path fill="currentColor" d="${d}"/><path fill="var(--cut,#005bef)" d="${shine}"/></svg>`;
}
const button = (text, action, cl = "primary", symbol = "") =>
  `<button type="button" class="${cl}" data-do="${esc(action)}">${symbol ? icon(symbol) : ""}${esc(text)}</button>`;
const link = (text, url, cl = "primary") =>
  /^https:\/\//.test(url)
    ? `<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ${icon("out")}</a>`
    : "";
const heading = (text, target = "", label = "Все") =>
  `<div class="block between"><h2>${esc(text)}</h2>${target ? button(label, target, "link", "arrow") : ""}</div>`;
const panel = (s) => `<div class="panel">${s}</div>`;
const list = (s, empty = "Пока ничего нет") =>
  s ? `<div class="list">${s}</div>` : panel(`<p>${esc(empty)}</p>`);
const title = (t) => `<h1>${esc(t)}</h1>`;
const row = (text, sub, target, symbol = "user", cl = "") =>
  `<button class="item" data-do="${esc(target)}"><span class="badge ${cl}">${art[symbol] ? pixel(symbol) : icon(symbol)}</span><span><b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${icon("next")}</button>`;
const input = (name, label, value = "", attrs = "required maxlength=80") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const form = (action, body, cta) =>
  `<form data-action="${esc(action)}">${body}<button class="primary">${esc(cta)}</button></form>`;
const statuses = {
  registered: "Место подтверждено",
  waitlist: "В листе ожидания",
  attended: "Посещение отмечено",
  no_show: "Пропуск",
  unknown: "Статус недоступен",
};
const formatDate = (s, withTime = true) =>
  s
    ? new Date(s).toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        timeZone: "Europe/Moscow",
      }) + (withTime ? " мск" : "")
    : "Дата уточняется";
const dataRoute = new URLSearchParams(location.search).get("screen") || "home";
let page = "",
  stack = [],
  data,
  theme = "dark",
  busy = false,
  timer,
  ranking = [],
  selectedPerson,
  payment,
  focusTeam,
  refreshNeeded = false;
const offline = location.protocol === "file:" && typeof window.createDemo === "function";
let demo = offline || dataRoute === "demo";
let persona = "active",
  preview;
const demoButton = () => button("Демо-профиль", "tryDemo", "secondary", "people");
async function request(action = "home", payload = {}) {
  if (demo) {
    if (!preview) {
      if (!window.createDemo) await import("/miniapp/demo.js");
      preview = window.createDemo(persona);
    }
    return preview(action, payload);
  }
  if (!tg?.initData) throw Error("Открой Мегабаттл из меню бота в Telegram.");
  const res = await fetch("/api/miniapp/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, action, initData: tg.initData }),
    signal: AbortSignal.timeout(16000),
  });
  const result = await res.json();
  if (!res.ok || !result.ok) throw Error(result.error || "Не удалось выполнить действие.");
  return result;
}
function toast(text) {
  const aside = $("aside");
  aside.textContent = text;
  aside.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (aside.hidden = true), 4200);
}
function confirmAction(text) {
  $("#question").textContent = text;
  modal.returnValue = "";
  modal.showModal();
  return new Promise((resolve) => {
    modal.onsubmit = (event) => {
      event.preventDefault();
      modal.close();
      resolve(event.submitter?.value === "yes");
    };
    modal.oncancel = () => resolve(false);
  });
}
function chrome() {
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark";
  const logo = `<button data-do="home" class="brand" aria-label="ITMO Megabattle"><span>ITMO</span><span>MEGA</span><span>BATTLE</span></button>`;
  $("header").innerHTML =
    `<div class="row">${stack.length ? `<button class="round" data-do="back" aria-label="Назад">${icon("back")}</button>` : ""}${logo}</div>
    <div class="row">${demo ? '<button class="demo" data-do="sandbox">Демо</button>' : ""}<button class="round" data-do="theme" aria-label="Сменить тему">${icon(dark ? "sun" : "moon")}</button><button class="avatar" data-do="profile" aria-label="Мой профиль">${esc((data.user.nickname || "М")[0].toUpperCase())}</button></div>`;
  const tab = ["mine", "past"].includes(page) || page.startsWith("event:") ? "events" : stack[0] || page;
  $("nav").innerHTML = [
    ["home", "Главная", "home"],
    ["events", "Афиша", "date"],
    ["codes", "", "scan"],
    ["rank", "Рейтинг", "rank"],
    ["profile", "Профиль", "user"],
  ]
    .map(
      ([key, text, symbol]) =>
        `<button aria-label="${text || "Сканировать или ввести код"}" class="${key === "codes" ? "scan" : key === tab ? "selected" : ""}" data-do="${key}">${icon(symbol)}${text}</button>`,
    )
    .join("");
  if (tg?.isVersionAtLeast?.("6.1")) {
    stack.length ? tg.BackButton.show() : tg.BackButton.hide();
    if (tg.isVersionAtLeast("6.9")) tg.setHeaderColor(dark ? "#030407" : "#edf0f5");
  }
}
function status(e) {
  if (e.status && e.status !== "unknown") return statuses[e.status] || "Участник";
  if (e.past) return "Завершено";
  if (e.link) return "ITMO Events";
  if (e.status === "unknown" && e.registration_mode === "internal_individual") return "Обнови статус";
  if (e.registration_status === "soon") return "Скоро";
  if (e.registration_status === "open" && e.registration_mode !== "external_itmo_events")
    return e.registration_mode === "internal_team" ? "Командная запись" : "Запись открыта";
  return "Запись закрыта";
}
function mark(e) {
  const n = (e.name || "").toLowerCase();
  if (/квиз|quiz/.test(n)) return "quiz";
  if (/квест|quest/.test(n)) return "quest";
  if (/гейм|game/.test(n)) return "game";
  if (/гала|gala/.test(n)) return "music";
  return "star";
}
const eventRow = (e) =>
  row(e.name, formatDate(e.starts_at, false) + " · " + status(e), "event:" + e.id, mark(e));
const upcoming = () => data.events.filter((e) => !e.past);
const mine = (e) => Boolean(e.status && e.status !== "unknown");
function tiles() {
  const l = data.level;
  const amount = data.currencies?.find((c) => c.code === "credits")?.amount ?? 0;
  return `<div class="grid"><button class="tile" data-do="progress"><div class="between">Уровень ${icon("out")}</div><div class="middle">${pixel("bolt")}<b>${esc(l?.level ?? "–")}</b></div><div><small>${l ? esc(l.xp) + " XP" + (l.nextMinXp ? " из " + esc(l.nextMinXp) : "") : "Нет данных"}</small><div class="meter"><i style="width:${Math.max(0, Math.min(100, Number(l?.percent) || 0))}%"></i></div></div></button>
    <button class="tile black" data-do="wallet"><div class="between">Балюта ${icon("out")}</div><div class="middle">${pixel("coin")}<b>${data.currencies ? esc(amount) : "–"}</b></div><small>История и перевод</small></button></div>`;
}
function home() {
  const next = upcoming().find((e) => ["registered", "waitlist"].includes(e.status));
  const top = next
    ? [
        status(next),
        esc(next.name),
        formatDate(next.starts_at) + " · " + (next.location || "Место уточняется"),
        "Открыть событие",
        "event:" + next.id,
      ]
    : ["Гид новичка", "Как войти<br>в актив?", "", "С чего начать", "guide"];
  return (
    `<button class="hero ${next ? "has-event" : ""}" data-do="${esc(top[4])}"><span class="runner" aria-hidden="true"></span><span class="tag">${icon(next ? "ticket" : "book")}${esc(top[0])}</span><div><strong>${top[1]}</strong>${top[2] ? '<span class="when">' + esc(top[2]) + "</span>" : ""}<span class="cta">${esc(top[3])} ${icon("arrow")}</span></div></button>` +
    (!data.user.onboarding_completed ? button("Заполнить профиль", "edit", "primary", "user") : "") +
    tiles() +
    heading("Ближайшее", "events", "Все") +
    list(
      upcoming().slice(0, 3).map(eventRow).join(""),
      "Пока ждём анонсы. Познакомься с активом своего мегафакультета.",
    ) +
    heading("Мегабаттл") +
    list(
      row("Мои записи", "Команды и участие", "mine", "ticket") +
        row("Гид по проекту", "Два раунда и пять событий", "guide", "book") +
        row("Люди", "Мой актив и знакомства", "friends", "people") +
        row("Ещё в ИТМО", "Выезды и другие проекты", "community", "date"),
    ) +
    (demo ? button("Настройки демо", "sandbox", "white") : demoButton())
  );
}
function calendar(tab, teams = []) {
  let items =
    tab === "mine"
      ? data.events.filter((e) => mine(e) || teams.includes(e.id))
      : tab === "past"
        ? data.events.filter((e) => e.past).reverse()
        : upcoming();
  return (
    title("Афиша") +
    `<div class="tabs">${[
      ["events", "Афиша"],
      ["mine", "Мои записи"],
      ["past", "Архив"],
    ]
      .map(([key, label]) => button(label, key, key === tab ? "selected" : ""))
      .join("")}</div>` +
    list(
      items
        .map((e) =>
          teams.includes(e.id) && !mine(e)
            ? row(e.name, "Собираем состав", "event:" + e.id, mark(e))
            : eventRow(e),
        )
        .join(""),
      tab === "mine"
        ? data.events.some((e) => e.status === "unknown")
          ? "Не удалось проверить записи. Обнови данные."
          : "Нет подтверждённых записей. Открой афишу, чтобы выбрать событие."
        : "Событий пока нет.",
    ) +
    (tab === "mine"
      ? panel(
          button("Обновить записи", "refresh", "secondary", "reload") +
            "<p>Внешние билеты хранятся в ITMO Events. Переход по ссылке не подтверждает участие.</p>" +
            button("Вступить по коду", "join", "secondary", "people"),
        )
      : "")
  );
}
function edit() {
  const p = data.user;
  return (
    title("Твои данные") +
    panel(
      `<p>${demo ? "Для теста используй вымышленные данные." : "На сайте могут быть видны ФИО, ник, Telegram и мегафакультет. ИСУ не отображается в визитке."}</p>` +
        form(
          "profile",
          input(
            "full_name",
            "Фамилия, имя и отчество",
            p.full_name,
            'required maxlength="120" autocomplete="name"',
          ) +
            input("nickname", "Ник в Мегабаттле", p.nickname, "required minlength=2 maxlength=40") +
            `<label>О себе · видно в визитке<textarea name="bio" maxlength="600" rows="3" placeholder="Что тебе интересно в активе?">${esc(p.bio)}</textarea></label>` +
            input(
              "isu_number",
              "ИСУ, если есть",
              p.isu_number,
              'inputmode="numeric" pattern="[0-9]{4,12}" maxlength="12" ' + (p.verified ? "readonly" : ""),
            ) +
            `<label>Мегафакультет<select name="faculty"><option value="">Гость или пока не знаю</option>${data.faculties.map((f) => `<option ${f.name === p.faculty ? "selected" : ""}>${esc(f.name)}</option>`).join("")}</select></label><small>Выпускникам и гостям доступны афиша и внешняя регистрация. Для записи внутри бота выбери свой мегафакультет.</small>`,
          "Сохранить",
        ) +
        (demo
          ? ""
          : link("Найти факультет по программе", "https://megabattle.site/#/faculties", "secondary")),
    )
  );
}
function guide(extra = []) {
  return (
    title("Как попасть в актив?") +
    panel(`<h3>1. Выбери, что интересно</h3><p>Осенью играем первый раунд, весной — второй. Можно прийти на одно событие, собрать команду или помочь подготовить выступление.</p>
    <h3>2. Найди своих</h3><p>Напиши ответственному, даже если ты впервые здесь. Расскажи, что хочется попробовать.</p>${button("Контакты активов", "faculties", "secondary", "people")}
    <h3>3. Приходи на событие</h3><p>Проверь место и условия в афише. Для внешней регистрации сохрани билет ITMO Events. На площадке используй код, который даст организатор.</p>${button("Посмотреть афишу", "events")}`) +
    heading("Форматы") +
    panel(
      [
        ["Квиз", "Отвечай на вопросы вместе с командой."],
        ["Квест", "Проходи станции и решай задачи."],
        ["Гейм", "Игры и турниры."],
        ["Спешл ивент", "Специальное событие раунда. Формат смотри в афише."],
        ["Гала-концерт", "Выступления мегафакультетов на сцене."],
        ...extra.map((x) => [x.title, x.body]),
      ]
        .map(([t, s]) => `<details><summary>${esc(t)}</summary><p>${esc(s)}</p></details>`)
        .join(""),
    ) +
    (demo ? "" : link("Канал Мегабаттла", "https://t.me/itmomegabattle", "white"))
  );
}
function faculties() {
  const own = data.user.faculty;
  return (
    title("Активы") +
    [...data.faculties]
      .sort((a, b) => Number(b.name === own) - Number(a.name === own))
      .map((f) =>
        panel(
          `<h2>${esc(f.name)}</h2><p>${esc(f.short)}</p>` +
            (demo
              ? "<small>Контакты доступны в основном профиле.</small>"
              : link("Написать ответственному", f.responsibleContact) +
                link("Канал актива", f.telegram, "secondary")),
        ),
      )
      .join("")
  );
}

function teamPanel(e, t) {
  const open = !e.past && e.registration_status === "open";
  if (!t) {
    return (
      heading("Команда") +
      panel(
        `<p>Состав · ${esc(e.min_team_size ?? "—")}–${esc(e.max_team_size ?? "—")} чел.</p>` +
          (open && data.user.onboarding_completed
            ? form(
                "create",
                input("name", "Название команды", "", "required minlength=2 maxlength=80"),
                "Создать команду",
              ) +
              button("Есть код приглашения", "join", "secondary") +
              button("Ищу команду", "find", "secondary", "people")
            : open
              ? button("Заполнить профиль", "edit")
              : ""),
      )
    );
  }
  const forming = t.status === "forming";
  const controls = t.captain && forming && open;
  const members = t.members
    .map(
      (m) =>
        `<div class="item"><span>${esc(m.name)}${m.captain ? " · капитан" : ""}</span>${controls && !m.captain ? button("Действия", "member:" + m.id, "link") : ""}</div>`,
    )
    .join("");
  return (
    heading("Моя команда") +
    panel(
      `<h2>${esc(t.name)}</h2><p>${forming ? "Собираем состав" : "Заявка подтверждена"} · ${t.members.length} из ${esc(e.max_team_size || "—")}</p>` +
        members +
        (controls
          ? `<h3>Код · ${esc(t.code)}</h3><p>До завершения регистрации нужно минимум ${esc(e.min_team_size)} чел.</p>` +
            button("Поделиться приглашением", "share", "secondary", "out") +
            button("Подтвердить состав", "manage:complete") +
            `<details><summary>Настроить команду</summary>${form("rename", input("name", "Название", t.name, "required minlength=2 maxlength=80"), "Переименовать")}${button("Сменить код", "manage:rotate_code", "secondary")}</details>`
          : "") +
        (t.captain && open ? button("Отменить команду", "manage:cancel", "danger") : ""),
    )
  );
}
async function eventView(e) {
  if (!e) return panel("Событие больше недоступно.");
  let options = "";
  if (e.link)
    options =
      link("Перейти в ITMO Events", e.link) + "<p>Заверши регистрацию и получи билет в ITMO Events.</p>";
  else if (!e.past && e.registration_mode === "internal_individual") {
    if (["registered", "waitlist"].includes(e.status))
      options = button("Отменить запись", "cancel", "danger");
    else if (!e.status && e.registration_status === "open")
      options = data.user.onboarding_completed
        ? button("Записаться", "register")
        : button("Заполнить профиль", "edit");
    else if (e.status === "unknown") options = button("Проверить ещё раз", "refresh");
  }
  if (e.status === "registered" && !e.past)
    options = button("Отметиться", "checkin", "primary", "scan") + options;
  let team = "";
  if (e.registration_mode === "internal_team") {
    focusTeam = (await request("team", { eventId: e.id })).team;
    team = teamPanel(e, focusTeam);
  }
  return (
    title(e.name) +
    panel(
      pixel(mark(e)) +
        `<div class="between"><span class="tag">${esc(status(e))}</span></div><h3>${esc(formatDate(e.starts_at))}</h3><p>${esc(e.location || "Место уточняется")}</p><p>${esc(e.description)}</p>` +
        options,
    ) +
    team
  );
}
function portrait(p) {
  const key = Array.from(String(p.nickname || "М")).reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 3);
  const hats = [
    "M3 5V3H5V2H11V3H13V5H15V6H3Z",
    "M2 7V4H3V3H5V2H8V3H10V2H12V4H14V7H12V5H9V6H5V7Z",
    "M2 6V2H4V3H5V4H11V3H12V2H14V6Z",
  ];
  return `<svg class="portrait" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="${key % 2 ? "#005fff" : "#19386f"}" d="M0 0H16V16H0Z"/><path fill="#030716" d="M2 16V14H4V13H6V12H4V10H3V5H4V4H12V5H13V10H12V12H10V13H12V14H14V16Z"/>
  <path fill="white" d="M4 5H12V10H11V11H5V10H4ZM6 13H10V14H9V15H7V14H6Z"/>
  <path fill="#03112e" d="${key % 3 === 0 ? "M3 7H13V8H12V9H9V8H7V9H4V8H3Z" : "M5 7H6V9H5ZM10 7H11V9H10ZM7 9H9V10H7Z"}"/>
  <path fill="${key % 2 ? "#90cdff" : "#2685ff"}" d="${hats[key % 3]}"/><path fill="white" d="M6 3H8V4H6Z"/></svg>`;
}
function identity(p, privateView = false) {
  return (
    `<div class="identity">${portrait(p)}<div><h2>${esc(p.nickname)}</h2><p>${esc(p.faculty || "Гость")}${privateView && data.season?.title ? " · " + esc(data.season.title) : ""}</p></div></div>` +
    (p.bio ? `<p class="bio">${esc(p.bio)}</p>` : "")
  );
}
function stats() {
  const metrics = [
    ["rank", data.rank, "В рейтинге"],
    ["mine", data.stats?.checkins, "Посещения"],
    ["friends", data.stats?.friends, "Знакомства"],
  ];
  return `<div class="metrics">${metrics.map(([route, value, label]) => `<button data-do="${route}"><b>${esc(value ?? "—")}</b><small>${label}</small></button>`).join("")}</div>`;
}
function sandbox() {
  return (
    title("Демо-режим") +
    panel(
      "<h3>Три профиля</h3><p>Участники и события вымышлены. При смене профиля или закрытии приложения тестовые изменения сбросятся.</p>",
    ) +
    list(
      [
        ["active", "Капитан", "Команда, награды и лист ожидания"],
        ["new", "Новичок", "Первая запись с пустым профилем"],
        ["guest", "Гость", "Без ИСУ и мегафакультета"],
      ]
        .map(([key, title, desc]) =>
          row(title + (key === persona ? " · сейчас" : ""), desc, "persona:" + key, "user"),
        )
        .join(""),
    ) +
    heading("Проверить коды") +
    list(
      [
        ["QUIZ", "Посещение квиза", "checkin"],
        ["BONUS", "Награда · 10 Балюты", "reward"],
        ["COMET", "Вступить без своей команды", "join"],
        ["MIRA", "Визитка Майи", "tag"],
        ["NFC42", "Привязать NFC", "claim"],
      ]
        .map(([code, desc, target]) => row(code, desc, target + ":" + code, "scan"))
        .join(""),
    ) +
    button("Сбросить демо", "persona:" + persona, "white", "reload") +
    (offline || !tg?.initData ? "" : button("Выйти из демо", "exitDemo", "primary"))
  );
}
function profile() {
  const p = data.user;
  return (
    title("Профиль") +
    panel(
      identity(p, true) +
        `<div class="personal"><b>${esc(p.full_name || "Заполни ФИО")}</b><small>${p.verified ? "ITMO.ID привязан" : "Вход через Telegram"} · ${p.isu_number ? "ИСУ •••" + esc(String(p.isu_number).slice(-2)) : "Нет ИСУ"}</small></div>` +
        `<div class="profile-actions">${button("Изменить", "edit", "secondary", "edit")}${button("Визитка", "mycard", "secondary", "user")}</div>`,
    ) +
    stats() +
    (demo ? button("Сменить демо-профиль", "sandbox", "secondary", "people") : "") +
    list(
      row(
        "Мои записи",
        upcoming().some((e) => e.status === "unknown")
          ? "Статус записей недоступен"
          : "Подтверждено · " +
              upcoming().filter((e) => e.status === "registered").length +
              "   /   В ожидании · " +
              upcoming().filter((e) => e.status === "waitlist").length,
        "mine",
        "ticket",
      ) +
        row("Достижения", "Награды и прогресс уровня", "progress", "star") +
        row("Знакомства", "Люди и контакты", "friends", "people") +
        row("NFC-метки", "Визитки участников", "tags", "scan") +
        row("Мой актив", "Контакты мегафакультетов", "faculties", "book"),
    ) +
    tiles() +
    button("Гид для новичка", "guide", "white") +
    button("Обновить данные", "refresh", "white", "reload") +
    (demo ? (offline || !tg?.initData ? "" : button("Выйти из демо", "exitDemo", "white")) : demoButton())
  );
}
function wallet() {
  const history = [
    ...(data.scoreHistory || []).map((x) => ({ ...x, unit: "XP" })),
    ...(data.currencyHistory || []).map((x) => ({ ...x, unit: "Балюта" })),
  ].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return (
    title("Балюта") +
    tiles() +
    panel(
      form(
        "payment",
        input("nickname", "Ник получателя", "", demo ? 'required placeholder="Например, Саша"' : "required") +
          input("amount", "Сумма от 10", "", "required type=number min=10 step=1"),
        "Проверить перевод",
      ),
    ) +
    button("Ввести код награды", "reward", "white", "gift") +
    heading("Операции") +
    list(
      history
        .map(
          (x) =>
            `<div class="item"><span>${esc(x.reason)}<small>${esc(formatDate(x.created_at, false))}</small></span><b>${Number(x.amount) > 0 ? "+" : ""}${esc(x.amount)} ${x.unit}</b></div>`,
        )
        .join(""),
      "Начислений пока нет",
    )
  );
}
function progress() {
  return (
    title("Мой прогресс") +
    tiles() +
    panel(
      `<h3>${esc(data.level?.title || "Уровень пока недоступен")}</h3><p>${data.level?.nextLevel ? esc(data.level.xpToNext) + " XP до следующего уровня" : ""}</p><p>Посещений · ${esc(data.stats?.checkins ?? "—")}</p>`,
    ) +
    heading("Достижения") +
    list(
      (data.achievements || [])
        .map(
          (a) =>
            `<div class="item">${pixel("star")}<span><b>${esc(a.name)} × ${esc(a.amount)}</b><small>${esc(a.description)}</small></span></div>`,
        )
        .join(""),
      "Здесь появятся твои награды.",
    )
  );
}
const codeTitles = {
  checkin: "Отметка на событии",
  reward: "Код награды",
  join: "Вступить в команду",
  claim: "Привязать NFC",
  tag: "Открыть визитку",
};
function codeView(kind, value) {
  const sample = { checkin: "QUIZ", reward: "BONUS", join: "COMET", tag: "MIRA", claim: "NFC42" }[kind];
  return (
    title(codeTitles[kind]) +
    panel(
      (kind === "checkin"
        ? "<p>Используй код от мегаоргов на площадке. Билет ITMO Events проверяют отдельно.</p>"
        : kind === "join"
          ? "<p>Попроси код у капитана. Если команда ещё не собрана, предложи друзьям участвовать вместе.</p>"
          : "") +
        form(
          kind,
          (demo ? `<p>Демо-код · ${sample}</p>` : "") +
            input(
              "code",
              kind === "claim" || kind === "tag" ? "Код или ссылка с метки" : "Код",
              value,
              'required minlength="3" maxlength="250" autocapitalize="off"',
            ),
          kind === "join" ? "Вступить" : "Применить",
        ) +
        (!demo && tg?.isVersionAtLeast?.("6.4")
          ? button("Сканировать QR", "scan", "secondary", "scan")
          : "") +
        (kind === "join" ? button("Ищу команду", "find", "secondary", "people") : ""),
    )
  );
}
function telegramLink(p) {
  const username = String(p.telegram_username || "").replace(/^@/, "");
  return !demo && /^[\w]{4,32}$/.test(username)
    ? link("Написать в Telegram", "https://t.me/" + username, "secondary")
    : "";
}
async function content(screen) {
  const [name, param] = screen.split(":");
  if (Object.hasOwn(codeTitles, name)) return codeView(name, param);
  switch (name) {
    case "home":
      return home();
    case "sandbox":
      return demo ? sandbox() : home();
    case "profile":
      return profile();
    case "mycard":
      return (
        title("Моя визитка") +
        panel(identity(data.user) + telegramLink(data.user)) +
        panel(
          "<p>Так визитку видят в боте. ИСУ, баланс и записи здесь скрыты. На сайте дополнительно могут быть видны ФИО и другие поля профиля.</p>",
        ) +
        button("Изменить профиль", "edit")
      );
    case "edit":
      return edit();
    case "progress":
      return progress();
    case "wallet":
      return wallet();
    case "guide":
      return guide((await request("info").catch(() => ({ items: [] }))).items);
    case "faculties":
      return faculties();
    case "events":
    case "past":
      return calendar(name);
    case "mine": {
      const teamIds = await Promise.all(
        upcoming()
          .filter((e) => e.registration_mode === "internal_team" && !mine(e))
          .map(async (e) => ((await request("team", { eventId: e.id })).team ? e.id : null)),
      );
      return calendar(name, teamIds);
    }
    case "event":
      return eventView(data.events.find((e) => e.id === param));
    case "find":
      return (
        title("Ищу команду") +
        panel(
          "<p>Отправь приглашение в свой чат или попроси ответственного познакомить тебя с командой. Полученный код введи в разделе «Вступить».</p>" +
            button("Поделиться запросом", "shareSearch") +
            button("Контакты активов", "faculties", "secondary"),
        )
      );
    case "codes":
      return (
        title("Коды и QR") +
        list(
          row("Отметиться", "Код с площадки", "checkin", "scan") +
            row("Вступить в команду", "Приглашение капитана", "join", "people") +
            row("Получить награду", "Промокод", "reward", "gift") +
            row("Открыть визитку", "Код NFC-метки", "tag", "user"),
        )
      );
    case "rank": {
      const { items } = await request("leaderboard");
      ranking = items;
      return (
        title("Рейтинг") +
        panel(
          `<h3>${esc(data.season?.title || "Рейтинг участников")}</h3><p>До 100 участников по опыту за сезон</p>`,
        ) +
        list(
          items
            .map(
              (x, index) =>
                `<button class="item ${x.nickname === data.user.nickname ? "me" : ""}" data-do="${x.nickname === data.user.nickname ? "mycard" : "rankUser:" + index}"><div class="badge">${esc(x.place)}</div><span>${esc(x.nickname)}${x.nickname === data.user.nickname ? " · ты" : ""}<small>${esc(x.faculty)}</small></span><b>${esc(x.xp)} XP</b></button>`,
            )
            .join(""),
          "В этом сезоне пока нет результатов.",
        )
      );
    }
    case "community": {
      const { items } = await request("community");
      return (
        title("Ещё в ИТМО") +
        (items
          .map((x) =>
            panel(
              `<span class="tag">${x.group === "outings" ? "Выезд" : "Проект"}</span><h3>${esc(x.name)}</h3><p>${esc(x.when ? formatDate(x.when) : x.label)} · ${esc(x.location)}</p><p>${esc(x.description)}</p>` +
                link("Подробнее", x.link),
            ),
          )
          .join("") || panel("Новых анонсов пока нет."))
      );
    }
    case "tags": {
      const { items } = await request("tags");
      return (
        title("Мои NFC-метки") +
        list(
          items
            .map((x) =>
              row(
                x.label || "Метка",
                x.is_active ? "Просмотры · " + x.scan_count : "Отключена",
                "unclaim:" + x.id,
                "scan",
              ),
            )
            .join(""),
          "У тебя нет привязанных меток.",
        ) +
        button("Привязать свою метку", "claim") +
        button("Открыть чужую визитку", "tag", "white")
      );
    }
    case "graph": {
      const { items } = await request("friends");
      const offset = Number(param || 0) * 6;
      const batch = items.slice(offset, offset + 6);
      if (!batch.length)
        return title("Мой граф") + panel("Пока нет знакомств.") + button("Найти участника", "friends");
      const positions = batch.map((p, i) => {
        const angle = (2 * Math.PI * i) / batch.length - Math.PI / 2;
        return { p, x: 50 + 34 * Math.cos(angle), y: 50 + 34 * Math.sin(angle) };
      });
      const lines = positions.map(({ x, y }) => `<path d="M50 50H${x}V${y}"/>`).join("");
      const nodes = positions
        .map(
          ({ p, x, y }) =>
            `<button data-do="person:${esc(p.id)}" style="left:${x}%;top:${y}%"><b>${esc(p.nickname?.slice(0, 1))}</b><span>${esc(p.nickname)}</span></button>`,
        )
        .join("");
      return (
        title("Мой граф") +
        panel(
          `<div class="graph"><svg viewBox="0 0 100 100" fill="none" stroke="#006aff" stroke-width="0.9" aria-hidden="true">${lines}</svg><strong>Я</strong>${nodes}</div><p>Нажми на участника, чтобы открыть визитку.</p>` +
            (items.length > 6
              ? button(
                  "Следующие контакты",
                  "graph:" + (offset + 6 >= items.length ? 0 : offset / 6 + 1),
                  "secondary",
                )
              : ""),
        )
      );
    }
    case "friends": {
      const { items } = await request("friends");
      return (
        title("Знакомства") +
        panel(form("lookup", input("nickname", "Ник участника"), "Найти участника")) +
        button("Открыть NFC-визитку", "tag", "white", "scan") +
        heading("Мои контакты", "graph", "Граф") +
        list(
          items.map((x) => row(x.nickname, x.faculty, "person:" + x.id, "user")).join(""),
          "Добавь знакомство по нику или метке.",
        )
      );
    }
    case "person": {
      const p = selectedPerson;
      if (!p) return panel("Открой визитку заново.");
      if (p.id === data.user.id) return content("mycard");
      if (p.friend === undefined) p.friend = (await request("friends")).items.some((f) => f.id === p.id);
      return (
        title("Визитка") +
        panel(
          identity(p) +
            telegramLink(p) +
            (!p.friend && !data.user.onboarding_completed
              ? button("Заполнить профиль", "edit")
              : button(p.friend ? "Скрыть связь" : "Добавить знакомство", p.friend ? "hide" : "connect")),
        )
      );
    }
    default:
      return home();
  }
}

async function render(next = page, mode = "push") {
  const html = await content(next);
  if (mode === "reset") stack = [];
  else if (mode === "back") stack.pop();
  else if (mode === "push" && page && page !== next) stack.push(page);
  page = next;
  chrome();
  el.innerHTML = html;
  window.scrollTo(0, 0);
}
const back = () => render(stack.at(-1) || "home", "back");
async function refresh() {
  data = await request();
  await render(page || (dataRoute === "demo" ? "profile" : dataRoute), "replace");
}
async function run(fn) {
  if (busy) return;
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  try {
    await fn();
  } catch (error) {
    const text =
      error.name === "TimeoutError" || error.name === "TypeError" || error.name === "SyntaxError"
        ? "Не удалось обновить данные. Проверь соединение и повтори."
        : error.message;
    if (page) toast(text);
    else
      el.innerHTML = panel(
        `<h2>Мегабаттл</h2><p>${esc(text)}</p>` + button("Повторить", "refresh") + (demo ? "" : demoButton()),
      );
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
  }
}
async function mutate(action, payload = {}, target = "back") {
  const result = await request(action, payload);
  if (tg?.isVersionAtLeast?.("6.1")) tg.HapticFeedback.notificationOccurred("success");
  toast(result.message || "Готово");
  try {
    data = await request();
    if (target === "back") await back();
    else await render(target, target === "home" ? "reset" : "replace");
  } catch {
    el.innerHTML = panel(
      "<h3>" +
        esc(result.message || "Готово") +
        "</h3><p>Обнови данные, чтобы увидеть изменения.</p>" +
        button("Обновить", "refresh"),
    );
  }
}
function share(text, link) {
  if (demo) return toast("В демо приглашения не отправляются.");
  const u = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text);
  if (tg?.openTelegramLink) tg.openTelegramLink(u);
  else window.open(u, "_blank", "noopener");
}
const eventId = () => page.split(":")[1];
async function act(action) {
  const [name, id] = action.split(":");
  if (name === "tryDemo" || (demo && (name === "persona" || (name === "exitDemo" && !offline)))) {
    if (name === "persona" && !(await confirmAction("Открыть профиль заново? Демо-изменения сбросятся.")))
      return;
    demo = name !== "exitDemo";
    persona = name === "persona" ? id : "active";
    preview = data = payment = focusTeam = selectedPerson = undefined;
    ranking = [];
    stack = [];
    page = "";
    refreshNeeded = false;
    $("header").innerHTML = $("nav").innerHTML = "";
    el.innerHTML = panel("Загрузка…");
    $("aside").hidden = true;
    data = await request();
    return render(demo ? "profile" : "home", "reset");
  }
  if (name === "rankUser") {
    const person = ranking[Number(id)];
    if (!person) throw Error("Обнови рейтинг.");
    selectedPerson = (await request("lookup", { nickname: person.id || person.nickname })).person;
    return render("person");
  }
  if (name === "back") return back();
  if (name === "refresh") return refresh();
  if (name === "graph" && page.startsWith("graph")) return render(action, "replace");
  if (name === "theme") {
    theme = theme === "dark" ? "light" : "dark";
    chrome();
    return;
  }
  if (name === "scan") {
    tg.showScanQrPopup({ text: "Наведи камеру на код" }, (value) => {
      $("input[name=code]").value = value;
      return true;
    });
    return;
  }
  if (name === "shareSearch") {
    const e = data.events.find((x) => "event:" + x.id === stack.at(-1));
    return share(
      "Ищу команду " + (e ? "на «" + e.name + "»" : "на Мегабаттл") + ". Кто со мной?",
      "https://megabattle.site/#/events",
    );
  }
  if (name === "share") {
    const b = /^[a-z0-9_]+$/i.test(data.bot) ? data.bot : "";
    return share(
      "Вступай в команду «" + focusTeam.name + "». Код " + focusTeam.code,
      b
        ? "https://t.me/" + b + "?start=team_" + encodeURIComponent(focusTeam.code)
        : "https://megabattle.site/#/events",
    );
  }
  if (name === "register" || name === "cancel") {
    const e = data.events.find((e) => e.id === eventId());
    if (
      await confirmAction((name === "register" ? "Записаться на «" : "Отменить запись на «") + e.name + "»?")
    )
      await mutate(name, { eventId: e.id }, page);
    return;
  }
  if (name === "manage") {
    const questions = {
      complete: "Подтвердить весь состав? Менять его после этого нельзя.",
      cancel: "Отменить команду и записи всех участников?",
      rotate_code: "Сменить код? Старый перестанет действовать.",
    };
    if (await confirmAction(questions[id])) await mutate(name, { teamId: focusTeam.id, operation: id }, page);
    return;
  }
  if (name === "member") {
    const m = focusTeam.members.find((x) => x.id === id);
    stack.push(page);
    page = "member";
    chrome();
    window.scrollTo(0, 0);
    el.innerHTML =
      title(m.name) +
      panel(
        button("Передать капитанство", "captain:" + id) +
          button("Исключить из состава", "remove:" + id, "danger"),
      );
    return;
  }
  if (name === "captain" || name === "remove") {
    const who = focusTeam.members.find((x) => x.id === id);
    if (
      await confirmAction(
        (name === "captain" ? "Передать капитанство участнику " : "Исключить участника ") + who.name + "?",
      )
    )
      await mutate("manage", {
        teamId: focusTeam.id,
        operation: name === "captain" ? "transfer_captain" : "remove_member",
        profileId: id,
      });
    return;
  }
  if (name === "person" && id) {
    const p = (await request("friends")).items.find((x) => x.id === id);
    if (!p) throw Error("Контакт больше недоступен.");
    selectedPerson = { ...(await request("lookup", { nickname: p.id }).then((x) => x.person)), friend: true };
    return render("person");
  }
  if (name === "connect" || name === "hide") {
    if (
      await confirmAction(
        name === "connect" ? "Добавить знакомство? Связь появится в публичном графе." : "Скрыть связь?",
      )
    )
      await mutate(name, { profileId: selectedPerson.id }, "friends");
    return;
  }
  if (name === "unclaim") {
    if (await confirmAction("Отвязать эту метку?")) await mutate(name, { tagId: id }, "tags");
    return;
  }
  if (["events", "mine", "past"].includes(action) && ["events", "mine", "past"].includes(page))
    return render(action, "replace");
  if (["home", "profile", "events", "rank", "codes"].includes(action)) return render(action, "reset");
  return render(action);
}
async function submit(kind, p) {
  if (kind === "profile") return mutate(kind, p, stack.length ? "back" : "home");
  if (kind === "create") return mutate(kind, { ...p, eventId: eventId() }, page);
  if (kind === "rename") return mutate("manage", { ...p, teamId: focusTeam.id, operation: "rename" }, page);
  if (kind === "claim" || kind === "tag")
    p.code = p.code.replace(/^https:\/\/[^/]+\/(?:#\/)?nfc\//, "").split(/[?#]/)[0];
  if (kind === "lookup" || kind === "tag") {
    selectedPerson = (await request(kind, p)).person;
    return render("person");
  }
  if (kind === "payment") {
    const { person } = await request("lookup", { nickname: p.nickname.replace(/^@/, "") });
    if (person.id === data.user.id) throw Error("Нельзя перевести Балюту себе.");
    const amount = Number(p.amount);
    if (!payment || payment.profileId !== person.id || payment.amount !== amount)
      payment = { profileId: person.id, amount, key: crypto.randomUUID() };
    if (await confirmAction("Перевести " + amount + " Балюты участнику " + person.nickname + "?")) {
      await mutate("transfer", payment, "wallet");
      payment = null;
    }
    return;
  }
  if (kind === "join" && !data.user.onboarding_completed) {
    page = "join:" + p.code;
    toast("Для вступления заполни профиль.");
    return render("edit");
  }
  if (kind === "join" && !(await confirmAction("Вступить в команду по этому приглашению?"))) return;
  if (kind === "claim" && !(await confirmAction("Привязать метку к своей визитке?"))) return;
  await mutate(kind, p, kind === "join" ? "mine" : kind === "claim" ? "tags" : "home");
}
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-do]");
  if (target) run(() => act(target.dataset.do));
});
document.addEventListener("submit", (event) => {
  const kind = event.target.dataset.action;
  if (!kind) return;
  event.preventDefault();
  run(() => submit(kind, Object.fromEntries(new FormData(event.target))));
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    refreshNeeded = true;
    return;
  }
  if (refreshNeeded && page && page !== "member" && !$("main form") && !modal.open) run(refresh);
  refreshNeeded = false;
});
tg?.ready();
tg?.expand();

tg?.BackButton?.onClick(() => {
  if (modal.open) modal.querySelector("[value=no]").click();
  else run(back);
});
run(refresh);

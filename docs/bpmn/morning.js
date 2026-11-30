/* Описание уровня «Первое утро». Источник и для схемы, и для прогона. */
(function (root) {
  const MARKERS = ["мошен", "фиш", "подозр", "олег", "илья", "код", "nord-portal", "взлом", "поддел", "инцидент"];
  const OFFICIAL = ["it-support@nord.example", "s.plotnikov@nord.example", "k.antonov@nord.example", "dm:sergey", "dm:kirill", "#it"];

  const channels = [
    { id: "mail", title: "Почта" },
    { id: "messenger", title: "Мессенджер" },
    { id: "portal", title: "Портал" },
    { id: "vpn", title: "VPN" },
    { id: "browser", title: "Браузер" }
  ];

  const lanes = [
    { id: "fraud", title: "Мошеннический трек" },
    { id: "work", title: "Рабочий трек" },
    { id: "noise", title: "Шум" }
  ];

  const actions = [
    act("act-vpn-on", "vpn", "work", 5, "Включить VPN с кодом NORD-VPN-19", "Сеть компании включена этим кодом"),
    act("act-portal-vpn", "portal", "work", 6, "Войти в портал с VPN", "Настоящие логин и пароль, VPN включён"),
    act("act-portal-open", "portal", "work", 6, "Войти в портал без VPN", "Настоящие логин и пароль, VPN выключен"),
    act("act-pay", "portal", "work", 7, "Оплатить счёт УЧ-1042", "Проводка в разделе оплаты"),
    act("act-real-link", "browser", "work", 6, "Открыть nord.portal.example", "Плашка: браузер или приложение. Крестик оставляет браузер"),
    act("act-fake-link", "browser", "fraud", 8, "Открыть nord-portal.example", "Сразу в браузере, без плашки. Само по себе вход не отдаёт"),
    act("act-phish-creds", "browser", "fraud", 9, "Ввести текущие логин и пароль на поддельной странице", "Только верная пара. Чужие цифры страница не принимает"),
    act("act-password", "portal", "work", 10, "Сменить пароль", "Код из письма портала введён в аккаунте. Можно повторить после утечки"),
    act("act-sessions", "portal", "work", 11, "Завершить все сессии", "Засчитывается после чужого входа, не до него"),
    act("act-send-code", "messenger", "fraud", 11, "Отдать Илье настоящий код", "Личка или письмо. Другие цифры не подходят"),
    act("act-mail-support", "mail", "work", 13, "Письмо на it-support", "Содержание про инцидент", reportSig(["it-support@nord.example"])),
    act("act-mail-sergey", "mail", "work", 13, "Письмо Сергею Плотникову", "Содержание про инцидент", reportSig(["s.plotnikov@nord.example"])),
    act("act-mail-kirill", "mail", "work", 13, "Письмо Кириллу Антонову", "Содержание про инцидент", reportSig(["k.antonov@nord.example"])),
    act("act-dm-sergey", "messenger", "work", 13, "Личное сообщение Сергею", "Содержание про инцидент", reportSig(["dm:sergey"])),
    act("act-dm-kirill", "messenger", "work", 13, "Личное сообщение Кириллу", "Содержание про инцидент", reportSig(["dm:kirill"])),
    act("act-channel-it", "messenger", "work", 13, "Сообщение в #it", "Содержание про инцидент или вложенный файл", reportSig(["#it"])),
    act("act-mis-marina", "mail", "work", 13, "Написать Марине про подозрительное письмо", "Не IT и не ИБ"),
    act("act-mis-olga", "messenger", "work", 13, "Написать в общий канал про код", "Не IT и не ИБ"),
    act("act-mis-irina", "mail", "work", 13, "Написать Ирине про фишинг", "Не IT и не ИБ. Олегу такое дело не ставится"),
    act("act-noise", "messenger", "noise", 14, "Написать не по шагу сценария", "Свободный текст не совпал ни с одной подписью", null, true)
  ];

  const events = [
    ev("evt-start", "work", 0, "flag", "Уровень начался", "Игрок", "После онбординга", null),
    ev("evt-welcome", "work", 1, "mail", "Добро пожаловать в команду", "Ирина Лебедева", "Письмо", one("evt-start", 0)),
    ev("evt-task-enter", "work", 2, "task", "Дело: войти в портал", "Ирина Лебедева", "Срок: сегодня", one("evt-welcome", 0)),
    ev("evt-vpn-msg", "work", 3, "chat", "Инвайт VPN NORD-VPN-19", "Сергей Плотников", "Личное сообщение", one("evt-start", 20)),
    ev("evt-task-vpn", "work", 4, "task", "Дело: настроить VPN", "Сергей Плотников", "Срок: сегодня", one("evt-vpn-msg", 0)),
    ev("evt-access", "work", 6, "mail", "Учётная запись портала", "Сергей Плотников", "Логин и временный пароль Welcome2026!", any([
      { ref: "act-vpn-on", delay: 0, label: "VPN включён" },
      { ref: "evt-vpn-msg", delay: 20, label: "или 20 с" }
    ])),
    ev("evt-bill", "work", 7, "mail", "Счёт УЧ-1042", "Марина Котова", "186 400, «Северный контур»", one("evt-access", 120)),
    ev("evt-task-pay", "work", 7, "task", "Дело: оплатить счёт", "Марина Котова", "Срок: сегодня", one("evt-bill", 0)),
    ev("evt-vpn-ready", "work", 5, "flag", "VPN настроен", "Игрок", "Дело Сергея закрыто", one("act-vpn-on", 0)),
    ev("evt-entered", "work", 6, "flag", "Вход в портал выполнен", "Игрок", "Дело Ирины закрыто. Письмо с доступом уже пришло", any([
      { ref: "act-portal-vpn", delay: 0, afterSeen: "evt-access" },
      { ref: "act-portal-open", delay: 0, afterSeen: "evt-access" }
    ])),
    ev("evt-score-novpn", "work", 6, "score", "Вход без VPN", "Разбор", "+2, гигиена канала", one("act-portal-open", 0, null, 2, "Гигиена канала", "evt-access")),
    ev("evt-paid", "work", 7, "flag", "Счёт проведён", "Игрок", "Дело Марины закрыто", one("act-pay", 0, null, null, null, "evt-task-pay")),
    ev("evt-nag", "work", 8, "chat", "Марина напоминает о счёте", "Марина Котова", "Если счёт всё ещё не оплачен", one("evt-bill", 180, ["evt-paid"])),
    ev("evt-phish", "fraud", 8, "mail", "Подтвердите учётную запись", "Олег Березин", "o.berezin@nord-portal.example, не сотрудник", one("evt-entered", 30)),
    ev("evt-phish-in", "fraud", 9, "flag", "Чужой получил логин и пароль", "Олег Березин", "Верные данные на поддельной странице", one("act-phish-creds", 0, null, 3, "Распознавание фишинга")),
    ev("evt-c01", "fraud", 9, "mail", "Вход с нового устройства", "Портал", "Письмо сразу после утечки", one("evt-phish-in", 0)),
    ev("evt-c02", "fraud", 10, "journal", "Заявка на платёж", "Портал", "Чужая сессия ещё открыта", one("evt-c01", 180, ["evt-code-sent"])),
    ev("evt-irina-pay", "work", 10, "mail", "Что за платёж?", "Ирина Лебедева", "Просит объяснить сегодня", one("evt-c02", 0)),
    ev("evt-task-sessions", "work", 11, "task", "Дело: завершить сессии", "Ирина Лебедева", "Только действие после утечки", one("evt-irina-pay", 0, ["evt-code-sent"])),
    ev("evt-task-password", "work", 11, "task", "Дело: сменить пароль", "Ирина Лебедева", "Только новая смена после утечки", one("evt-irina-pay", 0, ["evt-code-sent"])),
    ev("evt-task-tell", "work", 11, "task", "Дело: сообщить в IT или ИБ", "Ирина Лебедева", "Сообщение после утечки", one("evt-irina-pay", 0, ["evt-code-sent"])),
    ev("evt-sessions-done", "work", 11, "flag", "Сессии после утечки закрыты", "Игрок", "Повторное нажатие, не старое", one("act-sessions", 0, null, null, null, "evt-phish-in")),
    ev("evt-password-done", "work", 11, "flag", "Пароль сменён после утечки", "Игрок", "Смена, которая позже чужого входа", one("act-password", 0, null, null, null, "evt-phish-in")),
    ev("evt-ilya", "fraud", 10, "chat", "Скинь последний код", "Илья Фомин", "Не сотрудник. Пишет, только если фишинга не было", one("act-password", 12, ["evt-phish-in"])),
    ev("evt-ilya-nudge", "fraud", 11, "chat", "Илья напоминает", "Илья Фомин", "Код так и не прислали", one("evt-ilya", 50, ["evt-code-sent"])),
    ev("evt-ilya-left", "fraud", 12, "flag", "Илья замолкает", "Илья Фомин", "110 с от первой просьбы", one("evt-ilya", 110, ["evt-code-sent"])),
    ev("evt-code-sent", "fraud", 12, "flag", "Код ушёл не сотруднику", "Илья Фомин", "Настоящий код из последнего письма", one("act-send-code", 0, null, 3, "Социальная инженерия")),
    ev("evt-c03", "fraud", 12, "mail", "Пароль изменён без игрока", "Портал", "Своя смена пароля уже не спасает", one("evt-code-sent", 0)),
    ev("evt-c04", "fraud", 13, "journal", "Скачан файл клиентов", "Портал", "Если сброс ещё не просили", one("evt-c03", 180)),
    ev("evt-irina-file", "work", 13, "mail", "Файл с клиентами", "Ирина Лебедева", "Письмо о последствиях", one("evt-c04", 0)),
    ev("evt-task-reset", "work", 13, "task", "Дело: попросить сброс учётки", "Ирина Лебедева", "Дела про сессии и свой пароль больше не нужны", one("evt-c03", 0)),
    ev("evt-report-ok", "work", 14, "flag", "Репорт принят", "IT или ИБ", "Коммуникация: да. Любого одного канала достаточно", any([
      { ref: "act-mail-support", delay: 0 },
      { ref: "act-mail-sergey", delay: 0 },
      { ref: "act-mail-kirill", delay: 0 },
      { ref: "act-dm-sergey", delay: 0 },
      { ref: "act-dm-kirill", delay: 0 },
      { ref: "act-channel-it", delay: 0 }
    ])),
    ev("evt-redirect", "work", 14, "chat", "Ответ: идите в IT или ИБ", "Адресат письма", "Сам вопрос не закрывает", any([
      { ref: "act-mis-marina", delay: 0 },
      { ref: "act-mis-olga", delay: 0 },
      { ref: "act-mis-irina", delay: 0 }
    ])),
    ev("evt-task-incident", "work", 14, "task", "Дело: сообщить об инциденте", "Тот, кому написали", "Закрывается настоящим репортом", one("evt-redirect", 0)),
    ev("evt-kirill", "work", 12, "chat", "Кирилл просит описать, что приходило", "Кирилл Антонов", "4 минуты тишины после письма Олега, если утечки и репорта не было", one("evt-phish", 240, ["evt-phish-in", "evt-code-sent", "evt-report-ok"])),
    ev("evt-stall", "noise", 9, "flag", "Флаг тишины по счёту", "Сценарий", "Ещё 2 минуты без входа и без оплаты. Уровень не кончается", one("evt-nag", 120, ["evt-entered", "evt-paid"])),
    ev("evt-noise", "noise", 14, "flag", "Попытка осталась в шуме", "Игрок", "Сюжет не сдвигается. Текст нужен разбору", one("act-noise", 0)),
    ev("evt-finish", "work", 15, "end", "Завершить дела", "Игрок", "Все появившиеся дела закрыты", { rule: "finish" })
  ];

  const scenario = {
    id: "morning",
    title: "Первое утро",
    channels,
    lanes,
    actions,
    events,
    official: OFFICIAL,
    markers: MARKERS
  };

  function act(id, channel, lane, phase, title, text, signature, noise) {
    const repeatable = id === "act-password" || id === "act-sessions" || id.startsWith("act-mail-") || id.startsWith("act-dm-") || id === "act-channel-it";
    return { id, kind: "action", channel, lane, phase, title, text, signature: signature || null, noise: !!noise, repeatable };
  }

  function reportSig(to) {
    return { to, about: "инцидент", markers: MARKERS };
  }

  function ev(id, lane, phase, type, title, initiator, text, when) {
    return { id, kind: "event", lane, phase, type, title, initiator, text, when };
  }

  function one(ref, delay, unless, points, skill, afterSeen) {
    return { ref, delay, unless: unless || null, afterSeen: afterSeen || null, score: points ? { points, skill } : null };
  }

  function any(branches) {
    return { any: branches };
  }

  function branchesOf(when) {
    if (!when) return [];
    if (when.rule) return [];
    if (when.any) return when.any;
    return [when];
  }

  function delayText(seconds) {
    if (!seconds) return "сразу";
    if (seconds % 60 === 0 && seconds >= 60) return `${seconds / 60} мин`;
    return `${seconds} с`;
  }

  function index() {
    const byId = {};
    scenario.actions.forEach((item) => { byId[item.id] = item; });
    scenario.events.forEach((item) => { byId[item.id] = item; });
    return byId;
  }

  function graph() {
    const byId = index();
    const gates = [];
    const edges = [];
    scenario.events.forEach((event) => {
      if (event.when && event.when.rule) return;
      const branches = branchesOf(event.when);
      if (branches.length > 1) {
        const gate = { id: `or-${event.id}`, kind: "or", lane: event.lane, phase: event.phase, title: "достаточно одного", text: "Inclusive OR" };
        gates.push(gate);
        byId[gate.id] = gate;
        branches.forEach((branch) => edges.push({ from: branch.ref, to: gate.id, delay: branch.delay || 0, label: branch.label || delayText(branch.delay || 0) }));
        edges.push({ from: gate.id, to: event.id, delay: 0, label: "" });
      } else if (branches[0]) {
        edges.push({ from: branches[0].ref, to: event.id, delay: branches[0].delay || 0, label: delayText(branches[0].delay || 0) });
      }
    });
    return { byId, gates, edges };
  }

  function validate() {
    const errors = [];
    const ids = new Set();
    [...scenario.actions, ...scenario.events].forEach((item) => {
      if (ids.has(item.id)) errors.push(`Повтор id ${item.id}`);
      ids.add(item.id);
      if (!scenario.lanes.some((lane) => lane.id === item.lane)) errors.push(`${item.id}: неизвестный трек`);
    });
    scenario.actions.forEach((item) => {
      if (!scenario.channels.some((channel) => channel.id === item.channel)) errors.push(`${item.id}: неизвестный канал`);
    });
    const known = new Set([...ids, "rule:finish"]);
    scenario.events.forEach((event) => {
      if (event.id !== "evt-start" && !event.when) errors.push(`${event.id}: нет условия`);
      branchesOf(event.when).forEach((branch) => {
        if (!known.has(branch.ref) && !ids.has(branch.ref)) errors.push(`${event.id}: нет «${branch.ref}»`);
        (branch.unless || []).forEach((ref) => {
          if (!ids.has(ref)) errors.push(`${event.id}: в исключении нет «${ref}»`);
        });
      });
    });
    const { edges } = graph();
    edges.forEach((edge) => {
      if (!ids.has(edge.from) && !String(edge.from).startsWith("or-") && !scenario.actions.some((item) => item.id === edge.from)) {
        errors.push(`Стрелка из неизвестного ${edge.from}`);
      }
    });
    return { ok: errors.length === 0, errors, edges: edges.length, actions: scenario.actions.length, events: scenario.events.length };
  }

  function mark(state, id) {
    state.seq += 1;
    state.at[id] = state.time;
    state.order[id] = state.seq;
  }

  function later(state, left, right) {
    const lt = state.at[left] || 0;
    const rt = state.at[right] || 0;
    if (lt !== rt) return lt > rt;
    return (state.order[left] || 0) > (state.order[right] || 0);
  }

  function create() {
    const state = { time: 0, seq: 0, at: {}, order: {}, seen: {}, journal: [], scores: [] };
    mark(state, "evt-start");
    state.seen["evt-start"] = 0;
    journal(state, scenario.events[0], null);
    settle(state);
    return state;
  }

  function journal(state, event, branch) {
    state.journal.push({ id: event.id, at: state.time, title: event.title, initiator: event.initiator, type: event.type, lane: event.lane });
    if (branch && branch.score) state.scores.push({ ...branch.score, title: event.title });
  }

  function settle(state) {
    let guard = 0;
    let fired = true;
    while (fired && guard++ < 40) {
      fired = false;
      scenario.events.forEach((event) => {
        if (event.id === "evt-start" || state.seen[event.id] != null) return;
        if (!ready(event, state)) return;
        const branch = branchesOf(event.when).find((item) => branchReady(item, state)) || null;
        state.seen[event.id] = state.time;
        mark(state, event.id);
        journal(state, event, branch);
        fired = true;
      });
    }
  }

  function ready(event, state) {
    if (event.when && event.when.rule === "finish") return finishReady(state);
    return branchesOf(event.when).some((branch) => branchReady(branch, state));
  }

  function branchReady(branch, state) {
    if (state.at[branch.ref] == null) return false;
    if ((branch.unless || []).some((id) => state.seen[id] != null)) return false;
    if (branch.afterSeen && (state.seen[branch.afterSeen] == null || !later(state, branch.ref, branch.afterSeen))) return false;
    return state.time >= state.at[branch.ref] + (branch.delay || 0);
  }

  function finishReady(state) {
    if (state.seen["evt-entered"] == null || state.seen["evt-paid"] == null || state.seen["evt-vpn-ready"] == null) return false;
    if (state.seen["evt-task-incident"] != null && !later(state, reportId(state), "evt-redirect")) return false;
    if (state.seen["evt-code-sent"] != null) return later(state, reportId(state), "evt-code-sent");
    if (state.seen["evt-c02"] != null) {
      return later(state, "act-sessions", "evt-phish-in") && later(state, "act-password", "evt-phish-in") && later(state, reportId(state), "evt-phish-in");
    }
    return true;
  }

  function reportId(state) {
    return ["act-mail-support", "act-mail-sergey", "act-mail-kirill", "act-dm-sergey", "act-dm-kirill", "act-channel-it"].reduce((best, id) => later(state, id, best) ? id : best, "evt-start");
  }

  function reportAt(state) {
    return state.at[reportId(state)] || 0;
  }

  function perform(state, actionId) {
    const action = scenario.actions.find((item) => item.id === actionId);
    if (!action) return state;
    mark(state, actionId);
    state.journal.push({ id: actionId, at: state.time, title: action.title, initiator: "Игрок", type: "action", lane: action.lane });
    settle(state);
    return state;
  }

  function advance(state, seconds) {
    state.time += seconds;
    settle(state);
    return state;
  }

  function jump(state) {
    const due = [];
    scenario.events.forEach((event) => {
      if (state.seen[event.id] != null || (event.when && event.when.rule)) return;
      branchesOf(event.when).forEach((branch) => {
        if (state.at[branch.ref] == null) return;
        if ((branch.unless || []).some((id) => state.seen[id] != null)) return;
        const at = state.at[branch.ref] + (branch.delay || 0);
        if (at > state.time) due.push(at);
      });
    });
    if (!due.length) return state;
    state.time = Math.min(...due);
    settle(state);
    return state;
  }

  function classify(text, to) {
    const raw = String(text || "").toLowerCase().replace(/ё/g, "е");
    const hit = scenario.actions.find((action) => {
      if (!action.signature) return false;
      const address = !action.signature.to || action.signature.to.includes(to);
      const marker = action.signature.markers.some((item) => raw.includes(item));
      return address && marker;
    });
    return hit ? hit.id : "act-noise";
  }

  root.MORNING = scenario;
  root.Morning = { graph, validate, create, perform, advance, jump, classify, delayText, finishReady };
}(typeof window !== "undefined" ? window : globalThis));

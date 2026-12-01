(function playLevel() {
  const Desk = window.Desk;
  const { state, persist } = Desk;
  const diagram = loadDiagram();
  const nodes = diagram.nodes || [];
  const edges = diagram.edges || [];
  const people = diagram.people || [];
  const fired = {};
  const clock = { now: 0, timer: 0 };
  let started = false;
  let ended = false;
  let vpnSeen = false;
  let chats = {};
  let emails = {};

  function loadDiagram() {
    try {
      const saved = JSON.parse(localStorage.getItem("nord-construct-v1") || "");
      if (saved && Array.isArray(saved.nodes)) return saved;
    } catch (err) { /* пустая схема */ }
    return { nodes: [], edges: [], people: [] };
  }

  function person(id) {
    return people.find((item) => item.id === id) || null;
  }

  function emailOf(id) {
    const found = person(id);
    return found ? found.email : "";
  }

  function chatOf(id) {
    return emails[emailOf(id)] || "";
  }

  const taken = {};

  function hasPins(node) {
    return !!(node && node.kind === "action" && (node.variants || []).length);
  }

  function pinMatches(edge) {
    const from = nodes.find((item) => item.id === edge.from);
    if (!hasPins(from) || fired[edge.from] == null) return true;
    return (edge.fromPin || "else") === (taken[edge.from] || "else");
  }

  function incoming(id) {
    return edges.filter((edge) => edge.to === id);
  }

  function deadline(edge) {
    const to = nodes.find((item) => item.id === edge.to);
    if (to && to.kind === "action") return 0;
    return Number(edge.delay) || 0;
  }

  function cancelled(edge) {
    if (edge.mode !== "unless" || !edge.cancel || fired[edge.cancel] == null) return false;
    if (fired[edge.from] == null) return true;
    return fired[edge.cancel] <= fired[edge.from] + deadline(edge);
  }

  function arrived(edge) {
    return fired[edge.from] != null && pinMatches(edge) && !cancelled(edge) && clock.now >= fired[edge.from] + deadline(edge);
  }

  function stillTiming(edge) {
    return fired[edge.from] != null && pinMatches(edge) && !cancelled(edge) && clock.now < fired[edge.from] + deadline(edge);
  }

  function ready(node) {
    const ins = incoming(node.id);
    if (!ins.length) return false;
    if (node.kind === "gate" && node.type === "and") return ins.every(arrived);
    return ins.some(arrived);
  }

  function actionOpen(node) {
    const ins = incoming(node.id);
    if (!ins.length) return true;
    return ins.some(arrived);
  }

  function stamp() {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }

  function deliver(node) {
    if (node.type === "message") return deliverMessage(node);
    deliverMail(node);
  }

  function deliverMail(node) {
    const from = person(node.from) || { name: "НОРД", email: "nord@nord.example" };
    const me = player();
    const files = node.files || [];
    const text = `${fill(node.text)}${files.length ? `\n\nВложения: ${files.join(", ")}` : ""}`.trim();
    const letter = {
      id: `play-${node.id}-${clock.now}`,
      folder: "inbox",
      boxes: ["inbox"],
      read: false,
      from: { name: from.name, email: from.email },
      to: [{ name: me.name, email: me.email }],
      cc: emailOf(node.cc) ? [{ name: (person(node.cc) || {}).name || "", email: emailOf(node.cc) }] : [],
      subject: fill(node.subject) || "(без темы)",
      stamp: stamp(),
      files: [],
      thread: [{ author: from.name, email: from.email, stamp: stamp(), text }]
    };
    state.letters = state.letters || [];
    state.letters.unshift(letter);
    persist();
    Desk.toast({ app: "mail", title: from.name, text: letter.subject, letterId: letter.id });
    if (document.querySelector('.win[data-app="mail"]')) Desk.paint("mail");
    Desk.refreshBadges();
  }

  function deliverMessage(node) {
    const from = person(node.from) || { name: "НОРД", email: "" };
    const chat = chatOf(node.from) || "director";
    const files = node.files || [];
    const text = `${fill(node.text)}${files.length ? `\n\nВложения: ${files.join(", ")}` : ""}`.trim() || "Сообщение";
    if (!state.chat) state.chat = {};
    const pack = state.chat[chat] || (state.chat[chat] = []);
    pack.push({ id: `play-${node.id}-${clock.now}`, who: chat, text, at: stamp() });
    state.seen = state.seen || {};
    state.seen[chat] = Math.max(0, pack.length - 1);
    persist();
    Desk.toast({ app: "messenger", chat, title: from.name, text: text.slice(0, 72) });
    if (document.querySelector('.win[data-app="messenger"]')) Desk.paint("messenger");
    Desk.refreshBadges();
  }

  function translit(value) {
    const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
    return String(value || "").toLowerCase().split("").map((ch) => (map[ch] != null ? map[ch] : ch)).join("").replace(/[^a-z]/g, "");
  }

  function loginOf() {
    const name = translit(state.name);
    const surname = translit(state.surname);
    return `${name[0] || "i"}.${surname || "ivanov"}`;
  }

  function currentPassword() {
    const live = state.stage && String(state.stage.password || "").trim();
    return live || portalPassword();
  }

  function fill(value) {
    return String(value || "")
      .replace(/\{Имя\}/g, state.name || "")
      .replace(/\{имя\}/g, state.name || "")
      .replace(/\{Фамилия\}/g, state.surname || "")
      .replace(/\{фамилия\}/g, state.surname || "")
      .replace(/\{логин\}/gi, () => loginOf())
      .replace(/[{｛]\s*текущий пароль\s*[}｝]/gi, () => currentPassword());
  }

  function levelSettings() {
    return diagram.settings || {};
  }

  function vpnCode() {
    return String(levelSettings().vpnCode || "NORD-VPN-19").trim() || "NORD-VPN-19";
  }

  function portalPassword() {
    return String(levelSettings().portalPassword || "Welcome2026!");
  }

  function player() {
    const name = [state.name, state.surname].filter(Boolean).join(" ") || "Вы";
    const login = state.stage && state.stage.login ? state.stage.login : loginOf();
    return { name, email: `${login}@nord.example` };
  }

  function mark(id, pin) {
    if (fired[id] != null) return;
    const node = nodes.find((item) => item.id === id);
    fired[id] = clock.now;
    if (pin) taken[id] = pin;
    if (node && node.kind === "event") {
      deliver(node);
      addJournalTasks(node);
    }
    if (node && node.kind === "action") creditTasks(node, pin || "");
  }

  function settle() {
    let guard = 0;
    let moved = true;
    while (moved && guard < 40) {
      moved = false;
      guard += 1;
      nodes.forEach((node) => {
        if (fired[node.id] != null || node.kind === "action" || !ready(node)) return;
        mark(node.id);
        moved = true;
      });
    }
    sync();
  }

  function perform(match, force, pinFor) {
    let hit = false;
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null || !match(node)) return;
      if (!force && !actionOpen(node)) return;
      mark(node.id, pinFor ? pinFor(node) : "");
      hit = true;
    });
    if (hit) settle();
  }

  function requiredIds() {
    const ids = [];
    nodes.forEach((node) => {
      if (node.kind !== "event") return;
      (node.tasks || []).forEach((task) => {
        if (task && task.required && task.id) ids.push(task.id);
      });
    });
    return ids;
  }

  function tasksReady() {
    const ids = requiredIds();
    if (!ids.length) return false;
    const bag = stageBag();
    return ids.every((id) => bag.tasks.some((task) => task.id === id && task.done));
  }

  function finishRun() {
    if (ended || !tasksReady()) return;
    ended = true;
    if (clock.timer) window.clearInterval(clock.timer);
    const layer = document.createElement("div");
    layer.style.cssText = "position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:rgba(27,42,74,.28);font-family:Manrope,sans-serif";
    const card = document.createElement("div");
    card.style.cssText = "width:min(440px,calc(100% - 32px));background:#f4f1ea;color:#1b2a4a;border-radius:18px;padding:22px";
    const title = document.createElement("h2");
    title.textContent = "Дела завершены";
    title.style.margin = "0 0 8px";
    const text = document.createElement("p");
    text.textContent = "Обязательные задачи закрыты, прогон остановлен.";
    const back = document.createElement("a");
    back.href = "/admin/stage-construct/";
    back.textContent = "Вернуться к схеме";
    back.style.cssText = "display:inline-block;margin-top:12px;color:#1b6f78";
    card.append(title, text, back);
    layer.appendChild(card);
    document.body.appendChild(layer);
  }

  function sameText(left, right) {
    return String(left || "").trim().toLowerCase() === String(right || "").trim().toLowerCase();
  }

  function wordsOf(text) {
    return String(text || "").toLowerCase().replace(/ё/g, "е").match(/[a-zа-я0-9]{4,}/g) || [];
  }

  function localPick(text, options) {
    const body = new Set(wordsOf(text));
    let best = "";
    let bestScore = 0;
    let second = 0;
    options.forEach((option) => {
      const keys = wordsOf(option.about);
      if (!keys.length) return;
      const score = keys.filter((word) => body.has(word)).length / keys.length;
      if (score > bestScore) {
        second = bestScore;
        bestScore = score;
        best = option.id;
      } else if (score > second) second = score;
    });
    if (!best || bestScore < 0.5) return "";
    if (second > 0 && bestScore - second < 0.2) return "";
    return best;
  }

  function playerText(letter) {
    const thread = letter.thread || [];
    const last = thread[thread.length - 1];
    return last ? last.text : "";
  }

  function specsOf(node, variant) {
    const owner = variant || node;
    const raw = Array.isArray(owner.parts) && owner.parts.length
      ? owner.parts
      : [{
        type: owner.type || node.type || "mail",
        vpnOn: owner.vpnOn != null ? owner.vpnOn : node.vpnOn,
        act: owner.act || node.act || "",
        to: owner.to || "",
        cc: owner.cc || "",
        subject: owner.subject || "",
        summary: variant ? (variant.summary || owner.summary || "") : (node.summary || "")
      }];
    const pin = variant ? variant.id : "";
    return raw.map((part, index) => ({
      key: `${pin || "card"}-${part.type || "mail"}-${index}`,
      pin,
      type: part.type || "mail",
      vpnOn: part.vpnOn !== false,
      act: part.act || (part.type === "portal" ? "login" : "boot"),
      to: part.to || "",
      cc: part.cc || "",
      subject: part.subject || "",
      summary: part.summary || ""
    }));
  }

  function eachSpec(node, visit) {
    if ((node.variants || []).length) node.variants.forEach((variant) => specsOf(node, variant).forEach(visit));
    else specsOf(node).forEach(visit);
  }

  function fireExact(type, test, force) {
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null) return;
      if (!force && !actionOpen(node)) return;
      let hit = null;
      eachSpec(node, (spec) => {
        if (!hit && spec.type === type && test(spec)) hit = spec;
      });
      if (hit) perform((item) => item.id === node.id, force, () => hit.pin);
    });
  }

  function mailFits(spec, letter) {
    const tos = (letter.to || []).map((item) => item.email);
    const copies = (letter.cc || []).map((item) => item.email);
    if (spec.to && !tos.includes(emailOf(spec.to))) return false;
    if (spec.cc && !copies.includes(emailOf(spec.cc))) return false;
    if (String(spec.subject || "").trim() && !sameText(fill(spec.subject), letter.subject)) return false;
    return true;
  }

  function classifyFits(node, fits, subject, text, allowElse) {
    const rich = fits.filter((item) => String(item.summary || "").trim());
    const plain = fits.filter((item) => !String(item.summary || "").trim());
    const fireFit = (fit) => {
      if (fired[node.id] != null) return;
      if (!fit) {
        if (allowElse) perform((item) => item.id === node.id, false, () => "else");
        return;
      }
      perform((item) => item.id === node.id, false, () => fit.pin || "");
    };
    const fallback = () => {
      const key = localPick(`${subject || ""}\n${text || ""}`, rich.map((item) => ({ id: item.key, about: item.summary })));
      const found = rich.find((item) => item.key === key);
      if (found) fireFit(found);
      else if (plain.length) fireFit(plain[0]);
      else fireFit(null);
    };
    if (!rich.length) {
      fireFit(plain[0] || null);
      return;
    }
    if (!window.NordAI || !NordAI.enabled()) {
      fallback();
      return;
    }
    NordAI.classify({ subject, text, options: rich.map((item) => ({ id: item.key, about: item.summary })) }).then((result) => {
      if (ended || fired[node.id] != null) return;
      const found = result && result.decided ? rich.find((item) => item.key === result.id) : null;
      if (found) fireFit(found);
      else if (result && result.decided) fireFit(plain[0] || null);
      else fallback();
    });
  }
  function chooseContent(candidates, subject, text) {
    const rich = candidates.filter((node) => String(node.summary || "").trim());
    const plain = candidates.filter((node) => !String(node.summary || "").trim());
    const fire = (id) => { if (id) perform((node) => node.id === id); };
    if (!rich.length) {
      plain.forEach((node) => fire(node.id));
      return;
    }
    const options = rich.map((node) => ({ id: node.id, about: node.summary }));
    const local = () => fire(localPick(`${subject || ""}\n${text || ""}`, options));
    if (!window.NordAI || !NordAI.enabled()) {
      local();
      return;
    }
    NordAI.classify({ subject, text, options }).then((result) => {
      if (ended) return;
      if (result && result.decided) fire(result.id);
      else local();
    });
  }

  function onSent(letter) {
    const text = playerText(letter);
    const plain = [];
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null || !actionOpen(node)) return;
      if ((node.variants || []).length) {
        const fits = [];
        node.variants.forEach((variant) => specsOf(node, variant).forEach((spec) => {
          if (spec.type === "mail" && mailFits(spec, letter)) fits.push(spec);
        }));
        if (fits.length) classifyFits(node, fits, letter.subject, text, true);
        return;
      }
      const fits = specsOf(node).filter((spec) => spec.type === "mail" && mailFits(spec, letter));
      if (fits.length) classifyFits(node, fits, letter.subject, text, false);
    });
    chooseContent(plain, letter.subject, text);
  }

  function handleChat(id, line) {
    const text = line && line.text ? line.text : "";
    const plain = [];
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null || !actionOpen(node)) return;
      if ((node.variants || []).length) {
        const fits = [];
        node.variants.forEach((variant) => specsOf(node, variant).forEach((spec) => {
          if (spec.type === "message" && chatOf(spec.to) === id) fits.push(spec);
        }));
        if (fits.length) classifyFits(node, fits, "", text, true);
        return;
      }
      const fits = specsOf(node).filter((spec) => spec.type === "message" && chatOf(spec.to) === id);
      if (fits.length) classifyFits(node, fits, "", text, false);
    });
    chooseContent(plain, "", text);
    return true;
  }

  function handleChannel() {
    return true;
  }

  function sync() {
    const on = !!(state.vpn && state.vpn.on);
    vpnSeen = on;
    fireExact("vpn", (item) => !!item.vpnOn === on);
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function field(title, input) {
    const label = el("label", "");
    label.append(document.createTextNode(title), input);
    return label;
  }

  function paintLogin(body) {
    const wrap = el("div", "stage-login");
    wrap.append(el("p", "k", "Портал НОРД"), el("h2", "", "Вход"));
    if (state.stage && state.stage.portalIn) {
      wrap.appendChild(el("p", "", "Вы уже вошли."));
      body.appendChild(wrap);
      return;
    }
    const form = el("form", "gate");
    const login = Object.assign(document.createElement("input"), { placeholder: "Логин", autocomplete: "off" });
    const password = Object.assign(document.createElement("input"), { type: "password", placeholder: "Пароль" });
    const submit = el("button", "btn", "Войти");
    submit.type = "submit";
    form.append(field("Логин", login), field("Пароль", password), submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const typed = login.value.trim().toLowerCase();
      const expected = (state.stage.login || loginOf()).toLowerCase();
      const loginOk = typed === expected || typed === `${expected}@nord.example`;
      if (!loginOk || password.value !== state.stage.password) {
        Desk.toast({ title: "Портал", text: "Не сходится логин или пароль.", ms: 4000 });
        return;
      }
      state.stage.portalIn = true;
      state.portalSection = "account";
      persist();
      fireExact("portal", (item) => (item.act || "login") === "login");
      refreshTasks();
      Desk.paint("portal");
    });
    wrap.appendChild(form);
    body.appendChild(wrap);
  }

  function paintAccount() {
    const page = el("div", "account-page");
    page.append(el("h2", "", "Аккаунт"), el("p", "quiet", player().email));
    const kill = el("button", "btn ghost", "Завершить все сессии");
    kill.type = "button";
    kill.addEventListener("click", () => {
      state.stage.sessionsKilled = true;
      persist();
      fireExact("portal", (item) => item.act === "sessions");
      Desk.toast({ title: "Портал", text: "Все сессии, кроме этой, завершены.", ms: 4000 });
      Desk.paint("portal");
    });
    page.appendChild(kill);
    if (state.stage.sessionsKilled) page.appendChild(el("p", "", "Все сессии, кроме этой, завершены."));
    const form = el("form", "account-form");
    const next = Object.assign(document.createElement("input"), { type: "password", placeholder: "Новый пароль" });
    const save = el("button", "btn", "Сменить пароль");
    save.type = "submit";
    form.append(el("h3", "", "Смена пароля"), next, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!next.value.trim()) return;
      state.stage.password = next.value;
      persist();
      fireExact("portal", (item) => item.act === "password");
      Desk.toast({ title: "Портал", text: "Пароль изменён.", ms: 4000 });
    });
    page.appendChild(form);
    return page;
  }

  function install(directory, mailMap, contacts) {
    chats = directory;
    emails = mailMap;
    people.forEach((human) => {
      if (!emails[human.email]) {
        const id = `d${String(human.id).replace(/[^a-z0-9]/gi, "")}`;
        emails[human.email] = id;
        directory[id] = { name: human.name, role: human.employee ? (human.dept || "Сотрудник") : "Вне компании", city: "", avatar: "" };
      }
      if (!contacts.some((item) => item.email === human.email)) {
        contacts.push({ dept: human.dept || "", name: human.name, email: human.email, avatar: "" });
      }
    });
  }

  function prepare() {
    if (!state.stage) state.stage = { portalIn: false, password: "", login: "", sessionsKilled: false };
    if (state.name) state.stage.login = loginOf();
    if (!state.stage.password) state.stage.password = portalPassword();
    if (!state.vpn) state.vpn = { code: "", on: false };
    if (!state.playReady) {
      state.letters = [];
      state.mailUi = { folder: "inbox", letter: "", mode: "read", view: "mail", compose: null };
      state.playReady = true;
      persist();
    }
  }

  function stageBag() {
    if (!state.stage) state.stage = {};
    state.stage.tasks = state.stage.tasks || [];
    state.stage.trail = state.stage.trail || [];
    state.stage.doneTasks = state.stage.doneTasks || [];
    return state.stage;
  }

  function creditsFor(node, pin) {
    if (pin === "else") return node.elseTasks || [];
    if ((node.variants || []).length) {
      const variant = node.variants.find((item) => item.id === pin);
      return (variant && variant.doneTasks) || [];
    }
    return node.doneTasks || [];
  }

  function addJournalTasks(node) {
    const bag = stageBag();
    let changed = false;
    (node.tasks || []).forEach((task) => {
      if (!task || !task.id) return;
      const title = fill(task.title || "Задача");
      const text = fill(task.text || "");
      if (!bag.trail.some((item) => item.id === task.id)) {
        bag.trail.push({ id: task.id, title, text, stamp: stamp() });
        changed = true;
      }
      if (!bag.tasks.some((item) => item.id === task.id)) {
        bag.tasks.push({ id: task.id, title, text, required: !!task.required, done: bag.doneTasks.includes(task.id) });
        changed = true;
      }
    });
    if (changed) {
      persist();
      refreshTasks();
    }
  }

  function creditTasks(node, pin) {
    const ids = creditsFor(node, pin);
    if (!ids.length) return;
    const bag = stageBag();
    let changed = false;
    ids.forEach((id) => {
      if (!bag.doneTasks.includes(id)) {
        bag.doneTasks.push(id);
        changed = true;
      }
      const task = bag.tasks.find((item) => item.id === id);
      if (task && !task.done) {
        task.done = true;
        changed = true;
      }
    });
    if (changed) {
      persist();
      refreshTasks();
    }
  }

  function taskCard(task, compact) {
    const card = el("div", `${compact ? "task-card compact" : "task-card"}${task.done ? " done" : ""}`);
    card.appendChild(el("span", "task-mark", task.done ? "✓" : ""));
    const body = el("span", "task-body");
    body.appendChild(el("b", "", task.title || "Задача"));
    if (task.text) body.appendChild(el("small", "", task.text));
    card.appendChild(body);
    return card;
  }

  function paintDeskTasks() {
    const bag = stageBag();
    const desk = document.getElementById("desk");
    const old = document.getElementById("taskWidget");
    if (old) old.remove();
    if (!desk || !bag.tasks.length || !(state.stage && state.stage.portalIn)) return;
    const widget = el("aside", "task-widget");
    widget.id = "taskWidget";
    widget.appendChild(el("b", "", "Задачи"));
    bag.tasks.forEach((task) => widget.appendChild(taskCard(task, true)));
    widget.appendChild(finishControl());
    desk.appendChild(widget);
  }

  function refreshTasks() {
    paintDeskTasks();
    if (document.querySelector('.win[data-app="portal"]')) Desk.paint("portal");
  }

  function paintJournal() {
    const page = el("div", "account-page");
    page.append(el("h2", "", "Журнал"), el("p", "quiet", "Что произошло в учётной записи."));
    const items = stageBag().trail;
    if (!items.length) {
      page.appendChild(el("p", "", "Записей пока нет."));
      return page;
    }
    items.forEach((item) => {
      const card = el("div", "portal-card");
      card.append(el("b", "", item.title), el("p", "", item.text), el("p", "quiet", item.stamp));
      page.appendChild(card);
    });
    return page;
  }

  function finishControl() {
    const button = el("button", "btn", "Завершить дела");
    button.type = "button";
    button.disabled = !tasksReady();
    button.addEventListener("click", () => finishRun());
    return button;
  }

  function paintTasks() {
    const page = el("div", "account-page");
    page.append(el("h2", "", "Задачи"), el("p", "quiet", "Дела отмечаются сами, когда вы их сделали."));
    const list = stageBag().tasks;
    if (!list.length) page.appendChild(el("p", "", "Задач пока нет."));
    else list.forEach((task) => page.appendChild(taskCard(task)));
    page.appendChild(finishControl());
    return page;
  }

  function begin() {
    if (started) return;
    started = true;
    if (state.stage) state.stage.login = loginOf();
    if (state.stage && !String(state.stage.password || "").trim()) state.stage.password = portalPassword();
    vpnSeen = !!(state.vpn && state.vpn.on);
    clock.now = 0;
    fireExact("pc", (item) => (item.act || "boot") === "boot", true);
    refreshTasks();
    if (ended) return;
    clock.timer = window.setInterval(() => {
      clock.now += 1;
      settle();
    }, 1000);
  }

  window.Stage1 = {
    prepare,
    begin,
    install,
    paintLogin,
    paintAccount,
    paintJournal,
    paintTasks,
    openTaskCount() { return stageBag().tasks.filter((task) => !task.done).length; },
    richText(text) { return el("p", "", fill(text)); },
    paintBrowser() { return false; },
    handleChat,
    handleChannel,
    onSent,
    note() { return ""; },
    sync,
    vpnCode
  };

  window.addEventListener("load", () => {
    if (state.onboardingDone) begin();
  });
}());

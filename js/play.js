(function playLevel() {
  const Desk = window.Desk;
  const { state, persist } = Desk;
  const diagram = loadDiagram();
  const nodes = diagram.nodes || [];
  const edges = diagram.edges || [];
  let people = diagram.people || [];
  const fired = {};
  const clock = { now: 0, timer: 0 };
  let started = false;
  let ended = false;
  let vpnSeen = false;
  let chats = {};
  let emails = {};

  function loadDiagram() {
    const levelId = new URLSearchParams(location.search).get("level");
    if (levelId) {
      try {
        const stored = JSON.parse(localStorage.getItem("nord-levels-v1") || "[]");
        const found = Array.isArray(stored) ? stored.find((item) => item.id === levelId) : null;
        if (found && found.diagram) return found.diagram;
      } catch (err) { /* нет сохранённого уровня */ }
      const builtin = (window.NORD_BUILTIN_LEVELS || []).find((item) => item.id === levelId);
      if (builtin && builtin.diagram) return builtin.diagram;
      return { nodes: [], edges: [], people: [] };
    }
    try {
      const saved = JSON.parse(localStorage.getItem("nord-construct-v1") || "");
      if (saved && Array.isArray(saved.nodes)) return saved;
    } catch (err) { /* пустая схема */ }
    return { nodes: [], edges: [], people: [] };
  }

  function person(id) {
    const community = ((diagram.settings || {}).community || {}).people;
    return people.find((item) => item.id === id) || (Array.isArray(community) ? community.find((item) => item.id === id) : null) || null;
  }

  function emailOf(id) {
    const found = person(id);
    return found ? found.email : "";
  }

  function chatOf(id) {
    return emails[emailOf(id)] || "";
  }

  const taken = {};

  function explicitOutcomes(node) {
    return node && node.kind === "scene" && Array.isArray(node.outcomes) && node.outcomes.length ? node.outcomes : null;
  }

  function hasPins(node) {
    if (explicitOutcomes(node)) return true;
    return !!(node && node.kind === "action" && (node.variants || []).length);
  }

  function pinMatches(edge) {
    const from = nodes.find((item) => item.id === edge.from);
    if (!hasPins(from) || fired[edge.from] == null) return true;
    if (from.kind === "scene") return (edge.fromPin || from.outcomes[0].id) === taken[edge.from];
    return (edge.fromPin || "else") === (taken[edge.from] || "else");
  }

  function incoming(id) {
    return edges.filter((edge) => edge.to === id && !edge.off);
  }

  function deadline(edge) {
    const to = nodes.find((item) => item.id === edge.to);
    if (to && to.kind === "action") return 0;
    return Number(edge.delay) || 0;
  }

  function cancelled(edge) {
    if (edge.mode !== "unless" || !edge.cancel || fired[edge.cancel] == null) return false;
    if (fired[edge.from] == null) return true;
    if (fired[edge.cancel] > fired[edge.from] + deadline(edge)) return false;
    const node = nodes.find((item) => item.id === edge.cancel);
    const outcomes = explicitOutcomes(node);
    const pins = Array.isArray(edge.cancelPins) ? edge.cancelPins : null;
    if (outcomes) {
      if (!pins) return true;
      return pins.includes(taken[edge.cancel] || "");
    }
    if (!node || !(node.variants || []).length || !pins) return true;
    return pins.includes(taken[edge.cancel] || "else");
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

  function readOrigin(settings) {
    const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(settings && settings.startDate || "").trim());
    const time = /^(\d{2}):(\d{2})$/.exec(String(settings && settings.startTime || "").trim() || "09:00");
    if (date && time) {
      const stamp = new Date(Number(date[1]), Number(date[2]) - 1, Number(date[3]), Number(time[1]), Number(time[2]), 0, 0);
      if (!Number.isNaN(stamp.getTime())) return stamp.getTime();
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0).getTime();
  }

  function gameNow() {
    const origin = state.stage && state.stage.gameOrigin;
    return (origin || readOrigin(levelSettings())) + clock.now * 1000;
  }

  function gameDate() {
    return new Date(gameNow());
  }

  function hourTable(card) {
    const grid = card && card.hours;
    if (!Array.isArray(grid) || grid.length !== 7) return null;
    if (!grid.every((row) => Array.isArray(row) && row.length === 24)) return null;
    return grid;
  }

  function effectiveSeconds(span, custom) {
    const seconds = Math.max(0, Number(span) || 0);
    const table = window.NordPostHours;
    if (!seconds || !table || typeof table.factor !== "function") return seconds;
    const end = gameNow();
    let cursor = end - seconds * 1000;
    let total = 0;
    while (cursor < end) {
      const date = new Date(cursor);
      const next = new Date(date);
      next.setMinutes(0, 0, 0);
      next.setHours(date.getHours() + 1);
      const chunkEnd = Math.min(end, next.getTime());
      total += ((chunkEnd - cursor) / 1000) * table.factor(date, custom);
      cursor = chunkEnd;
    }
    return total;
  }

  function stamp() {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(gameDate());
  }

  function paintGameClock() {
    const node = document.getElementById("clock");
    const date = document.getElementById("date");
    if (!node || !date) return;
    const when = gameDate();
    node.textContent = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(when);
    date.textContent = new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric", month: "short" }).format(when);
  }

  function holdChatter(step) {
    const scenes = state.stage && state.stage.scenes;
    if (!scenes) return;
    Object.keys(scenes).forEach((id) => {
      const bag = scenes[id];
      if (bag && bag.talkAt) bag.talkAt += step;
    });
  }

  function skipGame(totalMinutes) {
    const minutes = Math.max(1, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
    const step = minutes * 60;
    clock.now += step;
    holdChatter(step);
    settle();
    tickChannelLife(step);
    if (window.Workplace && Workplace.tickReach) Workplace.tickReach(step);
    if (window.Workplace && Workplace.tickPolls) Workplace.tickPolls(step);
    tickTimeScenes();
    paintGameClock();
    persist();
  }

  let rushing = false;

  function runClock() {
    if (clock.timer || ended) return;
    clock.timer = window.setInterval(() => {
      clock.now += 1;
      settle();
      releaseWaitingPosts();
      tickChannelLife();
      if (window.Workplace && Workplace.tickReach) Workplace.tickReach(1);
      if (window.Workplace && Workplace.tickPolls) Workplace.tickPolls(1);
      tickTalkScenes();
      tickTimeScenes();
      paintGameClock();
    }, 1000);
  }

  function pauseClock() {
    if (!clock.timer) return;
    window.clearInterval(clock.timer);
    clock.timer = 0;
  }

  function rushClock(totalMinutes) {
    if (rushing) return;
    rushing = true;
    const minutes = Math.max(1, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
    const span = minutes * 60;
    const from = gameNow();
    const coastDur = 2;
    const decelDur = 4.5;
    const coastGame = Math.min(coastDur, span * 0.25);
    const rushDur = Math.min(1.8, Math.max(0.75, 0.35 + Math.log2(span) * 0.12));
    const ahead = span - coastGame;
    const vr = Math.max(1, (ahead - decelDur / 2) / (rushDur + decelDur / 2));
    const layer = document.createElement("div");
    layer.className = "time-rush";
    const time = document.createElement("b");
    const date = document.createElement("span");
    layer.append(time, date);
    document.body.appendChild(layer);
    const timeFmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const dateFmt = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    const paintAt = (ms) => {
      const when = new Date(ms);
      time.textContent = timeFmt.format(when);
      date.textContent = dateFmt.format(when);
    };
    const advanced = (elapsed) => {
      if (elapsed <= rushDur) return vr * elapsed;
      if (elapsed <= rushDur + decelDur) {
        const u = (elapsed - rushDur) / decelDur;
        const integ = u * u * u - 0.5 * u * u * u * u;
        return vr * rushDur + vr * u * decelDur + (1 - vr) * decelDur * integ;
      }
      return ahead + Math.min(coastDur, elapsed - rushDur - decelDur);
    };
    paintAt(from);
    pauseClock();
    const started = performance.now();
    const frame = (now) => {
      const elapsed = (now - started) / 1000;
      if (elapsed < rushDur + decelDur + coastDur) {
        paintAt(from + advanced(elapsed) * 1000);
        window.requestAnimationFrame(frame);
        return;
      }
      paintAt(from + span * 1000);
      skipGame(minutes);
      window.setTimeout(() => {
        layer.classList.add("out");
        window.setTimeout(() => {
          layer.remove();
          rushing = false;
          runClock();
        }, 240);
      }, 280);
    };
    window.requestAnimationFrame(frame);
  }

  function openSkip() {
    const old = document.getElementById("timeSkip");
    if (old) {
      old.remove();
      return;
    }
    if (ended) return;
    const panel = document.createElement("form");
    panel.id = "timeSkip";
    panel.className = "time-skip";
    const title = document.createElement("b");
    title.textContent = "Перемотать вперёд";
    const row = document.createElement("div");
    row.className = "time-skip-row";
    const hours = document.createElement("input");
    hours.type = "number";
    hours.min = "0";
    hours.max = "23";
    hours.value = "0";
    hours.setAttribute("aria-label", "Часы");
    const minutes = document.createElement("input");
    minutes.type = "number";
    minutes.min = "0";
    minutes.max = "59";
    minutes.value = "1";
    minutes.setAttribute("aria-label", "Минуты");
    const hourLabel = document.createElement("label");
    hourLabel.append(document.createTextNode("Часы"), hours);
    const minuteLabel = document.createElement("label");
    minuteLabel.append(document.createTextNode("Минуты"), minutes);
    row.append(hourLabel, minuteLabel);
    const note = document.createElement("p");
    note.textContent = "От 1 минуты до 23 часов 59 минут. Задержки схемы и жизнь канала сдвинутся вместе с часами.";
    const actions = document.createElement("div");
    actions.className = "time-skip-actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "ghost";
    cancel.textContent = "Отмена";
    const go = document.createElement("button");
    go.type = "submit";
    go.textContent = "Перемотать";
    const total = () => {
      const h = Math.max(0, Math.min(23, Math.round(Number(hours.value) || 0)));
      const m = Math.max(0, Math.min(59, Math.round(Number(minutes.value) || 0)));
      return h * 60 + m;
    };
    const paintGo = () => { go.disabled = total() < 1; };
    hours.addEventListener("input", paintGo);
    minutes.addEventListener("input", paintGo);
    paintGo();
    cancel.addEventListener("click", () => panel.remove());
    panel.addEventListener("submit", (event) => {
      event.preventDefault();
      const chosen = total();
      if (chosen < 1) return;
      panel.remove();
      rushClock(chosen);
    });
    actions.append(cancel, go);
    panel.append(title, row, note, actions);
    document.body.appendChild(panel);
    hours.focus();
  }

  function bindClockSkip() {
    const box = document.querySelector("footer .clock");
    if (!box || box.dataset.skip) return;
    box.dataset.skip = "1";
    box.tabIndex = 0;
    box.setAttribute("role", "button");
    box.setAttribute("aria-label", "Перемотать игровое время");
    const open = () => openSkip();
    box.addEventListener("click", open);
    box.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  }

  function deliver(node) {
    if (node.type === "chat") return deliverChat(node);
    if (node.type === "channel") return deliverChannel(node);
    if (node.type === "community" && node.kind === "event") return deliverCommunityEvent(node);
    if (node.type === "community") return deliverCommunity(node);
    if (node.type === "message") return deliverMessage(node);
    return deliverMail(node);
  }

  function deliverChat(node) {
    const act = node.chatAct === "add" || node.chatAct === "remove" ? node.chatAct : "create";
    const title = fill(node.subject || "") || "чат";
    if (act === "create") {
      const from = person(node.from) || { name: "НОРД", email: "" };
      const speaker = chatOf(node.from) || "director";
      if (window.Workplace && Workplace.openChannel) {
        Workplace.openChannel({
          id: `room-${node.id}`,
          title,
          owner: speaker,
          ownerName: from.name,
          members: (node.invite || []).map((id) => chatOf(id)).filter((id) => id && id !== speaker),
          player: node.invitePlayer !== false
        });
      }
      return;
    }
    const who = chatOf(node.to);
    if (window.Workplace && Workplace.changeGroup) {
      Workplace.changeGroup({
        title,
        act,
        person: who,
        personName: (person(node.to) || {}).name || ""
      });
    }
  }

  function chatFits(spec, act, fact) {
    const wanted = spec.act === "add" || spec.act === "remove" || spec.act === "create" ? spec.act : "create";
    if (wanted !== act) return false;
    const name = String(spec.subject || "").trim().toLowerCase();
    if (name) {
      const title = String(fact.title || "").trim().toLowerCase();
      const id = String(fact.chatId || "").toLowerCase();
      if (name !== title && name !== id) return false;
    }
    if (act === "create") {
      const need = spec.invite || [];
      if (!need.length) return true;
      const have = new Set(fact.members || []);
      return need.every((id) => have.has(chatOf(id)) || have.has(id));
    }
    if (!spec.to) return true;
    return fact.person === chatOf(spec.to) || fact.person === spec.to;
  }

  function onChat(act, fact) {
    fireExact("chat", (spec) => chatFits(spec, act, fact || {}));
  }

  function communityFits(spec, act, fact) {
    const wanted = spec.act || "create";
    if (spec.type !== "community" || wanted !== act) return false;
    const account = act === "login" || act === "logout" || act === "twofa" || act === "pin" || act === "sessions";
    if (account) return true;
    if (act !== "create") {
      const name = String(spec.subject || "").trim().toLowerCase();
      if (name && name !== String(fact.title || "").trim().toLowerCase()) return false;
    }
    if ((act === "add" || act === "remove" || act === "ban" || act === "restore" || act === "admin" || act === "unadmin") && spec.to && spec.to !== fact.person) return false;
    if ((act === "create" || act === "privacy") && (spec.kind === "public" || spec.kind === "private") && spec.kind !== fact.kind) return false;
    return true;
  }

  function onCommunity(act, fact) {
    const info = fact || {};
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null || !actionOpen(node)) return;
      const variants = (node.variants || []).length;
      const fits = [];
      const take = (owner) => specsOf(node, owner).forEach((spec) => {
        if (communityFits(spec, act, info)) fits.push(spec);
      });
      if (variants) node.variants.forEach((variant) => take(variant));
      else take(null);
      if (!fits.length) return;
      if (act === "create") {
        judgeCreate(node, fits, info, !!variants);
        return;
      }
      if (act === "post" || act === "comment") {
        const matched = fits.filter((spec) => filesFit(spec, info.files || []));
        classifyFits(node, matched, info.title || "", info.text || "", !!variants);
        return;
      }
      perform((item) => item.id === node.id, false, () => fits[0].pin || "");
    });
    if (act === "post") scoreChannelPost(info);
    if (act === "comment") scoreChannelReply(info);
    if (releaseScenes()) settle();
  }

  function createRule(spec) {
    const name = String(spec.subject || "").trim();
    const about = String(spec.about || "").trim();
    if (!name && !about) return "";
    const bits = [];
    if (name) bits.push(`Название должно соответствовать критерию: ${name}.`);
    else bits.push("Название может быть любым.");
    if (about) bits.push(`Если описание есть, оно должно соответствовать критерию: ${about}. Пустое описание подходит.`);
    else bits.push("Описание не проверяется.");
    return bits.join(" ");
  }

  function judgeCreate(node, fits, info, variants) {
    const ruled = fits.map((spec) => Object.assign({}, spec, { summary: createRule(spec) }));
    const title = String(info.title || "").trim();
    const about = String(info.about || "").trim();
    const text = `Название: ${title || "без названия"}\nОписание: ${about || "нет"}`;
    classifyFits(node, ruled, title, text, variants, () => wakeCommunityTalk());
  }

  function playerChannelLine() {
    const rooms = (state.tg && Array.isArray(state.tg.communities) ? state.tg.communities : []).filter((room) => room && room.player);
    if (!rooms.length) return "Своего канала у игрока пока нет.";
    return rooms.map((room) => {
      const title = String(room.title || "").trim() || "без названия";
      const about = String(room.about || "").trim();
      return `Канал игрока называется «${title}». Описание: ${about ? `«${about}»` : "нет"}.`;
    }).join(" ");
  }

  function wakeCommunityTalk() {
    nodes.forEach((node) => {
      if (node.kind !== "scene" || node.type !== "community" || fired[node.id] != null) return;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
      if (!bag || !bag.opened || bag.busy) return;
      if (winningOutcome(node)) return;
      replyInScene(node, bag, sceneSink(node, bag));
    });
  }

  function deliverMail(node) {
    const from = person(node.from) || { name: "НОРД", email: "nord@nord.example" };
    const me = player();
    const attached = attachedFiles(node.files);
    const text = `${fill(node.text)}${attached.names.length ? `\n\nВложения: ${attached.names.join(", ")}` : ""}`.trim();
    const to = [{ name: me.name, email: me.email }];
    const cc = [];
    if (node.kind === "scene") {
      sceneCast(node).forEach((member) => {
        const who = person(member.person);
        if (!who || !who.email || who.email === from.email || who.email === me.email) return;
        const card = { name: who.name, email: who.email };
        if (member.seat === "to") to.push(card);
        else cc.push(card);
      });
    } else if (emailOf(node.cc)) {
      cc.push({ name: (person(node.cc) || {}).name || "", email: emailOf(node.cc) });
    }
    const letter = {
      id: `play-${node.id}-${clock.now}`,
      folder: "inbox",
      boxes: ["inbox"],
      read: false,
      from: { name: from.name, email: from.email },
      to,
      cc,
      subject: fill(node.subject) || "(без темы)",
      stamp: stamp(),
      files: attached.ids,
      thread: [{ author: from.name, email: from.email, stamp: stamp(), text }]
    };
    state.letters = state.letters || [];
    state.letters.unshift(letter);
    persist();
    Desk.toast({ app: "mail", title: from.name, text: letter.subject, letterId: letter.id });
    if (document.querySelector('.win[data-app="mail"]')) Desk.paint("mail");
    Desk.refreshBadges();
    return letter;
  }

  const MESSAGE_ROOMS = { "c-general": 1, "c-sales": 1, "c-projects": 1, "c-it": 1, "c-hr": 1 };

  function isRoom(id) {
    if (!id) return false;
    if (MESSAGE_ROOMS[id] || String(id).startsWith("room-")) return true;
    const list = levelSettings().channels;
    return Array.isArray(list) && list.some((item) => item.id === id);
  }

  function deliverChannel(node) {
    const from = person(node.from) || { name: "НОРД", email: "" };
    const speaker = chatOf(node.from) || "director";
    const members = (node.invite || []).map((id) => chatOf(id)).filter((id) => id && id !== speaker);
    const attached = attachedFiles(node.files);
    const text = `${fill(node.text)}${attached.names.length ? `\n\nВложения: ${attached.names.join(", ")}` : ""}`.trim();
    if (window.Workplace && Workplace.openChannel) {
      Workplace.openChannel({
        id: `room-${node.id}`,
        title: fill(node.subject) || "канал",
        owner: speaker,
        ownerName: from.name,
        members,
        player: node.invitePlayer !== false,
        text,
        files: attached.ids
      });
    }
  }

  function deliverMessage(node) {
    const from = person(node.from) || { name: "НОРД", email: "" };
    const speaker = chatOf(node.from) || "director";
    if (String(node.room || "").startsWith("room-") && window.Workplace && Workplace.openChannel) {
      const source = nodes.find((item) => `room-${item.id}` === node.room);
      Workplace.openChannel({
        id: node.room,
        title: source ? (fill(source.subject) || "канал") : "канал",
        owner: source ? (chatOf(source.from) || speaker) : speaker,
        ownerName: source ? ((person(source.from) || {}).name || from.name) : from.name,
        members: source ? (source.invite || []).map((id) => chatOf(id)).filter((id) => id && id !== (chatOf(source.from) || speaker)) : [],
        player: !source || source.invitePlayer !== false
      });
    }
    const chat = isRoom(node.room) ? node.room : speaker;
    const attached = attachedFiles(node.files);
    const text = `${fill(node.text)}${attached.names.length ? `\n\nВложения: ${attached.names.join(", ")}` : ""}`.trim() || (attached.ids.length ? "" : "Сообщение");
    if (!state.chat) state.chat = {};
    const pack = state.chat[chat] || (state.chat[chat] = []);
    pack.push({ id: `play-${node.id}-${clock.now}`, who: speaker, name: from.name, text, at: stamp(), files: attached.ids });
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

  function adoptDirectory() {
    if (!window.NordEnvironment) return;
    const env = new URLSearchParams(location.search).get("env") || NordEnvironment.currentId();
    const resolved = NordEnvironment.resolve(env, diagram);
    diagram.settings = diagram.settings || {};
    diagram.settings.refine = resolved.refine;
    diagram.settings.channels = resolved.channels;
    diagram.settings.community = resolved.community;
    diagram.people = resolved.people;
    people = resolved.people;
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
    if (node && node.kind === "scene" && node.type === "community") releaseScenePost(node);
    if (node && (node.kind === "action" || node.kind === "scene")) creditTasks(node, pin || "");
    if (node && (node.kind === "action" || node.kind === "scene")) applyScaleEffects(node, pin || "");
    releaseScenes();
  }

  function scaleEffectsOf(node, pin) {
    const title = String(node.subject || node.summary || "").trim() || (node.kind === "scene" ? "Сцена" : "Действие");
    if (node.kind === "scene") {
      const outcomes = explicitOutcomes(node);
      if (outcomes) {
        const outcome = outcomes.find((item) => item.id === pin);
        return {
          list: outcome && Array.isArray(outcome.scales) ? outcome.scales : [],
          why: `${title} · ${String(outcome && outcome.name || "").trim() || "исход"}`
        };
      }
      return { list: Array.isArray(node.scales) ? node.scales : [], why: title };
    }
    if ((node.variants || []).length) {
      if (pin && pin !== "else") {
        const variant = node.variants.find((item) => item.id === pin);
        return {
          list: variant && Array.isArray(variant.scales) ? variant.scales : [],
          why: `${title} · ${String(variant && variant.name || "").trim() || "вариант"}`
        };
      }
      if (pin === "else") return { list: Array.isArray(node.elseScales) ? node.elseScales : [], why: `${title} · Иначе` };
      return { list: [], why: "" };
    }
    return { list: Array.isArray(node.scales) ? node.scales : [], why: title };
  }

  function applyScaleEffects(node, pin) {
    if (!state.stage) return;
    if (!Array.isArray(state.stage.scales) || !state.stage.scales.length) return;
    if (!Array.isArray(state.stage.scaleLog)) state.stage.scaleLog = [];
    const found = scaleEffectsOf(node, pin);
    let changed = false;
    found.list.forEach((effect) => {
      const delta = Number(effect && effect.delta) || 0;
      if (!effect || !effect.scale || !delta) return;
      const scale = state.stage.scales.find((item) => item.id === effect.scale);
      if (!scale) return;
      const before = Number(scale.value) || 0;
      scale.value = before + delta;
      state.stage.scaleLog.push({
        at: clock.now,
        name: scale.name || "Шкала",
        delta,
        before,
        after: scale.value,
        why: found.why
      });
      changed = true;
      flashScale(scale.name, delta);
    });
    if (!changed) return;
    persist();
    if (window.NordScaleDebug) NordScaleDebug.refresh();
  }

  function scaleClock(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  }

  function flashScale(name, delta) {
    const desk = document.getElementById("desk");
    if (!desk || !delta) return;
    let stack = document.getElementById("scalePops");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "scalePops";
      desk.appendChild(stack);
    }
    const pill = el("span", delta > 0 ? "scale-pop up" : "scale-pop down", `${delta > 0 ? "+" : "−"} ${name || "Шкала"}`);
    stack.appendChild(pill);
    window.setTimeout(() => {
      pill.remove();
      if (!stack.childElementCount) stack.remove();
    }, 5000);
  }

  function refreshScalePanel() {
    const now = document.getElementById("scaleNow");
    const log = document.getElementById("scaleLog");
    if (!now || !log) return;
    now.replaceChildren();
    const scales = state.stage && Array.isArray(state.stage.scales) ? state.stage.scales : [];
    if (!scales.length) now.appendChild(el("p", "", "В окружении нет шкал. Их добавляют на странице окружения, новый прогон подхватит старт."));
    else scales.forEach((scale) => now.appendChild(el("p", "", `${scale.name || "Шкала"}: ${Number(scale.value) || 0}`)));
    lifeDebugLines().forEach((line) => now.appendChild(el("p", "", line)));
    log.replaceChildren();
    const history = state.stage && Array.isArray(state.stage.scaleLog) ? state.stage.scaleLog : [];
    if (!history.length) {
      log.appendChild(el("p", "quiet", "Пока ничего не менялось."));
      return;
    }
    history.slice().reverse().forEach((item) => {
      const sign = item.delta > 0 ? `+${item.delta}` : String(item.delta);
      log.appendChild(el("p", "", `${scaleClock(item.at)} · ${item.why} → ${item.name} ${sign} (${item.before} → ${item.after})`));
    });
  }

  function toggleScalePanel() {
    const open = document.getElementById("scalePanel");
    if (open) {
      open.remove();
      return;
    }
    const panel = document.createElement("div");
    panel.id = "scalePanel";
    panel.appendChild(el("h2", "", "Шкалы"));
    panel.appendChild(el("div", "", ""));
    panel.lastChild.id = "scaleNow";
    panel.appendChild(el("div", "", ""));
    panel.lastChild.id = "scaleLog";
    document.getElementById("desk").appendChild(panel);
    refreshScalePanel();
  }

  function bindScaleDebug() {
    const button = document.getElementById("scaleBtn");
    if (!button || button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", toggleScalePanel);
  }

  function settle() {
    let guard = 0;
    let moved = true;
    while (moved && guard < 40) {
      moved = false;
      guard += 1;
      nodes.forEach((node) => {
        if (fired[node.id] != null || node.kind === "action" || node.kind === "life") return;
        if (node.kind === "scene") {
          const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
          const wasOpen = !!(bag && bag.opened);
          const nested = heldByScene(node.id);
          if (!boundLost(node) && (nestOpen(node) || ready(node) || (!nested && !incoming(node.id).length))) openScene(node);
          const now = state.stage && state.stage.scenes && state.stage.scenes[node.id];
          if (!wasOpen && now && now.opened) moved = true;
          return;
        }
        if (!ready(node)) return;
        mark(node.id);
        moved = true;
      });
      if (releaseScenes()) moved = true;
    }
    watchVpn();
  }

  function watchVpn() {
    const on = !!(state.vpn && state.vpn.on);
    vpnSeen = on;
    fireExact("vpn", (item) => !!item.vpnOn === on);
  }

  function perform(match, force, pinFor) {
    let hit = false;
    nodes.forEach((node) => {
      if (node.kind !== "action" || fired[node.id] != null || !match(node) || boundLost(node)) return;
      if (!force && !actionOpen(node)) return;
      mark(node.id, pinFor ? pinFor(node) : "");
      hit = true;
    });
    if (hit) settle();
  }

  function requiredIds() {
    const ids = [];
    nodes.forEach((node) => {
      if (node.kind !== "event" && node.kind !== "scene") return;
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
        summary: variant ? (variant.summary || owner.summary || "") : (node.summary || ""),
        contractor: owner.contractor || "",
        ok: owner.ok !== false,
        partyName: owner.partyName || "",
        inn: owner.inn || "",
        bank: owner.bank || "",
        bik: owner.bik || "",
        ks: owner.ks || "",
        rs: owner.rs || "",
        artifact: owner.artifact || "",
        paid: owner.paid !== false,
        files: Array.isArray(owner.files) ? owner.files.slice() : []
      }];
    const pin = variant ? variant.id : "";
    return raw.map((part, index) => ({
      key: `${pin || "card"}-${part.type || "mail"}-${index}`,
      pin,
      type: part.type || "mail",
      vpnOn: part.vpnOn !== false,
      act: part.act || (part.type === "community" ? "create" : part.type === "portal" ? "login" : "boot"),
      kind: part.kind === "private" ? "private" : part.kind === "public" ? "public" : "",
      to: part.to || "",
      cc: part.cc || "",
      tos: Array.isArray(part.tos) && part.tos.length ? part.tos.slice() : (part.to ? [part.to] : []),
      copies: Array.isArray(part.copies) && part.copies.length ? part.copies.slice() : (part.cc ? [part.cc] : []),
      subject: part.subject || "",
      summary: part.summary || "",
      about: part.about || "",
      contractor: part.contractor || "",
      ok: part.ok !== false,
      partyName: part.partyName || "",
      inn: part.inn || "",
      bank: part.bank || "",
      bik: part.bik || "",
      ks: part.ks || "",
      rs: part.rs || "",
      artifact: part.artifact || "",
      paid: part.paid !== false,
      files: Array.isArray(part.files) ? part.files.slice() : [],
      invite: Array.isArray(part.invite) ? part.invite.slice() : []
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

  function filesFit(spec, ids) {
    const need = Array.isArray(spec.files) ? spec.files : [];
    if (!need.length) return true;
    const have = (ids || []).map((id) => state.nodes[id] && state.nodes[id].artifactId).filter(Boolean);
    return need.every((id) => have.includes(id));
  }

  function mailFits(spec, letter) {
    const tos = (letter.to || []).map((item) => item.email);
    const copies = (letter.cc || []).map((item) => item.email);
    const needTo = Array.isArray(spec.tos) && spec.tos.length ? spec.tos : (spec.to ? [spec.to] : []);
    const needCc = Array.isArray(spec.copies) && spec.copies.length ? spec.copies : (spec.cc ? [spec.cc] : []);
    if (needTo.some((id) => !tos.includes(emailOf(id)))) return false;
    if (needCc.some((id) => !copies.includes(emailOf(id)))) return false;
    if (String(spec.subject || "").trim() && !sameText(fill(spec.subject), letter.subject)) return false;
    return true;
  }

  function classifyFits(node, fits, subject, text, allowElse, done) {
    const rich = fits.filter((item) => String(item.summary || "").trim());
    const plain = fits.filter((item) => !String(item.summary || "").trim());
    const finish = () => { if (typeof done === "function") done(); };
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
      finish();
    };
    if (!rich.length) {
      fireFit(plain[0] || null);
      finish();
      return;
    }
    if (!window.NordAI || !NordAI.enabled()) {
      fallback();
      return;
    }
    NordAI.classify({ subject, text, options: rich.map((item) => ({ id: item.key, about: item.summary })) }).then((result) => {
      if (ended || fired[node.id] != null) {
        finish();
        return;
      }
      const found = result && result.decided ? rich.find((item) => item.key === result.id) : null;
      if (found) fireFit(found);
      else if (result && result.decided) fireFit(plain[0] || null);
      else fallback();
      if (result && result.decided) finish();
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

  function sceneTalkOnly(channel, address) {
    let settled = false;
    let live = false;
    nodes.forEach((node) => {
      if (node.kind !== "scene") return;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
      if (!bag || !bag.opened || boundLost(node) || !sceneHit(node, channel, address)) return;
      if (fired[node.id] == null) live = true;
      else settled = true;
    });
    return settled && !live;
  }

  function onSent(letter) {
    const text = playerText(letter);
    const mine = player().email;
    const people = (letter.to || []).concat(letter.cc || []);
    if (letter.from && letter.from.email && letter.from.email !== mine) people.push(letter.from);
    const addresses = [];
    const seenMail = new Set();
    people.forEach((item) => {
      const email = item && item.email;
      if (!email || email === mine || seenMail.has(email)) return;
      seenMail.add(email);
      addresses.push(email);
    });
    const talkOnly = addresses.length > 0 && addresses.every((email) => sceneTalkOnly("mail", email));
    if (!talkOnly) {
      const plain = [];
      nodes.forEach((node) => {
        if (node.kind !== "action" || fired[node.id] != null || !actionOpen(node)) return;
        if ((node.variants || []).length) {
          const fits = [];
          node.variants.forEach((variant) => specsOf(node, variant).forEach((spec) => {
            if (spec.type === "mail" && mailFits(spec, letter)) fits.push(spec);
          }));
          const matched = fits.filter((spec) => filesFit(spec, letter.files));
          if (fits.length) classifyFits(node, matched, letter.subject, text, true);
          return;
        }
        const fits = specsOf(node).filter((spec) => spec.type === "mail" && mailFits(spec, letter));
        const matched = fits.filter((spec) => filesFit(spec, letter.files));
        if (fits.length) classifyFits(node, matched, letter.subject, text, false);
      });
      chooseContent(plain, letter.subject, text);
    }
    const once = new Set();
    addresses.forEach((email) => {
      sceneTurn("mail", email, text, letter.sentFiles || letter.files, { letterId: letter.id, seen: once });
    });
  }

  function deliverCommunityEvent(node) {
    if (!window.Workplace || !Workplace.communityApply) return;
    const acts = ["dm", "create", "post", "comment", "add", "remove", "ban", "restore", "admin", "unadmin", "privacy"];
    const act = acts.includes(node.communityAct) ? node.communityAct : "create";
    const from = person(node.from) || { name: "Сообщество" };
    const attached = attachedFiles(node.files);
    Workplace.communityApply({
      act,
      id: `tg-${node.id}`,
      who: node.from,
      name: from.name,
      title: fill(node.subject || ""),
      kind: node.communityKind === "private" ? "private" : "public",
      text: fill(node.text || ""),
      members: Array.isArray(node.invite) ? node.invite.slice() : [],
      player: node.invitePlayer !== false,
      owner: node.playerOwner === true ? "you" : "",
      person: node.to || "",
      file: communityFile(attached)
    });
  }

  function deliverCommunity(node) {
    const from = person(node.from) || { name: "Сообщество" };
    const attached = attachedFiles(node.files);
    const text = `${fill(node.text)}${attached.names.length ? `\n\nВложения: ${attached.names.join(", ")}` : ""}`.trim();
    if (!window.Workplace || !Workplace.communitySay) return null;
    const bag = node.kind === "scene" ? sceneState(node) : null;
    const postId = bag && node.room ? (bag.communityPost || "") : "";
    if (node.kind === "scene" && node.room && !postId) return null;
    const said = Workplace.communitySay({
      who: node.from,
      name: from.name,
      text: text || "Сообщение",
      room: node.room || node.from,
      postId,
      commentOnly: !!(node.kind === "scene" && node.room),
      file: communityFile(attached)
    });
    return said ? { id: said } : null;
  }

  function communityFile(attached) {
    const id = attached && attached.ids && attached.ids[0];
    const file = id && state.nodes && state.nodes[id];
    return file ? { id, name: file.name, kind: file.kind || "", preview: file.preview || "" } : null;
  }

  function handleCommunity(id, line, postId) {
    const text = line && line.text ? line.text : "";
    let hit = false;
    nodes.forEach((node) => {
      if (node.kind !== "scene" || node.type !== "community" || boundLost(node)) return;
      const bag = sceneState(node);
      if (!bag.opened || bag.waitPost || !sceneHit(node, "community", id)) return;
      if (node.room && bag.communityPost && postId && postId !== bag.communityPost) return;
      hit = true;
    });
    if (!hit) return false;
    sceneTurn("community", id, text, line && line.file ? [line.file.id] : (line && line.files), { address: id, postId: postId || "" });
    return true;
  }

  function handleChat(id, line) {
    const text = line && line.text ? line.text : "";
    if (!sceneTalkOnly("message", id)) {
      const plain = [];
      nodes.forEach((node) => {
        if (node.kind !== "action" || fired[node.id] != null || !actionOpen(node)) return;
        if ((node.variants || []).length) {
          const fits = [];
          node.variants.forEach((variant) => specsOf(node, variant).forEach((spec) => {
            if (spec.type === "message" && chatOf(spec.to) === id) fits.push(spec);
          }));
          const matched = fits.filter((spec) => filesFit(spec, line && line.files));
          if (fits.length) classifyFits(node, matched, "", text, true);
          return;
        }
        const fits = specsOf(node).filter((spec) => spec.type === "message" && chatOf(spec.to) === id);
        const matched = fits.filter((spec) => filesFit(spec, line && line.files));
        if (fits.length) classifyFits(node, matched, "", text, false);
      });
      chooseContent(plain, "", text);
    }
    sceneTurn("message", id, text, line && line.files, { address: id });
    return true;
  }

  function handleChannel(id, line) {
    const text = line && line.text ? line.text : "";
    sceneTurn("channel", id, text, line && line.files, { address: id });
    return true;
  }

  function sync() {
    watchVpn();
    if (releaseScenes()) settle();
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
    const roster = [];
    contacts.splice(0, contacts.length);
    people.forEach((human) => {
      contacts.push({ dept: human.dept || "", name: human.name, email: human.email, avatar: human.avatar || "" });
      if (!emails[human.email]) {
        const id = `d${String(human.id).replace(/[^a-z0-9]/gi, "")}`;
        emails[human.email] = id;
        directory[id] = { name: human.name, role: human.employee ? (human.dept || "Сотрудник") : "Вне компании", city: "", avatar: human.avatar || "" };
      }
      if (emails[human.email]) roster.push(emails[human.email]);
    });
    directory._roster = roster;
  }

  function applyChannels() {
    if (!window.Workplace || !Workplace.applyLevelChannels) return;
    const list = levelSettings().channels;
    if (!Array.isArray(list)) {
      Workplace.applyLevelChannels(null);
      return;
    }
    Workplace.applyLevelChannels(list.map((item) => ({
      id: item.id,
      title: item.title,
      members: (item.members || []).map((id) => chatOf(id)).filter(Boolean)
    })));
  }

  function prepare() {
    adoptDirectory();
    if (!state.stage) state.stage = { portalIn: false, password: "", login: "", sessionsKilled: false };
    if (state.name) state.stage.login = loginOf();
    if (!state.stage.password) state.stage.password = portalPassword();
    if (!state.vpn) state.vpn = { code: "", on: false };
    if (!state.playReady) {
      state.letters = [];
      state.groups = [];
      state.tg = null;
      state.tgCatalog = null;
      state.makingChat = null;
      state.mailUi = { folder: "inbox", letter: "", mode: "read", view: "mail", compose: null };
      applyStart();
      state.stage.scales = window.NordEnvironment ? NordEnvironment.scales().map((item) => ({ id: item.id, name: item.name || "Шкала", value: Number(item.start) || 0 })) : [];
      state.stage.scaleLog = [];
      state.playReady = true;
      persist();
    } else if (!(state.tg && state.tg.auth && state.tg.auth.left)) {
      state.stage.communityIn = levelSettings().communityStart === true;
    }
    applyChannels();
    applyCommunity();
  }

  function playerChannels() {
    return levelSettings().playerChannels !== false;
  }

  function lifeCards() {
    return nodes.filter((node) => node && node.kind === "life");
  }

  function communityRooms() {
    return state.tg && Array.isArray(state.tg.communities) ? state.tg.communities : [];
  }

  function roomById(id) {
    return communityRooms().find((room) => room && room.id === id) || null;
  }

  function lifeCardFor(room) {
    if (!room) return null;
    const cards = lifeCards();
    const named = cards.find((card) => card.channel && card.channel !== "player" && card.channel === room.id);
    if (named) return named;
    if (room.player) return cards.find((card) => !card.channel || card.channel === "player") || null;
    return null;
  }

  function lifeBag() {
    if (!state.stage) state.stage = {};
    if (!state.stage.life || !state.stage.life.channels) state.stage.life = { channels: {} };
    return state.stage.life;
  }

  function lifeNum(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function lifeState(card, room) {
    const bag = lifeBag();
    let row = bag.channels[card.id];
    if (!row) {
      row = bag.channels[card.id] = {
        level: lifeNum(card.startLevel, 0),
        pool: 0,
        goodAt: [],
        ignores: {},
        rareMarked: false,
        tone: ""
      };
      room.subscribers = Math.max(0, Math.round(lifeNum(card.startSubs, 0)));
      persist();
    }
    if (!Array.isArray(row.goodAt)) row.goodAt = [];
    if (!row.ignores) row.ignores = {};
    if (!Number.isFinite(Number(row.level))) row.level = 0;
    if (!Number.isFinite(Number(room.subscribers))) room.subscribers = Math.max(0, Math.round(lifeNum(card.startSubs, 0)));
    return row;
  }

  function shiftLevel(card, room, delta) {
    const amount = Number(delta) || 0;
    if (!card || !room || !amount) return;
    const row = lifeState(card, room);
    row.level = (Number(row.level) || 0) + amount;
    persist();
    if (window.NordScaleDebug) NordScaleDebug.refresh();
  }

  function lifePercent(value) {
    return Math.min(100, Math.max(0, lifeNum(value, 0))) / 100;
  }

  function applyLifeScales(bucket, why) {
    (bucket && Array.isArray(bucket.scales) ? bucket.scales : []).forEach((effect) => {
      if (effect) shiftScale(effect.scale, effect.delta, why);
    });
  }

  function stampReach(card, room, post, sharePercent) {
    if (!post) return;
    const subs = Math.max(0, Math.round(lifeNum(room.subscribers, 0)));
    const commenters = new Set((post.comments || []).map((item) => item && item.who).filter(Boolean)).size;
    const views = Math.max(commenters, Math.round(subs * lifePercent(card.viewShare)));
    const shares = Math.round(views * lifePercent(sharePercent));
    if (!post.reachAt) post.reachAt = gameNow();
    post.reachGoal = { views, shares };
    if (typeof post.views !== "number") post.views = Math.min(views, commenters);
    if (typeof post.shares !== "number") post.shares = 0;
    if (post.views > views) post.views = views;
    if (post.shares > shares) post.shares = shares;
    persist();
  }

  function lifeBucket(card, group, id) {
    if (!id) return null;
    const key = group + id.charAt(0).toUpperCase() + id.slice(1);
    return card[key] && typeof card[key] === "object" ? card[key] : null;
  }

  function channelBrief(room) {
    const title = String(room && room.title || "").trim() || "без названия";
    const about = String(room && room.about || "").trim();
    return `Канал «${title}». Описание: ${about || "нет"}.`;
  }

  function lifeOptions(card, group) {
    return ["good", "neutral", "bad"].map((id) => {
      const bucket = lifeBucket(card, group, id);
      const about = bucket ? String(bucket.about || "").trim() : "";
      return about ? { id, about } : null;
    }).filter(Boolean);
  }

  function lifeWords(text) {
    return String(text || "").toLowerCase().replace(/ё/g, "е").split(/[^a-zа-я0-9]+/i).filter((word) => word.length > 3);
  }

  function lifeRepeats(text, prior) {
    const words = lifeWords(text);
    if (words.length < 8) return false;
    const mine = new Set(words);
    return prior.some((old) => {
      const other = lifeWords(old);
      if (other.length < 8) return false;
      let shared = 0;
      other.forEach((word) => { if (mine.has(word)) shared += 1; });
      const base = Math.min(mine.size, new Set(other).size);
      return base > 0 && shared / base >= 0.65;
    });
  }

  function notePoll(card, room, post, bucketId) {
    if (!post || !post.poll) return;
    const row = lifeState(card, room);
    const windowSeconds = Math.max(0, lifeNum(card.pollWindow, 300));
    if (windowSeconds && row.pollAt && clock.now - row.pollAt < windowSeconds) shiftLevel(card, room, lifeNum(card.pollPace, -0.5));
    row.pollAt = clock.now;
    let share = lifeNum(card.pollAnswer, 40);
    const bucket = bucketId && bucketId !== "repeat" ? lifeBucket(card, "poll", bucketId) : null;
    if (bucket) {
      const name = bucketId === "good" ? "хороший" : bucketId === "bad" ? "негативный" : "нейтральный";
      applyLifeScales(bucket, `Жизнь канала · опрос · ${name}`);
      shiftLevel(card, room, bucket.level);
      share = lifeNum(bucket.share, share);
    }
    if (window.Workplace && Workplace.planPoll) Workplace.planPoll(room.id, post.id, bucketId || "", share);
  }

  function scoreChannelPost(info) {
    const room = roomById(info && info.roomId);
    const card = lifeCardFor(room);
    const posts = (room && room.posts) || [];
    const post = (info && info.postId && posts.find((item) => item.id === info.postId)) || posts[posts.length - 1];
    if (!room || !post || post.scored) return;
    if (!card) {
      if (post.poll && window.Workplace && Workplace.planPoll) Workplace.planPoll(room.id, post.id, "", 40);
      return;
    }
    post.scored = true;
    const text = String((info && info.text) || post.text || "").trim();
    lifeState(card, room);
    if (typeof post.views !== "number") stampReach(card, room, post, 0);
    const prior = posts.filter((item) => item !== post).slice(-4).map((item) => String(item.text || "").trim()).filter(Boolean);
    const packed = `${channelBrief(room)}\n\nНовый пост:\n${text}`;
    const options = lifeOptions(card, post.poll ? "poll" : "post").map((item) => ({ id: item.id, about: item.about }));
    const repeatAbout = String(card.repeatAbout || "").trim();
    if (repeatAbout && lifeRepeats(text, prior)) {
      const sample = prior.map((item) => item.slice(0, 80)).join(" / ");
      options.push({ id: "repeat", about: `Почти тот же текст, что уже был, а не просто та же тема. Уже было: ${sample}. ${repeatAbout}` });
    }
    const finish = (id) => {
      if (!lifeCardFor(room)) return;
      if (post.poll) {
        notePoll(card, room, post, id);
        return;
      }
      const row = lifeState(card, room);
      if (id === "repeat") {
        const bucket = card.repeat || {};
        applyLifeScales(bucket, "Жизнь канала · повтор поста");
        shiftLevel(card, room, bucket.level);
        stampReach(card, room, post, bucket.share);
      } else {
      const bucket = lifeBucket(card, "post", id);
      if (bucket) {
        const name = id === "good" ? "хороший" : id === "bad" ? "негативный" : "нейтральный";
        applyLifeScales(bucket, `Жизнь канала · пост · ${name}`);
        shiftLevel(card, room, bucket.level);
        if (id === "good") {
          const windowSeconds = Math.max(0, lifeNum(card.windowSeconds, 0));
          const recent = windowSeconds && row.goodAt.some((at) => clock.now - at <= windowSeconds);
          row.goodAt.push(clock.now);
          row.rareMarked = false;
          if (recent) shiftLevel(card, room, card.paceLevel);
        }
        stampReach(card, room, post, bucket.share);
      } else stampReach(card, room, post, 0);
      }
    };
    if (!text || !options.length || !window.NordAI || !NordAI.enabled()) {
      finish("");
      return;
    }
    NordAI.classify({ subject: room.title || "", text: packed, options }).then((result) => finish(result && result.decided ? result.id : ""));
  }

  function scoreChannelReply(info) {
    const room = roomById(info && info.roomId);
    const card = lifeCardFor(room);
    if (!card || !room) return;
    const text = String(info && info.text || "").trim();
    const options = lifeOptions(card, "comment");
    if (!text || !options.length || !window.NordAI || !NordAI.enabled()) return;
    const packed = `${channelBrief(room)}\n\nКомментарий игрока:\n${text}`;
    NordAI.classify({ subject: "", text: packed, options }).then((result) => {
      if (!lifeCardFor(room)) return;
      const id = result && result.decided ? result.id : "";
      const bucket = lifeBucket(card, "comment", id);
      if (!bucket) return;
      const row = lifeState(card, room);
      row.tone = id === "good" ? "доброжелательный" : id === "bad" ? "жёсткий" : "нейтральный";
      applyLifeScales(bucket, `Жизнь канала · комментарий · ${row.tone}`);
      shiftLevel(card, room, bucket.level);
    });
  }

  function tickChannelLife(seconds) {
    const span = Math.max(1, Math.round(Number(seconds) || 1));
    const rooms = communityRooms();
    if (!rooms.length || !lifeCards().length) return;
    let changed = false;
    rooms.forEach((room) => {
      const card = lifeCardFor(room);
      if (!card) return;
      const row = lifeState(card, room);
      const perLevel = lifeNum(card.perLevel, 0);
      row.pool = (Number(row.pool) || 0) + ((row.level * perLevel) / 60) * effectiveSeconds(span, hourTable(card));
      let subs = Math.max(0, Math.round(lifeNum(room.subscribers, 0)));
      const before = subs;
      while (row.pool >= 1) {
        row.pool -= 1;
        subs += 1;
        changed = true;
      }
      while (row.pool <= -1 && subs > 0) {
        row.pool += 1;
        subs -= 1;
        changed = true;
      }
      room.subscribers = subs;
      if (subs > before && window.Workplace && Workplace.arriveSubscribers) Workplace.arriveSubscribers(room, subs - before);
      if (subs < before && window.Workplace && Workplace.leaveSubscribers) Workplace.leaveSubscribers(room, before - subs);
      const ignoreSeconds = Math.max(0, lifeNum(card.ignoreSeconds, 0));
      if (ignoreSeconds) {
        (room.posts || []).forEach((post) => {
          (post.comments || []).forEach((comment) => {
            if (!comment || comment.who === "you" || row.ignores[comment.id]) return;
            const later = (post.comments || []).some((item) => item.who === "you" && (item.ts || 0) >= (comment.ts || 0));
            if (later) {
              row.ignores[comment.id] = true;
              return;
            }
            if (gameNow() - (comment.ts || gameNow()) < ignoreSeconds * 1000) return;
            row.ignores[comment.id] = true;
            row.tone = "проигнорировал комментарий";
            shiftLevel(card, room, card.ignoreLevel);
          });
        });
      }
      const windowSeconds = Math.max(0, lifeNum(card.windowSeconds, 0));
      if (windowSeconds && row.goodAt.length && !row.rareMarked) {
        const last = row.goodAt[row.goodAt.length - 1];
        if (clock.now - last > windowSeconds) {
          row.rareMarked = true;
          shiftLevel(card, room, card.rareLevel);
        }
      }
    });
    if (changed) {
      persist();
      if (window.NordScaleDebug) NordScaleDebug.refresh();
    }
  }

  function channelDigest(roomId) {
    const rooms = (roomId ? [roomById(roomId)] : communityRooms()).filter((room) => room && lifeCardFor(room));
    if (!rooms.length) return "";
    return rooms.slice(0, 3).map((room) => {
      const card = lifeCardFor(room);
      const posts = (room.posts || []).slice(-3);
      const lines = posts.map((post) => {
        const body = String(post.text || "").trim() || "без текста";
        const reach = typeof post.views === "number" ? ` Просмотры: ${post.views}, пересылки: ${post.shares || 0}.` : "";
        return `Пост: ${body}.${reach}`;
      });
      const tone = (lifeBag().channels[card.id] || {}).tone;
      const subs = Math.max(0, Math.round(lifeNum(room.subscribers, 0)));
      return [`Канал «${room.title || "Канал"}», подписчиков: ${subs}.`, lines.join(" "), tone ? `Последний комментарий игрока: ${tone}.` : ""].filter(Boolean).join(" ");
    }).join(" ");
  }

  function channelAside(roomId) {
    const room = roomId ? roomById(roomId) : null;
    const card = lifeCardFor(room);
    if (!card || !room) return channelDigest(roomId);
    const row = lifeState(card, room);
    const mood = row.level < lifeNum(card.quietBelow, 0)
      ? "Сейчас каналу мало отклика: не ставь реакцию и не пиши, если тебя не спросили и не отметили."
      : row.level >= lifeNum(card.talkAbove, 0)
        ? "Каналу живо: можно ответить, реакцию ставь чуть смелее, чем обычно."
        : "";
    return [channelDigest(room.id), mood].filter(Boolean).join(" ");
  }

  function channelCrowd(room) {
    const card = lifeCardFor(room);
    if (!card || !room) return null;
    const row = lifeState(card, room);
    if (row.level < lifeNum(card.quietBelow, 0)) return { speakers: 0, thread: 0, quiet: true };
    if (row.level >= lifeNum(card.talkAbove, 0)) return { speakers: 3, thread: 2, quiet: false };
    return { speakers: 1, thread: 1, quiet: false };
  }

  function lifeDebugLines() {
    return lifeCards().map((card) => {
      const row = lifeBag().channels[card.id];
      if (!row) return "";
      const room = communityRooms().find((item) => lifeCardFor(item) === card);
      const name = room && room.title ? room.title : (!card.channel || card.channel === "player" ? "Канал игрока" : "Канал");
      const subs = room ? Math.max(0, Math.round(lifeNum(room.subscribers, 0))) : 0;
      return `${name}: уровень ${Math.round(row.level * 100) / 100} · ${subs} подписчиков`;
    }).filter(Boolean);
  }

  function applyCommunity() {
    const community = levelSettings().community;
    if (!state.playReady) return;
    if (state.tg) return;
    state.tgCatalog = community && Array.isArray(community.people) ? community : null;
  }

  function applyStart() {
    const settings = levelSettings();
    if (!state.stage) state.stage = { portalIn: false, password: "", login: "", sessionsKilled: false };
    state.stage.portalIn = settings.portalStart === true;
    state.stage.communityIn = settings.communityStart === true;
    state.stage.gameOrigin = readOrigin(settings);
    if (!state.vpn) state.vpn = { code: "", on: false };
    if (settings.vpnCodeSet === true) {
      state.vpn.code = vpnCode();
      state.vpn.on = settings.vpnOn === true;
    } else {
      state.vpn.code = "";
      state.vpn.on = false;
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
    const onDesk = levelSettings().tasksWhen === "always" || !!(state.stage && state.stage.portalIn);
    if (!desk || !bag.tasks.length || !onDesk) return;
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

  function contractorKey(item, index) {
    if (item && item.id) return item.id;
    const slug = String((item && (item.inn || item.name)) || "x").replace(/[^\wа-яё]+/gi, "").slice(0, 24);
    return `co-${index}-${slug || "x"}`;
  }

  function catalogContractors() {
    const extra = diagram.portal && Array.isArray(diagram.portal.contractors) ? diagram.portal.contractors : [];
    const defaults = window.NordEnvironment ? (NordEnvironment.directory().portal.contractors || []) : (window.NordPortalData && Array.isArray(NordPortalData.contractors) ? NordPortalData.contractors : []);
    return extra.map((item, index) => Object.assign({}, item, { pick: `level:${item.id || contractorKey(item, index)}` })).concat(defaults.map((item, index) => Object.assign({}, item, { pick: item.id || `base:${index}` })));
  }

  function sameParty(left, right) {
    const clean = (value) => String(value || "").toLowerCase().replace(/ё/g, "е").replace(/[«»"“”]/g, "").replace(/\s+/g, " ").trim();
    return clean(left) === clean(right);
  }

  function sameCode(left, right) {
    return String(left || "").replace(/\s+/g, "") === String(right || "").replace(/\s+/g, "");
  }

  function onContractorCheck(node, verdict) {
    const bill = node && node.bill;
    if (!bill || !verdict) return;
    const people = catalogContractors();
    fireExact("portal", (spec) => {
      if (spec.act !== "check" || !spec.contractor) return false;
      const person = people.find((item) => item.pick === spec.contractor);
      if (!person || !sameParty(person.name, bill.supplier)) return false;
      return spec.ok === (verdict.kind === "ok");
    });
  }

  function onContractorAdd(record) {
    if (!record) return;
    fireExact("portal", (spec) => spec.act === "add"
      && sameParty(spec.partyName, record.name)
      && sameCode(spec.inn, record.inn)
      && sameParty(spec.bank, record.bank)
      && sameCode(spec.bik, record.bik)
      && sameCode(spec.ks, record.ks)
      && sameCode(spec.rs, record.rs));
  }

  function onInvoicePaid(node, passed) {
    if (!node) return;
    const artifactId = node.artifactId || "";
    fireExact("portal", (spec) => spec.act === "pay" && spec.artifact && spec.artifact === artifactId && spec.paid === !!passed);
  }

  function artifactName(item) {
    if (item.kind === "file") {
      const format = ["pdf", "doc", "xls", "exe"].includes(item.format) ? item.format : "pdf";
      const raw = String(item.name || "Файл").trim();
      return new RegExp(`\\.${format}$`, "i").test(raw) ? raw : `${raw}.${format}`;
    }
    return `Счёт ${item.number || item.id}.pdf`;
  }

  function materializeArtifact(bill, parent) {
    if (!bill || !bill.id || !state.nodes) return "";
    const id = `bill-${bill.id}`;
    if (!state.nodes[id]) {
      const base = { id, type: "file", name: artifactName(bill), parent, artifactId: bill.id };
      if (bill.kind === "file") {
        state.nodes[id] = Object.assign(base, {
          kind: ["pdf", "doc", "xls", "exe"].includes(bill.format) ? bill.format : "pdf",
          sealed: true,
          note: "Этот файл нельзя открыть."
        });
      } else {
        const amount = Number(bill.sum);
        state.nodes[id] = Object.assign(base, {
          kind: "pdf",
          bill: {
            number: bill.number || "",
            supplier: bill.supplier || "",
            inn: bill.inn || "",
            bank: bill.bank || "",
            bik: bill.bik || "",
            ks: bill.ks || "",
            rs: bill.rs || "",
            services: Array.isArray(bill.services) ? bill.services : [],
            sum: Number.isFinite(amount) ? `${amount.toLocaleString("ru-RU")} ₽` : String(bill.sum || "")
          }
        });
      }
    } else {
      if (!state.nodes[id].artifactId) state.nodes[id].artifactId = bill.id;
      if (bill.kind !== "file" && !state.nodes[id].bill) {
        const amount = Number(bill.sum);
        state.nodes[id].bill = {
          number: bill.number || "",
          supplier: bill.supplier || "",
          inn: bill.inn || "",
          bank: bill.bank || "",
          bik: bill.bik || "",
          ks: bill.ks || "",
          rs: bill.rs || "",
          services: Array.isArray(bill.services) ? bill.services : [],
          sum: Number.isFinite(amount) ? `${amount.toLocaleString("ru-RU")} ₽` : String(bill.sum || "")
        };
      }
    }
    return id;
  }

  function attachedFiles(list) {
    const names = [];
    const ids = [];
    const artifacts = Array.isArray(diagram.artifacts) ? diagram.artifacts : [];
    (list || []).forEach((item) => {
      const artifact = artifacts.find((entry) => entry.id === item);
      if (!artifact) {
        if (item) names.push(item);
        return;
      }
      const id = materializeArtifact(artifact, artifact.inDownloads ? "downloads" : "attachments");
      if (id) ids.push(id);
    });
    return { names, ids };
  }

  function placeBills() {
    const bills = Array.isArray(diagram.artifacts) ? diagram.artifacts : [];
    if (!state.nodes) return;
    let changed = false;
    bills.forEach((bill) => {
      if (!bill || !bill.inDownloads || !bill.id) return;
      const id = `bill-${bill.id}`;
      const had = state.nodes[id] && state.nodes[id].artifactId && (bill.kind === "file" || state.nodes[id].bill);
      materializeArtifact(bill, "downloads");
      if (!had) changed = true;
    });
    if (changed) persist();
  }

  const SCENE_PERSONAS = ["hr", "director", "assistant", "colleague", "it", "security", "support", "ilya", "oleg", "misha", "fraud-m", "fraud-f"];

  function sceneState(node) {
    if (!state.stage) state.stage = {};
    if (!state.stage.scenes) state.stage.scenes = {};
    if (!state.stage.scenes[node.id]) state.stage.scenes[node.id] = { opened: false, files: [], textOk: false, lines: [] };
    return state.stage.scenes[node.id];
  }

  function artifactLabel(id) {
    const found = (diagram.artifacts || []).find((item) => item.id === id);
    if (!found) return "";
    if (found.kind === "file") {
      const raw = String(found.name || "Файл").trim();
      return found.format && !new RegExp(`\\.${found.format}$`, "i").test(raw) ? `${raw}.${found.format}` : raw;
    }
    return `Счёт ${found.number || found.id}.pdf`;
  }

  function sentArtifacts(ids) {
    return (ids || []).map((id) => state.nodes[id] && state.nodes[id].artifactId).filter(Boolean);
  }

  const SCENE_CHANNELS = {
    "c-general": "#общий",
    "c-sales": "#продажи",
    "c-projects": "#проектный-офис",
    "c-it": "#it",
    "c-hr": "#кадры"
  };

  function sceneCast(node) {
    return Array.isArray(node.cast) ? node.cast.filter((item) => item && item.person) : [];
  }

  function communityPrompt(id, fallback) {
    const own = String(fallback || "").trim();
    if (own) return own;
    const human = person(id);
    return human && human.prompt ? String(human.prompt) : "";
  }

  function sceneSpeakers(node) {
    const lead = {
      id: "lead",
      person: node.from || "",
      persona: node.type === "community" ? "community" : (node.persona || "hr"),
      prompt: node.type === "community" ? communityPrompt(node.from, node.prompt) : (node.prompt || ""),
      timeWatch: node.timeWatch === true,
      quiet: Array.isArray(node.quiet) ? node.quiet : []
    };
    return [lead].concat(sceneCast(node).map((item) => ({
      id: item.id,
      person: item.person,
      persona: node.type === "community" ? "community" : (item.persona || "hr"),
      prompt: node.type === "community" ? communityPrompt(item.person, item.prompt) : (item.prompt || ""),
      timeWatch: item.timeWatch === true,
      quiet: Array.isArray(item.quiet) ? item.quiet : [],
      seat: item.seat === "to" ? "to" : "cc"
    })));
  }

  function replySpeaker(node) {
    const all = sceneSpeakers(node);
    return all.find((item) => item.id === node.replyId) || all[0];
  }

  function personBanned(roomId, personId) {
    if (!roomId || !personId) return false;
    const tg = Desk.state && Desk.state.tg;
    const room = tg && (tg.communities || []).find((item) => item.id === roomId);
    return !!(room && (room.banned || []).includes(personId));
  }

  function speakerAwake(node, speaker) {
    if (!speaker) return false;
    if (node.type === "community" && node.room && personBanned(node.room, speaker.person)) return false;
    if (fired[node.id] == null) return true;
    return !(speaker.quiet || []).includes(taken[node.id] || "");
  }

  function voiceOf(speaker) {
    if (speaker && speaker.persona === "community") return "community";
    return speaker && SCENE_PERSONAS.includes(speaker.persona) ? speaker.persona : "hr";
  }

  function sceneLists(node) {
    const peopleIds = sceneSpeakers(node).map((item) => item.person).filter(Boolean);
    if (node.type === "community") {
      if (node.room) return { mail: [], dm: [], channels: [], community: [node.room] };
      return { mail: [], dm: [], channels: [], community: peopleIds };
    }
    if (node.type === "message") {
      if (isRoom(node.room)) return { mail: [], dm: [], channels: [node.room], community: [] };
      return { mail: [], dm: peopleIds, channels: [], community: [] };
    }
    return { mail: peopleIds, dm: [], channels: [], community: [] };
  }

  function livePieces(owner) {
    return (owner.actionGroups || []).map((group) => (group.actions || []).filter((id) => nodes.some((item) => item.id === id && (item.kind === "action" || item.kind === "scene")))).filter((ids) => ids.length);
  }

  function boundActions(owner) {
    return livePieces(owner).length > 0;
  }

  function actionsDone(owner) {
    const groups = livePieces(owner);
    if (!groups.length) return false;
    return groups.some((ids) => ids.every((id) => fired[id] != null));
  }

  function filesReady(owner, bag) {
    const expect = owner.expectFiles || [];
    if (!expect.length) return true;
    return expect.every((id) => bag.files.includes(id));
  }

  function liveStates(owner) {
    return (owner.states || []).filter((item) => item && item.kind);
  }

  function stateMet(item) {
    if (!item || !item.kind) return false;
    if (item.kind === "vpn") return !!(state.vpn && state.vpn.on) === (item.on !== false);
    if (item.kind === "twofa") {
      const auth = state.tg && state.tg.auth;
      return !!(auth && auth.twoFactor) === (item.on !== false);
    }
    if (item.kind === "communityIn") {
      const auth = state.tg && state.tg.auth;
      const inside = auth ? !!auth.in : !!(state.stage && state.stage.communityIn);
      return inside === (item.on !== false);
    }
    if (item.kind === "privacy") {
      const access = item.access === "public" ? "public" : "private";
      const name = String(item.subject || "").trim().toLowerCase();
      const rooms = (state.tg && Array.isArray(state.tg.communities) ? state.tg.communities : []).filter((room) => room && (!name || String(room.title || "").trim().toLowerCase() === name));
      return rooms.some((room) => (room.kind === "private" ? "private" : "public") === access);
    }
    if (item.kind === "scale") {
      const scales = state.stage && state.stage.scales;
      const scale = scales && scales.find((row) => row.id === item.scale);
      if (!scale) return false;
      const minText = String(item.min ?? "").trim();
      const maxText = String(item.max ?? "").trim();
      if (!minText && !maxText) return false;
      const value = Number(scale.value) || 0;
      if (minText) {
        const min = Number(minText);
        if (!Number.isFinite(min) || value < min) return false;
      }
      if (maxText) {
        const max = Number(maxText);
        if (!Number.isFinite(max) || value > max) return false;
      }
      return true;
    }
    return false;
  }

  function stateText(item) {
    if (item.kind === "vpn") return item.on === false ? "VPN выключен" : "VPN включён";
    if (item.kind === "twofa") return item.on === false ? "второй фактор выключен" : "второй фактор включён";
    if (item.kind === "communityIn") return item.on === false ? "из сообщества вышли" : "в сообществе выполнен вход";
    if (item.kind === "privacy") {
      const access = item.access === "public" ? "публичное" : "приватное";
      const name = String(item.subject || "").trim();
      return name ? `«${name}» ${access}` : `канал ${access}`;
    }
    if (item.kind === "scale") {
      const scales = state.stage && state.stage.scales;
      const scale = scales && scales.find((row) => row.id === item.scale);
      const name = (scale && scale.name) || "шкала";
      const min = String(item.min ?? "").trim();
      const max = String(item.max ?? "").trim();
      if (min && max) return `${name} от ${min} до ${max}`;
      if (min) return `${name} от ${min}`;
      if (max) return `${name} до ${max}`;
      return `${name} без границ`;
    }
    return "состояние";
  }

  function stateReport(owner) {
    const list = liveStates(owner);
    if (!list.length) return "";
    return `Состояния: ${list.map((item) => `${stateText(item)} — ${stateMet(item) ? "да" : "нет"}`).join(", ")}.`;
  }

  function statesReady(owner) {
    const list = liveStates(owner);
    if (!list.length) return true;
    return list.every(stateMet);
  }

  function ownerMet(owner, bag) {
    const wantsFiles = (owner.expectFiles || []).length > 0;
    const wantsActions = boundActions(owner);
    const wantsStates = liveStates(owner).length > 0;
    if (!wantsFiles && !wantsActions && !wantsStates) return false;
    return filesReady(owner, bag) && (!wantsActions || actionsDone(owner)) && statesReady(owner);
  }

  function winningOutcome(node) {
    const bag = sceneState(node);
    if (!bag.opened || fired[node.id] != null) return null;
    const outcomes = explicitOutcomes(node);
    if (outcomes) return outcomes.find((outcome) => ownerMet(outcome, bag)) || null;
    return ownerMet(node, bag) ? { id: "" } : null;
  }

  function actionLabel(id) {
    const node = nodes.find((item) => item.id === id);
    if (!node) return "Действие";
    const name = String(node.summary || node.subject || "").trim();
    if (name) return name;
    if (node.type === "vpn") return "VPN";
    if (node.type === "pc") return "ПК";
    if (node.type === "portal") return "Портал";
    if (node.type === "message") return "Сообщение";
    if (node.type === "mail") return "Письмо";
    return "Действие";
  }

  function pieceLabel(id) {
    const node = nodes.find((item) => item.id === id);
    if (node && node.kind === "scene") return `Сцена «${String(node.subject || "").trim() || "Сцена"}»`;
    return actionLabel(id);
  }

  function pieceState(id) {
    const node = nodes.find((item) => item.id === id);
    if (node && node.kind === "scene") return fired[id] != null ? "завершена" : "ещё нет";
    return fired[id] != null ? "сделано" : "ещё нет";
  }

  function actionReport(owner) {
    const groups = livePieces(owner);
    if (!groups.length) return "";
    return groups.map((ids, index) => {
      const bits = ids.map((id) => `${pieceLabel(id)} — ${pieceState(id)}`);
      return groups.length > 1 ? `Набор ${index + 1} (достаточно любого набора, внутри нужны все): ${bits.join(", ")}` : `Нужны все: ${bits.join(", ")}`;
    }).join(". ");
  }

  function heldByScene(id) {
    return nodes.some((host) => host.kind === "scene" && host.id !== id && [host].concat(explicitOutcomes(host) || []).some((owner) => (owner.actionGroups || []).some((group) => (group.actions || []).includes(id))));
  }

  function groupHas(owner, id) {
    return !!owner && (owner.actionGroups || []).some((group) => (group.actions || []).includes(id));
  }

  function boundLost(node) {
    const hosts = nodes.filter((host) => host.kind === "scene" && host.id !== node.id && [host].concat(explicitOutcomes(host) || []).some((owner) => groupHas(owner, node.id)));
    if (!hosts.length) return false;
    return hosts.every((host) => {
      if (fired[host.id] == null) return false;
      const outcomes = explicitOutcomes(host);
      if (!outcomes) return false;
      const winner = outcomes.find((item) => item.id === (taken[host.id] || ""));
      return !groupHas(winner, node.id);
    });
  }

  function nestOpen(node) {
    return nodes.some((host) => {
      if (host.kind !== "scene" || host.id === node.id) return false;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[host.id];
      if (!bag || !bag.opened || fired[host.id] != null) return false;
      return [host].concat(explicitOutcomes(host) || []).some((owner) => (owner.actionGroups || []).some((group) => (group.actions || []).includes(node.id)));
    });
  }

  function releaseScenes() {
    let moved = false;
    nodes.forEach((node) => {
      if (node.kind !== "scene") return;
      const winner = winningOutcome(node);
      if (!winner || fired[node.id] != null) return;
      mark(node.id, winner.id || "");
      moved = true;
    });
    return moved;
  }

  function sceneHit(node, channel, address) {
    const lists = sceneLists(node);
    if (channel === "mail") return lists.mail.some((id) => emailOf(id) === address);
    if (channel === "channel") return lists.channels.includes(address);
    if (channel === "community") return (lists.community || []).includes(address);
    return lists.dm.some((id) => chatOf(id) === address);
  }

  function placeLabel(sink) {
    if (!sink) return "";
    if (sink.channel === "mail") return "почта";
    if (sink.channel === "community") return person(sink.address) ? "личные сообщения" : "сообщество";
    if (sink.channel === "channel") {
      const titled = window.Workplace && Workplace.channelTitle && Workplace.channelTitle(sink.address);
      return titled || SCENE_CHANNELS[sink.address] || "канал";
    }
    return "личное сообщение";
  }

  function channelPosts(node) {
    const tg = Desk.state && Desk.state.tg;
    const room = tg && (tg.communities || []).find((item) => item.id === node.room);
    return ((room && room.posts) || []).slice();
  }

  function newestPost(posts) {
    return posts.reduce((best, post, index) => {
      if (!best) return { post, index };
      const ts = Number(post.ts) || 0;
      const bestTs = Number(best.post.ts) || 0;
      if (ts > bestTs || (ts === bestTs && index > best.index)) return { post, index };
      return best;
    }, null);
  }

  function anchorScenePost(node, bag) {
    if (!node || node.type !== "community" || !node.room || !bag) return "";
    const posts = channelPosts(node);
    if (!posts.length) return "";
    const random = node.postWhere === "random";
    let post = null;
    if (random && bag.communityPost) post = posts.find((item) => item.id === bag.communityPost) || null;
    if (!post && random) post = posts[Math.floor(Math.random() * posts.length)];
    if (!post && !random && bag.sceneSpoke && bag.communityPost) post = posts.find((item) => item.id === bag.communityPost) || null;
    if (!post) {
      const picked = newestPost(posts);
      post = picked && picked.post;
    }
    if (!post) return "";
    if (bag.communityPost && bag.communityPost !== post.id) {
      posts.forEach((item) => { if (item.id === bag.communityPost && item.sceneId === node.id) item.sceneId = ""; });
    }
    bag.communityPost = post.id;
    post.sceneId = node.id;
    return post.id;
  }

  function releaseScenePost(node) {
    const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
    const postId = bag && bag.communityPost;
    const tg = Desk.state && Desk.state.tg;
    if (!postId || !tg) return;
    (tg.communities || []).some((room) => (room.posts || []).some((post) => {
      if (post.id !== postId || post.sceneId !== node.id) return false;
      post.sceneId = "";
      return true;
    }));
  }

  function beginSceneTalk(node, bag) {
    if (node.type === "community" && node.room) anchorScenePost(node, bag);
    const blocked = node.type === "community" && node.room && personBanned(node.room, node.from);
    if (!blocked) {
      const sent = deliver(node);
      if (node.type === "community") {
        if (node.room) bag.sceneSpoke = true;
        if (sent && sent.id && node.room) bag.communityPost = bag.communityPost || sent.id;
      } else if (sent && sent.id) bag.letterId = sent.id;
      const speaker = person(node.from);
      bag.lines.push({ from: "them", who: voiceOf({ persona: node.persona }), name: speaker && speaker.name || "", text: fill(node.text || "") });
    } else if (node.type === "community" && node.room) bag.sceneSpoke = true;
    if (blocked || String(node.text || "").trim()) scheduleTalk(node, bag, ["lead"]);
  }

  function openScene(node) {
    const bag = sceneState(node);
    if (bag.opened || fired[node.id] != null || boundLost(node)) return;
    if (incoming(node.id).length && !ready(node) && !nestOpen(node)) return;
    bag.opened = true;
    bag.startedAt = clock.now;
    bag.quietAt = clock.now;
    addJournalTasks(node);
    if (node.type === "community" && node.room) anchorScenePost(node, bag);
    if (node.type === "community" && node.room && !bag.communityPost) {
      bag.waitPost = true;
      persist();
      return;
    }
    if (node.start === "player") {
      persist();
      return;
    }
    beginSceneTalk(node, bag);
    persist();
  }

  function releaseWaitingPosts() {
    nodes.forEach((node) => {
      if (node.kind !== "scene" || node.type !== "community" || !node.room) return;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
      if (!bag || !bag.waitPost || !bag.opened || bag.communityPost) return;
      if (!anchorScenePost(node, bag)) return;
      bag.waitPost = false;
      if (node.start !== "player") beginSceneTalk(node, bag);
      persist();
    });
  }

  function hold(bag) {
    bag.jobs = (bag.jobs || 0) + 1;
    bag.busy = true;
    return () => {
      bag.jobs = Math.max(0, (bag.jobs || 1) - 1);
      bag.busy = bag.jobs > 0;
    };
  }

  function scheduleTalk(node, bag, said) {
    bag.said = said || [];
    const alive = sceneSpeakers(node).filter((speaker) => speaker.person && speakerAwake(node, speaker));
    const pending = alive.filter((speaker) => !bag.said.includes(speaker.id));
    const inThread = node.type === "community" && node.room;
    if (!pending.length && inThread && fired[node.id] == null && alive.length > 1) {
      const budget = bag.talkLeft == null ? 8 : bag.talkLeft;
      if ((bag.lines || []).length < budget) {
        bag.said = [];
        bag.talkAt = clock.now + 5;
        return;
      }
    }
    bag.talkAt = pending.length ? clock.now + 5 : 0;
  }

  function nextTalker(node, bag) {
    const said = bag.said || [];
    const pending = sceneSpeakers(node).filter((speaker) => speaker.person && speakerAwake(node, speaker) && !said.includes(speaker.id));
    if (sceneSpeakers(node).filter((speaker) => speaker.person).length < 2 || !pending.length) return null;
    const last = bag.lines[bag.lines.length - 1];
    const other = pending.find((speaker) => {
      const named = person(speaker.person);
      return !last || !last.name || !named || named.name !== last.name;
    });
    return other || pending[0];
  }

  function fitPrompt(prompt, room) {
    if (prompt.length <= room) return prompt;
    const cut = prompt.slice(0, room);
    const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    if (sentence > room * 0.5) return cut.slice(0, sentence + 1);
    return cut.trim();
  }

  function sceneNote(node, promptText) {
    const bag = sceneState(node);
    const prompt = String(promptText != null ? promptText : node.prompt || "").trim();
    if (fired[node.id] != null) {
      const outcomes = explicitOutcomes(node);
      const chosen = outcomes ? (outcomes.find((item) => item.id === taken[node.id]) || null) : null;
      const title = chosen ? String(chosen.name || "").trim() : "";
      const ledger = [
        "Исход уже выбран игрой и больше не меняется.",
        title ? `Засчитан исход «${title}».` : "Исход засчитан.",
        node.type === "community" ? playerChannelLine() : "",
        node.type === "community" ? channelDigest() : "",
        "Ответь на последнюю реплику коротко и по-человечески. Можно просто поговорить. Ничего не проси, не напоминай про файлы и действия и не начинай новую проверку."
      ].filter(Boolean).join(" ");
      const room = Math.max(0, 2000 - ledger.length - 1);
      return [fitPrompt(prompt, room), ledger].filter(Boolean).join(" ").slice(0, 2000);
    }
    const winner = winningOutcome(node);
    const owners = explicitOutcomes(node) || [node];
    const known = new Set(owners.reduce((all, owner) => all.concat(owner.expectFiles || []), []));
    const extra = bag.files.filter((id) => !known.has(id)).map((id) => artifactLabel(id) || id).filter(Boolean);
    const blocks = owners.map((owner, index) => {
      const name = String(owner.name || "").trim() || (owners.length > 1 ? `Исход ${index + 1}` : "Исход");
      const expect = owner.expectFiles || [];
      const missing = expect.filter((id) => !bag.files.includes(id));
      const have = expect.filter((id) => !missing.includes(id)).map((id) => artifactLabel(id)).filter(Boolean);
      const lack = missing.map((id) => artifactLabel(id) || id).filter(Boolean);
      const ready = ownerMet(owner, bag);
      return [
        `${index + 1}. ${name}: ${ready ? "выполнен" : "ещё нет"}.`,
        expect.length ? `Файлы есть: ${have.join(", ") || "ничего"}. Не хватает: ${lack.join(", ") || "ничего"}.` : "",
        actionReport(owner),
        stateReport(owner)
      ].filter(Boolean).join(" ");
    });
    const title = winner ? (String(winner.name || "").trim() || "исход") : "";
    const offer = (node.offerFiles || []).map((id) => artifactLabel(id)).filter(Boolean);
    const channel = node.type === "community" ? playerChannelLine() : "";
    const digest = node.type === "community" ? channelDigest() : "";
    const unmetChannel = channel && channel !== "Своего канала у игрока пока нет." && !winner
      ? "Если в этом учёте создание канала ещё не сделано, название или описание не подошли под критерий."
      : "";
    const ledger = [
      "Учёт исхода — факт. Исход выбирает игра, не ты. Называй эти файлы. Не говори, что ещё проверишь.",
      channel,
      digest,
      unmetChannel,
      winner
        ? `Сработал исход «${title}». Поблагодари в контексте разговора. Если напишут ещё, отвечай по-человечески и ничего больше не проси.`
        : "Исход ещё не выбран. Спроси только то, чего не хватает.",
      offer.length ? `Можно приложить только эти файлы: ${offer.join(", ")}. Если прикладываешь, в конце реплики с новой строки напиши ФАЙЛ: и точное имя из этого списка. Каждый файл — отдельной строкой. Если не прикладываешь, не пиши слово ФАЙЛ.` : "",
      extra.length ? `Лишнее, не зачитывать: ${extra.join(", ")}.` : "",
      blocks.join(" ")
    ].filter(Boolean).join(" ");
    const room = Math.max(0, 2000 - ledger.length - (prompt ? 1 : 0));
    const kept = fitPrompt(prompt, room);
    return [kept, ledger].filter(Boolean).join(" ").slice(0, 2000);
  }

  function ledgerReply(node) {
    if (fired[node.id] != null) return "Хорошо, я на связи.";
    if (winningOutcome(node)) return "Спасибо, этого достаточно.";
    const owner = (explicitOutcomes(node) || [node])[0];
    const bag = sceneState(node);
    const lack = (owner.expectFiles || []).filter((id) => !bag.files.includes(id)).map((id) => artifactLabel(id)).filter(Boolean);
    if (lack.length) return `Пока не хватает: ${lack.join(", ")}.`;
    return "Поняла. Я на связи по этому письму.";
  }

  function takeOffer(node, text) {
    const names = new Map();
    (node.offerFiles || []).forEach((id) => {
      const label = artifactLabel(id);
      if (label) names.set(label.toLowerCase(), id);
    });
    const kept = [];
    const files = [];
    String(text || "").split(/\n/).forEach((line) => {
      const mark = line.trim().match(/^файл\s*:\s*(.+)$/i);
      if (!mark) {
        kept.push(line);
        return;
      }
      const wanted = mark[1].trim().replace(/[.。]+$/, "").toLowerCase();
      const id = names.get(wanted);
      if (id && !files.includes(id)) files.push(id);
    });
    return { text: kept.join("\n").trim(), files };
  }

  function pushSceneReply(node, answer, sink, fileIds, speaker) {
    const voice = speaker || replySpeaker(node);
    const from = person(voice.person) || { name: "НОРД", email: "nord@nord.example" };
    const persona = voiceOf(voice);
    const attached = attachedFiles(fileIds);
    const channel = sink && sink.channel;
    if (channel === "community" && window.Workplace && Workplace.communitySay) {
      Workplace.communitySay({
        who: voice.person,
        name: from.name,
        text: answer,
        room: sink.address,
        postId: sink.postId || "",
        file: communityFile(attached)
      });
      Desk.refreshBadges();
      return;
    }
    if (channel === "message" || channel === "channel") {
      const room = sink.address;
      if (!state.chat) state.chat = {};
      const pack = state.chat[room] || (state.chat[room] = []);
      pack.push({ id: `scene-${node.id}-${Date.now()}`, who: chatOf(voice.person) || persona, name: from.name, text: answer, at: stamp(), files: attached.ids });
      Desk.toast({ app: "messenger", chat: room, title: from.name, text: answer.slice(0, 72) });
      if (document.querySelector('.win[data-app="messenger"]')) Desk.paint("messenger");
    } else {
      const me = player();
      const bag = sceneState(node);
      const letterId = (sink && sink.letterId) || bag.letterId;
      const existing = (state.letters || []).find((item) => item.id === letterId && item.folder !== "trash" && item.folder !== "spam");
      if (existing) {
        existing.thread = existing.thread || [];
        existing.thread.push({ author: from.name, email: from.email, stamp: stamp(), text: answer });
        existing.files = Array.from(new Set([...(existing.files || []), ...attached.ids]));
        existing.read = false;
        existing.stamp = stamp();
        existing.boxes = Array.from(new Set([...(existing.boxes || ["inbox"]), "inbox"]));
        state.letters = [existing, ...(state.letters || []).filter((item) => item.id !== existing.id)];
        Desk.toast({ app: "mail", title: from.name, text: existing.subject, letterId: existing.id });
        if (document.querySelector('.win[data-app="mail"]')) Desk.paint("mail");
      } else {
        const letter = {
          id: `scene-${node.id}-${Date.now()}`,
          folder: "inbox",
          boxes: ["inbox"],
          read: false,
          from: { name: from.name, email: from.email },
          to: [{ name: me.name, email: me.email }],
          cc: [],
          subject: node.subject ? `Re: ${fill(node.subject)}` : "Ответ",
          stamp: stamp(),
          files: attached.ids,
          thread: [{ author: from.name, email: from.email, stamp: stamp(), text: answer }]
        };
        state.letters = state.letters || [];
        state.letters.unshift(letter);
        Desk.toast({ app: "mail", title: from.name, text: letter.subject, letterId: letter.id });
        if (document.querySelector('.win[data-app="mail"]')) Desk.paint("mail");
      }
    }
    Desk.refreshBadges();
  }

  function absorbScene(node, text, got, sink) {
    const bag = sceneState(node);
    got.forEach((id) => { if (!bag.files.includes(id)) bag.files.push(id); });
    const spoken = String(text || "").trim();
    const attached = got.map((id) => artifactLabel(id) || id).filter(Boolean);
    const where = placeLabel(sink);
    const line = [where ? `(${where})` : "", spoken, attached.length ? `Вложения: ${attached.join(", ")}.` : ""].filter(Boolean).join(" ");
    if (sink && sink.letterId) bag.letterId = sink.letterId;
    if (node.type === "community" && node.room && sink && sink.postId && !bag.communityPost) bag.communityPost = sink.postId;
    bag.playerAt = clock.now;
    bag.sentMarks = [];
    bag.heard = {};
    bag.turn = (bag.turn || 0) + 1;
    bag.talkAt = 0;
    if (line) bag.lines.push({ from: "you", text: line });
    if (node.type === "community" && node.room) bag.talkLeft = bag.lines.length + 8;
    replyInScene(node, bag, sink);
  }

  function replyInScene(node, bag, sink) {
    const winner = winningOutcome(node);
    const speaker = replySpeaker(node);
    const persona = voiceOf(speaker);
    if (!speakerAwake(node, speaker)) {
      if (boundLost(node)) return;
      if (winner) mark(node.id, winner.id || "");
      scheduleTalk(node, bag, []);
      persist();
      settle();
      return;
    }
    const finish = (answer) => {
      if (boundLost(node)) return;
      const picked = takeOffer(node, answer);
      const line = picked.text || ledgerReply(node);
      const named = person(speaker.person);
      bag.lines.push({ from: "them", who: persona, name: named && named.name || "", text: line });
      pushSceneReply(node, line, sink, picked.files, speaker);
      if (winner) mark(node.id, winner.id || "");
      scheduleTalk(node, bag, [speaker.id]);
      persist();
      settle();
    };
    const release = hold(bag);
    if (!window.NordAI || !NordAI.enabled()) {
      finish(ledgerReply(node));
      release();
      return;
    }
    NordAI.reply({
      personaId: persona,
      player: state.name,
      channel: sink && sink.channel && sink.channel !== "mail" ? "chat" : "mail",
      note: sceneNote(node, speaker.prompt),
      messages: sceneMessages(bag, persona)
    }).then((res) => {
      if (res && res.ignore) return;
      finish(res && res.text);
    }).finally(release);
  }

  function promptMarks(node) {
    const prompt = String(node.prompt || "");
    const marks = [];
    prompt.replace(/(\d+)\s*сек/gi, (_, n) => { marks.push(Math.round(Number(n))); return _; });
    prompt.replace(/(\d+)\s*мин/gi, (_, n) => { marks.push(Math.round(Number(n) * 60)); return _; });
    return Array.from(new Set(marks.filter((n) => n > 0))).sort((a, b) => a - b);
  }

  function sceneSink(node, bag) {
    if (node.type === "community") return { channel: "community", address: node.room || node.from, postId: bag.communityPost || "" };
    if (node.type === "message") {
      if (isRoom(node.room)) return { channel: "channel", address: node.room };
      return { channel: "message", address: chatOf(node.from) };
    }
    return { channel: "mail", letterId: bag.letterId };
  }

  function askTime(node, bag, mark, speaker) {
    if (bag.busy || ended || !bag.lines.length || !speakerAwake(node, speaker)) return;
    const release = hold(bag);
    const heard = bag.heard || (bag.heard = {});
    heard[speaker.id] = (heard[speaker.id] || []).concat(mark);
    const persona = voiceOf(speaker);
    const sink = sceneSink(node, bag);
    const silent = bag.playerAt == null ? Math.max(0, clock.now - (bag.startedAt || clock.now)) : Math.max(0, clock.now - bag.playerAt);
    const prompt = String(speaker.prompt || "").trim();
    NordAI.reply({
      personaId: persona,
      player: state.name,
      channel: sink.channel === "mail" ? "mail" : "chat",
      note: [fitPrompt(prompt, 1400), fired[node.id] != null ? "Исход уже выбран. Ничего не проси." : "", `Игрок молчит уже ${silent} с. Только что вышел срок ${mark} с из ситуации. Напиши одну реплику по этому новому поводу. Не повторяй прошлые письма и не пиши, если этот срок ни о чём не просит.`].filter(Boolean).join(" "),
      messages: sceneMessages(bag, persona)
    }).then((res) => {
      const text = res && !res.ignore ? String(res.text || "").trim() : "";
      if (!text || /^silence$/i.test(text) || ended || boundLost(node) || !speakerAwake(node, speaker)) return;
      const picked = takeOffer(node, text);
      if (!picked.text) return;
      const named = person(speaker.person);
      bag.lines.push({ from: "them", who: persona, name: named && named.name || "", text: picked.text });
      bag.nudgeAt = clock.now;
      pushSceneReply(node, picked.text, sink, picked.files, speaker);
      scheduleTalk(node, bag, [speaker.id]);
      persist();
    }).finally(release);
  }

  function sceneMessages(bag, persona) {
    return (bag.lines || []).slice(-8).map((item) => ({
      from: item.from === "you" ? "you" : (item.who || persona),
      role: item.from === "you" ? "user" : "assistant",
      text: item.from === "you" || !item.name ? item.text : `${item.name}: ${item.text}`
    }));
  }

  function talkNote(node, speaker) {
    const names = sceneSpeakers(node).map((item) => (person(item.person) || {}).name).filter(Boolean);
    const aside = [
      names.length ? `Общая переписка: ${names.join(", ")}.` : "Общая переписка.",
      "Ответь на последнюю реплику от своего лица. Одно сообщение. Не повторяй уже сказанное.",
      "Игрок может вклиниться в любой момент."
    ].join(" ");
    const prompt = String(speaker.prompt || "").trim();
    const room = Math.max(0, 2000 - aside.length - 1);
    return [fitPrompt(prompt, room), aside].filter(Boolean).join(" ").slice(0, 2000);
  }

  function askTalk(node, bag, speaker) {
    if (bag.busy || ended || boundLost(node) || !speakerAwake(node, speaker)) return;
    const release = hold(bag);
    const turn = bag.turn || 0;
    const persona = voiceOf(speaker);
    const sink = sceneSink(node, bag);
    NordAI.reply({
      personaId: persona,
      player: state.name,
      channel: sink.channel === "mail" ? "mail" : "chat",
      note: talkNote(node, speaker),
      messages: sceneMessages(bag, persona)
    }).then((res) => {
      const text = res && !res.ignore ? String(res.text || "").trim() : "";
      if ((bag.turn || 0) !== turn || !text || /^silence$/i.test(text) || ended || boundLost(node) || !speakerAwake(node, speaker)) {
        if ((bag.turn || 0) === turn) scheduleTalk(node, bag, (bag.said || []).concat(speaker.id));
        return;
      }
      const picked = takeOffer(node, text);
      if (!picked.text) {
        scheduleTalk(node, bag, (bag.said || []).concat(speaker.id));
        return;
      }
      const named = person(speaker.person);
      bag.lines.push({ from: "them", who: persona, name: named && named.name || "", text: picked.text });
      pushSceneReply(node, picked.text, sink, picked.files, speaker);
      scheduleTalk(node, bag, (bag.said || []).concat(speaker.id));
      persist();
    }).finally(release);
  }

  function tickTalkScenes() {
    if (ended || !window.NordAI || !NordAI.enabled()) return;
    nodes.forEach((node) => {
      if (node.kind !== "scene" || boundLost(node)) return;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
      if (!bag || !bag.opened || bag.busy || !bag.talkAt || clock.now < bag.talkAt) return;
      const speaker = nextTalker(node, bag);
      bag.talkAt = 0;
      if (!speaker) return;
      askTalk(node, bag, speaker);
    });
  }

  function tickTimeScenes() {
    if (ended || !window.NordAI || !NordAI.enabled()) return;
    nodes.forEach((node) => {
      if (node.kind !== "scene" || boundLost(node)) return;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[node.id];
      if (!bag || !bag.opened || bag.busy || !bag.lines.length) return;
      const silent = bag.playerAt == null ? clock.now - (bag.startedAt || 0) : clock.now - bag.playerAt;
      const heard = bag.heard || {};
      sceneSpeakers(node).some((speaker) => {
        if (!speaker.timeWatch || !speakerAwake(node, speaker)) return false;
        const marks = promptMarks({ prompt: speaker.prompt });
        const sent = heard[speaker.id] || [];
        const due = marks.find((mark) => silent >= mark && !sent.includes(mark));
        if (due == null) return false;
        askTime(node, bag, due, speaker);
        return true;
      });
    });
  }

  function sceneTurn(channel, address, text, fileIds, sink) {
    if (!address) return;
    const seen = sink && sink.seen;
    nodes.forEach((node) => {
      if (node.kind !== "scene" || boundLost(node)) return;
      if (seen && seen.has(node.id)) return;
      const bag = sceneState(node);
      if (!bag.opened || bag.waitPost || !sceneHit(node, channel, address)) return;
      if (node.type === "community" && bag.communityPost && sink && sink.postId && sink.postId !== bag.communityPost) return;
      if (seen) seen.add(node.id);
      absorbScene(node, text, sentArtifacts(fileIds), Object.assign({ channel, address }, sink || {}));
    });
  }

  function begin() {
    if (started) return;
    started = true;
    placeBills();
    if (state.stage) state.stage.login = loginOf();
    if (state.stage && !String(state.stage.password || "").trim()) state.stage.password = portalPassword();
    vpnSeen = !!(state.vpn && state.vpn.on);
    clock.now = 0;
    if (!state.stage) state.stage = {};
    if (!state.stage.gameOrigin) state.stage.gameOrigin = readOrigin(levelSettings());
    bindClockSkip();
    paintGameClock();
    fireExact("pc", (item) => (item.act || "boot") === "boot", true);
    refreshTasks();
    settle();
    if (ended) return;
    runClock();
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
    portalContent() { return diagram.portal || { invoices: [], contractors: [] }; },
    onContractorCheck,
    onContractorAdd,
    onInvoicePaid,
    richText(text) { return el("p", "", fill(text)); },
    paintBrowser() { return false; },
    handleCommunity,
    sceneHolds(id) {
      if (!id || fired[id] != null) return false;
      const bag = state.stage && state.stage.scenes && state.stage.scenes[id];
      return !!(bag && bag.opened);
    },
    handleChat,
    handleChannel,
    onChat,
    onCommunity,
    playerChannels,
    channelAside,
    channelCrowd,
    scoreChannelPost,
    gameNow,
    effectiveSeconds,
    lifeHours(room) { return hourTable(lifeCardFor(room)); },
    gameDate,
    onSent,
    note() { return ""; },
    sync,
    vpnCode
  };

  window.NordScaleDebug = { refresh: refreshScalePanel };
  bindScaleDebug();
  window.addEventListener("load", () => {
    bindScaleDebug();
    if (state.onboardingDone) begin();
  });
  adoptDirectory();
}());

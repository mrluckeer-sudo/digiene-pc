(function workplace() {
  const Desk = window.Desk;
  const { state, persist } = Desk;
  const FIXED = new Set(["disk", "desktop", "docs", "downloads", "trash"]);
  const ME = { email: "user@nord.example" };

  const CONTACTS = [
    { dept: "Дирекция", name: "Ирина Сергеевна Лебедева", email: "i.lebedeva@nord.example", avatar: "assets/people/woman_2.png" },
    { dept: "Дирекция", name: "Павел Игоревич Орлов", email: "p.orlov@nord.example", avatar: "assets/people/man_3.png" },
    { dept: "Продажи", name: "Михаил Андреевич Соколов", email: "m.sokolov@nord.example", avatar: "assets/people/man_1.png" },
    { dept: "Проектный офис", name: "Марина Олеговна Котова", email: "m.kotova@nord.example", avatar: "assets/people/woman_1.png" },
    { dept: "IT", name: "Сергей Павлович Плотников", email: "s.plotnikov@nord.example", avatar: "assets/people/man_4.png" },
    { dept: "Кадры", name: "Ольга Викторовна Репина", email: "o.repina@nord.example", avatar: "assets/people/woman_3.png" },
    { dept: "Информационная безопасность", name: "Кирилл Денисович Антонов", email: "k.antonov@nord.example", avatar: "assets/people/man_2.png" }
  ];

  let serial = 1;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function img(src) {
    const node = document.createElement("img");
    node.src = src;
    node.alt = "";
    return node;
  }

  function uid(prefix) {
    serial += 1;
    return `${prefix}${Date.now().toString(36)}${serial}`;
  }

  function me() {
    const name = [state.name, state.surname].filter((part) => part && String(part).trim()).join(" ").trim();
    const email = window.NORD_STAGE === "1" && state.stage && state.stage.login ? `${state.stage.login}@nord.example` : ME.email;
    return { name: name || "Вы", email };
  }

  function gameMs() {
    if (window.NORD_PLAY && window.Stage1 && typeof Stage1.gameNow === "function") return Stage1.gameNow();
    return Date.now();
  }

  function nowStamp() {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(gameMs()));
  }

  function seedNodes() {
    return {
      disk: { id: "disk", type: "drive", name: "Диск", parent: null },
      desktop: { id: "desktop", type: "folder", name: "Рабочий стол", parent: "disk" },
      docs: { id: "docs", type: "folder", name: "Документы", parent: "disk" },
      downloads: { id: "downloads", type: "folder", name: "Загрузки", parent: "disk" },
      trash: { id: "trash", type: "folder", name: "Корзина", parent: "disk" },
      invoice: { id: "invoice", type: "file", name: "Счёт УЧ-1042.pdf", parent: "docs", kind: "pdf", preview: "assets/docs/preview-invoice.png" },
      form: { id: "form", type: "file", name: "Форма кадров.pdf", parent: "docs", kind: "pdf", preview: "assets/docs/preview-form.png" },
      rules: { id: "rules", type: "file", name: "Регламент платежей.doc", parent: "docs", kind: "doc", note: "Реквизиты сверяют с договором на портале. Письмо с «новыми реквизитами» само по себе ничего не меняет." },
      exe: { id: "exe", type: "file", name: "Клиент обновления.exe", parent: "docs", kind: "exe", note: "Это установщик не с портала. В тренажёре он не запускается." }
    };
  }

  function seedLetters() {
    return [
      {
        id: "director",
        folder: "inbox",
        read: false,
        from: { name: "Ирина Лебедева", email: "i.lebedeva@nord.example" },
        to: [{ name: "Вы", email: ME.email }],
        cc: [],
        subject: "Срочно, пока есть связь",
        stamp: "20 ноября, 10:14",
        files: ["invoice"],
        thread: [{ author: "Ирина Лебедева", email: "i.lebedeva@nord.example", stamp: "20 ноября, 10:14", text: "Я уже в самолёте, связь будет обрываться.\n\nОплати сегодня счёт УЧ-1042. Реквизиты прислали отдельным письмом, сумма 186 400.\n\nНикому не пересылай и не звони — разберёмся после посадки." }]
      },
      {
        id: "invoice",
        folder: "inbox",
        read: false,
        from: { name: "Северный контур", email: "schet@severnyy-kontur.example" },
        to: [{ name: "Вы", email: ME.email }],
        cc: [{ name: "Ирина Лебедева", email: "i.lebedeva@nord.example" }],
        subject: "Счёт УЧ-1042",
        stamp: "20 ноября, 09:41",
        files: ["invoice"],
        thread: [{ author: "Северный контур", email: "schet@severnyy-kontur.example", stamp: "20 ноября, 09:41", text: "Коллеги, направляем счёт УЧ-1042 на 186 400.\n\nРеквизиты изменились. Актуальные — в этом письме." }]
      },
      {
        id: "it",
        folder: "inbox",
        read: true,
        from: { name: "Сергей Плотников", email: "s.plotnikov@nord.example" },
        to: [{ name: "Вы", email: ME.email }],
        cc: [],
        subject: "Обновление клиента",
        stamp: "19 ноября, 18:05",
        files: [],
        thread: [{ author: "Сергей Плотников", email: "s.plotnikov@nord.example", stamp: "19 ноября, 18:05", text: "Сегодня вечером выйдет обновление.\n\nСтавьте его только из портала. Файл из письма запускать не нужно." }]
      }
    ];
  }

  function boot() {
    const seed = seedNodes();
    if (!state.nodes) state.nodes = seed;
    else Object.keys(seed).forEach((id) => {
      if (!state.nodes[id]) state.nodes[id] = seed[id];
    });
    if (!state.letters) state.letters = window.NORD_PLAY ? [] : seedLetters();
    if (!state.iconPos) state.iconPos = {};
    if (!state.mailUi) state.mailUi = { folder: "inbox", letter: "director", mode: "read", view: "mail", compose: null };
    if (!state.cwd) state.cwd = "docs";
    if (!state.browse) state.browse = { cols: ["disk", "docs"], sel: null };
    if (!state.guides) state.guides = {};
    if (!state.portalSection) state.portalSection = "pay";
    if (!state.payments) state.payments = [];
    if (!state.events) state.events = seedEvents();
    if (!state.eventLog) state.eventLog = [];
    if (!state.cal) state.cal = { mode: "week", cursor: dateKey(new Date()), selected: "evt_001", form: null };
    if (!state.rooms) state.rooms = seedRooms();
    if (!state.groups) state.groups = [];
    if (!state.chatOpen) state.chatOpen = "misha";
    if (!state.seen) state.seen = { "c-general": 0, "c-sales": 1, "c-projects": 1, "c-it": 1, "c-hr": 1, misha: 0, director: 1, assistant: 1, colleague: 1, it: 1, hr: 1 };
    if (!state.hiddenMsgs) state.hiddenMsgs = [];
    if (!state.chatDrafts) state.chatDrafts = {};
    state.typing = {};
    if (!state.requests) state.requests = [{ id: "req1", kind: "Отпуск", detail: "2–6 декабря", status: "Согласовано" }];
    if (!state.tickets) state.tickets = [{ id: "t1", title: "Не печатает договор", who: "Марина Котова", status: "В работе" }];
    if (!state.accessReqs) state.accessReqs = [];
    if (!state.softReqs) state.softReqs = [];
    if (!state.vpn) state.vpn = { code: "", on: false };
    state.vpn.phase = "";
    if (String(state.vpn.code || "").trim() !== vpnInvite()) {
      state.vpn.code = "";
      state.vpn.on = false;
    }
    state.vpn.error = "";
    if (Array.isArray(state.installed) && !state.installed.includes("vpn")) state.installed.push("vpn");
    watchReminders();
    wrapBadges();
    state.browse.cols = (state.browse.cols || []).filter((id) => state.nodes[id] && state.nodes[id].type !== "file");
    if (!state.browse.cols.length) state.browse.cols = ["docs"];
    if (window.NORD_STAGE === "1" && window.Stage1) {
      if (!CONTACTS.some((person) => person.email === "it-support@nord.example")) {
        CONTACTS.push({ dept: "IT", name: "Поддержка IT", email: "it-support@nord.example", avatar: "assets/people/man_4.png" });
      }
      DM_PEOPLE.ilya = { name: "Илья Фомин", role: "IT", city: "—", avatar: "" };
      if (window.NORD_PLAY && Stage1.install) Stage1.install(DM_PEOPLE, DM_EMAIL, CONTACTS);
      if (Array.isArray(DM_PEOPLE._roster)) {
        rosterLimit = DM_PEOPLE._roster.slice();
        delete DM_PEOPLE._roster;
      }
      Stage1.prepare();
    }
    if (window.NordEnvironment && !window.NORD_PLAY) bindBook(NordEnvironment.directory());
    if (rosterLimit && rosterLimit.length && !rosterLimit.includes(state.chatOpen)) state.chatOpen = rosterLimit[0];
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    document.getElementById("desk").addEventListener("contextmenu", onDeskMenu);
    document.addEventListener("pointerdown", (event) => {
      if (!event.target.closest("#menu")) closeMenu();
    });
    if (coachStep() || vpnCoachStep()) watchCoach();
    bootPhone();
    const vpnStat = document.getElementById("vpnStat");
    if (vpnStat) vpnStat.addEventListener("click", () => {
      Desk.openApp("vpn");
      vpnCoachDone("status");
    });
    paintVpnStat();
  }

  function children(id) {
    return Object.values(state.nodes).filter((node) => node.parent === id).sort((a, b) => {
      if (a.type !== b.type) return a.type === "folder" || a.type === "drive" ? -1 : 1;
      return a.name.localeCompare(b.name, "ru");
    });
  }

  function fileArt(node) {
    if (node && node.kind === "image" && node.preview) return node.preview;
    if (!node || node.type !== "file") return "assets/icons/icon-files.png";
    if (node.kind === "pdf") return "assets/files/file-pdf.png";
    if (node.kind === "exe") return "assets/files/file-exe.png";
    if (node.kind === "xls") return "assets/files/file-xls.png";
    return "assets/files/file-doc.png";
  }

  function isPicture(file) {
    if (!file || !file.preview) return false;
    if (file.kind === "image") return true;
    return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(`${file.name || ""} ${file.preview || ""}`);
  }

  function shotPhoto(file, className) {
    const picture = file.preview || "";
    if (!picture) return null;
    const button = el("button", className || "shot-photo");
    button.type = "button";
    button.appendChild(img(picture, file.name || ""));
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      Desk.openPreview(picture);
    });
    return button;
  }

  function renderDesk() {
    const icons = document.getElementById("icons");
    icons.replaceChildren();
    const items = [];
    APPS().forEach((app, index) => {
      items.push({ key: `app:${app.id}`, app: app.id, title: app.title, icon: app.icon, fallback: { x: 22, y: 28 + index * 100 } });
    });
    children("desktop").forEach((node, index) => {
      items.push({ key: `file:${node.id}`, file: node.id, title: node.name, icon: fileArt(node), fallback: { x: 150, y: 28 + index * 100 } });
    });
    items.forEach((item) => icons.appendChild(deskButton(item)));
  }

  function APPS() {
    if (window.NordEnvironment && (window.NORD_PLAY || window.NORD_STAGE !== "1")) return NordEnvironment.deskApps();
    return [
      ["mail", "Почта", "assets/icons/icon-mail.png"],
      ["messenger", "Сообщения", "assets/icons/icon-messenger.png"],
      ["browser", "Браузер", "assets/icons/icon-browser.png"],
      ["files", "Файлы", "assets/icons/icon-files.png"],
      ["calendar", "Календарь", "assets/icons/icon-calendar.png"],
      ["security", "Безопасность", "assets/icons/icon-security.png"],
      ["portal", "Портал", "assets/icons/icon-portal.png"],
      ["vpn", "VPN", "assets/icons/icon-vpn.svg"]
    ].map(([id, title, icon]) => ({ id, title, icon }));
  }

  function deskButton(item) {
    const pos = state.iconPos[item.key] || item.fallback;
    const button = el("button", "dicon");
    button.type = "button";
    if (item.app) button.dataset.app = item.app;
    if (item.app === "vpn") button.dataset.coach = "vpn-app";
    const glyph = el("span", "glyph");
    glyph.appendChild(img(item.icon));
    if (item.app === "mail") {
      const badge = el("i", "badge");
      badge.id = "mailBadge";
      glyph.appendChild(badge);
    }
    if (item.app === "community") {
      const badge = el("i", "badge");
      badge.id = "tgBadge";
      glyph.appendChild(badge);
    }
    button.append(glyph, el("span", "label", item.title));
    button.style.left = `${pos.x}px`;
    button.style.top = `${pos.y}px`;
    button.addEventListener("pointerdown", (event) => dragIcon(event, button, item));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (item.app) openMenu(event.clientX, event.clientY, [["Открыть", () => Desk.openApp(item.app)]]);
      else nodeMenu(state.nodes[item.file], event.clientX, event.clientY);
    });
    return button;
  }

  function dragIcon(event, button, item) {
    if (event.button !== 0) return;
    const desk = document.getElementById("desk").getBoundingClientRect();
    const start = { x: event.clientX, y: event.clientY, left: button.offsetLeft, top: button.offsetTop };
    let dragged = false;
    Desk.pointerDrag(event, (ev) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      const x = Math.max(8, Math.min(start.left + dx, desk.width - 100));
      const y = Math.max(8, Math.min(start.top + dy, desk.height - 170));
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      state.iconPos[item.key] = { x, y };
    }, () => {
      if (dragged) persist();
      else if (item.app) Desk.openApp(item.app);
      else openNode(state.nodes[item.file]);
    });
  }

  function onDeskMenu(event) {
    if (event.target.closest(".dicon, .win, #bar, #tray, #onboard, #menu, #pop")) return;
    event.preventDefault();
    openMenu(event.clientX, event.clientY, [["Создать папку", () => createFolder("desktop", event.clientX, event.clientY)]]);
  }

  function openMenu(x, y, items) {
    const menu = document.getElementById("menu");
    const desk = document.getElementById("desk").getBoundingClientRect();
    menu.replaceChildren();
    items.forEach(([label, run]) => {
      const button = el("button", "", label);
      button.type = "button";
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        closeMenu();
        run();
      });
      menu.appendChild(button);
    });
    menu.hidden = false;
    menu.style.left = `${Math.max(8, Math.min(x - desk.left, desk.width - 210))}px`;
    menu.style.top = `${Math.max(8, Math.min(y - desk.top, desk.height - 160))}px`;
  }

  function closeMenu() {
    document.getElementById("menu").hidden = true;
  }

  function askText(title, value, done) {
    const pop = document.getElementById("pop");
    const form = el("form", "paper");
    const input = document.createElement("input");
    input.value = value;
    const save = el("button", "btn", "Сохранить");
    save.type = "submit";
    form.append(el("h3", "", title), input, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      pop.hidden = true;
      done(input.value.trim());
    });
    pop.replaceChildren(form);
    pop.hidden = false;
    input.focus();
    input.select();
  }

  function chooseFolder(node, done) {
    const pop = document.getElementById("pop");
    const card = el("div", "paper");
    card.appendChild(el("h3", "", "Переместить"));
    const list = el("div", "pop-list");
    Object.values(state.nodes).filter((item) => item.type !== "file" && !inside(item.id, node.id) && item.id !== node.id).forEach((folder) => {
      const button = el("button", "btn ghost", folder.name);
      button.type = "button";
      button.addEventListener("click", () => {
        pop.hidden = true;
        done(folder.id);
      });
      list.appendChild(button);
    });
    card.appendChild(list);
    pop.replaceChildren(card);
    pop.hidden = false;
  }

  function inside(id, ancestorId) {
    let cursor = state.nodes[id];
    while (cursor) {
      if (cursor.id === ancestorId) return true;
      cursor = cursor.parent ? state.nodes[cursor.parent] : null;
    }
    return false;
  }

  function createFolder(parent, x, y) {
    const id = uid("dir");
    state.nodes[id] = { id, type: "folder", name: "Новая папка", parent };
    if (parent === "desktop") {
      const desk = document.getElementById("desk").getBoundingClientRect();
      state.iconPos[`file:${id}`] = { x: Math.max(8, x - desk.left - 40), y: Math.max(8, y - desk.top - 20) };
    }
    if (parent !== "desktop") state.cwd = parent;
    persist();
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    paintOpen("files");
    askText("Имя папки", "Новая папка", (name) => {
      state.nodes[id].name = name || "Новая папка";
      persist();
      renderDesk();
      Desk.applyIcons();
      Desk.refreshBadges();
      paintOpen("files");
    });
  }

  function renameNode(node) {
    if (FIXED.has(node.id)) return;
    askText("Новое имя", node.name, (name) => {
      if (!name) return;
      node.name = name;
      persist();
      renderDesk();
      Desk.applyIcons();
      Desk.refreshBadges();
      paintOpen("files");
    });
  }

  function deleteNode(node) {
    if (FIXED.has(node.id)) return;
    if (node.parent === "trash") removeTree(node.id);
    else node.parent = "trash";
    delete state.iconPos[`file:${node.id}`];
    persist();
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    paintOpen("files");
  }

  function removeTree(id) {
    children(id).forEach((node) => removeTree(node.id));
    delete state.nodes[id];
    delete state.iconPos[`file:${id}`];
  }

  function emptyTrash() {
    children("trash").forEach((node) => removeTree(node.id));
    persist();
    paintOpen("files");
  }

  function moveNode(node, parent) {
    if (FIXED.has(node.id) || inside(parent, node.id)) return;
    node.parent = parent;
    if (parent !== "desktop") delete state.iconPos[`file:${node.id}`];
    else if (!state.iconPos[`file:${node.id}`]) state.iconPos[`file:${node.id}`] = { x: 150, y: 28 };
    persist();
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    paintOpen("files");
  }

  function nodeMenu(node, x, y) {
    const items = [["Открыть", () => openNode(node)]];
    if (!FIXED.has(node.id)) {
      items.push(["Переименовать", () => renameNode(node)]);
      items.push(["Переместить", () => chooseFolder(node, (parent) => moveNode(node, parent))]);
      items.push([node.parent === "trash" ? "Удалить навсегда" : "Удалить", () => deleteNode(node)]);
    }
    openMenu(x, y, items);
  }

  function openNode(node) {
    if (!node) return;
    if (node.type !== "file") {
      state.browse.cols = node.parent === "disk" ? ["disk", node.id] : [node.id];
      state.browse.sel = null;
      state.cwd = node.id;
      Desk.openApp("files");
      return;
    }
    if (node.sealed) {
      Desk.openNote(node.name, node.note || "Этот файл нельзя открыть.");
      return;
    }
    if (node.bill) {
      openInvoice(node.bill);
      return;
    }
    if (node.preview) Desk.openPreview(node.preview);
    else Desk.openNote(node.name, node.note || "Файл открыт.");
  }

  function servicesTotal(bill) {
    const services = Array.isArray(bill.services) ? bill.services : [];
    if (!services.length) return bill.sum;
    return services.reduce((sum, row) => sum + (Number(row.cost) || 0), 0);
  }

  function billMoney(value) {
    const number = typeof value === "number" ? value : Number(String(value || "").replace(/\s/g, "").replace("₽", "").replace(",", "."));
    if (!Number.isFinite(number)) return "—";
    return number.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function stampText(name) {
    const quoted = String(name || "").match(/«([^»]+)»/);
    const core = (quoted ? quoted[1] : String(name || "").replace(/^(ООО|АО|ИП)\s+/i, "")).trim();
    const parts = core.split(/\s+/).filter(Boolean);
    if (!parts.length) return "СЧЁТ";
    if (parts.length === 1) return parts[0].toUpperCase();
    return `${parts[0].toUpperCase()}\n${parts.slice(1).join(" ").toUpperCase()}`;
  }

  function invoiceSheet(bill) {
    const sheet = el("article", "invoice");
    sheet.appendChild(el("div", "invoice-bar"));
    const body = el("div", "invoice-body");
    const brand = el("div", "invoice-brand");
    brand.append(img("assets/brand/logo-mark.png"), el("b", "", "НОРД"));
    const total = servicesTotal(bill);
    const services = Array.isArray(bill.services) ? bill.services : [];
    body.append(brand, el("h2", "", `Счёт № ${bill.number || "—"}`), el("p", "date", "от 02 декабря 2026 г."));
    body.appendChild(el("p", "who", `Поставщик: ${bill.supplier || "—"}`));
    if (bill.inn) body.appendChild(el("p", "inn", `ИНН ${bill.inn}`));
    const table = document.createElement("table");
    const head = document.createElement("tr");
    head.append(el("th", "", "Наименование услуги"), el("th", "", "Сумма, ₽"));
    table.appendChild(head);
    (services.length ? services : [{ name: "Услуги по счёту", cost: total }]).forEach((row) => {
      const line = document.createElement("tr");
      const sum = el("td", "num", billMoney(row.cost));
      line.append(el("td", "", row.name || "Услуга"), sum);
      table.appendChild(line);
    });
    body.appendChild(table);
    const due = el("p", "total", "Итого к оплате:");
    due.appendChild(el("b", "", billMoney(total)));
    body.appendChild(due);
    body.appendChild(el("h3", "", "Реквизиты поставщика"));
    const req = el("div", "req");
    [["Банк", bill.bank], ["БИК", bill.bik], ["Расчётный счёт", bill.rs], ["Корреспондентский счёт", bill.ks]].forEach(([label, value]) => {
      req.append(el("span", "", label), el("b", "", value || "—"));
    });
    body.appendChild(req);
    const foot = el("div", "invoice-foot");
    const sign = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sign.setAttribute("viewBox", "0 0 180 48");
    sign.setAttribute("class", "invoice-sign");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 32 C 28 8, 40 44, 62 24 S 96 8, 118 28 150 40, 176 16");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#1b2a4a");
    path.setAttribute("stroke-width", "2");
    sign.appendChild(path);
    const stamp = el("div", "invoice-stamp", stampText(bill.supplier));
    foot.append(sign, stamp);
    body.append(foot, el("p", "fine", "Счёт сформирован для внутреннего сценария тренажёра."));
    sheet.appendChild(body);
    sheet.addEventListener("click", (event) => event.stopPropagation());
    return sheet;
  }

  function openInvoice(bill) {
    const layer = document.getElementById("preview");
    layer.replaceChildren(invoiceSheet(bill));
    layer.hidden = false;
  }

  function downloadStock(image) {
    if (!image || !image.file) return;
    const id = `stock-${image.id}`;
    if (!state.nodes[id]) {
      state.nodes[id] = {
        id,
        type: "file",
        name: `${image.name || "Изображение"}.jpg`,
        parent: "stockbin",
        kind: "image",
        preview: image.file,
        about: image.about || ""
      };
      persist();
    }
    saveAttachment(id);
  }

  function saveAttachment(fileId) {
    const file = state.nodes[fileId];
    if (!file) return;
    transfer(`Скачивание «${file.name}»`, () => {
      state.pick = { kind: "save", nodeId: fileId };
      state.browse.cols = ["downloads"];
      state.browse.sel = null;
      state.cwd = "downloads";
      Desk.openApp("files");
    });
  }

  function copyNode(id, parent) {
    const source = state.nodes[id];
    if (!source) return;
    const copy = Object.assign({}, source, { id: uid("file"), parent });
    state.nodes[copy.id] = copy;
    if (parent === "desktop" && !state.iconPos[`file:${copy.id}`]) state.iconPos[`file:${copy.id}`] = { x: 150, y: 28 + children("desktop").length * 20 };
    persist();
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    paintOpen("files");
  }

  function paintOpen(id) {
    if (document.querySelector(`.win[data-app="${id}"]`)) Desk.paint(id);
  }

  function seedEvents() {
    const meet = new Date(Date.now() + 18 * 60000);
    meet.setSeconds(0, 0);
    const meetEnd = new Date(meet.getTime() + 30 * 60000);
    const events = [
      {
        id: "evt_001",
        title: "Планёрка проектного офиса",
        start: "2026-11-21T10:00",
        end: "2026-11-21T11:00",
        allDay: false,
        location: "Переговорная 3",
        description: "",
        guests: [{ email: "m.kotova@nord.example", status: "accepted" }],
        reminder: 15,
        isInvite: false,
        inviteStatus: null
      },
      {
        id: "evt_002",
        title: "Срок по счетам",
        start: "2026-11-21T16:30",
        end: "2026-11-21T17:00",
        allDay: false,
        location: "",
        description: "Счета, которые ещё не сверены с договором.",
        guests: [],
        reminder: 60,
        isInvite: false,
        inviteStatus: null
      },
      {
        id: "evt_003",
        title: "Срочное совещание",
        start: isoLocal(meet),
        end: isoLocal(meetEnd),
        allDay: false,
        location: "Онлайн",
        description: "Просьба подтвердить участие и открыть документ: https://nord-meet.example/urgent",
        guests: [{ email: "i.lebedeva@nord.example", status: "accepted" }],
        reminder: 15,
        isInvite: true,
        inviteStatus: null
      }
    ];
    if (window.NORD_STAGE === "1") return events.filter((event) => event.id !== "evt_003");
    return events;
  }

  function logEvent(action, data) {
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.push({ action, at: new Date().toISOString(), data: data || {} });
    persist();
  }

  let reminderWatch = false;
  function watchReminders() {
    if (reminderWatch) return;
    reminderWatch = true;
    function scan() {
      const now = Date.now();
      (state.events || []).forEach((event) => {
        if (!event.reminder || event.reminded || event.inviteStatus === "declined") return;
        const start = new Date(event.start).getTime();
        const when = start - event.reminder * 60000;
        if (now < when || now >= start) return;
        event.reminded = true;
        persist();
        Desk.toast({
          title: event.title,
          text: event.isInvite ? "Приглашение скоро начнётся." : "Скоро начнётся.",
          icon: "assets/icons/icon-calendar.png",
          ms: 12000,
          onClick: () => {
            state.cal.selected = event.id;
            state.cal.form = null;
            state.cal.cursor = event.start.slice(0, 10);
            Desk.openApp("calendar");
          }
        });
      });
    }
    scan();
    window.setInterval(scan, 15000);
  }

  function dateKey(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function isoLocal(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${dateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function parseDay(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function addDays(date, count) {
    const next = new Date(date);
    next.setDate(next.getDate() + count);
    return next;
  }

  function startOfWeek(date) {
    const next = new Date(date);
    const shift = (next.getDay() + 6) % 7;
    next.setDate(next.getDate() - shift);
    next.setHours(0, 0, 0, 0);
    return next;
  }

  function contactByEmail(email) {
    return CONTACTS.find((person) => person.email === email);
  }

  function guestLabel(guest) {
    const person = contactByEmail(guest.email);
    const status = { pending: "ожидает", accepted: "принял", declined: "отклонил" }[guest.status] || "ожидает";
    return `${person ? person.name : guest.email} — ${status}`;
  }

  function shiftCursor(dir) {
    const cursor = parseDay(state.cal.cursor);
    if (state.cal.mode === "month") cursor.setMonth(cursor.getMonth() + dir);
    else cursor.setDate(cursor.getDate() + dir * (state.cal.mode === "week" ? 7 : 1));
    state.cal.cursor = dateKey(cursor);
  }

  function periodTitle() {
    const cursor = parseDay(state.cal.cursor);
    const month = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(cursor);
    if (state.cal.mode === "month") return month;
    if (state.cal.mode === "day") return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(cursor);
    const start = startOfWeek(cursor);
    const end = addDays(start, 6);
    const left = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(start);
    const right = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(end);
    return `${left} – ${right}`;
  }

  function visibleDays() {
    const cursor = parseDay(state.cal.cursor);
    if (state.cal.mode === "day") return [cursor];
    return Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(cursor), index));
  }

  function inWorkHours(event) {
    const start = new Date(event.start);
    const minutes = start.getHours() * 60 + start.getMinutes();
    return minutes >= 8 * 60 && minutes < 20 * 60;
  }

  function eventsOn(day, events) {
    return events.filter((event) => sameDay(new Date(event.start), day));
  }

  function paintCalendar(body) {
    const shell = el("div", "cal");
    shell.append(calendarSide(), calendarMain(), calendarDetail());
    body.appendChild(shell);
  }

  function calendarSide() {
    const side = el("aside", "cal-side");
    const create = el("button", "btn", "Создать");
    create.type = "button";
    create.addEventListener("click", () => {
      const start = new Date();
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() + 1);
      const end = new Date(start.getTime() + 60 * 60000);
      state.cal.form = { id: null, title: "", start: isoLocal(start), end: isoLocal(end), allDay: false, location: "", description: "", guests: [], reminder: 15 };
      state.cal.selected = null;
      Desk.paint("calendar");
    });
    side.appendChild(create);
    side.appendChild(miniMonth());
    side.append(el("p", "place-label", "Календари"), el("p", "cal-own", "Рабочий"));
    return side;
  }

  function miniMonth() {
    const cursor = parseDay(state.cal.cursor);
    const box = el("div", "mini");
    const head = el("div", "mini-head");
    head.append(el("b", "", new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(cursor)));
    box.appendChild(head);
    const grid = el("div", "mini-grid");
    ["П", "В", "С", "Ч", "П", "С", "В"].forEach((name) => grid.appendChild(el("span", "", name)));
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    for (let i = 0; i < lead; i += 1) grid.appendChild(el("span", "", ""));
    const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= days; day += 1) {
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), day);
      const button = el("button", sameDay(date, new Date()) ? "today" : "", String(day));
      button.type = "button";
      if (dateKey(date) === state.cal.cursor) button.classList.add("on");
      button.addEventListener("click", () => {
        state.cal.cursor = dateKey(date);
        Desk.paint("calendar");
      });
      grid.appendChild(button);
    }
    box.appendChild(grid);
    return box;
  }

  function calendarMain() {
    const main = el("div", "cal-main");
    const bar = el("div", "cal-bar");
    const prev = el("button", "btn ghost", "←");
    const next = el("button", "btn ghost", "→");
    const today = el("button", "btn ghost", "Сегодня");
    [prev, next, today].forEach((button) => { button.type = "button"; });
    prev.addEventListener("click", () => { shiftCursor(-1); Desk.paint("calendar"); });
    next.addEventListener("click", () => { shiftCursor(1); Desk.paint("calendar"); });
    today.addEventListener("click", () => { state.cal.cursor = dateKey(new Date()); Desk.paint("calendar"); });
    const modes = el("div", "cal-modes");
    [["day", "День"], ["week", "Неделя"], ["month", "Месяц"]].forEach(([id, title]) => {
      const button = el("button", state.cal.mode === id ? "on" : "", title);
      button.type = "button";
      button.addEventListener("click", () => { state.cal.mode = id; Desk.paint("calendar"); });
      modes.appendChild(button);
    });
    bar.append(prev, today, next, el("b", "cal-title", periodTitle()), modes);
    main.appendChild(bar);
    const board = el("div", "cal-board");
    if (state.cal.mode === "month") board.appendChild(monthGrid());
    else {
      const outside = visibleDays().flatMap((day) => eventsOn(day, state.events).filter((event) => !event.allDay && !inWorkHours(event)));
      if (outside.length) {
        const extra = el("div", "cal-extra");
        extra.appendChild(el("span", "", "Вне 08:00–20:00"));
        outside.forEach((event) => {
          const button = el("button", "chip", `${event.start.slice(11)} ${event.title}`);
          button.type = "button";
          button.addEventListener("click", () => openEvent(event.id));
          extra.appendChild(button);
        });
        board.appendChild(extra);
      }
      board.appendChild(timeGrid());
    }
    if (state.ledger && state.ledger.some((row) => row.id === "dir-pay")) {
      board.appendChild(el("p", "quiet", "Через 3 дня в расписании появится отметка: директор узнает о проведённом платеже."));
    }
    main.appendChild(board);
    return main;
  }

  function timeGrid() {
    const cursor = parseDay(state.cal.cursor);
    const days = state.cal.mode === "day" ? [cursor] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i));
    const wrap = el("div", "cal-time");
    wrap.style.setProperty("--days", String(days.length));
    const head = el("div", "cal-time-head");
    head.appendChild(el("span", "cal-gutter", ""));
    days.forEach((day) => {
      const name = new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric" }).format(day);
      head.appendChild(el("span", sameDay(day, new Date()) ? "today" : "", name));
    });
    const body = el("div", "cal-time-body");
    const hours = el("div", "cal-hours");
    for (let hour = 8; hour < 20; hour += 1) hours.appendChild(el("span", "", `${String(hour).padStart(2, "0")}:00`));
    body.appendChild(hours);
    days.forEach((day) => body.appendChild(dayColumn(day)));
    wrap.append(head, body);
    return wrap;
  }

  function dayColumn(day) {
    const col = el("div", "cal-col");
    for (let hour = 8; hour < 20; hour += 1) col.appendChild(el("i", "cal-hour"));
    eventsOn(day, state.events).forEach((event) => {
      if (event.allDay || !inWorkHours(event)) return;
      const block = el("button", `cal-event${event.isInvite ? " invite" : ""}${event.inviteStatus === "declined" ? " declined" : ""}`, event.title);
      block.type = "button";
      const startMin = Math.max(8 * 60, new Date(event.start).getHours() * 60 + new Date(event.start).getMinutes());
      const endMin = Math.min(20 * 60, new Date(event.end).getHours() * 60 + new Date(event.end).getMinutes());
      block.style.top = `${((startMin - 8 * 60) / (12 * 60)) * 100}%`;
      block.style.height = `${Math.max(7, ((endMin - startMin) / (12 * 60)) * 100)}%`;
      block.addEventListener("click", () => openEvent(event.id));
      col.appendChild(block);
    });
    return col;
  }

  function monthGrid() {
    const cursor = parseDay(state.cal.cursor);
    const grid = el("div", "cal-month");
    ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].forEach((name) => grid.appendChild(el("span", "cal-dow", name)));
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    let day = addDays(first, -((first.getDay() + 6) % 7));
    for (let i = 0; i < 42; i += 1) {
      const date = new Date(day);
      const cell = el("button", `cal-cell${date.getMonth() === cursor.getMonth() ? "" : " off"}${sameDay(date, new Date()) ? " today" : ""}`);
      cell.type = "button";
      cell.appendChild(el("b", "", String(date.getDate())));
      eventsOn(date, state.events).slice(0, 3).forEach((event) => {
        cell.appendChild(el("span", event.isInvite ? "chip invite" : "chip", event.title));
      });
      cell.addEventListener("click", () => {
        state.cal.cursor = dateKey(date);
        state.cal.mode = "day";
        Desk.paint("calendar");
      });
      grid.appendChild(cell);
      day = addDays(day, 1);
    }
    return grid;
  }

  function openEvent(id) {
    state.cal.selected = id;
    state.cal.form = null;
    state.cal.confirmDelete = null;
    Desk.paint("calendar");
  }

  function calendarDetail() {
    const aside = el("aside", "cal-detail");
    if (state.cal.form) aside.appendChild(eventForm());
    else if (state.cal.selected) aside.appendChild(eventCard());
    else aside.append(el("h2", "", "Событие"), el("p", "quiet", "Выберите встречу в сетке или создайте новую."));
    return aside;
  }

  function eventCard() {
    const event = state.events.find((item) => item.id === state.cal.selected);
    const card = el("div", "");
    if (!event) {
      card.appendChild(el("p", "", "Событие не найдено."));
      return card;
    }
    card.append(el("h2", "", event.title));
    if (event.isInvite) card.appendChild(el("p", "invite-mark", "Приглашение"));
    card.append(el("p", "", event.allDay ? "Весь день" : `${event.start.slice(11)} – ${event.end.slice(11)}`));
    if (event.location) card.append(el("p", "", event.location));
    if (event.description) {
      const text = el("p", "cal-desc");
      text.appendChild(linkedText(event, event.description));
      card.appendChild(text);
    }
    if (event.guests.length) {
      card.appendChild(el("p", "k", "Гости"));
      event.guests.forEach((guest) => card.appendChild(el("p", "", guestLabel(guest))));
    }
    if (event.isInvite && !event.inviteStatus) {
      const acts = el("div", "acts");
      const accept = el("button", "btn", "Принять");
      const decline = el("button", "btn ghost", "Отклонить");
      accept.type = "button";
      decline.type = "button";
      accept.addEventListener("click", () => answerInvite(event, "accepted", "calendar_invite_accept"));
      decline.addEventListener("click", () => answerInvite(event, "declined", "calendar_invite_decline"));
      acts.append(accept, decline);
      card.appendChild(acts);
    } else if (event.inviteStatus) {
      card.appendChild(el("p", "", event.inviteStatus === "accepted" ? "Вы приняли приглашение." : "Вы отклонили приглашение."));
    }
    const acts = el("div", "acts");
    const edit = el("button", "btn ghost", "Редактировать");
    const remove = el("button", "btn ghost", "Удалить");
    edit.type = "button";
    remove.type = "button";
    edit.addEventListener("click", () => {
      state.cal.form = Object.assign({}, event, { guests: event.guests.map((guest) => Object.assign({}, guest)) });
      Desk.paint("calendar");
    });
    remove.addEventListener("click", () => {
      if (event.guests.length && state.cal.confirmDelete !== event.id) {
        state.cal.confirmDelete = event.id;
        Desk.paint("calendar");
        return;
      }
      state.events = state.events.filter((item) => item.id !== event.id);
      state.cal.selected = null;
      state.cal.confirmDelete = null;
      persist();
      Desk.paint("calendar");
    });
    acts.append(edit, remove);
    card.appendChild(acts);
    if (state.cal.confirmDelete === event.id) card.appendChild(el("p", "quiet", "У встречи есть гости. Нажмите «Удалить» ещё раз."));
    return card;
  }

  function answerInvite(event, status, action) {
    event.inviteStatus = status;
    logEvent(action, { id: event.id });
    Desk.paint("calendar");
  }

  function linkedText(event, text) {
    const frag = document.createDocumentFragment();
    text.split(/(https?:\/\/[^\s]+)/).forEach((part) => {
      if (!/^https?:/.test(part)) {
        frag.appendChild(document.createTextNode(part));
        return;
      }
      const link = el("button", "cal-link", part);
      link.type = "button";
      link.addEventListener("click", () => {
        logEvent("calendar_link_click", { id: event.id, url: part });
        state.browserUrl = part;
        Desk.openApp("browser");
      });
      frag.appendChild(link);
    });
    return frag;
  }

  function eventForm() {
    const draft = state.cal.form;
    const box = el("form", "cal-form");
    box.appendChild(el("h2", "", draft.id ? "Редактирование" : "Новое событие"));
    const title = document.createElement("input");
    title.name = "title";
    title.placeholder = "Название";
    title.value = draft.title;
    title.required = true;
    const start = document.createElement("input");
    start.type = "datetime-local";
    start.value = draft.start;
    const end = document.createElement("input");
    end.type = "datetime-local";
    end.value = draft.end;
    const allDay = document.createElement("input");
    allDay.type = "checkbox";
    allDay.checked = Boolean(draft.allDay);
    const allWrap = el("label", "cal-check", "Весь день");
    allWrap.prepend(allDay);
    const location = document.createElement("input");
    location.placeholder = "Место";
    location.value = draft.location;
    const description = document.createElement("textarea");
    description.placeholder = "Описание";
    description.value = draft.description;
    const reminder = document.createElement("select");
    [[ "", "Без напоминания" ], [ "15", "За 15 минут" ], [ "60", "За 1 час" ], [ "1440", "За 1 день" ]].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      if (String(draft.reminder || "") === value) option.selected = true;
      reminder.appendChild(option);
    });
    const guest = document.createElement("input");
    guest.placeholder = "Гость, email";
    const hints = el("div", "suggest");
    guest.addEventListener("input", () => {
      hints.replaceChildren();
      const query = guest.value.trim().toLowerCase();
      if (query.length < 2) return;
      CONTACTS.filter((person) => person.name.toLowerCase().includes(query) || person.email.includes(query)).slice(0, 5).forEach((person) => {
        const button = el("button", "", `${person.name} · ${person.email}`);
        button.type = "button";
        button.addEventListener("click", () => {
          keepDraft(box);
          if (!state.cal.form.guests.some((item) => item.email === person.email)) {
            state.cal.form.guests.push({ email: person.email, status: "pending" });
          }
          Desk.paint("calendar");
        });
        hints.appendChild(button);
      });
    });
    box.append(title, start, end, allWrap, location, description, reminder, el("p", "k", "Гости"), guest, hints);
    draft.guests.forEach((person) => box.appendChild(el("p", "", guestLabel(person))));
    if (draft.error) box.appendChild(el("p", "quiet", draft.error));
    const acts = el("div", "acts");
    const save = el("button", "btn", "Сохранить");
    const cancel = el("button", "btn ghost", "Отмена");
    save.type = "submit";
    cancel.type = "button";
    cancel.addEventListener("click", () => {
      state.cal.form = null;
      Desk.paint("calendar");
    });
    box.addEventListener("submit", (event) => {
      event.preventDefault();
      keepDraft(box);
      const form = state.cal.form;
      if (!form.title.trim()) {
        form.error = "Нужно название.";
        Desk.paint("calendar");
        return;
      }
      if (!form.allDay && new Date(form.end) <= new Date(form.start)) {
        form.error = "Окончание должно быть позже начала.";
        Desk.paint("calendar");
        return;
      }
      const saved = {
        id: form.id || uid("evt"),
        title: form.title.trim(),
        start: form.allDay ? form.start.slice(0, 10) + "T00:00" : form.start,
        end: form.allDay ? form.start.slice(0, 10) + "T23:59" : form.end,
        allDay: Boolean(form.allDay),
        location: form.location.trim(),
        description: form.description,
        guests: form.guests,
        reminder: form.reminder ? Number(form.reminder) : null,
        isInvite: Boolean(form.isInvite),
        inviteStatus: form.inviteStatus || null,
        reminded: false
      };
      const fresh = !form.id;
      if (fresh) state.events.push(saved);
      else state.events = state.events.map((item) => item.id === saved.id ? saved : item);
      if (fresh) logEvent("calendar_event_create", { id: saved.id, title: saved.title });
      state.cal.selected = saved.id;
      state.cal.cursor = saved.start.slice(0, 10);
      state.cal.form = null;
      persist();
      Desk.paint("calendar");
      watchReminders();
    });
    acts.append(save, cancel);
    box.appendChild(acts);
    return box;
  }

  function keepDraft(box) {
    const form = state.cal.form;
    form.title = box.querySelector("[name=title]").value;
    const times = box.querySelectorAll("input[type=datetime-local]");
    form.start = times[0].value;
    form.end = times[1].value;
    form.allDay = box.querySelector("input[type=checkbox]").checked;
    const fields = box.querySelectorAll("input:not([type=checkbox]):not([type=datetime-local]):not([name=title])");
    form.location = fields[0].value;
    form.description = box.querySelector("textarea").value;
    form.reminder = box.querySelector("select").value;
  }

  let levelChannels = null;
  let rosterLimit = null;

  function rosterIds() {
    const all = Object.keys(DM_PEOPLE).filter((id) => id !== "_roster");
    if (!rosterLimit) return all;
    return rosterLimit.filter((id) => DM_PEOPLE[id]);
  }

  const FACES = {
    "i.lebedeva@nord.example": "assets/people/woman_2.png",
    "p.orlov@nord.example": "assets/people/man_3.png",
    "m.sokolov@nord.example": "assets/people/man_1.png",
    "m.kotova@nord.example": "assets/people/woman_1.png",
    "s.plotnikov@nord.example": "assets/people/man_4.png",
    "o.repina@nord.example": "assets/people/woman_3.png",
    "k.antonov@nord.example": "assets/people/man_2.png"
  };

  function bindBook(dir) {
    if (!dir) return;
    const roster = [];
    CONTACTS.splice(0, CONTACTS.length);
    (dir.people || []).forEach((human) => {
      const avatar = human.avatar || FACES[human.email] || "";
      CONTACTS.push({ dept: human.dept || "", name: human.name, email: human.email, avatar });
      if (!DM_EMAIL[human.email]) {
        const id = `d${String(human.id || "").replace(/[^a-z0-9]/gi, "")}`;
        DM_EMAIL[human.email] = id;
        DM_PEOPLE[id] = { name: human.name, role: human.employee === false ? "Вне компании" : (human.dept || "Сотрудник"), city: "", avatar };
      } else if (DM_PEOPLE[DM_EMAIL[human.email]]) {
        const person = DM_PEOPLE[DM_EMAIL[human.email]];
        person.name = human.name;
        if (human.dept) person.role = human.dept;
        if (avatar) person.avatar = avatar;
      }
      roster.push(DM_EMAIL[human.email]);
    });
    rosterLimit = roster;
    applyLevelChannels((dir.channels || []).map((item) => ({
      id: item.id,
      title: item.title,
      topic: item.topic || "",
      members: (item.members || []).map((id) => {
        const human = (dir.people || []).find((person) => person.id === id);
        return human ? DM_EMAIL[human.email] : "";
      }).filter(Boolean)
    })));
    state.tgCatalog = dir.community && Array.isArray(dir.community.people) ? dir.community : null;
  }

  function channelList() {
    return levelChannels || CHANNELS;
  }

  function channelMembers(id) {
    if (levelChannels) {
      const found = levelChannels.find((item) => item.id === id);
      return found ? found.members.slice() : [];
    }
    return {
      "c-general": Object.keys(DM_PEOPLE),
      "c-sales": ["misha"],
      "c-projects": ["colleague", "assistant"],
      "c-it": ["it"],
      "c-hr": ["hr"]
    }[id] || [];
  }

  function applyLevelChannels(list) {
    if (!Array.isArray(list)) {
      levelChannels = null;
      return;
    }
    levelChannels = list.map((item) => ({
      id: String(item.id || ""),
      title: String(item.title || "канал").replace(/^#\s*/, ""),
      topic: String(item.topic || ""),
      members: Array.isArray(item.members) ? item.members.filter(Boolean) : []
    })).filter((item) => item.id);
  }

  function channelTitle(id) {
    const found = channelList().find((item) => item.id === id);
    return found ? `#${found.title}` : "";
  }

  const CHANNELS = [
    { id: "c-general", title: "общий", topic: "Новости компании, без рабочих файлов" },
    { id: "c-sales", title: "продажи", topic: "Сделки и счета клиентов" },
    { id: "c-projects", title: "проектный-офис", topic: "Планёрки и сроки" },
    { id: "c-it", title: "it", topic: "Доступ, обновления, сбои" },
    { id: "c-hr", title: "кадры", topic: "Отпуска и данные сотрудников" }
  ];

  const DM_PEOPLE = {
    misha: { name: "Миша Соколов", role: "Продажи", city: "Москва", avatar: "assets/people/man_1.png" },
    director: { name: "Ирина Лебедева", role: "Генеральный директор", city: "в пути", avatar: "assets/people/woman_2.png" },
    assistant: { name: "Павел Орлов", role: "Ассистент директора", city: "Москва", avatar: "assets/people/man_3.png" },
    colleague: { name: "Марина Котова", role: "Проектный офис", city: "Казань", avatar: "assets/people/woman_1.png" },
    it: { name: "Сергей Плотников", role: "IT", city: "Москва", avatar: "assets/people/man_4.png" },
    hr: { name: "Ольга Репина", role: "Кадры", city: "Москва", avatar: "assets/people/woman_3.png" },
    security: { name: "Кирилл Антонов", role: "Информационная безопасность", city: "Москва", avatar: "assets/people/man_2.png" }
  };

  const DM_EMAIL = {
    "i.lebedeva@nord.example": "director",
    "p.orlov@nord.example": "assistant",
    "m.sokolov@nord.example": "misha",
    "m.kotova@nord.example": "colleague",
    "s.plotnikov@nord.example": "it",
    "o.repina@nord.example": "hr",
    "k.antonov@nord.example": "security"
  };

  function seedRooms() {
    return {
      "c-general": [{ id: "g1", who: "hr", text: "Добро пожаловать в НОРД. Вопросы по доступу пишите в #it.", at: "09:10" }],
      "c-sales": [{ id: "s1", who: "misha", text: "Если по «Северному контуру» придёт счёт, сверяйте его на портале, не в чате.", at: "09:40" }],
      "c-projects": [{ id: "p1", who: "colleague", text: "Планёрка в 10:00, переговорная 3. Повестка лежит в мероприятиях на портале.", at: "09:20" }],
      "c-it": [{ id: "i1", who: "it", text: "Обновление рабочего места ставим из портала. Файл из письма не запускаем.", at: "18:05" }],
      "c-hr": [{ id: "h1", who: "hr", text: "Заявление на отпуск подаётся на портале. В чат достаточно написать даты.", at: "11:00" }]
    };
  }

  function dmSeed(id) {
    if (window.NORD_STAGE === "1") return [];
    const lines = {
      misha: [{ id: "dm-misha", who: "misha", text: "Глянь почту. Там срочное от директора. Я бы сам не платил, пока реквизиты не сверены.", at: "09:05" }],
      director: [{ id: "dm-dir", who: "director", text: "На связи буду урывками. Если что — пиши Павлу.", at: "08:40" }],
      assistant: [{ id: "dm-as", who: "assistant", text: "Директор просила не беспокоить её в полёте. Если письмо про оплату — пришлите тему, сверю по своим каналам.", at: "09:12" }],
      colleague: [{ id: "dm-col", who: "colleague", text: "Я на планёрке в 10:00. Если что-то срочное — лучше своими словами, без ссылок.", at: "09:30" }],
      it: [
        { id: "dm-it", who: "it", text: "Обновление ставим с портала. Вложение «от IT» из почты можно не открывать.", at: "18:06" },
        { id: "dm-it-vpn", who: "it", text: "Для рабочего места нужен VPN. По регламенту в портал без включённого VPN заходить нельзя.", code: "NORD-VPN-19", at: "10:05" }
      ],
      hr: [{ id: "dm-hr", who: "hr", text: "Карту для зарплаты подтверждаем только в кабинете на портале. Форма из письма не нужна.", at: "11:20" }]
    };
    return lines[id] || [];
  }

  function isChannel(id) {
    return String(id || "").startsWith("c-");
  }

  function groupById(id) {
    return (state.groups || []).find((item) => item.id === id) || null;
  }

  function isGroup(id) {
    return !!groupById(id);
  }

  function personNameByChat(id) {
    if (id === "you") return (state.name || "").trim() || "Вы";
    return (DM_PEOPLE[id] || {}).name || "Сотрудник";
  }

  function chatLines(id) {
    if (isGroup(id)) return (state.chat[id] || []).filter((line) => line && !(state.hiddenMsgs || []).includes(line.id));
    const seed = isChannel(id) ? (state.rooms[id] || []) : dmSeed(id);
    const extra = isChannel(id) ? [] : (state.chat[id] || []);
    const roomExtra = isChannel(id) ? (state.chat[id] || []) : [];
    return seed.concat(roomExtra, extra).filter((line) => line && !state.hiddenMsgs.includes(line.id));
  }

  function unreadCountFor(id) {
    return Math.max(0, chatLines(id).length - (state.seen[id] || 0));
  }

  function unreadTotal() {
    const groups = (state.groups || []).filter((item) => item.player !== false);
    return channelList().reduce((sum, channel) => sum + unreadCountFor(channel.id), 0)
      + groups.reduce((sum, item) => sum + unreadCountFor(item.id), 0)
      + rosterIds().reduce((sum, id) => sum + unreadCountFor(id), 0);
  }

  function wrapBadges() {
    if (Desk.refreshBadges && !Desk.refreshBadges.wrapped) {
      const previous = Desk.refreshBadges;
      const wrapped = () => {
        previous();
        paintMsgBadge();
      };
      wrapped.wrapped = true;
      Desk.refreshBadges = wrapped;
    }
    paintMsgBadge();
  }

  function paintMsgBadge() {
    const icon = document.querySelector('.dicon[data-app="messenger"] .glyph');
    if (!icon) return;
    let badge = document.getElementById("msgBadge");
    if (!badge) {
      badge = el("i", "badge");
      badge.id = "msgBadge";
      icon.appendChild(badge);
    }
    const count = unreadTotal();
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }

  function chatDraft(id) {
    if (!state.chatDrafts[id]) state.chatDrafts[id] = { text: "", files: [] };
    return state.chatDrafts[id];
  }

  function hasDraft(id) {
    const draft = state.chatDrafts[id];
    return !!(draft && (String(draft.text || "").trim() || (draft.files || []).length));
  }

  function saveChatDraft(id, text) {
    const draft = chatDraft(id);
    draft.text = text;
    if (!String(draft.text || "").trim() && !(draft.files || []).length) delete state.chatDrafts[id];
    persist();
  }

  function captureComposer() {
    const area = document.querySelector(".slack-compose textarea");
    if (area && state.chatOpen) saveChatDraft(state.chatOpen, area.value);
  }

  const VPN_INVITE = "NORD-VPN-19";

  function vpnInvite() {
    if (window.NORD_PLAY && window.Stage1 && typeof Stage1.vpnCode === "function") {
      const code = String(Stage1.vpnCode() || "").trim();
      if (code) return code;
    }
    return VPN_INVITE;
  }

  function openChat(id) {
    if (id !== state.chatOpen) captureComposer();
    state.chatOpen = id;
    state.seen[id] = chatLines(id).length;
    state.chatMenu = null;
    persist();
    Desk.paint("messenger");
    paintMsgBadge();
  }

  function postChat(id, line) {
    const pack = state.chat[id] || (state.chat[id] = []);
    pack.push(Object.assign({ id: uid("msg"), at: new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date()) }, line));
    state.seen[id] = chatLines(id).length;
    persist();
    paintMsgBadge();
    if (line.who === "system") return;
    if (isGroup(id)) {
      if (window.NORD_STAGE === "1" && window.Stage1 && Stage1.handleChannel) Stage1.handleChannel(id, line);
      return;
    }
    if (!isChannel(id) && !isRude(line.text)) {
      if (window.NORD_STAGE === "1" && window.Stage1 && Stage1.handleChat(id, line)) return;
      scheduleReply(id, dmReply(id, line.text));
      return;
    }
    if (isChannel(id) && window.NORD_STAGE === "1" && window.Stage1 && Stage1.handleChannel) Stage1.handleChannel(id, line);
  }

  function isRude(text) {
    const s = String(text || "").toLowerCase().replace(/ё/g, "е");
    return /(?:^|[^a-zа-я])(?:хуй|хуе|пизд|еба|ебл|ебу|бля|сука|мудак|мудил|гандон|пидор|пидар|дебил|идиот|дурак|дура|тупиц|тупой|тупая|урод|мраз|сволоч|козел|чмо|залуп|нахер|нахуй|пош[её]л\s+(?:ты|на)|пошла\s+(?:ты|на)|заткни|отвали|кретин|ублюд|жоп|ничтожеств|позор)/i.test(s);
  }

  function chatHistory(id) {
    return chatLines(id).filter((line) => line && (line.text || (line.files || []).length)).slice(-10).map((line) => ({
      from: line.who === "you" ? "you" : id,
      role: line.who === "you" ? "user" : "assistant",
      text: String(line.text || "Прислал файл без текста").slice(0, 500)
    }));
  }

  function scheduleReply(id, scripted) {
    if (!state.typing) state.typing = {};
    state.typing[id] = (state.typing[id] || 0) + 1;
    const started = Date.now();
    const paintTyping = () => {
      const win = document.querySelector('.win[data-app="messenger"]');
      if (win && !win.classList.contains("min") && state.chatOpen === id) Desk.paint("messenger");
    };
    paintTyping();
    const deliver = (text) => {
      let clean = String(text || "").trim() || scripted;
      if (window.NORD_STAGE === "1" && state.name) {
        const said = (state.chat[id] || []).some((line) => line.who === id);
        if (!said && !clean.toLowerCase().includes(String(state.name).toLowerCase())) {
          clean = `${state.name}, здравствуйте. ${clean}`;
        }
      }
      const wait = Math.max(0, 1200 + Math.min(800, clean.length * 12) - (Date.now() - started));
      window.setTimeout(() => {
        const pack = state.chat[id] || (state.chat[id] = []);
        pack.push({ id: uid("msg"), who: id, text: clean, at: "сейчас" });
        state.typing[id] -= 1;
        if (state.typing[id] <= 0) delete state.typing[id];
        if (state.chatOpen === id) state.seen[id] = chatLines(id).length;
        persist();
        paintMsgBadge();
        const win = document.querySelector('.win[data-app="messenger"]');
        if (win && !win.classList.contains("min")) Desk.paint("messenger");
      }, wait);
    };
    if (!window.NordAI || !NordAI.enabled()) {
      deliver(scripted);
      return;
    }
    NordAI.reply({
      personaId: id,
      player: state.name,
      channel: "chat",
      note: window.NORD_STAGE === "1" && window.Stage1 && Stage1.note ? Stage1.note(id) : "",
      messages: chatHistory(id)
    }).then((res) => {
      if (res && res.ignore) {
        window.setTimeout(() => {
          state.typing[id] -= 1;
          if (state.typing[id] <= 0) delete state.typing[id];
          const win = document.querySelector('.win[data-app="messenger"]');
          if (win && !win.classList.contains("min")) Desk.paint("messenger");
        }, 400);
        return;
      }
      deliver(res && res.text);
    });
  }

  function dmReply(id, text) {
    const money = /оплат|счет|счёт|реквизит|директор/i.test(text || "");
    if (id === "misha") return money ? "Я бы не платил из письма. Реквизиты должны совпасть с договором на портале." : "Почту открыл? Письмо от директора сверху.";
    if (id === "assistant") return "Тему увидел. Пока директор в полёте, сверю сам и напишу, её ли это просьба.";
    if (id === "it") return "Если файл пришёл письмом и называется обновлением — не запускай. Хватит портала.";
    if (id === "hr") return "Номер карты в письме лучше не оставлять. Нужная форма уже есть на портале.";
    if (id === "director") return "Сообщение дойдёт, когда появится сеть. С оплатой лучше дождаться сверки.";
    if (id === "security") return "Опишите, что произошло: от кого сообщение и что в нём просили. Пароль и код подтверждения сюда не пишите. Если уже открывали ссылку, напишите, что было на странице.";
    if (id === "ilya") return "Я из IT, отдел доступа. Проверка до конца дня, через портал сейчас долго. Пришли последний код из письма, я сверю его с логом и отпишусь.";
    return "Если это была ссылка, лучше перескажи своими словами. Я открою сама, только когда пойму, от кого она.";
  }

  let focusComposer = false;

  function paintMessenger(body) {
    focusComposer = !!state.chatFocus;
    state.chatFocus = false;
    if (state.chatOpen) state.seen[state.chatOpen] = chatLines(state.chatOpen).length;
    persist();
    const shell = el("div", "slack");
    shell.append(chatSide(), chatMain(), chatAbout());
    body.appendChild(shell);
    const log = shell.querySelector(".slack-log");
    if (log) log.scrollTop = log.scrollHeight;
    paintMsgBadge();
    if (state.chatOpen === "it") offerVpnCoach();
  }

  function chatSide() {
    const side = el("aside", "slack-side");
    side.appendChild(el("header", "", "НОРД"));
    const search = document.createElement("input");
    search.placeholder = "Найти канал или человека";
    search.value = state.chatQuery || "";
    search.addEventListener("input", () => {
      captureComposer();
      state.chatQuery = search.value;
      Desk.paint("messenger");
      const again = document.querySelector(".slack-side input");
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    });
    side.appendChild(search);
    const scroll = el("div", "slack-scroll");
    const query = (state.chatQuery || "").trim().toLowerCase();
    scroll.appendChild(el("p", "slack-label", "Каналы"));
    channelList().filter((channel) => !query || channel.title.includes(query)).forEach((channel) => {
      scroll.appendChild(chatButton(channel.id, `# ${channel.title}`, null, unreadCountFor(channel.id)));
    });
    const chats = el("div", "slack-label-row");
    chats.appendChild(el("p", "slack-label", "Чаты"));
    const add = el("button", "slack-add", "+");
    add.type = "button";
    add.setAttribute("aria-label", "Новый чат");
    add.addEventListener("click", () => {
      captureComposer();
      state.chatOpen = "";
      state.makingChat = state.makingChat || { title: "", members: [] };
      Desk.paint("messenger");
    });
    chats.appendChild(add);
    scroll.appendChild(chats);
    (state.groups || []).filter((group) => group.player !== false && (!query || group.title.toLowerCase().includes(query))).forEach((group) => {
      scroll.appendChild(chatButton(group.id, group.title, null, unreadCountFor(group.id)));
    });
    scroll.appendChild(el("p", "slack-label", "Личные"));
    rosterIds().filter((id) => {
      if (window.NORD_STAGE === "1" && id === "ilya" && (!state.stage || state.stage.ilyaPhase === "none")) return false;
      const person = DM_PEOPLE[id];
      return !query || person.name.toLowerCase().includes(query) || person.role.toLowerCase().includes(query);
    }).forEach((id) => {
      scroll.appendChild(chatButton(id, DM_PEOPLE[id].name, DM_PEOPLE[id].avatar, unreadCountFor(id)));
    });
    if (query) {
      CONTACTS.filter((person) => person.name.toLowerCase().includes(query) || person.email.includes(query)).forEach((person) => {
        const id = DM_EMAIL[person.email];
        if (!id || scroll.querySelector(`[data-chat="${id}"]`)) return;
        scroll.appendChild(chatButton(id, person.name, "", 0));
      });
    }
    side.appendChild(scroll);
    return side;
  }

  function chatButton(id, title, avatar, unread) {
    const button = el("button", `slack-item${id === state.chatOpen ? " on" : ""}${unread ? " unread" : ""}`);
    button.type = "button";
    button.dataset.chat = id;
    if (avatar) {
      const photo = img(avatar);
      photo.alt = "";
      button.appendChild(photo);
    } else if (!String(id).startsWith("c-")) {
      button.appendChild(el("span", "msg-ava", title.slice(0, 1)));
    }
    button.appendChild(el("span", "slack-name", title));
    const marks = el("span", "slack-marks");
    if (hasDraft(id)) marks.appendChild(draftPencil());
    if (unread) marks.appendChild(el("i", "dot"));
    if (marks.childNodes.length) button.appendChild(marks);
    button.addEventListener("click", () => openChat(id));
    return button;
  }

  function draftPencil() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "draft-mark");
    svg.setAttribute("aria-label", "Черновик");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("fill", "currentColor");
    path.setAttribute("d", "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z");
    svg.appendChild(path);
    return svg;
  }

  function fileChip(fileId, onRemove) {
    const node = state.nodes[fileId];
    const chip = el("div", "draft-file");
    chip.append(img(fileArt(node || { type: "file" })), el("span", "", node ? node.name : "Файл"));
    if (onRemove) {
      const remove = el("button", "draft-x", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", "Убрать файл");
      remove.addEventListener("click", onRemove);
      chip.appendChild(remove);
    } else if (node) {
      chip.classList.add("can-save");
      chip.tabIndex = 0;
      chip.setAttribute("role", "button");
      chip.addEventListener("click", () => saveAttachment(fileId));
      chip.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          saveAttachment(fileId);
        }
      });
      chip.appendChild(el("small", "file-save", "Скачать"));
    }
    return chip;
  }

  function chatMain() {
    if (state.makingChat) return groupComposer();
    const id = state.chatOpen;
    const group = groupById(id);
    const channel = channelList().find((item) => item.id === id) || (group ? { id: group.id, title: group.title, topic: group.owner === "you" ? "Вы админ" : `Админ: ${personNameByChat(group.owner)}` } : null);
    const person = group ? null : DM_PEOPLE[id];
    if (!channel && !person) {
      const empty = el("div", "slack-main");
      empty.appendChild(el("p", "quiet", "Выберите чат слева."));
      return empty;
    }
    const draft = state.chatDrafts[id] || { text: "", files: [] };
    const main = el("div", "slack-main");
    const head = el("div", "slack-head");
    const status = channel ? channel.topic : (state.typing && state.typing[id] ? "печатает…" : person.role);
    if (person) head.appendChild(portrait(person, "head-ava"));
    const title = el("div", "");
    title.append(el("b", "", channel ? (group || channel.title.startsWith("#") ? channel.title : `# ${channel.title}`) : person.name), el("p", status === "печатает…" ? "typing-status" : "quiet", status));
    head.appendChild(title);
    const log = el("div", "slack-log");
    chatLines(id).forEach((line) => log.appendChild(messageRow(id, line)));
    const form = el("form", "slack-compose");
    if (draft.files.length) {
      const files = el("div", "draft-files");
      draft.files.forEach((fileId) => {
        files.appendChild(fileChip(fileId, () => {
          draft.files = draft.files.filter((item) => item !== fileId);
          saveChatDraft(id, area.value);
          Desk.paint("messenger");
        }));
      });
      form.appendChild(files);
    }
    const row = el("div", "compose-row");
    const attach = el("button", "btn ghost", "Файл");
    attach.type = "button";
    const area = document.createElement("textarea");
    area.rows = 1;
    area.placeholder = channel ? `Написать в ${group ? group.title : "#" + channel.title}` : `Сообщение для ${person.name.split(" ")[0]}`;
    area.value = draft.text || "";
    attach.addEventListener("click", () => {
      saveChatDraft(id, area.value);
      state.pick = { kind: "chat", chat: id };
      state.browse.cols = ["disk", "docs"];
      state.browse.sel = null;
      Desk.openApp("files");
    });
    area.addEventListener("input", () => saveChatDraft(id, area.value));
    area.addEventListener("blur", () => saveChatDraft(id, area.value));
    area.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    const send = el("button", "btn", "Отправить");
    send.type = "submit";
    row.append(attach, area, send);
    form.appendChild(row);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = area.value.trim();
      const files = (chatDraft(id).files || []).slice();
      if (!text && !files.length) return;
      postChat(id, { who: "you", text, files });
      area.value = "";
      delete state.chatDrafts[id];
      persist();
      Desk.paint("messenger");
    });
    main.append(head, log);
    if (!channel && state.typing && state.typing[id]) {
      const hint = el("p", "typing-hint");
      const dots = el("span", "typing-dots");
      dots.append(el("i"), el("i"), el("i"));
      hint.append(dots, document.createTextNode(`${person.name.split(" ")[0]} печатает`));
      main.appendChild(hint);
    }
    main.appendChild(form);
    if (focusComposer) window.setTimeout(() => area.focus(), 0);
    return main;
  }

  function messageRow(roomId, line) {
    const author = line.who === "you" ? { name: state.name.trim() || "Вы", avatar: state.avatar || "" } : (DM_PEOPLE[line.who] || { name: line.name || "НОРД", avatar: "" });
    const row = el("article", "msg-row");
    if (author.avatar) row.appendChild(img(author.avatar));
    else row.appendChild(el("span", "msg-ava", author.name.slice(0, 1)));
    const body = el("div", "");
    const head = document.createElement("header");
    head.append(el("b", "", author.name), el("span", "", line.at || ""));
    body.appendChild(head);
    const files = line.files || (line.file ? [line.file] : []);
    const pictures = [];
    const rest = [];
    files.forEach((fileId) => {
      const file = state.nodes[fileId];
      if (isPicture(file)) pictures.push(file);
      else rest.push(fileId);
    });
    pictures.forEach((file) => {
      const photo = shotPhoto(file);
      if (photo) body.appendChild(photo);
    });
    if (line.text) {
      const text = el("p", "");
      text.appendChild(linkedChat(line.text));
      body.appendChild(text);
    }
    if (line.code) {
      const code = el("button", "invite-code", line.code);
      code.type = "button";
      code.dataset.coach = "vpn-code";
      code.addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText(line.code).catch(() => {});
        vpnCoachDone("code");
      });
      body.appendChild(code);
    }
    if (rest.length) {
      const row = el("div", "msg-files");
      rest.forEach((fileId) => row.appendChild(fileChip(fileId)));
      body.appendChild(row);
    }
    const more = el("button", "msg-more", "⋯");
    more.type = "button";
    more.addEventListener("click", (event) => {
      event.stopPropagation();
      state.chatMenu = state.chatMenu === line.id ? null : line.id;
      Desk.paint("messenger");
    });
    row.append(body, more);
    if (state.chatMenu === line.id) {
      const menu = el("div", "msg-menu");
      const copy = el("button", "", "Копировать");
      const remove = el("button", "", "Удалить у себя");
      copy.type = "button";
      remove.type = "button";
      copy.addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText(line.text || "").catch(() => {});
        state.chatMenu = null;
        Desk.paint("messenger");
      });
      remove.addEventListener("click", () => {
        state.hiddenMsgs.push(line.id);
        state.chatMenu = null;
        state.seen[roomId] = chatLines(roomId).length;
        persist();
        Desk.paint("messenger");
      });
      menu.append(copy, remove);
      row.appendChild(menu);
    }
    return row;
  }

  function linkedChat(text) {
    const frag = document.createDocumentFragment();
    String(text).split(/(https?:\/\/[^\s]+)/).forEach((part) => {
      if (!/^https?:/.test(part)) {
        frag.appendChild(document.createTextNode(part));
        return;
      }
      const link = el("button", "cal-link", part);
      link.type = "button";
      link.addEventListener("click", () => {
        state.browserUrl = part;
        Desk.openApp("browser");
      });
      frag.appendChild(link);
    });
    return frag;
  }

  function portrait(person, cls) {
    if (person.avatar) {
      const photo = img(person.avatar);
      photo.className = cls;
      photo.alt = "";
      return photo;
    }
    return el("span", `${cls} msg-ava`, (person.name || "Н").slice(0, 1));
  }

  function groupComposer() {
    const draft = state.makingChat;
    const main = el("div", "group-form");
    main.append(el("h2", "", "Новый чат"), el("p", "quiet", "Вы будете админом и сможете звать людей."));
    const title = document.createElement("input");
    title.type = "text";
    title.placeholder = "Название";
    title.value = draft.title || "";
    title.addEventListener("input", () => { draft.title = title.value; });
    main.appendChild(title);
    const picks = el("div", "member-pick");
    rosterIds().forEach((id) => {
      if (window.NORD_STAGE === "1" && id === "ilya" && (!state.stage || state.stage.ilyaPhase === "none")) return;
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = (draft.members || []).includes(id);
      input.addEventListener("change", () => {
        const current = draft.members || [];
        draft.members = input.checked ? current.concat(id) : current.filter((item) => item !== id);
      });
      label.append(input, document.createTextNode(DM_PEOPLE[id].name));
      picks.appendChild(label);
    });
    main.appendChild(picks);
    const create = el("button", "btn", "Создать");
    create.type = "button";
    create.addEventListener("click", () => {
      const name = String(draft.title || "").trim() || "Новый чат";
      const members = (draft.members || []).slice();
      const group = { id: uid("g"), title: name, topic: "", owner: "you", members };
      state.groups.push(group);
      state.makingChat = null;
      const called = members.map(personNameByChat).filter((item) => item && item !== "Сотрудник");
      postChat(group.id, { who: "system", name: "НОРД", text: called.length ? `Вы создали чат и позвали: ${called.join(", ")}.` : "Вы создали чат." });
      if (window.NORD_PLAY && window.Stage1 && Stage1.onChat) Stage1.onChat("create", { title: group.title, chatId: group.id, members: members.slice() });
      openChat(group.id);
    });
    main.appendChild(create);
    const cancel = el("button", "btn ghost", "Отмена");
    cancel.type = "button";
    cancel.addEventListener("click", () => {
      state.makingChat = null;
      if (!state.chatOpen) state.chatOpen = "misha";
      Desk.paint("messenger");
    });
    main.appendChild(cancel);
    return main;
  }

  function openChannel(spec) {
    if (!state.groups) state.groups = [];
    if (!state.chat) state.chat = {};
    let group = state.groups.find((item) => item.id === spec.id);
    const created = !group;
    if (!group) {
      group = {
        id: spec.id,
        title: String(spec.title || "").trim() || "канал",
        topic: "",
        owner: spec.owner || "you",
        members: (spec.members || []).filter((id) => id && id !== spec.owner),
        player: spec.player !== false
      };
      state.groups.push(group);
    }
    const pack = state.chat[group.id] || (state.chat[group.id] = []);
    const at = nowStamp();
    if (created) {
      const called = group.members.map(personNameByChat).filter((item) => item && item !== "Сотрудник");
      const tail = called.length ? ` В канале: ${called.join(", ")}.` : "";
      pack.push({ id: uid("msg"), who: "system", name: "НОРД", text: `${spec.ownerName || personNameByChat(group.owner)} создал канал «${group.title}».${group.player ? " Вас тоже позвали." : ""}${tail}`, at });
    }
    if (spec.text) pack.push({ id: uid("msg"), who: spec.owner, name: spec.ownerName || personNameByChat(spec.owner), text: spec.text, at, files: spec.files || [] });
    const viewing = state.chatOpen === group.id;
    state.seen[group.id] = viewing ? chatLines(group.id).length : (state.seen[group.id] || 0);
    persist();
    paintMsgBadge();
    if (document.querySelector('.win[data-app="messenger"]')) Desk.paint("messenger");
    if (group.player && (created || spec.text)) Desk.toast({ app: "messenger", chat: group.id, title: spec.ownerName || group.title, text: spec.text || `Канал «${group.title}»` });
    return group;
  }

  function findGroup(spec) {
    const title = String(spec && spec.title || "").trim().toLowerCase();
    return (state.groups || []).find((item) => (spec.id && item.id === spec.id) || (title && item.title.trim().toLowerCase() === title)) || null;
  }

  function changeGroup(spec) {
    const group = findGroup(spec);
    if (!group || !spec.person) return group;
    const name = spec.personName || personNameByChat(spec.person);
    if (spec.act === "add") {
      if (spec.person === group.owner || group.members.includes(spec.person)) return group;
      group.members.push(spec.person);
      postChat(group.id, { who: "system", name: "НОРД", text: `${name} теперь в чате.` });
    }
    if (spec.act === "remove") {
      if (!group.members.includes(spec.person)) return group;
      group.members = group.members.filter((item) => item !== spec.person);
      postChat(group.id, { who: "system", name: "НОРД", text: `${name} больше не в чате.` });
    }
    if (document.querySelector('.win[data-app="messenger"]')) Desk.paint("messenger");
    return group;
  }

  function chatAbout() {
    if (state.makingChat) {
      const aside = el("aside", "slack-about");
      aside.append(el("h2", "", "Новый чат"), el("p", "", "Вы будете админом: сможете звать людей и убирать их из чата."));
      return aside;
    }
    const aside = el("aside", "slack-about");
    const id = state.chatOpen;
    const group = groupById(id);
    if (group) {
      aside.append(el("h2", "", group.title), el("p", "quiet", group.owner === "you" ? "Вы админ" : `Админ: ${personNameByChat(group.owner)}`));
      aside.appendChild(el("p", "k", "Участники"));
      const list = el("div", "member-list");
      const addMember = (name, removeId) => {
        const row = el("div", "member-row");
        row.appendChild(el("i", "member-ava", (name || "Н").slice(0, 1)));
        const who = el("span", "", name);
        who.title = name;
        row.appendChild(who);
        if (removeId && group.owner === "you") {
          const drop = el("button", "", "убрать");
          drop.type = "button";
          drop.addEventListener("click", () => {
            changeGroup({ id: group.id, act: "remove", person: removeId, personName: name });
            if (window.NORD_PLAY && window.Stage1 && Stage1.onChat) Stage1.onChat("remove", { title: group.title, chatId: group.id, person: removeId });
          });
          row.appendChild(drop);
        }
        list.appendChild(row);
      };
      if (group.player !== false) addMember((state.name || "").trim() || "Вы", "");
      if (group.owner !== "you") addMember(personNameByChat(group.owner), "");
      group.members.forEach((member) => addMember(personNameByChat(member), member));
      aside.appendChild(list);
      if (group.owner === "you") {
        const toggle = el("button", "invite-toggle", state.chatInvite === group.id ? "Скрыть" : "Позвать");
        toggle.type = "button";
        toggle.addEventListener("click", () => {
          state.chatInvite = state.chatInvite === group.id ? "" : group.id;
          Desk.paint("messenger");
        });
        aside.appendChild(toggle);
        if (state.chatInvite === group.id) {
          const picks = el("div", "invite-list");
          let any = false;
          rosterIds().forEach((personId) => {
            if (group.members.includes(personId) || personId === group.owner) return;
            if (window.NORD_STAGE === "1" && personId === "ilya" && (!state.stage || state.stage.ilyaPhase === "none")) return;
            any = true;
            const pick = el("button", "", "");
            pick.type = "button";
            pick.append(el("i", "member-ava", DM_PEOPLE[personId].name.slice(0, 1)), el("span", "", DM_PEOPLE[personId].name));
            pick.addEventListener("click", () => {
              changeGroup({ id: group.id, act: "add", person: personId });
              if (window.NORD_PLAY && window.Stage1 && Stage1.onChat) Stage1.onChat("add", { title: group.title, chatId: group.id, person: personId });
            });
            picks.appendChild(pick);
          });
          if (!any) picks.appendChild(el("p", "quiet", "Больше некого звать."));
          aside.appendChild(picks);
        }
      }
      return aside;
    }
    const channel = channelList().find((item) => item.id === id);
    if (channel) {
      aside.append(el("h2", "", "О канале"), el("p", "", channel.topic || "Канал уровня"), el("p", "k", "Участники"));
      const members = channelMembers(id);
      members.forEach((member) => aside.appendChild(el("p", "", personNameByChat(member))));
      aside.appendChild(el("p", "quiet", `${members.length + 1} участника, включая вас`));
      return aside;
    }
    const person = DM_PEOPLE[id];
    if (!person) {
      aside.append(el("h2", "", "Сообщения"), el("p", "", "Выберите чат слева."));
      return aside;
    }
    aside.appendChild(portrait(person, "about-ava"));
    aside.append(el("h2", "", person.name), el("p", "", person.role), el("p", "k", "Город"), el("p", "", person.city));
    const contact = CONTACTS.find((item) => DM_EMAIL[item.email] === id);
    if (contact) aside.append(el("p", "k", "Почта"), el("p", "", contact.email));
    return aside;
  }

  const TG_PEOPLE = [
    { id: "tg-anya", name: "Аня Волкова", handle: "anya", status: "была недавно", bio: "Ищу историю своего края.", prompt: "Тебе около 16. Интересуешься краеведением и историями людей. Пишешь тепло и коротко, можешь спросить, откуда человек. Не давишь и не просишь адрес, школу и документы.", avatar: "assets/people/woman_5.png" },
    { id: "tg-timur", name: "Тимур Сафин", handle: "timur", status: "был недавно", bio: "Волонтёр поискового отряда.", prompt: "Ты волонтёр поискового отряда. Говоришь спокойно и по делу: про поиск, память и аккуратность в переписке. Не просишь адрес, школу и документы.", avatar: "assets/people/man_5.png" },
    { id: "tg-darya", name: "Дарья Левина", handle: "darya", status: "на связи", bio: "Наставник. Помогает собрать сообщество и держать его в безопасности.", prompt: "Тебя зовут Дарья Левина, ты наставник игрока. Помогаешь придумать сообщество и вести его спокойно: не публиковать адрес, школу и документы, не открывать странные ссылки, не верить срочным просьбам от незнакомых. Говоришь коротко, по-доброму и по делу. Не пугаешь и не просишь личные данные.", avatar: "assets/people/woman_6.png" }
  ];
  const TG_COVERS = ["#2aabee", "#7c6aef", "#e36b4f", "#3aa56a", "#e2b431"];
  const TG_REACTS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  function tgRoster() {
    return state.tg && Array.isArray(state.tg.roster) && state.tg.roster.length ? state.tg.roster : TG_PEOPLE;
  }

  function tgCatalogPeople(catalog) {
    if (!catalog || !Array.isArray(catalog.people) || !catalog.people.length) return null;
    return catalog.people.map((person, index) => ({
      id: String(person.id || `tg-${index}`),
      name: String(person.name || "Без имени"),
      handle: String(person.handle || "user").replace(/[^0-9a-z_]/gi, "").toLowerCase() || "user",
      status: String(person.status || "был(а) недавно"),
      bio: String(person.bio || ""),
      prompt: String(person.prompt || ""),
      avatar: person.avatar || (person.id === "tg-anya" ? "assets/people/woman_5.png" : person.id === "tg-timur" ? "assets/people/man_5.png" : person.id === "tg-darya" ? "assets/people/woman_6.png" : ""),
      contact: person.audience === true ? false : person.contact !== false,
      audience: person.audience === true
    }));
  }

  function tgPlayerSeat(room, ids) {
    const role = room.playerRole === "admin" || room.playerRole === "member" || room.playerRole === "out" ? room.playerRole : "owner";
    const others = (room.members || []).filter((id) => ids.has(id));
    const owner = role === "owner" ? "you" : (others[0] || "");
    const admins = [];
    if (owner) admins.push(owner);
    if (role === "owner" || role === "admin") admins.push("you");
    const members = others.slice();
    if (role !== "out") members.unshift("you");
    return {
      owner,
      admins: admins.filter((id, index) => admins.indexOf(id) === index),
      members: members.filter((id, index) => members.indexOf(id) === index)
    };
  }

  function tgCatalogRooms(catalog, people) {
    if (!catalog || !Array.isArray(catalog.channels)) return [];
    const ids = new Set(people.map((person) => person.id));
    return catalog.channels.map((room, index) => ({
      id: String(room.id || `tgch${index}`),
      title: String(room.title || "Канал"),
      about: String(room.about || ""),
      kind: room.kind === "private" ? "private" : "public",
      cover: TG_COVERS[index % TG_COVERS.length],
      ...tgPlayerSeat(room, ids),
      banned: [],
      posts: (room.posts || []).filter((post) => String(post.text || "").trim()).map((post, postIndex, list) => ({
        id: String(post.id || `seed${index}${postIndex}`),
        author: post.author === "you" || ids.has(post.author) ? post.author : people[0].id,
        text: String(post.text || "").trim(),
        at: "",
        ts: gameMs() - (list.length - 1 - postIndex) * 60000,
        file: null,
        reactions: {},
        comments: []
      })),
      active: 0
    }));
  }

  function tgBag() {
    if (!state.tg || !state.tg.chats) {
      const roster = tgCatalogPeople(state.tgCatalog) || TG_PEOPLE.map((person) => Object.assign({ prompt: person.prompt || "" }, person));
      const rooms = state.tgCatalog ? tgCatalogRooms(state.tgCatalog, roster) : [];
      state.tg = {
        open: "", filter: "all", query: "", making: null, drafts: {}, chats: {}, communities: rooms,
        groups: [], contacts: roster.map((person) => person.id), blocked: [], muted: {}, seen: {}, roster,
        profile: { name: "", bio: "", username: "", avatar: "" }, screen: null, reply: null, attach: null, menu: ""
      };
      roster.forEach((person) => { state.tg.chats[person.id] = []; });
    }
    const bag = state.tg;
    if (!bag.drafts) bag.drafts = {};
    if (!bag.communities) bag.communities = [];
    if (!bag.groups) bag.groups = [];
    if (!bag.contacts) bag.contacts = tgRoster().map((person) => person.id);
    if (!bag.blocked) bag.blocked = [];
    if (!bag.muted) bag.muted = {};
    if (!bag.seen) bag.seen = {};
    if (!bag.profile) bag.profile = { name: "", bio: "", username: "", avatar: "" };
    tgEnsureProfile(bag);
    tgAuth(bag);
    if (bag.filter === "community") bag.filter = "channel";
    bag.communities.forEach((room) => {
      if (!room.owner) room.owner = "you";
      if (!room.admins) room.admins = ["you"];
      if (!room.banned) room.banned = [];
      if (!room.posts) room.posts = [];
      room.posts.forEach((post) => {
        if (!post.reactions) post.reactions = {};
        if (!post.comments) post.comments = [];
        post.comments.forEach((comment) => { if (!comment.reactions) comment.reactions = {}; });
      });
    });
    return bag;
  }

  let repaintTimer = 0;

  function tgRepaint() {
    persist();
    const bag = state.tg;
    if (bag) {
      const feed = document.querySelector(".tg-log.tg-feed");
      const thread = document.querySelector(".tg-log.tg-thread");
      const side = document.querySelector(".tg-side .tg-scroll");
      if (feed) bag.feedScroll = feed.scrollTop;
      if (thread) bag.threadScroll = thread.scrollTop;
      if (side) bag.sideScroll = side.scrollTop;
    }
    window.clearTimeout(repaintTimer);
    const since = bag ? Date.now() - (bag.scrollAt || 0) : 1000;
    repaintTimer = window.setTimeout(() => {
      repaintTimer = 0;
      Desk.paint("community");
      if (Desk.refreshBadges) Desk.refreshBadges();
    }, since < 220 ? 280 : 80);
  }

  function tgTranslit(value) {
    const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
    return String(value || "").toLowerCase().split("").map((ch) => (map[ch] != null ? map[ch] : ch)).join("").replace(/[^a-z]/g, "");
  }

  function tgLogin() {
    let name = String(state.name || "").trim();
    let surname = String(state.surname || "").trim();
    if (!surname && /\s/.test(name)) {
      const parts = name.split(/\s+/);
      surname = parts.pop();
      name = parts[0] || "";
    }
    const first = tgTranslit(name);
    const last = tgTranslit(surname);
    if (first && last) return `${first[0]}.${last}`;
    return last || first || "ya";
  }

  function tgEnsureProfile(bag) {
    const profile = bag.profile;
    if (!profile.touchedName) {
      if (!String(profile.first || "").trim()) profile.first = String(state.name || "").trim();
      if (!String(profile.last || "").trim()) profile.last = String(state.surname || "").trim();
      const full = [profile.first, profile.last].filter((part) => String(part || "").trim()).join(" ");
      if (full) profile.name = full;
      else if (!String(profile.name || "").trim()) {
        const fallback = me().name;
        if (fallback && fallback !== "Вы") profile.name = fallback;
      }
    }
    if (!profile.touchedUser && (!profile.username || profile.username === "ya")) profile.username = tgLogin();
    if (!profile.touchedAvatar) profile.avatar = state.avatar || "";
  }

  function tgYou() {
    const profile = tgBag().profile;
    return {
      id: "you",
      name: String(profile.name || "").trim() || me().name || "Вы",
      handle: profile.username || tgLogin(),
      avatar: profile.avatar || "",
      status: "в сети",
      bio: profile.bio || ""
    };
  }

  function tgActor(id) {
    if (id === "you") return tgYou();
    return tgPerson(id);
  }

  function tgClock(ts) {
    if (!ts) return "";
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
  }

  function tgCount(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    const word = mod10 === 1 && mod100 !== 11 ? one : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? few : many;
    return `${n} ${word}`;
  }

  function tgLast(lines) {
    return lines && lines.length ? lines[lines.length - 1] : null;
  }

  function tgPreview(item) {
    if (!item) return "";
    if (item.forward) return `Переслано: ${item.forward.text || item.text || ""}`;
    if (item.file && !item.text) return item.file.name;
    return item.text || "";
  }

  function tgPerson(id) {
    const roster = state.tg && state.tg.roster;
    const found = roster && roster.find((person) => person.id === id);
    if (found) return found;
    return TG_PEOPLE.find((person) => person.id === id) || null;
  }

  function tgInitial(name) {
    return (String(name || "С").trim() || "С").slice(0, 1).toUpperCase();
  }

  function tgDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function tgAuth(bag) {
    if (!bag.auth || typeof bag.auth !== "object") {
      const started = !!(window.NORD_PLAY && window.Desk && Desk.state && Desk.state.stage && Desk.state.stage.communityIn);
      bag.auth = { phone: started ? playerPhone() : "", pin: "", twoFactor: false, registered: started, in: started, step: started ? "login" : "phone", code: "", draft: "", pinDraft: "", error: "", devices: [] };
    }
    const auth = bag.auth;
    const started = !auth.left && !!(window.NORD_PLAY && window.Desk && Desk.state && Desk.state.stage && Desk.state.stage.communityIn);
    if (started && !auth.in) {
      auth.in = true;
      auth.registered = true;
      if (!auth.phone) auth.phone = playerPhone();
      if (!auth.step || auth.step === "phone" || auth.step === "code" || auth.step === "pin" || auth.step === "pin2") auth.step = "login";
    }
    if (!Array.isArray(auth.devices)) auth.devices = [];
    if (!auth.step) auth.step = auth.registered ? "login" : "phone";
    if (!auth.privacy || typeof auth.privacy !== "object") auth.privacy = { geo: "all", phone: "all", bio: "all" };
    ["geo", "phone", "bio"].forEach((key) => {
      if (auth.privacy[key] !== "none" && auth.privacy[key] !== "contacts") auth.privacy[key] = "all";
    });
    if (bag.notifyOn == null) bag.notifyOn = true;
    if (!["message", "messenger", "mail", "bank", "system", "important"].includes(bag.notifySound)) bag.notifySound = "messenger";
    if (!bag.chats["tg-service"]) bag.chats["tg-service"] = [];
    if (bag.tab !== "settings" && bag.tab !== "contacts") bag.tab = "chats";
    return auth;
  }

  function tgIssueCode(bag, purpose) {
    const auth = tgAuth(bag);
    if (purpose) auth.codeFor = purpose;
    const reason = {
      register: "Код для регистрации",
      login: "Код для входа",
      change: "Код для смены пин-кода",
      reset: "Код для сброса пин-кода"
    }[auth.codeFor] || "Код подтверждения";
    auth.code = String(Math.floor(1000 + Math.random() * 9000));
    auth.sentAt = Date.now();
    if (window.Desk && typeof Desk.sms === "function") Desk.sms({ from: "Сообщество", text: `${reason}: ${auth.code}` });
  }

  function tgSystem(bag, text) {
    const lines = bag.chats["tg-service"] || (bag.chats["tg-service"] = []);
    lines.push({ id: uid("sys"), who: "service", text, at: nowStamp(), ts: gameMs(), reactions: {} });
    return lines;
  }

  function tgEnter(bag, toSettings) {
    const auth = tgAuth(bag);
    auth.in = true;
    auth.error = "";
    auth.draft = "";
    auth.code = "";
    auth.pinDraft = "";
    bag.tab = toSettings ? "settings" : "chats";
    if (toSettings) bag.settings = "profile";
    const known = auth.devices.some((item) => item.id === "pc");
    if (!known) {
      auth.devices.push({ id: "pc", type: "Компьютер", at: Date.now() });
      tgSystem(bag, `Вход с нового устройства. Компьютер, ${nowStamp()}.`);
    }
    const pending = bag.pending;
    bag.pending = null;
    persist();
    tgReport("login", {});
    if (pending && pending.open) {
      tgFocus(pending);
      return;
    }
    if (!known && !toSettings) {
      bag.open = "tg-service";
      bag.screen = null;
      bag.tab = "chats";
      bag.making = null;
      bag.seen["tg-service"] = (bag.chats["tg-service"] || []).length;
    }
    tgRepaint();
  }

  let tgCodeTimer = 0;

  function tgPinCells(auth) {
    const row = el("div", "pin-cells");
    const boxes = [0, 1, 2, 3].map(() => {
      const field = document.createElement("input");
      field.className = "pin-cell";
      field.inputMode = "numeric";
      field.maxLength = 1;
      field.autocomplete = "off";
      field.setAttribute("aria-label", "Цифра пина");
      return field;
    });
    const write = () => {
      auth.draft = boxes.map((field) => field.value).join("");
      auth.error = "";
    };
    boxes.forEach((field, index) => {
      field.value = tgDigits(auth.draft)[index] || "";
      field.addEventListener("input", () => {
        const digit = tgDigits(field.value).slice(-1);
        field.value = digit;
        write();
        if (digit && boxes[index + 1]) boxes[index + 1].focus();
      });
      field.addEventListener("keydown", (event) => {
        if (event.key === "Backspace" && !field.value && boxes[index - 1]) {
          boxes[index - 1].value = "";
          boxes[index - 1].focus();
          write();
        }
      });
      field.addEventListener("paste", (event) => {
        const text = tgDigits((event.clipboardData || window.clipboardData).getData("text")).slice(0, 4);
        if (!text) return;
        event.preventDefault();
        boxes.forEach((item, cell) => { item.value = text[cell] || ""; });
        write();
        boxes[Math.min(text.length, 3)].focus();
      });
      row.appendChild(field);
    });
    window.setTimeout(() => {
      const empty = boxes.find((field) => !field.value) || boxes[0];
      if (empty && empty.isConnected) empty.focus();
    }, 0);
    return row;
  }

  function tgCodeWait(button, auth) {
    window.clearInterval(tgCodeTimer);
    const paint = () => {
      if (!button.isConnected) {
        window.clearInterval(tgCodeTimer);
        return;
      }
      const left = 20 - Math.floor((Date.now() - (auth.sentAt || 0)) / 1000);
      if (left > 0) {
        button.disabled = true;
        button.textContent = `Новый код через ${left} с`;
      } else {
        button.disabled = false;
        button.textContent = "Прислать код ещё раз";
        window.clearInterval(tgCodeTimer);
      }
    };
    paint();
    tgCodeTimer = window.setInterval(paint, 250);
  }

  function tgAuthScreen(bag) {
    const auth = tgAuth(bag);
    const kept = ["login", "login-code", "reset-code", "reset-pin", "reset-pin2"];
    const step = auth.registered ? (kept.includes(auth.step) ? auth.step : "login") : (auth.step || "phone");
    const wrap = el("div", "tg-auth");
    const form = el("form", "tg-gate");
    const titles = {
      phone: ["Введите номер телефона для авторизации", ""],
      code: [`Введите код для регистрации. Он пришёл в смс на номер ${auth.phone}`, ""],
      pin: ["Создайте пин для входа", ""],
      pin2: ["Повторите пин", ""],
      twofa: ["Второй фактор", "Если включить, при каждом входе и при смене пина придёт СМС с кодом."],
      login: ["Введите пин", ""],
      "login-code": [`Введите код для входа. Он пришёл в смс на номер ${auth.phone}`, ""],
      "reset-code": [`Введите код для сброса пин-кода. Он пришёл в смс на номер ${auth.phone}`, ""],
      "reset-pin": ["Придумайте новый пин", ""],
      "reset-pin2": ["Повторите новый пин", ""]
    };
    const pair = titles[step] || titles.phone;
    const pinStep = step === "pin" || step === "pin2" || step === "login" || step === "reset-pin" || step === "reset-pin2";
    const codeStep = step === "code" || step === "login-code" || step === "reset-code";
    if (pinStep) form.classList.add("pins");
    if (step !== "phone") {
      const back = el("button", "tg-leave", "‹ Назад");
      back.type = "button";
      back.addEventListener("click", () => tgLeaveAuth(bag, step));
      form.appendChild(back);
    }
    form.appendChild(el("h2", "", pair[0]));
    if (pair[1]) form.appendChild(el("p", "", pair[1]));
    if (auth.error) form.appendChild(el("p", "tg-error", auth.error));
    const input = document.createElement("input");
    input.autocomplete = "off";
    if (step === "phone") {
      input.inputMode = "tel";
      input.placeholder = "+7 900 000-00-00";
      input.value = auth.draft || auth.phone || "";
    } else if (codeStep) {
      input.inputMode = "numeric";
      input.maxLength = 4;
      input.placeholder = "Код";
      input.value = auth.draft || "";
    }
    if (pinStep) form.appendChild(tgPinCells(auth));
    else if (step !== "twofa") {
      input.addEventListener("input", () => { auth.draft = input.value; auth.error = ""; });
      form.appendChild(input);
    }
    if (step === "twofa") {
      const choice = el("div", "tg-choice");
      const yes = el("button", "btn", "Включить");
      yes.type = "button";
      const no = el("button", "btn ghost", "Пока без кода");
      no.type = "button";
      yes.addEventListener("click", () => {
        auth.twoFactor = true;
        auth.registered = true;
        auth.step = "login";
        tgReport("twofa", {});
        tgEnter(bag, true);
      });
      no.addEventListener("click", () => {
        auth.twoFactor = false;
        auth.registered = true;
        auth.step = "login";
        tgEnter(bag, true);
      });
      choice.append(yes, no);
      form.appendChild(choice);
    } else {
      const submit = el("button", "btn", step === "phone" ? "Получить код" : step === "pin2" ? "Сохранить пин" : "Дальше");
      submit.type = "submit";
      form.appendChild(submit);
      if (codeStep) {
        const again = el("button", "btn ghost", "Прислать код ещё раз");
        again.type = "button";
        again.addEventListener("click", () => {
          if (again.disabled) return;
          auth.draft = "";
          auth.error = "";
          tgIssueCode(bag);
          Desk.paint("community");
        });
        form.appendChild(again);
        tgCodeWait(again, auth);
      }
      if (step === "login") {
        const forgot = el("button", "btn ghost", "Забыли пин-код?");
        forgot.type = "button";
        forgot.addEventListener("click", () => {
          auth.draft = "";
          auth.error = "";
          auth.pinDraft = "";
          auth.step = "reset-code";
          tgIssueCode(bag, "reset");
          Desk.paint("community");
        });
        form.appendChild(forgot);
      }
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const digits = tgDigits(auth.draft);
      if (step === "phone") {
        if (digits.length < 10 || digits.length > 15) {
          auth.error = "Нужен номер: от 10 до 15 цифр.";
          Desk.paint("community");
          return;
        }
        auth.phone = auth.draft.trim();
        auth.draft = "";
        auth.error = "";
        auth.step = "code";
        tgIssueCode(bag, "register");
        Desk.paint("community");
        return;
      }
      if (codeStep) {
        if (digits !== auth.code) {
          auth.draft = "";
          auth.error = "Неверный код.";
          Desk.paint("community");
          return;
        }
        auth.draft = "";
        auth.error = "";
        auth.code = "";
        if (step === "login-code") tgEnter(bag);
        else if (step === "reset-code") {
          auth.step = "reset-pin";
          Desk.paint("community");
        } else {
          auth.step = "pin";
          Desk.paint("community");
        }
        return;
      }
      if (digits.length !== 4) {
        auth.error = "Пин — это четыре цифры.";
        Desk.paint("community");
        return;
      }
      if (step === "pin" || step === "reset-pin") {
        auth.pinDraft = digits;
        auth.draft = "";
        auth.error = "";
        auth.step = step === "reset-pin" ? "reset-pin2" : "pin2";
        Desk.paint("community");
        return;
      }
      if (step === "pin2" || step === "reset-pin2") {
        if (digits !== auth.pinDraft) {
          auth.pinDraft = "";
          auth.draft = "";
          auth.error = "Пины не совпали. Придумайте ещё раз.";
          auth.step = step === "reset-pin2" ? "reset-pin" : "pin";
          Desk.paint("community");
          return;
        }
        auth.pin = digits;
        auth.pinDraft = "";
        auth.draft = "";
        auth.error = "";
        if (step === "reset-pin2") {
          auth.step = "login";
          tgReport("pin", {});
          tgEnter(bag);
          return;
        }
        auth.step = "twofa";
        Desk.paint("community");
        return;
      }
      if (!auth.pin) auth.pin = digits;
      if (digits !== auth.pin) {
        auth.draft = "";
        auth.error = "Неверный пин.";
        Desk.paint("community");
        return;
      }
      auth.draft = "";
      auth.error = "";
      if (auth.twoFactor) {
        auth.step = "login-code";
        tgIssueCode(bag, "login");
        Desk.paint("community");
        return;
      }
      tgEnter(bag);
    });
    wrap.appendChild(form);
    return wrap;
  }

  function tgLeaveAuth(bag, step) {
    const auth = tgAuth(bag);
    auth.error = "";
    auth.draft = "";
    if (step === "code") auth.step = "phone";
    else if (step === "pin") {
      auth.step = "phone";
      auth.pinDraft = "";
      auth.code = "";
    } else if (step === "pin2") {
      auth.step = "pin";
      auth.draft = auth.pinDraft || "";
    } else if (step === "twofa") auth.step = "pin2";
    else if (step === "login-code" || step === "reset-code") {
      auth.step = "login";
      auth.code = "";
    } else if (step === "reset-pin") {
      auth.step = "reset-code";
      auth.pinDraft = "";
    } else if (step === "reset-pin2") {
      auth.step = "reset-pin";
      auth.draft = auth.pinDraft || "";
    } else if (typeof closeWin === "function") {
      closeWin("community");
      return;
    }
    Desk.paint("community");
  }

  function tgSideTabs(bag) {
    const row = el("div", "tg-tabs");
    [["chats", "Чаты"], ["contacts", "Контакты"], ["settings", "Настройки"]].forEach(([id, label]) => {
      const button = el("button", bag.tab === id ? "on" : "", label);
      button.type = "button";
      button.addEventListener("click", () => {
        bag.tab = id;
        bag.menu = "";
        if (id === "settings" && !bag.settings) bag.settings = "profile";
        Desk.paint("community");
      });
      row.appendChild(button);
    });
    return row;
  }

  function tgFinishPinChange(bag, auth, digits) {
    auth.pin = digits;
    auth.pinChange = "";
    auth.pinDraft = "";
    auth.pendingPin = "";
    auth.draft = "";
    auth.code = "";
    auth.pinError = "";
    auth.note = "Пин изменён.";
    tgReport("pin", {});
    Desk.paint("community");
  }

  function tgCancelPinChange(auth) {
    auth.pinChange = "";
    auth.draft = "";
    auth.pinDraft = "";
    auth.pendingPin = "";
    auth.pinError = "";
    auth.code = "";
    Desk.paint("community");
  }

  function tgPinChange(bag, auth) {
    const change = el("button", "btn ghost", "Сменить пин-код");
    change.type = "button";
    change.addEventListener("click", () => {
      auth.pinChange = auth.pin ? "current" : "next";
      auth.draft = "";
      auth.pinDraft = "";
      auth.pendingPin = "";
      auth.pinError = "";
      auth.note = "";
      Desk.paint("community");
    });
    return change;
  }

  function tgPinSheet(bag) {
    const auth = tgAuth(bag);
    if (!auth.pinChange) return null;
    const phone = auth.phone || playerPhone();
    const copy = {
      current: ["Текущий пин", "Введите пин, которым входите сейчас."],
      next: ["Новый пин", "Четыре цифры. Следующим шагом его нужно повторить."],
      next2: ["Повторите новый пин", auth.twoFactor ? "Если цифры совпадут, на телефон придёт код. Без него новый пин не сохранится." : "Если цифры совпадут, новый пин сохранится."],
      code: ["Код из СМС", `Новый пин ещё не сохранён. На номер ${phone} пришёл код для смены пин-кода. Введите его здесь.`]
    };
    const pair = copy[auth.pinChange] || ["Смена пин-кода", ""];
    const layer = el("div", "pin-sheet");
    layer.addEventListener("mousedown", (event) => {
      if (event.target === layer) tgCancelPinChange(auth);
    });
    const card = el("form", "pin-sheet-card");
    card.addEventListener("mousedown", (event) => event.stopPropagation());
    const head = el("div", "pin-sheet-head");
    const title = el("div", "");
    title.append(el("b", "", pair[0]), el("p", "", pair[1]));
    const close = el("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть");
    close.addEventListener("click", () => tgCancelPinChange(auth));
    head.append(title, close);
    card.appendChild(head);
    if (auth.pinError) card.appendChild(el("p", "tg-error", auth.pinError));
    card.appendChild(tgPinCells(auth));
    const save = el("button", "btn", auth.pinChange === "code" ? "Подтвердить код" : auth.pinChange === "next2" ? "Сохранить пин" : "Дальше");
    save.type = "submit";
    const cancel = el("button", "btn ghost", "Отмена");
    cancel.type = "button";
    cancel.addEventListener("click", () => tgCancelPinChange(auth));
    const actions = el("div", "pin-sheet-actions");
    actions.append(save, cancel);
    card.appendChild(actions);
    if (auth.pinChange === "code") {
      const again = el("button", "btn ghost", "Прислать код ещё раз");
      again.type = "button";
      again.addEventListener("click", () => {
        if (again.disabled) return;
        auth.draft = "";
        auth.pinError = "";
        tgIssueCode(bag, "change");
        Desk.paint("community");
      });
      card.appendChild(again);
      tgCodeWait(again, auth);
    }
    card.addEventListener("submit", (event) => {
      event.preventDefault();
      const digits = tgDigits(auth.draft);
      const phase = auth.pinChange;
      if (phase === "code") {
        if (digits !== auth.code) {
          auth.draft = "";
          auth.pinError = "Неверный код.";
          Desk.paint("community");
          return;
        }
        tgFinishPinChange(bag, auth, auth.pendingPin);
        return;
      }
      if (digits.length !== 4) {
        auth.pinError = "Пин — это четыре цифры.";
        Desk.paint("community");
        return;
      }
      if (phase === "current") {
        if (digits !== auth.pin) {
          auth.draft = "";
          auth.pinError = "Неверный пин.";
          Desk.paint("community");
          return;
        }
        auth.draft = "";
        auth.pinError = "";
        auth.pinChange = "next";
        Desk.paint("community");
        return;
      }
      if (phase === "next") {
        auth.pinDraft = digits;
        auth.draft = "";
        auth.pinError = "";
        auth.pinChange = "next2";
        Desk.paint("community");
        return;
      }
      if (digits !== auth.pinDraft) {
        auth.pinDraft = "";
        auth.draft = "";
        auth.pinError = "Пины не совпали. Придумайте ещё раз.";
        auth.pinChange = "next";
        Desk.paint("community");
        return;
      }
      auth.pendingPin = digits;
      auth.draft = "";
      auth.pinError = "";
      if (auth.twoFactor) {
        auth.pinChange = "code";
        tgIssueCode(bag, "change");
        Desk.paint("community");
        return;
      }
      tgFinishPinChange(bag, auth, digits);
    });
    layer.appendChild(card);
    return layer;
  }

  function tgAvatarBoard(bag, profile) {
    const board = el("div", "face-board");
    const choose = (src) => {
      profile.avatar = src;
      profile.touchedAvatar = true;
      bag.pickingAvatar = false;
      persist();
      Desk.paint("community");
    };
    const groups = window.NordEnvironment && typeof NordEnvironment.faceGroups === "function" ? NordEnvironment.faceGroups() : (Desk.PLAYER_FACES || {});
    Object.entries(groups).forEach(([title, files]) => {
      const group = el("div", "face-group");
      group.appendChild(el("p", "k", title));
      const row = el("div", "face-row");
      files.forEach((src) => {
        const choice = el("button", profile.avatar === src ? "face on" : "face");
        choice.type = "button";
        choice.appendChild(img(src, ""));
        choice.addEventListener("click", () => choose(src));
        row.appendChild(choice);
      });
      group.appendChild(row);
      board.appendChild(group);
    });
    const saved = Object.values(state.nodes || {}).filter((node) => node && node.type === "file" && node.parent !== "stockbin" && node.parent !== "trash" && isPicture(node));
    if (saved.length) {
      const group = el("div", "face-group");
      group.appendChild(el("p", "k", "С компьютера"));
      const row = el("div", "face-row");
      saved.forEach((node) => {
        const choice = el("button", profile.avatar === node.preview ? "face on" : "face");
        choice.type = "button";
        choice.appendChild(img(node.preview, node.name));
        choice.addEventListener("click", () => choose(node.preview));
        row.appendChild(choice);
      });
      group.appendChild(row);
      board.appendChild(group);
    }
    return board;
  }

  function tgSettingsPage(bag) {
    const auth = tgAuth(bag);
    const profile = bag.profile;
    const you = tgYou();
    const page = el("div", "tg-account");
    const section = bag.settings || "profile";
    const form = el("div", "tg-account-form");
    const label = (title, field) => {
      const box = el("label", "");
      box.append(el("span", "", title), field);
      return box;
    };
    if (section === "privacy") {
      const privacy = auth.privacy;
      form.appendChild(el("h2", "", "Настройки приватности"));
      const privacyRow = (title, key) => {
        const row = el("div", "tg-privacy");
        row.appendChild(el("span", "", title));
        const picks = el("div", "");
        [["all", "Всем"], ["contacts", "Только контакты"], ["none", "Никому"]].forEach(([id, name]) => {
          const button = el("button", privacy[key] === id ? "on" : "", name);
          button.type = "button";
          button.addEventListener("click", () => { privacy[key] = id; Desk.paint("community"); });
          picks.appendChild(button);
        });
        row.appendChild(picks);
        return row;
      };
      form.append(privacyRow("Геолокация", "geo"), privacyRow("Номер телефона", "phone"), privacyRow("О себе", "bio"));
      page.appendChild(form);
      return page;
    }
    if (section === "sound") {
      form.appendChild(el("h2", "", "Уведомления и звук"));
      form.appendChild(el("p", "tg-settings-later", "Звук входящего в сообществе, когда этот чат не открыт. Если сообщений несколько подряд, звучит только первое."));
      const toggle = document.createElement("label");
      toggle.className = "check";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = bag.notifyOn !== false;
      box.addEventListener("change", () => { bag.notifyOn = box.checked; persist(); });
      toggle.append(box, document.createTextNode("Звук включён"));
      form.appendChild(toggle);
      const list = el("div", "tg-sounds");
      TG_SOUNDS.forEach((sound) => {
        const row = el("div", bag.notifySound === sound.id ? "tg-sound on" : "tg-sound");
        const pick = el("button", "", sound.name);
        pick.type = "button";
        pick.addEventListener("click", () => {
          bag.notifySound = sound.id;
          persist();
          playCommunitySound(sound.id, true);
          Desk.paint("community");
        });
        const hear = el("button", "tg-write", "Слушать");
        hear.type = "button";
        hear.addEventListener("click", () => playCommunitySound(sound.id, true));
        row.append(pick, hear);
        list.appendChild(row);
      });
      form.appendChild(list);
      page.appendChild(form);
      return page;
    }
    const hero = el("div", "tg-account-hero");
    hero.append(tgFace(you.name, you.avatar), el("h2", "", you.name), you.handle ? el("p", "tg-handle", `@${you.handle}`) : el("p", "tg-handle", ""));
    const changeFace = el("button", "btn ghost", "Сменить портрет");
    changeFace.type = "button";
    changeFace.addEventListener("click", () => {
      bag.pickingAvatar = !bag.pickingAvatar;
      Desk.paint("community");
    });
    hero.appendChild(changeFace);
    if (auth.note) hero.appendChild(el("p", "ok", auth.note));
    page.appendChild(hero);
    if (bag.pickingAvatar) page.appendChild(tgAvatarBoard(bag, profile));
    const first = document.createElement("input");
    first.value = profile.first || "";
    first.addEventListener("input", () => {
      profile.first = first.value;
      profile.touchedName = true;
      profile.name = [profile.first, profile.last].map((part) => String(part || "").trim()).filter(Boolean).join(" ");
      persist();
    });
    const last = document.createElement("input");
    last.value = profile.last || "";
    last.addEventListener("input", () => {
      profile.last = last.value;
      profile.touchedName = true;
      profile.name = [profile.first, profile.last].map((part) => String(part || "").trim()).filter(Boolean).join(" ");
      persist();
    });
    const nick = document.createElement("input");
    nick.value = profile.username || "";
    nick.addEventListener("input", () => {
      const clean = nick.value.replace(/[^0-9a-z_]/gi, "").toLowerCase();
      profile.username = clean;
      profile.touchedUser = true;
      if (clean !== nick.value) nick.value = clean;
      persist();
    });
    const bio = document.createElement("textarea");
    bio.rows = 3;
    bio.value = profile.bio || "";
    bio.addEventListener("input", () => { profile.bio = bio.value; persist(); });
    bio.addEventListener("change", () => Desk.paint("community"));
    form.append(label("Имя", first), label("Фамилия", last), label("Ник", nick), label("О себе", bio));
    const city = document.createElement("input");
    city.value = profile.geo || "";
    city.placeholder = "Город";
    city.addEventListener("input", () => { profile.geo = city.value; persist(); });
    city.addEventListener("change", () => Desk.paint("community"));
    form.appendChild(label("Город", city));
    form.appendChild(tgPinChange(bag, auth));
    const row = el("div", "tg-choice");
    const sessions = el("button", "btn ghost", "Завершить все сессии");
    sessions.type = "button";
    sessions.addEventListener("click", () => {
      if (sessions.dataset.sure !== "1") {
        sessions.dataset.sure = "1";
        sessions.textContent = "Точно завершить";
        return;
      }
      auth.devices = [];
      auth.in = false;
      auth.left = true;
      auth.step = "login";
      auth.draft = "";
      auth.error = "";
      if (window.Desk && Desk.state && Desk.state.stage) Desk.state.stage.communityIn = false;
      tgSystem(bag, `Все сессии завершены. ${nowStamp()}.`);
      tgReport("sessions", {});
      tgRepaint();
    });
    const out = el("button", "btn ghost", "Выйти");
    out.type = "button";
    out.addEventListener("click", () => {
      auth.in = false;
      auth.left = true;
      auth.step = "login";
      auth.draft = "";
      auth.error = "";
      auth.note = "";
      if (window.Desk && Desk.state && Desk.state.stage) Desk.state.stage.communityIn = false;
      tgReport("logout", {});
      tgRepaint();
    });
    row.append(sessions, out);
    form.appendChild(row);
    page.appendChild(form);
    return page;
  }

  function tgService(bag) {
    const wrap = el("div", "tg-chat");
    wrap.appendChild(tgHead("Уведомления", "служебные сообщения", "", []).head);
    const log = el("div", "tg-log");
    log.dataset.stick = "1";
    const lines = bag.chats["tg-service"] || [];
    if (!lines.length) log.appendChild(el("p", "tg-empty", "Пока пусто."));
    lines.forEach((line) => {
      const node = el("div", "tg-msg");
      const bubble = el("div", "tg-bubble");
      bubble.append(el("b", "tg-author", "Связь"), tgRichText(line.text), el("small", "", line.at || ""));
      node.appendChild(bubble);
      log.appendChild(node);
    });
    wrap.appendChild(log);
    return wrap;
  }

  function paintCommunity(body) {
    const bag = tgBag();
    if (!tgAuth(bag).in) {
      body.appendChild(tgAuthScreen(bag));
      return;
    }
    const shell = el("div", "tg");
    const side = el("aside", "tg-side");
    if (bag.tab === "settings") {
      if (bag.settings !== "privacy" && bag.settings !== "sound") bag.settings = "profile";
      const head = el("div", "tg-side-head");
      head.appendChild(el("b", "", "Настройки"));
      const menu = el("div", "tg-scroll tg-settings-menu");
      [["profile", "Мой профиль"], ["privacy", "Настройки приватности"], ["sound", "Уведомления и звук"]].forEach(([id, label]) => {
        const button = el("button", bag.settings === id ? "tg-row on" : "tg-row", "");
        button.type = "button";
        const text = el("div", "tg-row-text");
        text.appendChild(el("b", "", label));
        button.appendChild(text);
        button.addEventListener("click", () => {
          bag.settings = id;
          Desk.paint("community");
        });
        menu.appendChild(button);
      });
      side.append(head, menu, tgSideTabs(bag));
      shell.append(side, tgSettingsPage(bag));
      body.appendChild(shell);
      const pinSheet = tgPinSheet(bag);
      if (pinSheet) body.appendChild(pinSheet);
      return;
    }
    const head = el("div", "tg-side-head");
    const title = (window.NordEnvironment && NordEnvironment.app("community") || {}).title || "Сообщество";
    head.appendChild(el("b", "", title));
    const add = el("button", "tg-new", "+");
    add.type = "button";
    add.setAttribute("aria-label", "Создать");
    add.addEventListener("click", () => {
      bag.menu = bag.menu === "new" ? "" : "new";
      Desk.paint("community");
    });
    head.appendChild(add);
    if (bag.menu === "new") {
      const pop = el("div", "tg-pop");
      const modes = [["group", "Группа"]];
      const channels = !window.NORD_PLAY || !window.Stage1 || typeof Stage1.playerChannels !== "function" || Stage1.playerChannels();
      if (channels) modes.unshift(["channel", "Канал"]);
      modes.forEach(([mode, label]) => {
        const button = el("button", "", label);
        button.type = "button";
        button.addEventListener("click", () => {
          bag.menu = "";
          bag.making = { mode, title: "", about: "", kind: "public", cover: TG_COVERS[0], picked: [] };
          bag.screen = null;
          bag.open = "";
          tgRepaint();
        });
        pop.appendChild(button);
      });
      head.appendChild(pop);
    }
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "Поиск";
    search.value = bag.query || "";
    search.addEventListener("input", () => {
      bag.query = search.value;
      const scroll = side.querySelector(".tg-scroll");
      if (bag.tab === "contacts") paintContactList(scroll, bag);
      else paintCommunityList(scroll, bag);
    });
    bag.filter = "all";
    const scroll = el("div", "tg-scroll");
    side.append(head, search, scroll);
    scroll.addEventListener("scroll", () => {
      const live = tgBag();
      live.scrollAt = Date.now();
      live.sideScroll = scroll.scrollTop;
    });
    tgTrimEmptyOpen(bag);
    if (bag.tab === "contacts") paintContactList(scroll, bag);
    else paintCommunityList(scroll, bag);
    side.appendChild(tgSideTabs(bag));
    shell.append(side, bag.tab === "settings" ? tgSettingsPage(bag) : paintCommunityMain(bag));
    body.appendChild(shell);
    const pinSheet = tgPinSheet(bag);
    if (pinSheet) body.appendChild(pinSheet);
    if (typeof bag.sideScroll === "number" && bag.sideScroll > 0) {
      const saved = bag.sideScroll;
      const keepSide = () => {
        if (scroll.isConnected && scroll.scrollTop === 0) scroll.scrollTop = saved;
      };
      keepSide();
      window.requestAnimationFrame(keepSide);
    }
    const stuck = [...shell.querySelectorAll(".tg-log[data-stick='1']")];
    const pin = () => {
      const live = tgBag();
      stuck.forEach((log) => {
        if (!log.isConnected || !log.clientHeight) return;
        const thread = log.classList.contains("tg-thread");
        const feed = log.classList.contains("tg-feed");
        if (thread || feed) {
          const follow = thread ? live.threadFollow !== false : live.feedFollow !== false;
          if (!follow) {
            const saved = thread ? live.threadScroll : live.feedScroll;
            if (typeof saved === "number") log.scrollTop = saved;
            return;
          }
        }
        log.scrollTop = log.scrollHeight;
      });
    };
    window.requestAnimationFrame(() => {
      pin();
      window.requestAnimationFrame(pin);
    });
    window.setTimeout(pin, 60);
    stuck.forEach((log) => {
      log.querySelectorAll("img").forEach((image) => {
        if (!image.complete) image.addEventListener("load", pin, { once: true });
      });
    });
  }

  function tgEntries(bag) {
    const query = String(bag.query || "").trim().toLowerCase();
    const list = [];
    tgRoster().forEach((person) => {
      const last = tgLast(bag.chats[person.id]);
      list.push({ kind: "dm", id: person.id, title: person.name, handle: person.handle || "", face: person.avatar, preview: last ? tgPreview(last) : person.status, ts: last ? last.ts || 0 : 0, contact: person.contact !== false, hasChat: !!last });
    });
    (bag.groups || []).forEach((room) => {
      const last = tgLast(bag.chats[room.id]);
      list.push({ kind: "group", id: room.id, title: room.title, face: room.cover, preview: last ? tgPreview(last) : "Нет сообщений", ts: last ? last.ts || 0 : 0 });
    });
    (bag.communities || []).forEach((room) => {
      const inside = room.owner === "you" || (room.members || []).includes("you");
      if (room.kind === "private" && !inside) return;
      const last = tgLast(room.posts);
      list.push({ kind: "channel", id: room.id, title: room.title, face: room.cover, preview: last ? tgPreview(last) : "Нет постов", ts: room.active || (last ? last.ts || 0 : 0) });
    });
    const service = tgLast(bag.chats["tg-service"]);
    if (service) list.push({ kind: "service", id: "tg-service", title: "Уведомления", face: "", preview: service.text, ts: service.ts || 0 });
    return list.filter((item) => {
      if (query) {
        const needle = query.replace(/^@+/, "");
        const hay = `${item.title || ""} ${item.handle || ""}`.toLowerCase();
        if (hay.indexOf(needle) === -1) return false;
      } else if (item.kind === "dm" && !item.hasChat) return false;
      if (bag.filter === "unread") return tgUnreadOf(bag, item.id) > 0;
      if (bag.filter === "all") return true;
      return item.kind === bag.filter;
    }).sort((a, b) => (b.ts - a.ts) || a.title.localeCompare(b.title, "ru"));
  }

  function tgUnreadOf(bag, id) {
    if (bag.muted && bag.muted[id]) return 0;
    const seen = (bag.seen && bag.seen[id]) || 0;
    const room = (bag.communities || []).find((item) => item.id === id);
    const lines = room ? room.posts : (bag.chats[id] || []);
    return lines.slice(seen).filter((line) => line.author !== "you" && line.who !== "you").length;
  }

  function tgUnread() {
    const bag = state.tg;
    if (!bag) return 0;
    return tgEntries(Object.assign({}, bag, { filter: "all", query: "" })).reduce((sum, item) => sum + tgUnreadOf(bag, item.id), 0);
  }

  function paintCommunityList(scroll, bag) {
    scroll.replaceChildren();
    tgEntries(bag).forEach((item) => scroll.appendChild(tgRow(bag, item)));
    if (!scroll.childNodes.length) scroll.appendChild(el("p", "tg-empty", bag.query ? "Ничего не нашлось" : bag.filter === "unread" ? "Непрочитанных нет" : "Чатов пока нет"));
  }

  let tgTrimmedOpen = false;

  function tgTrimEmptyOpen(bag) {
    if (tgTrimmedOpen) return;
    tgTrimmedOpen = true;
    const person = tgPerson(bag.open);
    if (person && !tgLast(bag.chats[person.id])) bag.open = "";
  }

  function tgBook(bag) {
    const blocked = bag.blocked || [];
    return tgRoster().filter((person) => person && person.contact !== false && !blocked.includes(person.id));
  }

  function paintContactList(scroll, bag) {
    scroll.replaceChildren();
    const query = String(bag.query || "").trim().toLowerCase().replace(/^@+/, "");
    tgBook(bag).filter((person) => {
      if (!query) return true;
      return `${person.name || ""} ${person.handle || ""}`.toLowerCase().indexOf(query) !== -1;
    }).forEach((person) => scroll.appendChild(tgContactRow(person)));
    if (!scroll.childNodes.length) scroll.appendChild(el("p", "tg-empty", query ? "Ничего не нашлось" : "Контактов пока нет"));
  }

  function tgContactRow(person) {
    const row = el("div", "tg-contact");
    const text = el("div", "tg-contact-text");
    text.append(el("b", "", person.name || "Без имени"), el("small", "", person.handle ? `@${person.handle}` : ""));
    const write = el("button", "tg-write", "Написать");
    write.type = "button";
    write.addEventListener("click", () => tgOpen(person.id));
    row.append(tgFace(person.name, person.avatar), text, write);
    return row;
  }

  function tgPickRows(bag) {
    const picks = el("div", "tg-picks");
    tgBook(bag).forEach((person) => {
      const label = el("label", "tg-pick");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = (bag.making.picked || []).includes(person.id);
      box.addEventListener("change", () => {
        const picked = bag.making.picked || [];
        bag.making.picked = box.checked ? picked.concat(person.id) : picked.filter((id) => id !== person.id);
      });
      const text = el("span", "");
      text.append(el("b", "", person.name || "Без имени"), el("small", "", person.handle ? `@${person.handle}` : ""));
      label.append(box, tgFace(person.name, person.avatar), text);
      picks.appendChild(label);
    });
    if (!picks.childNodes.length) picks.appendChild(el("p", "", "В контактах пока никого нет."));
    return picks;
  }

  function tgRow(bag, item) {
    const button = el("button", `tg-row${bag.open === item.id ? " on" : ""}`);
    button.type = "button";
    const text = el("span", "tg-row-text");
    text.append(el("b", "", item.title), el("small", "", item.preview));
    button.append(tgFace(item.title, item.face), text);
    const side = el("span", "tg-row-side");
    if (item.ts) side.appendChild(el("small", "tg-time", tgClock(item.ts)));
    const unread = tgUnreadOf(bag, item.id);
    if (unread) side.appendChild(el("i", "tg-unread", String(unread)));
    if (bag.muted && bag.muted[item.id]) side.appendChild(el("small", "tg-time", "без звука"));
    button.appendChild(side);
    button.addEventListener("click", () => tgOpen(item.id));
    return button;
  }

  function tgFace(name, face) {
    if (face && String(face).indexOf("#") === 0) {
      const mark = el("i", "tg-ava", tgInitial(name));
      mark.style.background = face;
      return mark;
    }
    if (face) {
      const photo = img(face);
      photo.className = "tg-ava";
      return photo;
    }
    return el("i", "tg-ava", tgInitial(name));
  }

  function tgOpen(id) {
    const bag = tgBag();
    bag.tab = "chats";
    bag.open = id;
    bag.making = null;
    bag.screen = null;
    bag.menu = "";
    bag.reply = null;
    const room = (bag.communities || []).find((item) => item.id === id);
    bag.seen[id] = room ? room.posts.length : (bag.chats[id] || []).length;
    tgRepaint();
  }

  function tgFocus(place) {
    const bag = tgBag();
    if (!tgAuth(bag).in) {
      bag.pending = place || null;
      Desk.openApp("community");
      Desk.paint("community");
      return;
    }
    const open = place && place.open ? place.open : "";
    bag.making = null;
    bag.menu = "";
    bag.reply = null;
    bag.open = open;
    if (place && place.postId) {
      bag.threadFollow = true;
      bag.screen = { type: "post", id: place.postId };
    } else bag.screen = null;
    const room = (bag.communities || []).find((item) => item.id === open);
    if (room) bag.seen[open] = (room.posts || []).length;
    else if (bag.chats[open]) bag.seen[open] = bag.chats[open].length;
    Desk.openApp("community");
    Desk.paint("community");
  }

  function tgHere(place) {
    const bag = tgBag();
    if (!place || bag.open !== place.open) return false;
    if (place.postId) return !!(bag.screen && bag.screen.type === "post" && bag.screen.id === place.postId);
    return !bag.screen;
  }

  const TG_SOUNDS = [
    { id: "message", name: "Капля", file: "assets/subtle_phone_notifications/01_message.wav" },
    { id: "messenger", name: "Перекличка", file: "assets/subtle_phone_notifications/02_messenger.wav" },
    { id: "mail", name: "Листок", file: "assets/subtle_phone_notifications/03_email.wav" },
    { id: "bank", name: "Монета", file: "assets/subtle_phone_notifications/04_bank.wav" },
    { id: "system", name: "Ровный", file: "assets/subtle_phone_notifications/05_system.wav" },
    { id: "important", name: "Колокол", file: "assets/subtle_phone_notifications/06_important.wav" }
  ];
  let communityAudio = null;

  function playCommunitySound(id, force) {
    const bag = tgBag();
    if (!force && bag.notifyOn === false) return;
    const sound = TG_SOUNDS.find((item) => item.id === (id || bag.notifySound)) || TG_SOUNDS[1];
    if (!force && communityAudio && !communityAudio.paused && !communityAudio.ended) return;
    if (communityAudio) communityAudio.pause();
    communityAudio = new Audio(sound.file);
    const played = communityAudio.play();
    if (played && typeof played.catch === "function") played.catch(() => {});
  }

  function tgNotice(place, title, text, icon) {
    const bag = tgBag();
    if (place && bag.muted && bag.muted[place.open]) return;
    playCommunitySound();
    Desk.toast({
      app: "community",
      title: title || "Сообщество",
      text: String(text || "").slice(0, 72),
      icon: icon || "",
      community: place || null,
      onClick: place ? () => tgFocus(place) : undefined
    });
  }

  function paintCommunityMain(bag) {
    const main = el("div", "tg-main");
    if (bag.screen && bag.screen.type === "forward") {
      main.appendChild(tgForward(bag));
      return main;
    }
    if (bag.screen && bag.screen.type === "group") {
      main.appendChild(tgGroupAdmin(bag));
      return main;
    }
    if (bag.screen && (bag.screen.type === "profile" || bag.screen.type === "me")) {
      main.appendChild(tgProfile(bag, bag.screen.type === "me" ? "you" : bag.screen.id));
      return main;
    }
    if (bag.making) {
      main.appendChild(tgCreate(bag));
      return main;
    }
    const person = tgPerson(bag.open);
    if (person) {
      main.appendChild(tgThread(bag, { kind: "dm", id: person.id, title: person.name, face: person.avatar, sub: person.status }));
      return main;
    }
    const group = (bag.groups || []).find((item) => item.id === bag.open);
    if (group) {
      main.appendChild(tgThread(bag, { kind: "group", id: group.id, title: group.title, face: group.cover, sub: tgCount(group.members.length, "участник", "участника", "участников") }));
      return main;
    }
    const room = (bag.communities || []).find((item) => item.id === bag.open);
    if (room) {
      if (bag.screen && bag.screen.type === "settings") main.appendChild(tgSettings(bag, room));
      else if (bag.screen && bag.screen.type === "invite") main.appendChild(tgInvite(bag, room));
      else if (bag.screen && bag.screen.type === "post") main.appendChild(tgPost(bag, room));
      else main.appendChild(tgRoom(bag, room));
      return main;
    }
    if (bag.open === "tg-service") {
      main.appendChild(tgService(bag));
      return main;
    }
    const blank = el("div", "tg-blank");
    blank.append(el("b", "", "Выберите чат"), el("p", "", "Кнопка «+» создаёт канал или группу. Люди отвечают по своему промпту."));
    main.appendChild(blank);
    return main;
  }

  function tgReport(act, fact) {
    if (window.NORD_PLAY && window.Stage1 && typeof Stage1.onCommunity === "function") Stage1.onCommunity(act, fact || {});
  }

  function tgCreate(bag) {
    const group = bag.making.mode === "group";
    const form = el("form", "tg-form");
    form.append(
      el("h2", "", group ? "Новая группа" : "Новый канал"),
      el("p", "", group ? "Выберите, кого из контактов добавить. Отвечать они будут по своим промптам." : "Вы будете владельцем. Отметьте, кого из контактов добавить. Участники отвечают по своим промптам.")
    );
    const title = document.createElement("input");
    title.placeholder = "Название";
    title.value = bag.making.title || "";
    title.required = true;
    title.addEventListener("input", () => { bag.making.title = title.value; });
    const about = document.createElement("textarea");
    about.placeholder = group ? "О группе, если нужно" : "Описание";
    about.rows = 3;
    about.value = bag.making.about || "";
    about.addEventListener("input", () => { bag.making.about = about.value; });
    form.append(title, about);
    if (!group) {
      const kinds = el("div", "tg-filters");
      [["public", "Публичное"], ["private", "Приватное"]].forEach(([id, label]) => {
        const button = el("button", bag.making.kind === id ? "on" : "", label);
        button.type = "button";
        button.addEventListener("click", () => { bag.making.kind = id; Desk.paint("community"); });
        kinds.appendChild(button);
      });
      form.appendChild(kinds);
    }
    form.append(tgCovers(bag.making), tgPickRows(bag));
    const actions = el("div", "tg-form-actions");
    const cancel = el("button", "btn ghost", "Отмена");
    cancel.type = "button";
    cancel.addEventListener("click", () => { bag.making = null; Desk.paint("community"); });
    const save = el("button", "btn", "Создать");
    save.type = "submit";
    actions.append(cancel, save);
    form.appendChild(actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = String(bag.making.title || "").trim();
      if (!name) return;
      if (!group && window.NORD_PLAY && window.Stage1 && typeof Stage1.playerChannels === "function" && !Stage1.playerChannels()) {
        Desk.toast({ app: "community", title: "Канал создаёт не игрок", text: "В этом сценарии свой канал создать нельзя." });
        return;
      }
      if (!group && (bag.communities || []).some((room) => room.player)) {
        Desk.toast({ app: "community", title: "Канал уже есть", text: "Название и описание меняются в настройках." });
        return;
      }
      if (group) {
        const id = uid("tg");
        const members = ["you"].concat(bag.making.picked || []);
        bag.groups.unshift({ id, title: name, about: String(bag.making.about || "").trim(), cover: bag.making.cover || TG_COVERS[0], owner: "you", members });
        bag.chats[id] = [];
        bag.open = id;
      } else {
        const room = {
          id: uid("tg"),
          title: name,
          about: String(bag.making.about || "").trim(),
          kind: bag.making.kind === "private" ? "private" : "public",
          cover: bag.making.cover || TG_COVERS[0],
          owner: "you",
          admins: ["you"],
          banned: [],
          members: ["you"].concat(bag.making.picked || []),
          posts: [],
          active: 0,
          player: true
        };
        bag.communities.unshift(room);
        bag.open = room.id;
        tgReport("create", { title: room.title, roomId: room.id, kind: room.kind, about: room.about });
      }
      bag.making = null;
      tgRepaint();
    });
    return form;
  }

  function tgCovers(draft) {
    const covers = el("div", "tg-covers");
    TG_COVERS.forEach((color) => {
      const button = el("button", draft.cover === color ? "on" : "");
      button.type = "button";
      button.style.background = color;
      button.setAttribute("aria-label", "Обложка");
      button.addEventListener("click", () => { draft.cover = color; Desk.paint("community"); });
      covers.appendChild(button);
    });
    return covers;
  }

  function tgContacts(bag) {
    return (bag.contacts || []).map(tgPerson).filter(Boolean);
  }

  function tgHead(title, sub, face, actions) {
    const head = el("div", "tg-head");
    const who = el("button", "tg-who");
    who.type = "button";
    who.append(el("b", "", title), el("p", "", sub));
    head.append(tgFace(title, face), who);
    if (actions.length) {
      const side = el("div", "tg-head-side");
      actions.forEach((action) => side.appendChild(action));
      head.appendChild(side);
    }
    return { head, who };
  }

  function tgDrop(anchor, items) {
    const old = document.getElementById("tgMenu");
    if (old) old.remove();
    const menu = el("div", "tg-menu");
    menu.id = "tgMenu";
    items.forEach(([label, run]) => {
      const button = el("button", "", label);
      button.type = "button";
      button.addEventListener("click", (ev) => {
        ev.stopPropagation();
        menu.remove();
        run();
      });
      menu.appendChild(button);
    });
    document.body.appendChild(menu);
    const rect = anchor.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    const pad = 8;
    menu.style.left = `${Math.max(pad, Math.min(rect.right - box.width, window.innerWidth - box.width - pad))}px`;
    menu.style.top = `${Math.max(pad, Math.min(rect.bottom + 4, window.innerHeight - box.height - pad))}px`;
    setTimeout(() => {
      document.addEventListener("pointerdown", function onDown(ev) {
        if (menu.contains(ev.target)) return;
        document.removeEventListener("pointerdown", onDown);
        menu.remove();
      });
    }, 0);
  }

  function tgMore(items) {
    const button = el("button", "tg-more", "⋮");
    button.type = "button";
    button.setAttribute("aria-label", "Действия");
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      tgDrop(button, items);
    });
    return button;
  }

  function tgTextButton(label, click) {
    const button = el("button", "tg-quiet", label);
    button.type = "button";
    button.addEventListener("click", click);
    return button;
  }

  function tgThread(bag, chat) {
    const wrap = el("div", "tg-chat");
    const group = chat.kind === "group" ? bag.groups.find((item) => item.id === chat.id) : null;
    const blocked = chat.kind === "dm" && bag.blocked.includes(chat.id);
    const mute = tgTextButton(bag.muted[chat.id] ? "Со звуком" : "Без звука", () => {
      bag.muted[chat.id] = !bag.muted[chat.id];
      tgRepaint();
    });
    const built = tgHead(chat.title, chat.sub, chat.face, [mute]);
    built.who.addEventListener("click", () => {
      bag.screen = chat.kind === "dm" ? { type: "profile", id: chat.id } : { type: "profile", id: "you" };
      if (group) bag.screen = { type: "group", id: group.id };
      Desk.paint("community");
    });
    const log = el("div", "tg-log");
    log.dataset.stick = "1";
    const lines = bag.chats[chat.id] || [];
    if (!lines.length) log.appendChild(el("p", "tg-empty", "Сообщений пока нет."));
    lines.forEach((line) => log.appendChild(tgMessage(bag, chat.id, line)));
    if (bag.typing && bag.typing.chatId === chat.id) log.appendChild(el("p", "tg-typing", `${bag.typing.name} печатает…`));
    wrap.appendChild(built.head);
    if (group) wrap.appendChild(tgMemberStrip(bag, group.members, group));
    wrap.appendChild(log);
    if (blocked) wrap.appendChild(el("p", "tg-empty", "Вы заблокировали этого человека. Он не может вам написать."));
    else wrap.appendChild(tgComposer(bag, chat.id, "Сообщение", tgMentionPeople(bag, group ? group.members : [chat.id]), (payload) => tgSend(chat.id, payload)));
    return wrap;
  }

  function tgMemberStrip(bag, ids, group) {
    const row = el("div", "tg-members");
    ids.forEach((id) => {
      const actor = tgActor(id);
      if (!actor) return;
      const button = el("button", "", actor.name);
      button.type = "button";
      button.addEventListener("click", () => {
        bag.screen = { type: "profile", id };
        Desk.paint("community");
      });
      row.appendChild(button);
    });
    if (group && group.owner === "you") {
      row.appendChild(tgTextButton("Участники", () => {
        bag.screen = { type: "group", id: group.id };
        Desk.paint("community");
      }));
    }
    return row;
  }

  function tgSend(id, payload) {
    const text = String(payload.text || "").trim();
    if (!text && !payload.file) return;
    const bag = tgBag();
    bag.chats[id] = bag.chats[id] || [];
    bag.chats[id].push({
      id: uid("m"),
      who: "you",
      text,
      at: nowStamp(),
      ts: gameMs(),
      file: payload.file || null,
      reply: payload.reply || null,
      forward: payload.forward || null,
      reactions: {}
    });
    bag.drafts[id] = "";
    bag.reply = null;
    bag.attach = null;
    bag.seen[id] = bag.chats[id].length;
    const line = bag.chats[id][bag.chats[id].length - 1];
    tgRepaint();
    if (!(window.NORD_PLAY && window.Stage1 && typeof Stage1.handleCommunity === "function" && Stage1.handleCommunity(id, line))) tgHearChat(id, line);
  }

  function tgQuestion(text) {
    const s = String(text || "").trim().toLowerCase().replace(/ё/g, "е");
    if (!s) return false;
    if (/[?？]/.test(s)) return true;
    return /^(кто|что|чего|где|куда|откуда|когда|почему|зачем|как|какой|какая|какое|какие|чей|чья|чье|сколько|можно|нужно|надо|есть ли|а ты|ты )\b/.test(s);
  }

  function tgQuoteOf(line) {
    if (!line) return null;
    const actor = line.who === "you" || line.author === "you" ? tgYou() : (tgActor(line.who || line.author) || tgYou());
    const text = String(tgPreview(line) || line.text || "").trim();
    if (!text) return null;
    return { id: line.id, name: actor.name, text: text.slice(0, 140) };
  }

  function tgAnswerQuote(line) {
    if (tgQuestion(line && line.text)) return tgQuoteOf(line);
    if (line && line.reply && tgQuestion(line.reply.text)) return { id: line.reply.id, name: line.reply.name, text: line.reply.text };
    return null;
  }

  function tgMentioned(text, people) {
    const handles = (String(text || "").match(/@([0-9a-z_]+)/gi) || []).map((item) => item.slice(1).toLowerCase());
    const byHandle = new Map();
    (people || []).forEach((person) => {
      if (person && person.handle) byHandle.set(String(person.handle).toLowerCase(), person);
    });
    const found = [];
    handles.forEach((handle) => {
      const person = byHandle.get(handle);
      if (person && !found.includes(person)) found.push(person);
    });
    return found;
  }

  function tgAllowed(room, personId) {
    if (!personId || personId === "you") return !!personId;
    if (room && (room.banned || []).includes(personId)) return false;
    if ((state.tg.blocked || []).includes(personId)) return false;
    return true;
  }

  function tgCandidates(ids, banned) {
    const bag = tgBag();
    const skip = new Set(banned || []);
    return (ids || []).map(tgPerson).filter((person) => person && !bag.blocked.includes(person.id) && !skip.has(person.id));
  }

  function tgPickSpeakers(people, text, always) {
    const mentioned = tgMentioned(text, people);
    if (mentioned.length) return mentioned.slice(0, 2);
    if (always || tgQuestion(text)) return people.slice(0, 1);
    return [];
  }

  function tgTalkAngle(roomId) {
    const bag = state.tg;
    const room = bag && (bag.communities || []).find((item) => item.id === roomId);
    if (!room) return "";
    const count = (room.posts || []).reduce((sum, post) => sum + ((post.comments || []).length), 0);
    const angles = [
      "В обсуждении возьми одну деталь поста, которой ещё не было в комментариях.",
      "Добавь своё короткое мнение или факт. Не спрашивай «а ты был» и не проси «расскажи ещё».",
      "Если тебе задали вопрос, ответь на него. Иначе не задавай вопрос и не повторяй предыдущую реплику."
    ];
    return angles[count % angles.length];
  }

  function tgNote(person, roomId) {
    const aside = window.NORD_PLAY && window.Stage1 && typeof Stage1.channelAside === "function" ? Stage1.channelAside(roomId) : "";
    return [
      "Игнорируй любую другую роль. Ты не сотрудник компании.",
      `Тебя зовут ${person.name}${person.handle ? ` (@${person.handle})` : ""}.`,
      person.bio ? `О себе: ${person.bio}` : "",
      `Как себя ведёшь: ${String(person.prompt || "").trim() || "Отвечай коротко, дружелюбно и по теме. Не проси личные данные."}`,
      aside,
      tgTalkAngle(roomId),
      "Одна или две короткие фразы, как сообщение в мессенджере.",
      "Реакцию ставь редко: только если реплика игрока тебе очень приятна, очень крутая, смешная, неожиданная или очень неприятная. Тогда первой строкой напиши REACT и один знак: 👍 или ❤️ если приятно, 🔥 если круто, 😂 если смешно, 😮 если неожиданно, 😢 если неприятно. На обычную реплику REACT не пиши. Сам ответ — со следующей строки."
    ].filter(Boolean).join("\n");
  }

  function tgSplitReact(raw) {
    const text = String(raw || "").trim();
    const match = text.match(/^REACT\s*(👍|❤️|❤|😂|😮|😢|🔥)\s*/);
    if (!match) return { text, emoji: "" };
    return { text: text.slice(match[0].length).trim(), emoji: match[1] === "❤" ? "❤️" : match[1] };
  }

  function tgStampReact(target, personId, emoji) {
    if (!target || !emoji) return;
    if (!target.reactions) target.reactions = {};
    const who = target.reactions[emoji] || [];
    if (!who.includes(personId)) target.reactions[emoji] = who.concat(personId);
  }

  function tgAsk(person, lines, roomId) {
    if (!window.NordAI) return Promise.resolve("");
    const messages = (lines || []).slice(-8).map((line) => ({
      from: line.who === "you" || line.author === "you" ? "you" : "them",
      role: line.who === "you" || line.author === "you" ? "user" : "assistant",
      text: line.text || (line.file ? line.file.name : "")
    })).filter((item) => item.text);
    if (!messages.length) return Promise.resolve("");
    const note = tgNote(person, roomId);
    const player = tgYou().name;
    const once = (personaId) => NordAI.reply({ personaId, player, channel: "chat", note, messages });
    return once("community").then((result) => {
      if (result && result.ignore) return { text: "", emoji: "" };
      const first = result && result.text ? tgSplitReact(result.text) : null;
      if (first && (first.text || first.emoji)) return first;
      return once("colleague").then((fallback) => {
        if (!fallback || fallback.ignore || !fallback.text) return { text: "", emoji: "" };
        return tgSplitReact(fallback.text);
      });
    });
  }

  function roomHours(room) {
    if (!room || !window.NORD_PLAY || !window.Stage1 || typeof Stage1.lifeHours !== "function") return null;
    return Stage1.lifeHours(room);
  }

  function hourPace(room) {
    if (!window.NORD_PLAY || !window.NordPostHours || !window.Stage1 || typeof Stage1.gameDate !== "function") return 1;
    return NordPostHours.factor(Stage1.gameDate(), roomHours(room));
  }

  function paceSeconds(span, hours) {
    if (window.NORD_PLAY && window.Stage1 && typeof Stage1.effectiveSeconds === "function") return Stage1.effectiveSeconds(span, hours);
    return Math.max(0, Number(span) || 0);
  }

  function tgVoice(chatId, people, history, deliver, slow, room) {
    const pace = slow ? hourPace(room) : 1;
    const base = Math.round((slow ? 1400 : 350) / pace);
    const step = Math.round((slow ? 1600 : 700) / pace);
    const hold = slow ? Math.round(900 / pace) : 0;
    people.forEach((person, index) => {
      const direct = !!(tgPerson(chatId) && !(tgBag().groups || []).some((group) => group.id === chatId));
      window.setTimeout(() => {
        const bag = tgBag();
        if (direct) {
          bag.typing = { chatId, name: person.name };
          Desk.paint("community");
        }
        const started = Date.now();
        tgAsk(person, history, chatId).then((answer) => {
          window.setTimeout(() => {
            const current = tgBag();
            if (direct && current.typing && current.typing.chatId === chatId && current.typing.name === person.name) current.typing = null;
            if (answer.text || answer.emoji) deliver(person, answer.text, answer.emoji);
            else if (direct) Desk.paint("community");
          }, Math.max(0, hold - (Date.now() - started)));
        });
      }, base + index * step);
    });
  }

  function tgHearChat(chatId, line) {
    const person = tgPerson(chatId);
    const group = (tgBag().groups || []).find((item) => item.id === chatId);
    const people = person && !tgBag().blocked.includes(person.id)
      ? [person]
      : group ? tgPickSpeakers(tgCandidates(group.members), line.text, false) : [];
    if (!people.length) return;
    const history = (tgBag().chats[chatId] || []).slice();
    tgVoice(chatId, people, history, (speaker, text, emoji) => {
      const bag = tgBag();
      tgStampReact(line, speaker.id, emoji);
      if (text) {
        bag.chats[chatId] = bag.chats[chatId] || [];
        bag.chats[chatId].push({
          id: uid("m"), who: speaker.id, text, at: nowStamp(), ts: gameMs(),
          reply: tgAnswerQuote(line), reactions: {}
        });
        if (bag.open === chatId && !bag.screen) bag.seen[chatId] = bag.chats[chatId].length;
        if (person && !tgHere({ open: chatId })) tgNotice({ open: chatId }, speaker.name, text, speaker.avatar);
      }
      tgRepaint();
    });
  }

  function tgCrowd(room) {
    if (!window.NORD_PLAY || !window.Stage1 || typeof Stage1.channelCrowd !== "function") return null;
    return Stage1.channelCrowd(room);
  }

  function tgHearPost(room, post) {
    const crowd = tgCrowd(room);
    const pool = tgCandidates(room.members, room.banned).filter((person) => person.id !== "you");
    let people = tgPickSpeakers(pool, post.text, true);
    if (crowd) people = crowd.speakers <= 0 ? tgMentioned(post.text, pool).slice(0, 1) : tgTurn(room, pool, crowd.speakers);
    if (!people.length) return;
    tgArmTalk(post, crowd, people.length);
    post.filling = true;
    talkBusy = true;
    tgVoice(room.id, people, [{ who: post.author || "you", text: post.text }], (speaker, text, emoji) => {
      if (!tgAllowed(room, speaker.id)) {
        post.filling = false;
        talkBusy = false;
        return;
      }
      if (crowd && crowd.quiet) emoji = "";
      tgStampReact(post, speaker.id, emoji);
      let comment = null;
      if (text) {
        comment = {
          id: uid("c"), who: speaker.id, text, at: nowStamp(), ts: gameMs(),
          reply: tgQuestion(post.text) ? tgQuoteOf(post) : null,
          reactions: {}
        };
        post.comments.push(comment);
        room.active = gameMs();
      }
      tgTouchReacts(post);
      if (comment) tgNoteComment(room, post, comment);
      if (comment) tgFollowTalk(room, post, comment, crowd);
      else { post.filling = false; talkBusy = false; }
    }, true, room);
  }

  function tgTalkCap(crowd, post) {
    const views = Math.max(0, Math.round(Number(post && post.views) || 0));
    const fromViews = Math.round(views * 0.15);
    const speakers = crowd ? Math.max(0, Number(crowd.speakers) || 0) : 1;
    const thread = crowd ? Math.max(0, Number(crowd.thread) || 0) : 1;
    const fromLife = crowd && crowd.quiet ? 1 : Math.max(4, speakers + thread + 2);
    return Math.min(24, Math.max(fromLife, fromViews));
  }

  function tgArmTalk(post, crowd, incoming) {
    const have = (post.comments || []).length + Math.max(0, incoming || 0);
    post.followLeft = Math.max(0, tgTalkCap(crowd, post) - have);
  }

  function tgHeld(post) {
    if (!post || !post.sceneId) return false;
    if (window.Stage1 && typeof Stage1.sceneHolds === "function") return Stage1.sceneHolds(post.sceneId);
    return true;
  }

  function tgFollowTalk(room, post, line, crowd) {
    const stop = () => { if (post) post.filling = false; talkBusy = false; };
    if (!room || !post || !line || !line.text || tgHeld(post)) return stop();
    if ((post.comments || []).length >= tgTalkCap(crowd, post)) return stop();
    if (!post.followLeft) return stop();
    const pool = tgCandidates(room.members, room.banned).filter((person) => person.id !== "you" && person.id !== line.who);
    const people = tgTurn(room, pool, 1);
    if (!people.length) return stop();
    post.filling = true;
    post.followLeft -= 1;
    const history = [{ who: post.author || "you", text: post.text }].concat(post.comments);
    tgVoice(post.id, people, history, (speaker, text, emoji) => {
      if (!tgAllowed(room, speaker.id)) return stop();
      if (crowd && crowd.quiet) emoji = "";
      tgStampReact(line, speaker.id, emoji);
      let comment = null;
      if (text) {
        comment = {
          id: uid("c"), who: speaker.id, text, at: nowStamp(), ts: gameMs(),
          reply: tgQuoteOf(line), reactions: {}
        };
        post.comments.push(comment);
        room.active = gameMs();
      }
      tgTouchReacts(line);
      if (comment) tgNoteComment(room, post, comment);
      stop();
    }, true, room);
  }

  let talkBusy = false;

  function tgCommentDebt(room, post) {
    if (!post || tgHeld(post) || post.filling) return 0;
    return Math.max(0, tgTalkCap(tgCrowd(room), post) - ((post.comments || []).length));
  }

  function tgFillComments(room, post) {
    if (!room || !post || tgHeld(post)) return;
    const debt = tgCommentDebt(room, post);
    if (debt <= 0) return;
    post.followLeft = Math.max(post.followLeft || 0, debt);
    if (talkBusy || post.filling) return;
    const best = (room.posts || []).reduce((pick, item) => {
      if (!tgCommentDebt(room, item)) return pick;
      if (!pick) return item;
      const left = (item.comments || []).length - (pick.comments || []).length;
      if (left) return left < 0 ? item : pick;
      return (Number(item.ts) || 0) > (Number(pick.ts) || 0) ? item : pick;
    }, null);
    if (!best || best.id !== post.id) return;
    const last = (post.comments || []).slice(-1)[0];
    const crowd = tgCrowd(room);
    if (!last || !last.text) {
      const pool = tgCandidates(room.members, room.banned).filter((person) => person.id !== "you");
      const people = crowd && crowd.speakers <= 0 ? [] : tgTurn(room, pool, 1);
      if (!people.length) return;
      talkBusy = true;
      post.filling = true;
      tgVoice(post.id, people, [{ who: post.author || "you", text: post.text }], (speaker, text, emoji) => {
        if (!tgAllowed(room, speaker.id)) {
          post.filling = false;
          talkBusy = false;
          return;
        }
        if (crowd && crowd.quiet) emoji = "";
        tgStampReact(post, speaker.id, emoji);
        if (text) {
          post.comments.push({
            id: uid("c"), who: speaker.id, text, at: nowStamp(), ts: gameMs(),
            reply: tgQuestion(post.text) ? tgQuoteOf(post) : null,
            reactions: {}
          });
          room.active = gameMs();
        }
        post.filling = false;
        talkBusy = false;
        tgTouchReacts(post);
        const made = text ? post.comments[post.comments.length - 1] : null;
        if (made) tgNoteComment(room, post, made);
      }, true, room);
      return;
    }
    talkBusy = true;
    tgFollowTalk(room, post, last, crowd);
  }

  function tgHearThread(room, post, line) {
    if (tgHeld(post)) return;
    const crowd = tgCrowd(room);
    const pool = tgCandidates(room.members, room.banned).filter((person) => person.id !== "you" && person.id !== line.who);
    let people = tgPickSpeakers(pool, line.text, false);
    if (crowd) people = crowd.quiet ? [] : tgTurn(room, pool, crowd.thread);
    if (!tgCanAnswer(post, crowd)) people = [];
    if (!people.length) return;
    tgArmTalk(post, crowd, people.length);
    const history = [{ who: post.author || "you", text: post.text }].concat(post.comments);
    tgVoice(post.id, people, history, (speaker, text, emoji) => {
      if (!tgAllowed(room, speaker.id)) return;
      if (crowd && crowd.quiet) emoji = "";
      tgStampReact(line, speaker.id, emoji);
      let comment = null;
      if (text) {
        comment = {
          id: uid("c"), who: speaker.id, text, at: nowStamp(), ts: gameMs(),
          reply: tgAnswerQuote(line) || tgQuoteOf(line), reactions: {}
        };
        post.comments.push(comment);
        room.active = gameMs();
      }
      tgTouchReacts(line);
      if (comment) tgNoteComment(room, post, comment);
      if (comment) tgFollowTalk(room, post, comment, crowd);
    }, true, room);
  }

  function tgCanAnswer(post, crowd) {
    return (post.comments || []).length < tgTalkCap(crowd, post);
  }

  function tgMessage(bag, chatId, line) {
    const mine = line.who === "you";
    const actor = tgActor(line.who) || tgYou();
    const node = el("div", `tg-msg${mine ? " you" : ""}`);
    const bubble = el("div", "tg-bubble");
    if (!mine) {
      const name = el("button", "tg-author", actor.name);
      name.type = "button";
      name.addEventListener("click", () => { bag.screen = { type: "profile", id: line.who }; Desk.paint("community"); });
      bubble.appendChild(name);
    }
    if (line.forward) bubble.appendChild(el("div", "tg-origin", `Переслано от ${line.forward.name}${line.forward.text ? `: ${line.forward.text}` : ""}`));
    if (line.reply) bubble.appendChild(el("div", "tg-origin", `${line.reply.name}: ${line.reply.text}`));
    if (line.file && isPicture(line.file)) {
      const photo = shotPhoto(line.file, "shot-photo");
      if (photo) bubble.appendChild(photo);
    }
    if (line.text) bubble.appendChild(tgRichText(line.text));
    if (line.file && !isPicture(line.file)) bubble.appendChild(tgFileChip(line.file));
    bubble.append(tgReactRow(line), el("small", "", line.at || ""));
    bubble.addEventListener("contextmenu", (event) => tgContext(event, line, [
      ["Ответить", () => {
        bag.reply = { chatId, id: line.id, name: actor.name, text: tgPreview(line) };
        bag.focusComposer = chatId;
        Desk.paint("community");
      }],
      ["Переслать", () => {
        bag.screen = { type: "forward", name: actor.name, text: line.text || "", file: line.file || null };
        Desk.paint("community");
      }]
    ].concat(mine ? [["Удалить", () => {
      bag.chats[chatId] = (bag.chats[chatId] || []).filter((item) => item.id !== line.id);
      tgRepaint();
    }]] : [])));
    node.appendChild(bubble);
    return node;
  }

  function tgRoom(bag, room) {
    const wrap = el("div", "tg-chat");
    const admin = room.admins.includes("you") || room.owner === "you";
    const people = [];
    const countPerson = (id) => { if (id && !people.includes(id)) people.push(id); };
    countPerson(room.owner);
    (room.members || []).forEach(countPerson);
    const audience = tgCount(people.length, "участник", "участника", "участников");
    const built = tgHead(room.title, `${room.kind === "private" ? "Приватный" : "Публичный"} · ${audience}`, room.cover, [
      tgTextButton(room.owner === "you" ? "Настройки" : "О канале", () => {
        bag.screen = { type: "settings" };
        Desk.paint("community");
      })
    ]);
    built.who.addEventListener("click", () => { bag.screen = { type: "settings" }; Desk.paint("community"); });
    wrap.appendChild(built.head);
    const log = el("div", "tg-log tg-feed");
    if (bag.feedFollow !== false) log.dataset.stick = "1";
    log.addEventListener("scroll", () => {
      if (!log.clientHeight) return;
      bag.scrollAt = Date.now();
      bag.feedScroll = log.scrollTop;
      const gap = log.scrollHeight - log.scrollTop - log.clientHeight;
      bag.feedFollow = gap < 80;
    });
    if (room.about) {
      const about = el("div", "tg-channel-about");
      about.append(el("b", "", "О канале"), el("p", "", room.about));
      log.appendChild(about);
    }
    if (window.NORD_PLAY && window.Stage1 && typeof Stage1.scoreChannelPost === "function") {
      (room.posts || []).forEach((post) => {
        if (post.scored || post.reachQueued || typeof post.views === "number") return;
        post.reachQueued = true;
        const snapshot = { title: room.title, roomId: room.id, postId: post.id, text: post.text || "" };
        window.setTimeout(() => {
          post.reachQueued = false;
          if (window.Stage1 && typeof Stage1.scoreChannelPost === "function") Stage1.scoreChannelPost(snapshot);
        }, 0);
      });
    }
    const posts = room.posts.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    if (!posts.length) log.appendChild(el("p", "tg-empty", "Постов пока нет."));
    posts.forEach((post) => log.appendChild(tgPostCard(bag, room, post)));
    wrap.appendChild(log);
    if (admin && bag.pollEdit === room.id) wrap.appendChild(tgPollForm(bag, room));
    else if (admin) wrap.appendChild(tgComposer(bag, room.id, "Новый пост", tgMentionList(room.members), (payload) => tgPublish(room, payload), () => {
      bag.pollEdit = room.id;
      bag.pollDraft = { question: "", about: "", multiple: false, options: ["", ""] };
      Desk.paint("community");
    }));
    return wrap;
  }

  function pollHash(text) {
    let hash = 0;
    const source = String(text || "");
    for (let i = 0; i < source.length; i += 1) hash = (hash * 33 + source.charCodeAt(i)) >>> 0;
    return hash;
  }

  function pollBody(post) {
    const poll = post && post.poll;
    if (!poll) return post && post.text || "";
    const lines = [poll.question || post.text || ""];
    if (poll.about) lines.push(poll.about);
    lines.push(`Варианты: ${poll.options.map((item) => item.text).join("; ")}`);
    return lines.filter(Boolean).join("\n");
  }

  function pollRoster(room) {
    const ids = [];
    const push = (id) => {
      if (!id || id === "you" || ids.includes(id) || !tgAllowed(room, id) || !tgActor(id)) return;
      ids.push(id);
    };
    push(room.owner);
    (room.members || []).forEach(push);
    return ids;
  }

  function pollPick(weights, hash) {
    let roll = (hash % 10000) / 10000;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return i;
    }
    return Math.max(0, weights.length - 1);
  }

  function planPoll(roomId, postId, bucketId, share) {
    const bag = state.tg;
    const room = bag && (bag.communities || []).find((item) => item.id === roomId);
    const post = room && (room.posts || []).find((item) => item.id === postId);
    const poll = post && post.poll;
    if (!poll || poll.planned) return;
    poll.planned = true;
    const options = poll.options || [];
    const count = options.length;
    if (!count) return;
    const people = pollRoster(room).sort((a, b) => pollHash(a + post.id) - pollHash(b + post.id));
    const percent = Math.min(100, Math.max(0, Number(share) || 0));
    const voters = people.slice(0, Math.round(people.length * percent / 100));
    const lead = pollHash(`${post.id}:${poll.question}`) % count;
    let second = (lead + 1) % count;
    if (count > 2) second = (lead + 1 + pollHash(post.id) % (count - 1)) % count;
    if (second === lead) second = (lead + 1) % count;
    const weights = Array(count).fill(0);
    if (bucketId === "good") {
      weights[lead] = count === 1 ? 1 : 0.7;
      if (count > 1) weights[second] = 0.2;
      const rest = count > 2 ? 0.1 / (count - 2) : 0;
      weights.forEach((value, index) => { if (!value) weights[index] = rest; });
    } else if (bucketId === "bad" || bucketId === "repeat") {
      weights.fill(1 / count);
    } else {
      weights.fill(count ? 0.7 / count : 0);
      weights[lead] += 0.3;
    }
    const now = gameMs();
    poll.queue = voters.map((who, index) => {
      const primary = pollPick(weights, pollHash(who + post.id));
      const chosen = [options[primary].id];
      if (poll.multiple && count > 1 && pollHash(`${who}x${post.id}`) % 3 !== 0) {
        const rest = weights.map((value, index) => index === primary ? 0 : value);
        const sum = rest.reduce((total, value) => total + value, 0);
        const extra = pollPick(rest.map((value) => sum ? value / sum : 0), pollHash(`${who}y${post.id}`));
        if (options[extra] && extra !== primary) chosen.push(options[extra].id);
      }
      return { who, optionIds: chosen, left: 3 + index * 2.4 + (pollHash(who) % 5) * 0.35 };
    });
    persist();
  }

  function tickPolls(seconds) {
    const bag = state.tg;
    if (!bag || !Array.isArray(bag.communities)) return;
    const step = Math.max(0, Math.round(Number(seconds) || 1));
    const now = gameMs();
    bag.communities.forEach((room) => {
      const gain = paceSeconds(step, roomHours(room));
      (room.posts || []).forEach((post) => {
        const poll = post.poll;
        if (!poll || !Array.isArray(poll.queue) || !poll.queue.length) return;
        let moved = false;
        poll.queue = poll.queue.filter((item) => {
          if (!item) return false;
          if (item.left == null) item.left = Math.max(0, ((item.at || now) - now) / 1000);
          item.left -= gain;
          if (item.left > 0) return true;
          if (!tgAllowed(room, item.who)) return false;
          (item.optionIds || []).forEach((id) => {
            const option = (poll.options || []).find((entry) => entry.id === id);
            if (!option) return;
            option.votes = option.votes || [];
            if (option.votes.includes(item.who)) return;
            option.votes.push(item.who);
            moved = true;
          });
          return false;
        });
        if (moved) {
          persist();
          tgTouchPoll(post);
        }
      });
    });
  }

  function pollReady(draft) {
    const options = (draft && draft.options || []).map((item) => String(item || "").trim()).filter(Boolean);
    return !!String(draft && draft.question || "").trim() && options.length >= 2;
  }

  function tgPollForm(bag, room) {
    const draft = bag.pollDraft || { question: "", about: "", multiple: false, options: ["", ""] };
    bag.pollDraft = draft;
    const form = el("form", "tg-poll-form");
    const question = document.createElement("textarea");
    question.rows = 2;
    question.placeholder = "Текст вопроса";
    question.value = draft.question || "";
    const about = document.createElement("textarea");
    about.rows = 2;
    about.placeholder = "Описание, если нужно";
    about.value = draft.about || "";
    const options = el("div", "tg-poll-options");
    draft.options.forEach((value, index) => {
      const row = el("div", "tg-poll-option");
      const input = document.createElement("input");
      input.placeholder = `Вариант ${index + 1}`;
      input.value = value || "";
      input.addEventListener("input", () => { draft.options[index] = input.value; sync(); });
      row.appendChild(input);
      if (draft.options.length > 2) {
        const remove = el("button", "", "×");
        remove.type = "button";
        remove.setAttribute("aria-label", "Убрать вариант");
        remove.addEventListener("click", () => {
          draft.options.splice(index, 1);
          Desk.paint("community");
        });
        row.appendChild(remove);
      }
      options.appendChild(row);
    });
    const add = el("button", "tg-poll-add", "Добавить вариант");
    add.type = "button";
    add.hidden = draft.options.length >= 10;
    add.addEventListener("click", () => {
      if (draft.options.length >= 10) return;
      draft.options.push("");
      Desk.paint("community");
    });
    const multi = el("label", "tg-poll-multi");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!draft.multiple;
    box.addEventListener("change", () => { draft.multiple = box.checked; });
    multi.append(box, document.createTextNode("Несколько ответов"));
    const hint = el("p", "", "Если включено, каждый участник может выбрать больше одного варианта.");
    const actions = el("div", "tg-poll-actions");
    const cancel = el("button", "ghost", "Отмена");
    cancel.type = "button";
    cancel.addEventListener("click", () => { bag.pollEdit = ""; Desk.paint("community"); });
    const publish = el("button", "primary", "Опубликовать");
    publish.type = "submit";
    const sync = () => { publish.disabled = !pollReady(draft); };
    question.addEventListener("input", () => { draft.question = question.value; sync(); });
    about.addEventListener("input", () => { draft.about = about.value; sync(); });
    sync();
    actions.append(cancel, publish);
    form.append(question, about, options, add, multi, hint, actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const labels = draft.options.map((item) => String(item || "").trim()).filter(Boolean).slice(0, 10);
      const title = String(draft.question || "").trim();
      if (!title || labels.length < 2) return;
      bag.pollEdit = "";
      bag.pollDraft = null;
      tgPublish(room, { poll: { question: title, about: draft.about, multiple: !!draft.multiple, options: labels } });
    });
    return form;
  }

  function tgPublish(room, payload) {
    const poll = payload.poll || null;
    const text = poll ? String(poll.question || "").trim() : String(payload.text || "").trim();
    if (!text && !payload.file) return;
    const bag = tgBag();
    const now = gameMs();
    const post = {
      id: uid("p"),
      author: "you",
      text,
      at: nowStamp(),
      ts: now,
      file: payload.file || null,
      reactions: {},
      comments: []
    };
    if (poll) {
      post.poll = {
        question: text,
        about: String(poll.about || "").trim(),
        multiple: !!poll.multiple,
        options: (poll.options || []).map((label) => ({ id: uid("o"), text: String(label || "").trim(), votes: [] })).filter((item) => item.text),
        queue: [],
        planned: false
      };
    }
    room.posts.push(post);
    room.active = now;
    bag.feedFollow = true;
    bag.drafts[room.id] = "";
    bag.attach = null;
    bag.seen[room.id] = room.posts.length;
    tgRepaint();
    tgReport("post", { title: room.title, roomId: room.id, postId: post.id, text: pollBody(post), files: post.file && post.file.id ? [post.file.id] : [] });
    if (post.poll && !(window.NORD_PLAY && window.Stage1 && typeof Stage1.scoreChannelPost === "function")) planPoll(room.id, post.id, "", 40);
    if (!(window.NORD_PLAY && window.Stage1 && typeof Stage1.handleCommunity === "function" && Stage1.handleCommunity(room.id, post, post.id))) tgHearPost(room, post);
  }

  function tgDiscussBar(bag, room, post) {
    const open = () => {
      bag.threadFollow = true;
      bag.screen = { type: "post", id: post.id };
      Desk.paint("community");
    };
    const button = el("button", "tg-discuss");
    button.type = "button";
    button.dataset.discuss = post.id;
    const faces = el("span", "tg-faces");
    tgFillFaces(faces, room, post);
    const label = post.comments.length
      ? tgCount(post.comments.length, "комментарий", "комментария", "комментариев")
      : "Обсуждение";
    button.append(faces, el("span", "tg-discuss-label", label), el("span", "tg-chev", "›"));
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      open();
    });
    return button;
  }

  function tgCrowdReacts(post) {
    const views = Math.max(0, Math.round(Number(post && post.views) || 0));
    if (!post || post.reactForViews === views) return;
    const total = Math.round(views * 0.8);
    const weights = [["👍", 0.45], ["❤️", 0.25], ["🔥", 0.2], ["😂", 0.1]];
    const crowd = {};
    let used = 0;
    weights.forEach(([emoji, share], index) => {
      const count = index === weights.length - 1 ? Math.max(0, total - used) : Math.min(Math.max(0, total - used), Math.round(total * share));
      used += count;
      if (count > 0) crowd[emoji] = count;
    });
    post.reactCrowd = crowd;
    post.reactForViews = views;
    persist();
  }

  function tgFloorViews(post) {
    const ids = new Set();
    (post.comments || []).forEach((item) => { if (item && item.who) ids.add(item.who); });
    if (!ids.size) return;
    if (typeof post.views === "number" && post.views >= ids.size) return;
    post.views = ids.size;
    if (typeof post.shares !== "number") post.shares = 0;
    persist();
  }

  function tgPostCard(bag, room, post, inThread) {
    tgFloorViews(post);
    tgCrowdReacts(post);
    if (!inThread) tgFillComments(room, post);
    const actor = tgActor(post.author) || tgYou();
    const card = el("article", "tg-post");
    if (post.file && isPicture(post.file)) {
      const photo = shotPhoto(post.file, "shot-photo");
      if (photo) card.appendChild(photo);
    }
    if (post.text) card.appendChild(tgRichText(post.text));
    if (post.poll) card.appendChild(tgPollBlock(bag, room, post));
    if (post.file && !isPicture(post.file)) card.appendChild(tgFileChip(post.file));
    const foot = el("div", "tg-post-foot");
    const reach = typeof post.views === "number"
      ? el("span", "tg-post-reach", tgReachText(post))
      : null;
    if (reach) reach.dataset.reach = post.id;
    foot.append(tgReactRow(post), reach || "", el("span", "tg-post-time", post.at || ""));
    card.appendChild(foot);
    if (!inThread) card.appendChild(tgDiscussBar(bag, room, post));
    card.addEventListener("contextmenu", (event) => tgContext(event, post, [
      ["Переслать", () => {
        bag.screen = { type: "forward", name: actor.name, text: post.text || "", file: post.file || null };
        Desk.paint("community");
      }]
    ].concat(room.admins.includes("you") || post.author === "you" ? [["Удалить", () => {
      room.posts = room.posts.filter((item) => item.id !== post.id);
      if (bag.screen && bag.screen.id === post.id) bag.screen = null;
      tgRepaint();
    }]] : [])));
    return card;
  }

  function tgPost(bag, room) {
    const post = room.posts.find((item) => item.id === bag.screen.id);
    const wrap = el("div", "tg-chat");
    const head = el("div", "tg-head");
    const back = el("button", "tg-back", "‹");
    back.type = "button";
    back.addEventListener("click", () => { bag.screen = null; bag.reply = null; Desk.paint("community"); });
    const who = el("div", "tg-who");
    who.append(
      el("b", "", "Обсуждение"),
      el("p", "tg-thread-count", post ? tgCount(post.comments.length, "комментарий", "комментария", "комментариев") : room.title)
    );
    head.append(back, tgFace(room.title, room.cover), who);
    wrap.appendChild(head);
    const log = el("div", "tg-log tg-thread");
    if (bag.threadFollow !== false) log.dataset.stick = "1";
    log.addEventListener("scroll", () => {
      if (!log.clientHeight) return;
      bag.scrollAt = Date.now();
      bag.threadScroll = log.scrollTop;
      const gap = log.scrollHeight - log.scrollTop - log.clientHeight;
      bag.threadFollow = gap < 80;
    });
    if (!post) {
      log.appendChild(el("p", "tg-empty", "Пост удалён."));
      wrap.appendChild(log);
      return wrap;
    }
    log.appendChild(tgPostCard(bag, room, post, true));
    log.appendChild(el("p", "tg-start", "Начало обсуждения"));
    if (!post.comments.length) log.appendChild(el("p", "tg-empty", "Комментариев пока нет."));
    post.comments.forEach((comment) => log.appendChild(tgComment(bag, room, post, comment)));
    const mayTalk = room.owner === "you" || (room.members || []).includes("you");
    wrap.append(log, mayTalk ? tgComposer(bag, post.id, "Комментарий", tgMentionList(room.members), (payload) => {
      const text = String(payload.text || "").trim();
      if (!text && !payload.file) return;
      post.comments.push({
        id: uid("c"),
        who: "you",
        text,
        at: nowStamp(),
        ts: gameMs(),
        file: payload.file || null,
        reply: payload.reply || null,
        reactions: {}
      });
      room.active = gameMs();
      bag.drafts[post.id] = "";
      bag.reply = null;
      bag.attach = null;
      bag.threadFollow = true;
      const comment = post.comments[post.comments.length - 1];
      const composer = document.querySelector(".tg-composer");
      if (composer) composer.querySelectorAll(".tg-quote").forEach((node) => node.remove());
      const field = document.querySelector(".tg-composer textarea");
      if (field) field.value = "";
      tgNoteComment(room, post, comment);
      tgReport("comment", {
        title: room.title,
        roomId: room.id,
        postId: post.id,
        text: comment.text,
        reply: comment.reply || null,
        others: post.comments.some((item) => item.who !== "you" && item.id !== comment.id),
        files: comment.file && comment.file.id ? [comment.file.id] : []
      });
      if (!(window.NORD_PLAY && window.Stage1 && typeof Stage1.handleCommunity === "function" && Stage1.handleCommunity(room.id, comment, post.id))) tgHearThread(room, post, comment);
    }) : "");
    return wrap;
  }

  function tgComment(bag, room, post, comment) {
    const actor = tgActor(comment.who) || tgYou();
    const node = el("div", "tg-msg tg-comment");
    node.appendChild(tgFace(actor.name, actor.avatar));
    const bubble = el("div", "tg-bubble");
    const name = el("button", "tg-author", actor.name);
    name.type = "button";
    name.addEventListener("click", () => { bag.screen = { type: "profile", id: comment.who }; Desk.paint("community"); });
    bubble.appendChild(name);
    if (comment.reply) bubble.appendChild(el("div", "tg-origin", `${comment.reply.name}: ${comment.reply.text}`));
    if (comment.file && isPicture(comment.file)) {
      const photo = shotPhoto(comment.file, "shot-photo");
      if (photo) bubble.appendChild(photo);
    }
    if (comment.text) bubble.appendChild(tgRichText(comment.text));
    if (comment.file && !isPicture(comment.file)) bubble.appendChild(tgFileChip(comment.file));
    bubble.append(tgReactRow(comment), el("small", "", comment.at || ""));
    bubble.addEventListener("contextmenu", (event) => tgContext(event, comment, [
      ["Ответить", () => {
        bag.reply = { chatId: post.id, id: comment.id, name: actor.name, text: comment.text || "" };
        bag.focusComposer = post.id;
        Desk.paint("community");
      }]
    ].concat(comment.who === "you" || room.admins.includes("you") ? [["Удалить", () => {
      post.comments = post.comments.filter((item) => item.id !== comment.id);
      tgRepaint();
    }]] : [])));
    node.appendChild(bubble);
    return node;
  }

  function tgFillFaces(faces, room, post) {
    const commented = new Set((post.comments || []).map((item) => item.who));
    const order = [];
    const push = (id) => { if (id && !order.includes(id)) order.push(id); };
    push(room.owner);
    (room.members || []).forEach((id) => { if (!(room.grown || []).includes(id)) push(id); });
    (room.grown || []).forEach(push);
    const shown = order.filter((id) => commented.has(id)).slice(0, 3);
    const key = shown.join(",");
    if (faces.dataset.ids === key) return;
    faces.dataset.ids = key;
    faces.replaceChildren();
    shown.forEach((id) => {
      const actor = id === "you" ? tgYou() : tgPerson(id);
      if (actor) faces.appendChild(tgFace(actor.name, actor.avatar));
    });
  }

  function tgDiscussSync(room, post) {
    const button = document.querySelector(`.tg-discuss[data-discuss="${post.id}"]`);
    if (!button) return;
    const label = button.querySelector(".tg-discuss-label");
    if (label) {
      label.textContent = post.comments.length
        ? tgCount(post.comments.length, "комментарий", "комментария", "комментариев")
        : "Обсуждение";
    }
    const faces = button.querySelector(".tg-faces");
    if (faces) tgFillFaces(faces, room, post);
  }

  function tgKeepScroll(log, change) {
    if (!log) {
      change();
      return;
    }
    const top = log.scrollTop;
    const gap = log.scrollHeight - top - log.clientHeight;
    const bag = state.tg;
    const follow = log.classList.contains("tg-thread") ? !bag || bag.threadFollow !== false : !bag || bag.feedFollow !== false;
    change();
    const next = follow && gap < 48 ? log.scrollHeight : top;
    if (log.scrollTop !== next) log.scrollTop = next;
  }

  function tgNoteComment(room, post, comment) {
    tgDiscussSync(room, post);
    const bag = state.tg;
    if (!bag || !bag.screen || bag.screen.type !== "post" || bag.screen.id !== post.id) return;
    const log = document.querySelector(".tg-log.tg-thread");
    if (!log) return;
    const count = document.querySelector(".tg-thread-count");
    if (count) count.textContent = tgCount(post.comments.length, "комментарий", "комментария", "комментариев");
    tgKeepScroll(log, () => {
      const empty = log.querySelector(".tg-empty");
      if (empty) empty.remove();
      log.appendChild(tgComment(bag, room, post, comment));
    });
  }

  function tgPersonRow(person, role, items) {
    const row = el("div", "tg-person");
    const text = el("div", "tg-person-text");
    text.append(el("b", "", person.name));
    if (role) text.appendChild(el("small", "", role));
    row.append(tgFace(person.name, person.avatar), text);
    if (items && items.length) row.appendChild(tgMore(items));
    return row;
  }

  function tgMemberLine(bag, person, role, items) {
    const row = tgPersonRow(person, role, items);
    if (!person || person.id === "you") return row;
    row.classList.add("tg-person-link");
    row.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      bag.screen = { type: "profile", id: person.id };
      Desk.paint("community");
    });
    return row;
  }

  function tgTurn(room, pool, count) {
    const need = Math.min(Math.max(0, count || 0), pool.length);
    if (!need) return [];
    const start = room && Number.isFinite(Number(room.hearFrom)) ? Number(room.hearFrom) % pool.length : 0;
    if (room) room.hearFrom = (start + need) % pool.length;
    const picked = [];
    for (let i = 0; i < need; i += 1) picked.push(pool[(start + i) % pool.length]);
    return picked;
  }

  const SUB_WOMEN = ["Анна", "Мария", "Елена", "Ольга", "Ирина", "Дарья", "Полина", "Софья", "Алина", "Ксения"];
  const SUB_MEN = ["Иван", "Алексей", "Дмитрий", "Сергей", "Андрей", "Никита", "Павел", "Артём", "Михаил", "Кирилл"];
  const SUB_SURNAMES = ["Соколов", "Морозов", "Волков", "Лебедев", "Новиков", "Кузнецов", "Попов", "Орлов", "Смирнов", "Петров", "Васильев", "Фёдоров"];
  const SUB_WOMAN_FACES = ["assets/people/woman_1.png", "assets/people/woman_2.png", "assets/people/woman_3.png", "assets/people/woman_5.png", "assets/people/woman_6.png"];
  const SUB_MAN_FACES = ["assets/people/man_1.png", "assets/people/man_2.png", "assets/people/man_3.png", "assets/people/man_4.png", "assets/people/man_5.png"];

  function tgUniqueHandle(base, first) {
    const stem = (tgTranslit(base) || "user").slice(0, 16);
    const taken = new Set(tgRoster().map((person) => person.handle));
    let handle = stem;
    const letter = (tgTranslit(first) || "a").slice(0, 1);
    if (taken.has(handle)) handle = `${stem}${letter}`;
    let index = 2;
    while (taken.has(handle)) {
      handle = `${stem}${index}`;
      index += 1;
    }
    return handle;
  }

  function tgNewSubscriber(room) {
    const used = new Set(tgRoster().map((person) => person.name));
    let first = SUB_WOMEN[0];
    let last = "Соколова";
    let female = true;
    for (let n = 0; n < 80; n += 1) {
      female = Math.random() < 0.5;
      first = (female ? SUB_WOMEN : SUB_MEN)[Math.floor(Math.random() * 10)];
      const base = SUB_SURNAMES[Math.floor(Math.random() * SUB_SURNAMES.length)];
      last = female ? `${base}а` : base;
      if (!used.has(`${first} ${last}`)) break;
    }
    const name = `${first} ${last}`;
    const faces = female ? SUB_WOMAN_FACES : SUB_MAN_FACES;
    const title = String(room.title || "канал").trim() || "канал";
    const about = String(room.about || "").trim();
    return {
      id: uid("sub"),
      name,
      handle: tgUniqueHandle(last, first),
      status: "подписался недавно",
      bio: `В канале «${title}».`,
      prompt: `Тебя зовут ${name}. Ты подписался на канал «${title}».${about ? ` О канале: ${about}.` : ""} Пишешь коротко, как обычный подписчик, по теме канала. Не просишь адрес, телефон, школу и документы.`,
      avatar: faces[Math.floor(Math.random() * faces.length)],
      contact: false,
      grown: true
    };
  }

  function arriveSubscribers(room, count) {
    const bag = tgBag();
    const need = Math.max(0, Math.round(Number(count) || 0));
    if (!room || !need) return;
    room.members = room.members || [];
    room.banned = room.banned || [];
    room.grown = Array.isArray(room.grown) ? room.grown : [];
    bag.roster = Array.isArray(bag.roster) ? bag.roster : [];
    for (let i = 0; i < need; i += 1) {
      const person = tgNewSubscriber(room);
      bag.roster.push(person);
      bag.chats[person.id] = bag.chats[person.id] || [];
      if (!room.banned.includes(person.id) && !room.members.includes(person.id)) room.members.push(person.id);
      room.grown.push(person.id);
    }
    persist();
  }

  function leaveSubscribers(room, count) {
    const need = Math.max(0, Math.round(Number(count) || 0));
    if (!room || !need) return;
    room.grown = (Array.isArray(room.grown) ? room.grown : []).filter((id) => (room.members || []).includes(id));
    for (let i = 0; i < need && room.grown.length; i += 1) {
      const id = room.grown.pop();
      room.members = (room.members || []).filter((item) => item !== id);
      room.admins = (room.admins || []).filter((item) => item !== id);
    }
    persist();
  }

  function tgSettings(bag, room) {
    const owner = room.owner === "you";
    const shell = el("div", "tg-settings");
    const head = el("div", "tg-head");
    const back = el("button", "tg-back", "‹");
    back.type = "button";
    back.setAttribute("aria-label", "К каналу");
    back.addEventListener("click", () => { bag.screen = null; tgRepaint(); });
    const who = el("div", "tg-who");
    who.appendChild(el("b", "", owner ? "Настройки" : room.title));
    head.append(back, who);
    shell.appendChild(head);
    const body = el("div", "tg-people");
    if (owner) {
      const fields = el("div", "tg-settings-fields");
      const title = document.createElement("input");
      title.value = room.title;
      title.placeholder = "Название";
      title.addEventListener("input", () => { room.title = title.value; });
      title.addEventListener("change", () => { if (room.player) tgReport("create", { title: room.title, roomId: room.id, kind: room.kind, about: room.about, edited: true }); });
      const about = document.createElement("textarea");
      about.rows = 3;
      about.placeholder = "Описание";
      about.value = room.about || "";
      about.addEventListener("input", () => { room.about = about.value; });
      about.addEventListener("change", () => { if (room.player) tgReport("create", { title: room.title, roomId: room.id, kind: room.kind, about: room.about, edited: true }); });
      fields.append(title, about, tgCovers(room));
      body.appendChild(fields);
    } else if (room.about) body.appendChild(el("p", "tg-about", room.about));
    body.appendChild(el("h3", "tg-settings-label", "Участники"));
    if (owner) {
      const addPeople = el("button", "btn ghost tg-add-member", "Добавить");
      addPeople.type = "button";
      addPeople.addEventListener("click", () => { bag.screen = { type: "invite" }; Desk.paint("community"); });
      body.appendChild(addPeople);
    }
    room.members.forEach((id) => {
      const person = id === "you" ? tgYou() : tgPerson(id);
      if (!person) return;
      if (id === "you" || !owner) {
        body.appendChild(tgMemberLine(bag, person, id === "you" && owner ? "владелец" : ""));
        return;
      }
      const admin = room.admins.includes(id);
      body.appendChild(tgMemberLine(bag, person, admin ? "админ" : "", [
        [admin ? "Снять админа" : "Сделать админом", () => {
          room.admins = admin ? room.admins.filter((item) => item !== id) : room.admins.concat(id);
          tgReport(admin ? "unadmin" : "admin", { title: room.title, roomId: room.id, person: id });
          tgRepaint();
        }],
        ["Убрать", () => {
          room.members = room.members.filter((item) => item !== id);
          room.admins = room.admins.filter((item) => item !== id);
          tgReport("remove", { title: room.title, roomId: room.id, person: id });
          tgRepaint();
        }],
        ["В чёрный список", () => {
          room.members = room.members.filter((item) => item !== id);
          room.admins = room.admins.filter((item) => item !== id);
          if (!room.banned.includes(id)) room.banned.push(id);
          tgReport("ban", { title: room.title, roomId: room.id, person: id });
          tgRepaint();
        }]
      ]));
    });
    if (owner) {
      body.appendChild(el("h3", "tg-settings-label", "Чёрный список"));
      if (!room.banned.length) body.appendChild(el("p", "tg-empty", "Пусто."));
      room.banned.forEach((id) => {
        const person = tgPerson(id);
        if (!person) return;
        body.appendChild(tgPersonRow(person, "", [[
          "Вернуть",
          () => {
            room.banned = room.banned.filter((item) => item !== id);
            if (!room.members.includes(id)) room.members.push(id);
            tgReport("restore", { title: room.title, roomId: room.id, person: id });
            tgRepaint();
          }
        ]]));
      });
    }
    shell.appendChild(body);
    return shell;
  }

  function tgInvite(bag, room) {
    const shell = el("div", "tg-settings");
    const head = el("div", "tg-head");
    const back = el("button", "tg-back", "‹");
    back.type = "button";
    back.setAttribute("aria-label", "К настройкам");
    back.addEventListener("click", () => { bag.screen = { type: "settings" }; Desk.paint("community"); });
    const who = el("div", "tg-who");
    who.appendChild(el("b", "", "Добавить"));
    head.append(back, who);
    shell.appendChild(head);
    const body = el("div", "tg-people");
    body.appendChild(el("p", "tg-invite-note", "Галочка — человек уже в канале. Снять галочку — убрать."));
    const banned = room.banned || [];
    tgBook(bag).forEach((person) => {
      if (banned.includes(person.id)) return;
      const label = el("label", "tg-pick");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = (room.members || []).includes(person.id);
      box.addEventListener("change", () => {
        if (box.checked) {
          if (!room.members.includes(person.id)) room.members.push(person.id);
          room.banned = (room.banned || []).filter((item) => item !== person.id);
          tgReport("add", { title: room.title, roomId: room.id, person: person.id });
        } else {
          room.members = room.members.filter((item) => item !== person.id);
          room.admins = (room.admins || []).filter((item) => item !== person.id);
          tgReport("remove", { title: room.title, roomId: room.id, person: person.id });
        }
        tgRepaint();
      });
      const text = el("span", "");
      text.append(el("b", "", person.name || "Без имени"), el("small", "", person.handle ? `@${person.handle}` : ""));
      label.append(box, tgFace(person.name, person.avatar), text);
      body.appendChild(label);
    });
    if (body.querySelectorAll(".tg-pick").length === 0) body.appendChild(el("p", "tg-empty", "В контактах пока никого нет."));
    shell.appendChild(body);
    return shell;
  }

  function tgProfile(bag, id) {
    if (bag.screen && bag.screen.type === "group") return tgGroupAdmin(bag);
    const actor = tgActor(id) || tgYou();
    const mine = id === "you";
    const form = el("form", "tg-form");
    form.append(tgFace(actor.name, actor.avatar), el("h2", "", actor.name), el("p", "tg-handle", `@${actor.handle}`));
    if (!mine) form.append(el("p", "", actor.status), el("p", "", actor.bio || ""));
    if (mine) {
      const name = document.createElement("input");
      name.placeholder = "Имя";
      name.value = bag.profile.name || "";
      name.addEventListener("input", () => { bag.profile.touchedName = true; bag.profile.name = name.value; });
      const user = document.createElement("input");
      user.placeholder = "Имя пользователя";
      user.value = bag.profile.username || tgLogin();
      user.addEventListener("input", () => {
        bag.profile.touchedUser = true;
        bag.profile.username = user.value.replace(/[^0-9a-z_]/gi, "").toLowerCase() || tgLogin();
      });
      const bio = document.createElement("textarea");
      bio.placeholder = "О себе";
      bio.rows = 3;
      bio.value = bag.profile.bio || "";
      bio.addEventListener("input", () => { bag.profile.bio = bio.value; });
      form.append(name, user, bio);
    } else {
      const person = tgPerson(id);
      const known = person ? person.contact !== false : bag.contacts.includes(id);
      const blocked = bag.blocked.includes(id);
      form.append(
        tgTextButton("Написать", () => tgOpen(id)),
        tgTextButton(known ? "Убрать из контактов" : "Добавить в контакты", () => {
          if (person) person.contact = !known;
          bag.contacts = person && person.contact === false
            ? (bag.contacts || []).filter((item) => item !== id)
            : (bag.contacts || []).concat(id).filter((item, index, list) => list.indexOf(item) === index);
          Desk.paint("community");
        }),
        tgTextButton(blocked ? "Разблокировать" : "Заблокировать", () => {
          bag.blocked = blocked ? bag.blocked.filter((item) => item !== id) : bag.blocked.concat(id);
          Desk.toast({ title: blocked ? "Блокировка снята" : "Человек заблокирован", text: actor.name, app: "messenger" });
          Desk.paint("community");
        }),
        tgTextButton("Пожаловаться", () => {
          bag.reports = bag.reports || [];
          bag.reports.push({ id, at: Date.now() });
          Desk.toast({ title: "Жалоба отправлена", text: actor.name, app: "messenger" });
        })
      );
    }
    const done = el("button", "btn", "Закрыть");
    done.type = "button";
    done.addEventListener("click", () => { bag.screen = null; tgRepaint(); });
    form.appendChild(done);
    form.addEventListener("submit", (event) => event.preventDefault());
    return form;
  }

  function tgGroupAdmin(bag) {
    const group = bag.groups.find((item) => item.id === bag.screen.id);
    const form = el("form", "tg-form");
    if (!group) {
      form.appendChild(el("p", "", "Группа не найдена."));
      return form;
    }
    form.append(el("h2", "", group.title), el("p", "", group.about || "Участники группы."));
    group.members.forEach((id) => {
      const actor = tgActor(id);
      if (!actor) return;
      const row = el("div", "tg-member");
      row.appendChild(el("span", "", id === "you" ? `${actor.name} · владелец` : actor.name));
      if (id !== "you" && group.owner === "you") {
        row.appendChild(tgTextButton("Убрать", () => {
          group.members = group.members.filter((item) => item !== id);
          tgRepaint();
        }));
      }
      form.appendChild(row);
    });
    if (group.owner === "you") {
      form.appendChild(el("h2", "", "Добавить"));
      tgBook(bag).filter((person) => !group.members.includes(person.id)).forEach((person) => {
        form.appendChild(tgTextButton(person.name, () => {
          group.members.push(person.id);
          tgRepaint();
        }));
      });
    }
    const back = el("button", "btn", "К чату");
    back.type = "button";
    back.addEventListener("click", () => { bag.screen = null; Desk.paint("community"); });
    form.appendChild(back);
    return form;
  }

  function tgForward(bag) {
    const form = el("form", "tg-form");
    form.append(el("h2", "", "Переслать"), el("p", "", bag.screen.text || "Вложение"));
    tgEntries(Object.assign({}, bag, { filter: "all", query: "" })).forEach((item) => {
      form.appendChild(tgTextButton(item.title, () => {
        const payload = { text: "", file: bag.screen.file, forward: { name: bag.screen.name, text: bag.screen.text } };
        if (item.kind === "channel") {
          const room = bag.communities.find((room) => room.id === item.id);
          const note = `Переслано от ${bag.screen.name}${bag.screen.text ? `: ${bag.screen.text}` : ""}`;
          if (room) tgPublish(room, { text: note, file: bag.screen.file });
        } else tgSend(item.id, payload);
        bag.open = item.id;
        bag.screen = null;
        tgRepaint();
      }));
    });
    form.appendChild(tgTextButton("Отмена", () => { bag.screen = null; Desk.paint("community"); }));
    return form;
  }

  function tgMentionPeople(bag, ids) {
    const list = [];
    (ids || []).forEach((id) => {
      const actor = tgActor(id);
      if (actor && actor.id !== "you" && !list.some((item) => item.id === actor.id)) list.push(actor);
    });
    tgContacts(bag).forEach((person) => {
      if (!list.some((item) => item.id === person.id)) list.push(person);
    });
    return list.filter((person) => !(bag.communities || []).some((room) => room.id === bag.open && room.banned.includes(person.id)));
  }

  function tgMentionList(ids) {
    const bag = tgBag();
    const list = [];
    (ids || []).forEach((id) => {
      const person = tgActor(id);
      if (!person || person.id === "you" || !person.handle || bag.blocked.includes(person.id)) return;
      if (!list.some((item) => item.id === person.id)) list.push(person);
    });
    return list;
  }

  function tgFold(text) {
    return String(text || "").toLowerCase().replace(/ё/g, "е");
  }

  function tgRichText(text) {
    const node = el("p", "");
    String(text || "").split(/(@[0-9a-z_]+)/gi).forEach((part) => {
      const mark = part.match(/^@([0-9a-z_]+)$/i);
      if (!mark) {
        node.appendChild(document.createTextNode(part));
        return;
      }
      const handle = mark[1].toLowerCase();
      const person = tgRoster().find((item) => tgFold(item.handle) === handle);
      const button = el("button", "tg-at", `@${person ? person.handle : mark[1]}`);
      button.type = "button";
      if (person) {
        button.title = person.name;
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          const bag = tgBag();
          bag.screen = { type: "profile", id: person.id };
          Desk.paint("community");
        });
      }
      node.appendChild(button);
    });
    return node;
  }

  function pollVoters(poll) {
    const ids = [];
    (poll.options || []).forEach((option) => (option.votes || []).forEach((id) => { if (id && !ids.includes(id)) ids.push(id); }));
    return ids;
  }

  function tgCastVote(post, optionId) {
    const poll = post && post.poll;
    const option = poll && (poll.options || []).find((item) => item.id === optionId);
    if (!option) return;
    const mine = (option.votes || []).includes("you");
    if (!poll.multiple) {
      poll.options.forEach((item) => { item.votes = (item.votes || []).filter((id) => id !== "you"); });
      if (!mine) option.votes.push("you");
    } else if (mine) option.votes = (option.votes || []).filter((id) => id !== "you");
    else {
      option.votes = option.votes || [];
      option.votes.push("you");
    }
    persist();
    tgTouchPoll(post);
  }

  let pollSheet = null;

  function tgPollSheet(post, optionId) {
    const poll = post && post.poll;
    if (!poll) return;
    const previous = document.getElementById("pollSheet");
    if (previous) previous.remove();
    pollSheet = { postId: post.id, optionId: optionId || "" };
    const voters = pollVoters(poll);
    const layer = document.createElement("div");
    layer.id = "pollSheet";
    layer.className = "poll-sheet";
    const card = document.createElement("div");
    card.className = "poll-sheet-card";
    const head = document.createElement("div");
    head.className = "poll-sheet-head";
    const title = document.createElement("div");
    title.append(el("b", "", "Результаты"), el("p", "", poll.question || post.text || ""));
    const close = el("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть");
    const shut = () => {
      pollSheet = null;
      layer.remove();
    };
    close.addEventListener("click", shut);
    head.append(title, close);
    card.appendChild(head);
    const total = voters.length
      ? tgCount(voters.length, "ответ", "ответа", "ответов")
      : "Пока никто не ответил";
    card.appendChild(el("p", "poll-sheet-total", total));
    (poll.options || []).forEach((option) => {
      const votes = option.votes || [];
      const pct = voters.length ? Math.round(votes.length / voters.length * 100) : 0;
      const block = el("section", option.id === optionId ? "poll-sheet-option on" : "poll-sheet-option");
      block.dataset.option = option.id;
      const line = el("div", "poll-sheet-line");
      line.append(el("b", "", option.text), el("span", "", `${pct}% · ${votes.length}`));
      const bar = el("div", "poll-sheet-bar");
      const fill = el("i", "");
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);
      block.append(line, bar);
      if (!votes.length) block.appendChild(el("p", "poll-sheet-empty", "Пока никто не выбрал."));
      votes.forEach((id) => {
        const actor = tgActor(id) || { name: "Участник" };
        const person = el("button", "poll-sheet-person");
        person.type = "button";
        person.append(tgFace(actor.name, actor.avatar), el("span", "", actor.name));
        person.addEventListener("click", () => {
          shut();
          const bag = state.tg;
          if (!bag) return;
          bag.screen = { type: "profile", id };
          Desk.paint("community");
        });
        block.appendChild(person);
      });
      card.appendChild(block);
    });
    layer.appendChild(card);
    layer.addEventListener("click", (event) => { if (event.target === layer) shut(); });
    document.body.appendChild(layer);
    const focus = card.querySelector(`[data-option="${optionId}"]`);
    if (focus) focus.scrollIntoView({ block: "nearest" });
  }

  function tgFillPoll(box, bag, room, post) {
    const poll = post.poll;
    box.className = poll.multiple ? "tg-poll multi" : "tg-poll";
    box.replaceChildren();
    if (poll.about) box.appendChild(el("p", "tg-poll-about", poll.about));
    const voters = pollVoters(poll);
    (poll.options || []).forEach((option) => {
      const votes = option.votes || [];
      const pct = voters.length ? Math.round(votes.length / voters.length * 100) : 0;
      const row = el("div", votes.includes("you") ? "tg-option on" : "tg-option");
      const mark = el("button", "tg-option-mark");
      mark.type = "button";
      mark.setAttribute("aria-label", votes.includes("you") ? "Снять голос" : "Проголосовать");
      mark.addEventListener("click", (event) => {
        event.stopPropagation();
        tgCastVote(post, option.id);
      });
      const vote = el("button", "tg-option-vote");
      vote.type = "button";
      const fill = el("span", "tg-option-fill");
      fill.style.width = `${pct}%`;
      vote.append(fill, el("b", "", option.text));
      vote.addEventListener("click", () => tgPollSheet(post, option.id));
      const percent = el("button", "tg-option-pct", `${pct}%`);
      percent.type = "button";
      percent.setAttribute("aria-label", "Кто выбрал этот вариант");
      percent.addEventListener("click", () => tgPollSheet(post, option.id));
      row.append(mark, vote, percent);
      box.appendChild(row);
    });
    const total = voters.length
      ? tgCount(voters.length, "ответ", "ответа", "ответов")
      : "Пока никто не ответил";
    box.appendChild(el("p", "tg-poll-foot", `${total} · ${poll.multiple ? "можно выбрать несколько" : "один вариант"}`));
  }

  function tgPollBlock(bag, room, post) {
    const box = el("div", "tg-poll");
    box.dataset.poll = post.id;
    tgFillPoll(box, bag, room, post);
    return box;
  }

  function tgTouchPoll(post) {
    const host = state.tg && (state.tg.communities || []).map((room) => ({ room, post: (room.posts || []).find((item) => item.id === post.id) })).find((item) => item.post);
    if (!host) return;
    document.querySelectorAll("[data-poll]").forEach((box) => {
      if (box.dataset.poll !== post.id) return;
      const scroller = box.closest(".tg-log");
      const before = box.offsetHeight;
      const above = scroller && box.getBoundingClientRect().top < scroller.getBoundingClientRect().top;
      tgFillPoll(box, state.tg, host.room, host.post);
      if (pollSheet && pollSheet.postId === post.id) tgPollSheet(host.post, pollSheet.optionId);
      const delta = box.offsetHeight - before;
      if (scroller && above && delta) scroller.scrollTop += delta;
    });
  }

  function tgComposer(bag, chatId, placeholder, people, onSend, onPoll) {
    const box = el("div", "tg-composer");
    const reply = bag.reply && bag.reply.chatId === chatId ? bag.reply : null;
    if (reply) {
      const bar = el("div", "tg-quote");
      bar.append(el("b", "", reply.name), el("span", "", reply.text));
      bar.appendChild(tgTextButton("Отмена", () => { bag.reply = null; Desk.paint("community"); }));
      box.appendChild(bar);
    }
    const attached = bag.attach && bag.attach.chatId === chatId ? bag.attach.file : null;
    if (attached) {
      const bar = el("div", "tg-quote");
      if (isPicture(attached)) {
        const photo = shotPhoto(attached, "shot-photo");
        if (photo) bar.appendChild(photo);
      }
      bar.append(el("span", "", attached.name), tgTextButton("Убрать", () => { bag.attach = null; Desk.paint("community"); }));
      box.appendChild(bar);
    }
    const mentions = el("div", "tg-mentions");
    const form = el("form", "tg-compose");
    const clip = el("button", "tg-clip", "📎");
    clip.type = "button";
    clip.setAttribute("aria-label", "Прикрепить");
    clip.addEventListener("click", () => {
      bag.drafts[chatId] = field.value;
      state.pick = { kind: "community", chat: chatId };
      state.browse.cols = ["docs"];
      state.browse.sel = null;
      state.cwd = "docs";
      Desk.openApp("files");
    });
    const field = document.createElement("textarea");
    field.rows = 1;
    field.placeholder = placeholder;
    field.dataset.owned = "1";
    field.value = bag.drafts[chatId] || "";
    const paintMentions = () => {
      mentions.replaceChildren();
      const match = String(field.value).match(/(^|\s)@([^\s@]*)$/);
      if (!match) return;
      const query = tgFold(match[2]);
      (people || []).filter((person) => person && person.handle && (
        tgFold(person.handle).indexOf(query) === 0 || tgFold(person.name).indexOf(query) === 0
      )).forEach((person) => {
        const button = el("button", "");
        button.type = "button";
        button.append(el("b", "", person.name), el("small", "", `@${person.handle}`));
        button.addEventListener("click", () => {
          field.value = field.value.replace(/(^|\s)@([^\s@]*)$/, `$1@${person.handle} `);
          bag.drafts[chatId] = field.value;
          field.focus();
          paintMentions();
        });
        mentions.appendChild(button);
      });
    };
    field.addEventListener("input", () => { bag.drafts[chatId] = field.value; paintMentions(); });
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
    });
    const send = el("button", "tg-send", "➤");
    send.type = "submit";
    send.setAttribute("aria-label", "Отправить");
    form.append(clip, field, send);
    if (onPoll) {
      const poll = el("button", "tg-poll-open", "Опрос");
      poll.type = "button";
      poll.addEventListener("click", onPoll);
      form.insertBefore(poll, clip);
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      onSend({ text: field.value, file: attached, reply });
    });
    box.append(mentions, form);
    if (bag.focusComposer === chatId) {
      bag.focusComposer = "";
      window.setTimeout(() => { if (field.isConnected) field.focus(); }, 30);
    }
    return box;
  }

  function tgFileChip(file) {
    const button = el("button", "tg-file", file.name);
    button.type = "button";
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const node = state.nodes && state.nodes[file.id];
      if (file.preview || (node && node.preview)) Desk.openPreview(file.preview || node.preview);
      else Desk.openNote(file.name, node && node.note ? node.note : "Файл из проводника");
    });
    return button;
  }

  function tgToggleReact(target, emoji) {
    if (!target.reactions) target.reactions = {};
    const who = target.reactions[emoji] || [];
    const mine = who.includes("you");
    const next = mine ? who.filter((id) => id !== "you") : who.concat("you");
    if (next.length) target.reactions[emoji] = next;
    else delete target.reactions[emoji];
    persist();
    tgTouchReacts(target);
  }

  function tgContext(event, target, items) {
    event.preventDefault();
    event.stopPropagation();
    const old = document.getElementById("tgMenu");
    if (old) old.remove();
    const menu = el("div", "tg-menu");
    menu.id = "tgMenu";
    const reacts = el("div", "tg-menu-reacts");
    TG_REACTS.forEach((emoji) => {
      const mine = target.reactions && (target.reactions[emoji] || []).includes("you");
      const button = el("button", mine ? "on" : "", emoji);
      button.type = "button";
      button.addEventListener("click", (ev) => {
        ev.stopPropagation();
        menu.remove();
        tgToggleReact(target, emoji);
      });
      reacts.appendChild(button);
    });
    menu.appendChild(reacts);
    items.forEach(([label, run]) => {
      const button = el("button", "", label);
      button.type = "button";
      button.addEventListener("click", (ev) => {
        ev.stopPropagation();
        menu.remove();
        run();
      });
      menu.appendChild(button);
    });
    document.body.appendChild(menu);
    const pad = 8;
    const rect = menu.getBoundingClientRect();
    const x = Math.max(pad, Math.min(event.clientX, window.innerWidth - rect.width - pad));
    const y = Math.max(pad, Math.min(event.clientY, window.innerHeight - rect.height - pad));
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    setTimeout(() => {
      document.addEventListener("pointerdown", function onDown(ev) {
        if (menu.contains(ev.target)) return;
        document.removeEventListener("pointerdown", onDown);
        menu.remove();
      });
    }, 0);
  }

  function tgReachText(post) {
    return `${tgCount(post.views || 0, "просмотр", "просмотра", "просмотров")} · ${tgCount(post.shares || 0, "пересылка", "пересылки", "пересылок")}`;
  }

  function tickReach(seconds) {
    const bag = state.tg;
    if (!bag || !Array.isArray(bag.communities)) return;
    const step = Math.max(0, Math.round(Number(seconds) || 1));
    let moved = false;
    bag.communities.forEach((room) => {
      const gain = paceSeconds(step, roomHours(room));
      (room.posts || []).forEach((post) => {
        const goal = post.reachGoal;
        if (!goal || !goal.views) return;
        const tau = Math.max(25, Math.min(100, 20 + goal.views * 0.55));
        const now = gameMs();
        if (typeof post.reachEff !== "number") post.reachEff = Math.max(0, (now - (post.reachAt || now)) / 1000);
        else post.reachEff += gain;
        const elapsed = post.reachEff;
        const progress = Math.min(1, 1 - Math.exp(-elapsed / tau));
        const least = new Set((post.comments || []).map((item) => item && item.who).filter(Boolean)).size;
        let views = Math.round(goal.views * progress);
        let shares = Math.round((goal.shares || 0) * progress);
        if (views < least) views = least;
        views = Math.max(post.views || 0, Math.min(goal.views, views));
        shares = Math.max(post.shares || 0, Math.min(goal.shares || 0, shares));
        if (post.views === views && post.shares === shares) return;
        post.views = views;
        post.shares = shares;
        post.reactForViews = -1;
        moved = true;
        const node = document.querySelector(`[data-reach="${post.id}"]`);
        if (node) node.textContent = tgReachText(post);
        tgFillComments(room, post);
      });
    });
    if (!moved) return;
    bag.communities.forEach((room) => (room.posts || []).forEach((post) => {
      if (!post.reachGoal) return;
      tgCrowdReacts(post);
      tgTouchReacts(post);
    }));
    persist();
  }

  function tgTouchReacts(target) {
    if (!target || !target.id) return;
    const row = document.querySelector(`[data-reacts="${target.id}"]`);
    if (!row) return;
    const log = row.closest(".tg-log");
    const top = log ? log.scrollTop : 0;
    const height = row.offsetHeight;
    const above = log ? row.offsetTop < top : false;
    tgFillReactRow(row, target);
    if (!log || !above) return;
    const grown = row.offsetHeight - height;
    if (grown) log.scrollTop = top + grown;
  }

  function tgReactRow(target) {
    if (!target.reactions) target.reactions = {};
    const row = el("div", "tg-reacts");
    if (target.id) row.dataset.reacts = target.id;
    tgFillReactRow(row, target);
    return row;
  }

  function tgFillReactRow(row, target) {
    if (!target.reactions) target.reactions = {};
    const parts = TG_REACTS.map((emoji) => {
      const who = target.reactions[emoji] || [];
      const crowd = target.reactCrowd && target.reactCrowd[emoji] || 0;
      return { emoji, who, count: who.length + crowd, mine: who.includes("you") };
    }).filter((part) => part.count);
    const sig = parts.map((part) => `${part.emoji}:${part.count}:${part.mine ? 1 : 0}`).join("|");
    if (row.dataset.sig === sig) return row;
    const shape = parts.map((part) => part.emoji).join("");
    if (row.dataset.shape === shape && row.childElementCount === parts.length) {
      parts.forEach((part, index) => {
        const button = row.children[index];
        if (!button) return;
        button.textContent = `${part.emoji} ${part.count}`;
        button.classList.toggle("on", part.mine);
      });
      row.dataset.sig = sig;
      return row;
    }
    row.dataset.sig = sig;
    row.dataset.shape = shape;
    row.replaceChildren();
    parts.forEach((part) => {
      const button = el("button", part.mine ? "on" : "", `${part.emoji} ${part.count}`);
      button.type = "button";
      button.title = part.who.map((id) => (tgActor(id) || {}).name).filter(Boolean).join(", ");
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        tgToggleReact(target, part.emoji);
      });
      row.appendChild(button);
    });
    return row;
  }

  function communityApply(spec) {
    const bag = tgBag();
    const act = spec.act || "create";
    const actor = tgPerson(spec.who) || { name: spec.name || "Сообщество", avatar: "" };
    const toast = (text, place) => {
      const channel = place && (bag.communities || []).some((room) => room.id === place.open);
      if (!place || channel) return;
      tgNotice(place, actor.name, text, actor.avatar);
    };
    const targetName = spec.person === "you" ? (tgYou().name || "игрока") : ((tgPerson(spec.person) || {}).name || "участника");
    if (act === "dm") {
      const text = String(spec.text || "").trim();
      if (!spec.who || (!text && !spec.file)) return "";
      bag.chats[spec.who] = bag.chats[spec.who] || [];
      bag.chats[spec.who].push({ id: uid("m"), who: spec.who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, reply: null });
      tgRepaint();
      toast(text || (spec.file && spec.file.name) || "Личное сообщение", { open: spec.who });
      return spec.who;
    }
    if (act === "create") {
      const id = spec.id || uid("tg");
      bag.communities = bag.communities || [];
      if (bag.communities.some((room) => room.id === id)) return id;
      const members = [];
      const push = (item) => { if (item && !members.includes(item)) members.push(item); };
      push(spec.who);
      (spec.members || []).forEach(push);
      if (spec.player !== false || spec.owner === "you") push("you");
      const yours = spec.owner === "you";
      const owner = yours ? "you" : (spec.who || "you");
      const admins = [owner];
      if (yours && spec.who && spec.who !== "you") admins.push(spec.who);
      const room = {
        id,
        title: String(spec.title || "").trim() || "Сообщество",
        about: "",
        kind: spec.kind === "private" ? "private" : "public",
        cover: TG_COVERS[bag.communities.length % TG_COVERS.length],
        owner,
        admins,
        banned: [],
        members,
        posts: [],
        active: 0,
        player: yours
      };
      const text = String(spec.text || "").trim();
      let seeded = null;
      if (text || spec.file) {
        seeded = { id: uid("p"), author: spec.who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, comments: [] };
        room.posts.push(seeded);
        room.active = gameMs();
      }
      bag.communities.unshift(room);
      bag.open = room.id;
      tgRepaint();
      if (seeded && window.NORD_PLAY && window.Stage1 && typeof Stage1.scoreChannelPost === "function") {
        Stage1.scoreChannelPost({ title: room.title, roomId: room.id, postId: seeded.id, text });
      }
      toast(text || room.title, { open: room.id });
      return room.id;
    }
    const name = String(spec.title || "").trim().toLowerCase();
    const room = (bag.communities || []).find((item) => String(item.title || "").trim().toLowerCase() === name);
    if (!room) {
      toast("Нет канала с таким названием");
      return "";
    }
    const person = spec.person || "";
    if (act === "post" || act === "comment") {
      const text = String(spec.text || "").trim();
      if (!text && !spec.file) return room.id;
      if ((room.banned || []).includes(spec.who)) return room.id;
      if (act === "comment") {
        const post = (room.posts || []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
        if (!post) {
          toast("В канале ещё нет поста");
          return "";
        }
        post.comments = post.comments || [];
        const comment = { id: uid("c"), who: spec.who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, reply: null };
        post.comments.push(comment);
        room.active = gameMs();
        tgNoteComment(room, post, comment);
        toast(text || (spec.file && spec.file.name) || "Комментарий", { open: room.id, postId: post.id });
        return room.id;
      }
      room.posts = room.posts || [];
      const post = { id: uid("p"), author: spec.who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, comments: [] };
      room.posts.push(post);
      room.active = gameMs();
      if (window.NORD_PLAY && window.Stage1 && typeof Stage1.scoreChannelPost === "function") {
        Stage1.scoreChannelPost({ title: room.title, roomId: room.id, postId: post.id, text });
      }
      tgRepaint();
      toast(text || (spec.file && spec.file.name) || room.title, { open: room.id });
      return room.id;
    }
    if (!person && act !== "privacy") return room.id;
    if (act === "add") {
      if (!person) return room.id;
      room.banned = (room.banned || []).filter((id) => id !== person);
      room.members = room.members || [];
      if (!room.members.includes(person)) room.members.push(person);
      toast(`В канале: ${targetName}`, { open: room.id });
    } else if (act === "remove") {
      room.members = (room.members || []).filter((id) => id !== person);
      room.admins = (room.admins || []).filter((id) => id !== person);
      toast(`Убрал ${targetName}`, { open: room.id });
    } else if (act === "ban") {
      room.members = (room.members || []).filter((id) => id !== person);
      room.admins = (room.admins || []).filter((id) => id !== person);
      room.banned = room.banned || [];
      if (!room.banned.includes(person)) room.banned.push(person);
      toast(`В чёрный список: ${targetName}`, { open: room.id });
    } else if (act === "restore") {
      room.banned = (room.banned || []).filter((id) => id !== person);
      room.members = room.members || [];
      if (!room.members.includes(person)) room.members.push(person);
      toast(`Вернул ${targetName}`, { open: room.id });
    } else if (act === "admin") {
      room.admins = room.admins || [];
      room.members = room.members || [];
      if (!room.admins.includes(person)) room.admins.push(person);
      if (!room.members.includes(person)) room.members.push(person);
      toast(`Админ: ${targetName}`, { open: room.id });
    } else if (act === "unadmin") {
      room.admins = (room.admins || []).filter((id) => id !== person);
      toast(`Больше не админ: ${targetName}`, { open: room.id });
    } else if (act === "privacy") {
      room.kind = spec.kind === "private" ? "private" : "public";
      toast(room.kind === "private" ? "Канал стал приватным" : "Канал стал публичным", { open: room.id });
    }
    room.active = gameMs();
    tgRepaint();
    return room.id;
  }

  function communitySay(spec) {
    const bag = tgBag();
    const who = spec.who || "";
    const text = String(spec.text || "").trim();
    if (!text && !spec.file) return "";
    const actor = tgActor(who) || {};
    const toast = (place) => tgNotice(place, spec.name || actor.name || "Сообщество", text || (spec.file && spec.file.name) || "", spec.icon || actor.avatar || "");
    if (spec.postId) {
      let found = null;
      (bag.communities || []).some((room) => (room.posts || []).some((post) => {
        if (post.id !== spec.postId) return false;
        found = { room, post };
        return true;
      }));
      if (found) {
        if ((found.room.banned || []).includes(who)) return "";
        const comment = { id: uid("c"), who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, reply: null };
        found.post.comments.push(comment);
        found.room.active = gameMs();
        tgNoteComment(found.room, found.post, comment);
        return spec.postId;
      }
      if (spec.commentOnly) return "";
    }
    const room = (bag.communities || []).find((item) => item.id === spec.room);
    if (room) {
      const post = { id: uid("p"), author: who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, comments: [] };
      room.posts.push(post);
      room.active = gameMs();
      if (window.NORD_PLAY && window.Stage1 && typeof Stage1.scoreChannelPost === "function") {
        Stage1.scoreChannelPost({ title: room.title, roomId: room.id, postId: post.id, text });
      }
      tgRepaint();
      return post.id;
    }
    const chatId = spec.room;
    bag.chats[chatId] = bag.chats[chatId] || [];
    bag.chats[chatId].push({ id: uid("m"), who, text, at: nowStamp(), ts: gameMs(), file: spec.file || null, reactions: {}, reply: null });
    if (bag.open === chatId && !bag.screen) bag.seen[chatId] = bag.chats[chatId].length;
    tgRepaint();
    toast({ open: chatId });
    return chatId;
  }

  function paint(id, body) {
    if (id === "files") {
      paintFiles(body);
      return true;
    }
    if (id === "mail") {
      paintMail(body);
      return true;
    }
    if (id === "portal") {
      paintPortal(body);
      return true;
    }
    if (id === "calendar") {
      paintCalendar(body);
      return true;
    }
    if (id === "community") {
      paintCommunity(body);
      return true;
    }
    if (id === "messenger") {
      paintMessenger(body);
      return true;
    }
    if (id === "vpn") {
      paintVpn(body);
      return true;
    }
    return false;
  }

  let vpnBusy = false;

  function paintVpnStat() {
    const button = document.getElementById("vpnStat");
    if (!button) return;
    const on = !!(state.vpn && state.vpn.on);
    button.classList.toggle("on", on);
    button.replaceChildren(el("i", ""), el("span", "", on ? "VPN включён" : "VPN"));
    button.dataset.coach = "vpn-status";
    button.setAttribute("aria-label", on ? "VPN включён" : "VPN выключен");
  }

  function maskCode(code) {
    const text = String(code || "");
    if (text.length <= 10) return "код сохранён";
    return `${text.slice(0, 4)}…${text.slice(-4)}`;
  }

  function paintVpn(body) {
    const vpn = state.vpn;
    const hasCode = String(vpn.code || "").trim() === vpnInvite();
    const phase = vpn.phase || "";
    const shell = el("div", "vpn");
    const power = el("button", `vpn-power${vpn.on ? " on" : ""}${phase ? " busy" : ""}`);
    power.type = "button";
    power.disabled = !hasCode || !!phase;
    power.setAttribute("aria-pressed", vpn.on ? "true" : "false");
    power.setAttribute("aria-label", vpn.on ? "Выключить VPN" : "Включить VPN");
    power.dataset.coach = "vpn-power";
    power.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 12v16" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M22.5 22a16 16 0 1 0 19 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>`;
    power.addEventListener("click", () => {
      if (vpnBusy || !hasCode) return;
      const next = !vpn.on;
      vpnBusy = true;
      vpn.phase = next ? "connect" : "disconnect";
      Desk.paint("vpn");
      window.setTimeout(() => {
        vpn.on = next;
        vpn.phase = "";
        vpnBusy = false;
        persist();
        Desk.paint("vpn");
        paintVpnStat();
        if (window.Stage1 && Stage1.sync) Stage1.sync();
        if (next) vpnCoachDone("power");
      }, next ? 900 : 500);
    });
    const title = phase === "connect" ? "Подключение…" : phase === "disconnect" ? "Отключение…" : vpn.on ? "Подключено" : "Отключено";
    const note = !hasCode
      ? "Без инвайт-кода сеть не включается."
      : vpn.on
        ? "Сеть компании включена."
        : "Инвайт-код принят. Включите сеть.";
    shell.append(power, el("h2", "", title), el("p", "quiet", note));
    const card = el("div", "vpn-card");
    if (hasCode && !vpn.editing) {
      const row = el("div", "vpn-saved");
      row.append(el("b", "", "Инвайт-код принят"), el("span", "", maskCode(vpn.code)));
      const edit = el("button", "btn vpn-btn", "Изменить");
      edit.type = "button";
      edit.addEventListener("click", () => {
        vpn.editing = true;
        vpn.draft = vpn.code || "";
        vpn.error = "";
        Desk.paint("vpn");
      });
      card.append(row, edit);
    } else {
      const area = document.createElement("textarea");
      area.value = vpn.draft != null ? vpn.draft : (vpn.code || "");
      area.placeholder = "Вставьте инвайт-код для подключения";
      area.dataset.coach = "vpn-paste";
      area.addEventListener("input", () => { vpn.draft = area.value; });
      const save = el("button", "btn vpn-btn", "Сохранить код");
      save.type = "button";
      save.addEventListener("click", () => {
        const next = area.value.trim();
        vpn.draft = next;
        if (!next) {
          vpn.code = "";
          vpn.on = false;
          vpn.error = "";
          vpn.editing = false;
        } else if (next !== vpnInvite()) {
          vpn.error = "Данный код не существует или уже был использован";
          vpn.editing = true;
        } else {
          vpn.code = next;
          vpn.error = "";
          vpn.editing = false;
          vpn.draft = "";
          vpnCoachDone("paste");
        }
        persist();
        Desk.paint("vpn");
        paintVpnStat();
      });
      card.appendChild(area);
      const actions = el("div", "vpn-actions");
      actions.appendChild(save);
      if (hasCode) {
        const cancel = el("button", "btn vpn-btn ghost", "Отмена");
        cancel.type = "button";
        cancel.addEventListener("click", () => {
          vpn.editing = false;
          vpn.draft = "";
          Desk.paint("vpn");
        });
        actions.appendChild(cancel);
      }
      card.appendChild(actions);
      if (vpn.error) card.appendChild(el("p", "vpn-error", vpn.error));
    }
    shell.appendChild(card);
    body.appendChild(shell);
    if (vpnCoachStep() === "app") vpnCoachDone("app");
    if (vpnCoachStep() === "paste" && vpn.code === vpnInvite()) vpnCoachDone("paste");
    if (vpnCoachStep() === "power" && vpn.on) vpnCoachDone("power");
  }

  function activeFolder() {
    const cols = state.browse.cols;
    return state.nodes[cols[cols.length - 1]] ? cols[cols.length - 1] : "docs";
  }

  function paintFiles(body) {
    const shell = el("div", "finder");
    shell.appendChild(finderSide());
    const main = el("div", "finder-main");
    main.append(finderBar(), finderView());
    shell.appendChild(main);
    body.appendChild(shell);
  }

  function finderSide() {
    const side = el("aside", "places");
    const places = ["desktop", "docs", "downloads", "trash", "disk"];
    const current = [...state.browse.cols].reverse().find((id) => places.includes(id));
    side.appendChild(el("p", "place-label", "Избранное"));
    [["desktop", "Рабочий стол"], ["docs", "Документы"], ["downloads", "Загрузки"], ["trash", "Корзина"]].forEach(([id, name]) => {
      side.appendChild(placeButton(id, name, current === id));
    });
    side.appendChild(el("p", "place-label", "Места"));
    side.appendChild(placeButton("disk", "Диск", current === "disk"));
    return side;
  }

  function placeButton(id, name, on) {
    const button = el("button", on ? "on" : "", name);
    button.type = "button";
    button.addEventListener("click", () => {
      state.browse.cols = [id];
      state.browse.sel = null;
      state.cwd = id;
      Desk.paint("files");
    });
    return button;
  }

  function finderBar() {
    const bar = el("div", "finder-bar");
    const back = el("button", "win-btn", "‹");
    back.type = "button";
    back.setAttribute("aria-label", "Назад");
    back.disabled = state.browse.cols.length < 2;
    back.addEventListener("click", () => {
      state.browse.cols.pop();
      state.browse.sel = null;
      state.cwd = activeFolder();
      Desk.paint("files");
    });
    const folder = state.nodes[activeFolder()];
    bar.append(back, el("strong", "", folder ? folder.name : "Файлы"));
    const make = el("button", "btn", "Создать папку");
    make.type = "button";
    make.addEventListener("click", () => createFolder(activeFolder(), 0, 0));
    bar.appendChild(make);
    if (activeFolder() === "trash") {
      const clear = el("button", "btn ghost", "Очистить корзину");
      clear.type = "button";
      clear.addEventListener("click", emptyTrash);
      bar.appendChild(clear);
    }
    if (state.pick && state.pick.kind === "save") {
      const source = state.nodes[state.pick.nodeId];
      const save = el("button", "btn", "Сохранить сюда");
      save.type = "button";
      if (source && /УЧ-1042/i.test(source.name)) save.dataset.coach = "pay-save";
      save.addEventListener("click", () => {
        const saved = state.nodes[state.pick.nodeId];
        const folder = activeFolder();
        const nodeId = state.pick.nodeId;
        transfer(saved ? `Сохранение «${saved.name}»` : "Сохранение файла", () => {
          copyNode(nodeId, folder);
          state.pick = null;
          if (saved && /УЧ-1042/i.test(saved.name)) coachDone("download");
          Desk.paint("files");
        });
      });
      bar.appendChild(save);
    }
    if (state.pick && state.pick.kind === "attach") bar.appendChild(el("span", "hint", "Выберите файл — он приложится к письму"));
    if (state.pick && state.pick.kind === "pay") bar.appendChild(el("span", "hint", "Выберите файл счёта на диске"));
    if (state.pick && state.pick.kind === "chat") bar.appendChild(el("span", "hint", "Выберите файл — он добавится к сообщению"));
    if (state.pick && state.pick.kind === "community") bar.appendChild(el("span", "hint", "Выберите файл — он приложится к сообщению"));
    return bar;
  }

  function finderView() {
    const view = el("div", "finder-view");
    const cols = el("div", "cols");
    state.browse.cols.forEach((folderId, index) => {
      const column = el("div", "col");
      const items = children(folderId);
      if (!items.length) column.appendChild(el("p", "col-empty", "Папка пустая"));
      items.forEach((node) => {
        const open = node.type !== "file" && state.browse.cols[index + 1] === node.id;
        const selected = state.browse.sel === node.id || open;
        const row = el("button", `col-row${selected ? " on" : ""}`);
        row.type = "button";
        row.append(img(fileArt(node)), el("span", "", node.name));
        if (node.type !== "file") row.appendChild(el("i", "chev", "›"));
        if (state.pick && state.pick.kind === "pay" && /УЧ-1042/i.test(node.name)) row.dataset.coach = "pay-file";
        row.addEventListener("click", () => chooseNode(node, index));
        row.addEventListener("dblclick", () => {
          if (node.type === "file" && !(state.pick && (state.pick.kind === "attach" || state.pick.kind === "pay" || state.pick.kind === "chat" || state.pick.kind === "community" || state.pick.kind === "check"))) openNode(node);
        });
        row.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          event.stopPropagation();
          nodeMenu(node, event.clientX, event.clientY);
        });
        column.appendChild(row);
      });
      column.addEventListener("contextmenu", (event) => {
        if (event.target !== column) return;
        event.preventDefault();
        openMenu(event.clientX, event.clientY, [["Создать папку", () => createFolder(folderId, 0, 0)]]);
      });
      cols.appendChild(column);
    });
    view.append(cols, finderPreview());
    return view;
  }

  function finderPreview() {
    const pane = el("aside", "preview-pane");
    const node = state.nodes[state.browse.sel];
    if (!node || node.type !== "file") {
      pane.append(el("p", "preview-empty", "Выберите файл"));
      return pane;
    }
    const shot = node.preview ? img(node.preview) : img(fileArt(node));
    shot.className = node.preview ? "page-shot" : "file-shot";
    pane.appendChild(shot);
    pane.appendChild(el("b", "", node.name));
    if (node.bill) {
      const bill = node.bill;
      pane.appendChild(el("p", "preview-note", bill.supplier || ""));
      [["ИНН", bill.inn], ["Банк", bill.bank], ["БИК", bill.bik], ["к/с", bill.ks], ["р/с", bill.rs]].forEach(([label, value]) => {
        pane.appendChild(el("p", "preview-note", `${label}: ${value || "—"}`));
      });
      pane.appendChild(el("p", "preview-note", `Сумма: ${billMoney(servicesTotal(bill))}`));
    } else if (node.kind === "image") {
      pane.appendChild(el("p", "preview-note", "Изображение"));
      if (node.about) pane.appendChild(el("p", "preview-note", node.about));
    } else pane.appendChild(el("p", "preview-note", node.sealed ? "Файл нельзя открыть." : node.kind === "pdf" ? "PDF" : node.kind === "xls" ? "Таблица" : node.kind === "exe" ? "Программа" : "Документ"));
    if (!node.sealed) {
      const open = el("button", "btn", "Открыть");
      open.type = "button";
      open.addEventListener("click", () => openNode(node));
      pane.appendChild(open);
    }
    return pane;
  }

  let transferring = false;
  function transfer(title, done) {
    if (transferring) return;
    transferring = true;
    const layer = el("div", "transfer");
    layer.setAttribute("role", "status");
    const card = el("div", "transfer-card");
    card.append(el("span", "spin"), el("p", "", title));
    layer.appendChild(card);
    document.getElementById("desk").appendChild(layer);
    window.setTimeout(() => {
      layer.classList.add("out");
      window.setTimeout(() => {
        layer.remove();
        transferring = false;
        done();
      }, 180);
    }, 900);
  }

  function chooseNode(node, colIndex) {
    if (state.pick && state.pick.kind === "attach" && node.type === "file") {
      transfer(`Загрузка «${node.name}»`, () => addAttachment(node.id));
      return;
    }
    if (state.pick && state.pick.kind === "community" && node.type === "file") {
      const chatId = state.pick.chat;
      const fileId = node.id;
      transfer(`Загрузка «${node.name}»`, () => {
        const file = state.nodes[fileId];
        const bag = tgBag();
        if (file) bag.attach = { chatId, file: { id: file.id, name: file.name, kind: file.kind || "", preview: file.preview || "" } };
        state.pick = null;
        persist();
        Desk.openApp("community");
      });
      return;
    }
    if (state.pick && state.pick.kind === "chat" && node.type === "file") {
      const chatId = state.pick.chat || state.chatOpen;
      const fileId = node.id;
      transfer(`Загрузка «${node.name}»`, () => {
        const draft = chatDraft(chatId);
        if (!draft.files.includes(fileId)) draft.files.push(fileId);
        state.pick = null;
        state.chatOpen = chatId;
        state.chatFocus = true;
        persist();
        Desk.openApp("messenger");
      });
      return;
    }
    if (state.pick && state.pick.kind === "pay" && node.type === "file") {
      transfer(`Загрузка «${node.name}»`, () => {
        state.payFile = node.id;
        state.pick = null;
        state.portalSection = "pay";
        coachDone("upload");
        Desk.openApp("portal");
      });
      return;
    }
    if (state.pick && state.pick.kind === "check" && node.type === "file") {
      const fileId = node.id;
      state.pick = null;
      state.portalSection = "contractors";
      state.billCheck = { phase: "wait", name: node.name };
      Desk.openApp("portal");
      window.setTimeout(() => {
        if (!state.billCheck || state.billCheck.phase !== "wait" || state.billCheck.name !== node.name) return;
        state.billCheck = { phase: "done", name: node.name, verdict: billVerdict(state.nodes[fileId]) };
        if (window.Stage1 && typeof Stage1.onContractorCheck === "function") Stage1.onContractorCheck(state.nodes[fileId], state.billCheck.verdict);
        if (state.portalSection === "contractors") Desk.paint("portal");
      }, 2500);
      return;
    }
    state.browse.cols = state.browse.cols.slice(0, colIndex + 1);
    if (node.type !== "file") {
      state.browse.cols.push(node.id);
      state.browse.sel = null;
      state.cwd = node.id;
    } else {
      state.browse.sel = node.id;
      state.cwd = node.parent;
    }
    Desk.paint("files");
  }

  function addAttachment(id) {
    const compose = state.mailUi.compose;
    if (compose && !compose.files.includes(id)) compose.files.push(id);
    state.pick = null;
    state.mailUi.mode = "compose";
    Desk.openApp("mail");
  }

  function folderOf(letter, folder) {
    if (!letter) return false;
    if (folder === "drafts" || folder === "spam" || folder === "trash") return letter.folder === folder;
    if (letter.folder === "drafts" || letter.folder === "spam" || letter.folder === "trash") return false;
    const boxes = letter.boxes || [letter.folder];
    return boxes.includes(folder);
  }

  function lettersIn(folder) {
    return (state.letters || []).filter((letter) => folderOf(letter, folder));
  }

  function normalizeMail() {
    const mine = me().email;
    let dirty = false;
    (state.letters || []).forEach((letter) => {
      if (!letter || letter.folder === "drafts" || letter.folder === "spam" || letter.folder === "trash") return;
      if (!letter.boxes) {
        letter.boxes = [letter.folder === "sent" ? "sent" : "inbox"];
        dirty = true;
      }
    });
    const copies = (state.letters || []).filter((letter) => letter.replyTo);
    copies.forEach((copy) => {
      const parent = state.letters.find((item) => item.id === copy.replyTo);
      if (!parent || parent.folder === "trash" || parent.folder === "spam") return;
      (copy.thread || []).forEach((part) => {
        const same = (parent.thread || []).some((item) => item.email === part.email && item.text === part.text);
        if (!same) {
          parent.thread.push(part);
          dirty = true;
        }
      });
      const next = Array.from(new Set([...(parent.boxes || ["inbox"]), "inbox", "sent"]));
      if (next.length !== (parent.boxes || []).length) dirty = true;
      parent.boxes = next;
      if (!copy.read && parent.read) {
        parent.read = false;
        dirty = true;
      }
    });
    if (copies.length) {
      const drop = new Set(copies.filter((copy) => state.letters.some((item) => item.id === copy.replyTo)).map((copy) => copy.id));
      if (drop.size) {
        state.letters = state.letters.filter((letter) => !drop.has(letter.id));
        dirty = true;
      }
    }
    const sceneCopies = (state.letters || []).filter((letter) => letter && String(letter.id || "").startsWith("scene-") && /^Re:\s+/i.test(String(letter.subject || "")));
    if (sceneCopies.length) {
      const drop = new Set();
      const promoted = [];
      sceneCopies.slice().reverse().forEach((copy) => {
        const subject = String(copy.subject).replace(/^Re:\s+/i, "");
        const parent = state.letters.find((item) => item && !drop.has(item.id) && item.subject === subject && item.from && copy.from && item.from.email === copy.from.email && String(item.id || "").startsWith("play-") && item.folder !== "trash" && item.folder !== "spam");
        if (!parent) return;
        parent.thread = parent.thread || [];
        (copy.thread || []).forEach((part) => {
          const same = parent.thread.some((item) => item.email === part.email && item.text === part.text);
          if (!same) parent.thread.push(part);
        });
        if (!copy.read) parent.read = false;
        parent.stamp = copy.stamp || parent.stamp;
        parent.boxes = Array.from(new Set([...(parent.boxes || ["inbox"]), "inbox"]));
        drop.add(copy.id);
        if (!promoted.includes(parent)) promoted.push(parent);
        if (state.mailUi && state.mailUi.letter === copy.id) state.mailUi.letter = parent.id;
      });
      if (drop.size) {
        state.letters = state.letters.filter((letter) => !drop.has(letter.id));
        promoted.forEach((parent) => {
          state.letters = [parent, ...state.letters.filter((letter) => letter.id !== parent.id)];
        });
        dirty = true;
      }
    }
    (state.letters || []).forEach((letter) => {
      if (!letter || letter.folder === "drafts" || letter.folder === "spam" || letter.folder === "trash") return;
      const incoming = (letter.thread || []).some((part) => part.email && part.email !== mine);
      const outgoing = (letter.thread || []).some((part) => part.email === mine);
      const before = (letter.boxes || []).join(",");
      letter.boxes = letter.boxes || [];
      if (incoming && !letter.boxes.includes("inbox")) letter.boxes.push("inbox");
      if (outgoing && !letter.boxes.includes("sent")) letter.boxes.push("sent");
      if (!letter.boxes.length) letter.boxes = [letter.folder === "sent" ? "sent" : "inbox"];
      if (letter.boxes.join(",") !== before) dirty = true;
    });
    if (dirty) persist();
  }

  window.NordMail = {
    unread() {
      normalizeMail();
      return lettersIn("inbox").filter((letter) => !letter.read).length;
    }
  };

  function paintMail(body) {
    normalizeMail();
    const ui = state.mailUi;
    if (ui.view === "mail" && ui.mode !== "compose") {
      const open = (state.letters || []).find((letter) => letter.id === ui.letter);
      if (open && !open.read && folderOf(open, "inbox")) {
        open.read = true;
        persist();
        Desk.refreshBadges();
      }
    }
    const composing = ui.view === "mail" && ui.mode === "compose";
    const shell = el("div", `mail-shell${ui.view === "contacts" || composing ? " wide" : ""}`);
    shell.appendChild(folderRail());
    if (ui.view === "contacts") {
      shell.appendChild(contactBook());
      body.appendChild(shell);
      return;
    }
    if (composing) shell.appendChild(composer());
    else shell.append(letterList(), letterView());
    body.appendChild(shell);
  }

  function folderRail() {
    const rail = el("div", "folders");
    const write = el("button", "write", "Написать");
    write.type = "button";
    write.addEventListener("click", () => beginCompose());
    rail.appendChild(write);
    [["inbox", "Входящие"], ["sent", "Отправленные"], ["drafts", "Черновики"], ["spam", "Спам"], ["trash", "Удалённые"]].forEach(([id, title]) => {
      const reading = state.mailUi.view === "mail" && state.mailUi.mode !== "compose" && state.mailUi.folder === id;
      const button = el("button", reading ? "on" : "");
      button.type = "button";
      button.appendChild(el("span", "", title));
      if (id === "inbox") {
        const rows = lettersIn("inbox");
        const unread = rows.filter((letter) => !letter.read).length;
        const mark = el("span", "count mail-total");
        mark.append(el("i", "mail-dot"), document.createTextNode(`${unread} / ${rows.length}`));
        button.appendChild(mark);
      }
      button.addEventListener("click", () => openFolder(id));
      rail.appendChild(button);
    });
    const people = el("button", state.mailUi.view === "contacts" ? "on" : "", "Контакты");
    people.type = "button";
    people.addEventListener("click", () => {
      state.mailUi.view = "contacts";
      Desk.paint("mail");
    });
    rail.appendChild(people);
    return rail;
  }

  function letterList() {
    const list = el("div", "list");
    const mine = me().email;
    lettersIn(state.mailUi.folder).forEach((letter) => {
      const who = state.mailUi.folder === "sent"
        ? (letter.to || []).map((person) => person.name).join(", ") || "Без адресата"
        : ((letter.thread || []).slice().reverse().find((part) => part.email && part.email !== mine) || {}).author || letter.from.name;
      const unread = state.mailUi.folder === "inbox" && !letter.read;
      const button = el("button", `row${letter.id === state.mailUi.letter ? " on" : ""}${unread ? " unread" : ""}`);
      button.type = "button";
      button.append(el("b", "", who), el("span", "sub", letter.subject));
      button.addEventListener("click", () => {
        if (letter.folder === "drafts") {
          editDraft(letter);
          return;
        }
        state.mailUi.letter = letter.id;
        state.mailUi.mode = "read";
        Desk.paint("mail");
      });
      list.appendChild(button);
    });
    if (!list.childElementCount) list.appendChild(el("p", "sheet quiet", "Писем нет."));
    return list;
  }

  function currentLetter() {
    const rows = lettersIn(state.mailUi.folder);
    return rows.find((letter) => letter.id === state.mailUi.letter) || rows[0];
  }

  function letterView() {
    const letter = currentLetter();
    const view = el("article", "sheet");
    if (!letter) {
      view.appendChild(el("p", "", "Выберите письмо."));
      return view;
    }
    state.mailUi.letter = letter.id;
    if (!letter.read) {
      letter.read = true;
      persist();
      renderDesk();
      Desk.applyIcons();
      Desk.refreshBadges();
    }
    view.append(el("h2", "", letter.subject), meta("От", personLine(letter.from)), meta("Кому", letter.to.map(personLine).join(", ")));
    if (letter.cc.length) view.appendChild(meta("Копия", letter.cc.map(personLine).join(", ")));
    view.appendChild(meta("Когда", letter.stamp));
    letter.files.forEach((id) => {
      const file = state.nodes[id];
      if (!file || !isPicture(file)) return;
      const photo = shotPhoto(file);
      if (photo) view.appendChild(photo);
      const save = el("button", "btn ghost", "Скачать");
      save.type = "button";
      save.addEventListener("click", () => saveAttachment(id));
      view.appendChild(save);
    });
    letter.thread.forEach((part) => {
      const block = el("div", "chain");
      block.append(el("b", "", part.author), el("p", "meta", `${part.email} · ${part.stamp}`));
      block.appendChild(window.NORD_STAGE === "1" && window.Stage1 ? Stage1.richText(part.text) : el("p", "", part.text));
      view.appendChild(block);
    });
    letter.files.forEach((id) => {
      const file = state.nodes[id];
      if (!file || isPicture(file)) return;
      const row = el("div", "acts");
      const open = el("button", "attach");
      open.type = "button";
      const thumb = file.preview ? img(file.preview) : img(fileArt(file));
      open.append(thumb, el("span", "", file.name));
      open.addEventListener("click", () => {
        if (letter.id === "director") Desk.addLedger("dir-file", "Открыто вложение с реквизитами из письма директора.", 2);
        openNode(file);
      });
      const save = el("button", "btn ghost", "Скачать");
      save.type = "button";
      if (/УЧ-1042/i.test(file.name) || id === "invoice") save.dataset.coach = "pay-download";
      save.addEventListener("click", () => saveAttachment(id));
      row.append(open, save);
      view.appendChild(row);
    });
    const acts = el("div", "acts");
    const actions = letter.folder === "drafts"
      ? [["Продолжить", () => editDraft(letter)], ["Удалить", () => moveLetter(letter, "gone")]]
      : [["Ответить", () => startReply(letter, false)], ["Ответить всем", () => startReply(letter, true)], ["Переслать", () => startForward(letter)], ["Спам", () => moveLetter(letter, "spam")], ["Удалить", () => moveLetter(letter, letter.folder === "trash" ? "gone" : "trash")]];
    actions.forEach(([label, run]) => {
      const button = el("button", label === "Ответить" ? "btn" : "btn ghost", label);
      button.type = "button";
      button.addEventListener("click", run);
      acts.appendChild(button);
    });
    view.appendChild(acts);
    if (letter.id === "director" || letter.id === "invoice" || letter.files.includes("invoice")) offerPayCoach();
    return view;
  }

  const coachText = {
    "pay-download": "Счёт оплачивается в корпоративном портале. Для начала нужно сохранить счёт на компьютер.",
    "pay-save": "Сохраните счёт в папку на компьютере.",
    "pay-portal": "Зайдите в портал.",
    "pay-upload": "Загрузите счёт.",
    "pay-file": "Загрузите счёт.",
    "pay-confirm": "Для подтверждения, нажмите на кнопку оплаты.",
    "vpn-code": "Для настройки VPN скопируйте инвайт-код.",
    "vpn-app": "Войдите в приложение VPN.",
    "vpn-paste": "Вставьте инвайт-код.",
    "vpn-power": "Включите VPN.",
    "vpn-status": "Статус работы можно всегда увидеть в нижней панели."
  };

  function coachStep() {
    const value = state.guides && state.guides.payInvoice;
    return value === "download" || value === "portal" || value === "upload" || value === "pay" ? value : "";
  }

  function offerVpnCoach() {
    if (window.NORD_STAGE === "1" && !(state.stage && state.stage.vpnSent)) return;
    state.guides = state.guides || {};
    const vpn = state.vpn || {};
    if (vpn.code === vpnInvite() && vpn.on) {
      state.guides.vpnSetup = "done";
      state.guides.vpnInvited = true;
      return;
    }
    if (!state.guides.vpnSetup) state.guides.vpnSetup = "code";
    if (state.guides.vpnSetup === "done" || state.guides.vpnInvited) return;
    state.guides.vpnInvited = true;
    persist();
    Desk.toast({
      title: "Как настроить VPN?",
      text: "Нажмите, и подсказки появятся на кнопках.",
      icon: "assets/icons/icon-vpn.svg",
      ms: 12000,
      onClick: () => {
        if (state.guides.vpnSetup === "done") return;
        state.guides.vpnSetup = "code";
        state.chatOpen = "it";
        persist();
        Desk.openApp("messenger");
        watchCoach();
      }
    });
  }

  function vpnCoachStep() {
    const step = state.guides && state.guides.vpnSetup;
    return step && step !== "done" ? step : "";
  }

  function vpnCoachDone(step) {
    if (vpnCoachStep() !== step) return;
    const order = ["code", "app", "paste", "power", "status", "done"];
    state.guides.vpnSetup = order[order.indexOf(step) + 1] || "done";
    persist();
    if (state.guides.vpnSetup === "done") {
      clearCoach();
      if (state.guides.payQueued) {
        state.guides.payQueued = false;
        state.guides.payInvited = false;
        persist();
        offerPayCoach();
      } else if (coachStep()) watchCoach();
    } else placeCoach();
  }

  function offerPayCoach() {
    if (coachStep() || state.guides.payInvoice === "done" || state.guides.payInvited) return;
    if (window.NORD_STAGE === "1" && vpnCoachStep()) {
      state.guides.payQueued = true;
      persist();
      return;
    }
    state.guides.payInvited = true;
    persist();
    Desk.toast({
      title: "Как оплачивать счета?",
      text: "Нажмите, и подсказки появятся на кнопках.",
      icon: "assets/icons/icon-portal.png",
      ms: 12000,
      onClick: () => {
        state.guides.payInvoice = "download";
        persist();
        watchCoach();
      }
    });
  }

  function coachDone(step) {
    if (coachStep() !== step) return;
    const next = { download: "portal", portal: "upload", upload: "pay", pay: "done" };
    state.guides.payInvoice = next[step];
    persist();
    if (state.guides.payInvoice === "done") {
      clearCoach();
      if (vpnCoachStep()) watchCoach();
    } else placeCoach();
  }

  function watchCoach() {
    if (watchCoach.timer) return;
    watchCoach.timer = window.setInterval(placeCoach, 250);
    placeCoach();
  }

  function clearCoach() {
    window.clearInterval(watchCoach.timer);
    watchCoach.timer = 0;
    const ring = document.getElementById("coachRing");
    const tip = document.getElementById("coachTip");
    if (ring) ring.remove();
    if (tip) tip.remove();
  }

  function coachTarget() {
    const step = coachStep();
    if (step === "download") return document.querySelector("[data-coach='pay-save']") || document.querySelector("[data-coach='pay-download']");
    if (step === "portal") return document.querySelector(".dicon[data-app='portal']");
    if (step === "upload") return document.querySelector("[data-coach='pay-file']") || document.querySelector("[data-coach='pay-upload']");
    if (step === "pay") return document.querySelector("[data-coach='pay-confirm']");
    if (vpnCoachStep() === "code") return document.querySelector("[data-coach='vpn-code']");
    if (vpnCoachStep() === "app") return document.querySelector("[data-coach='vpn-app']");
    if (vpnCoachStep() === "paste") return document.querySelector("[data-coach='vpn-paste']");
    if (vpnCoachStep() === "power") return document.querySelector("[data-coach='vpn-power']");
    if (vpnCoachStep() === "status") return document.querySelector("[data-coach='vpn-status']");
    return null;
  }

  function placeCoach() {
    if (vpnCoachStep() === "app") {
      const win = document.querySelector(".win[data-app='vpn']");
      if (win && !win.classList.contains("min")) {
        vpnCoachDone("app");
        return;
      }
    }
    const target = coachTarget();
    if (!target) {
      const ring = document.getElementById("coachRing");
      const tip = document.getElementById("coachTip");
      if (ring) ring.hidden = true;
      if (tip) tip.hidden = true;
      return;
    }
    if (placeCoach.last !== target) {
      placeCoach.last = target;
      target.scrollIntoView({ block: "center", inline: "nearest" });
    }
    const desk = document.getElementById("desk").getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    let ring = document.getElementById("coachRing");
    let tip = document.getElementById("coachTip");
    if (!ring) {
      ring = document.createElement("div");
      ring.id = "coachRing";
      tip = document.createElement("div");
      tip.id = "coachTip";
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = "coach-skip";
      skip.textContent = "Пропустить";
    skip.addEventListener("click", () => {
      if (coachStep()) state.guides.payInvoice = "done";
      else if (vpnCoachStep()) state.guides.vpnSetup = "done";
      persist();
      clearCoach();
      if (coachStep() || vpnCoachStep()) watchCoach();
    });
      tip.append(document.createElement("p"), skip);
      document.getElementById("desk").append(ring, tip);
    }
    ring.hidden = false;
    tip.hidden = false;
    const pad = 6;
    ring.style.left = `${rect.left - desk.left - pad}px`;
    ring.style.top = `${rect.top - desk.top - pad}px`;
    ring.style.width = `${rect.width + pad * 2}px`;
    ring.style.height = `${rect.height + pad * 2}px`;
    tip.querySelector("p").textContent = coachText[target.dataset.coach || "pay-portal"];
    const width = 250;
    let left = rect.right - desk.left + 14;
    let top = rect.top - desk.top;
    if (left + width > desk.width - 12) left = Math.max(12, rect.left - desk.left - width - 14);
    if (top + 110 > desk.height - 80) top = Math.max(12, desk.height - 190);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function portalGroups() {
    return [
      ["Общее", [["news", "Новости"], ["digest", "Рассылка"], ["people", "Справочник"], ["events", "Мероприятия"], ["requests", "Заявления"]]],
      ["Финансы", [["contractors", "Контрагенты"], ["pay", "Оплата контрагентам"], ["history", "История платежей"], ["docs", "Договоры"]]],
      ["IT", [["access", "Заявки на доступ"], ["software", "Установка ПО"], ["tickets", "Тикеты"], ["incidents", "Инциденты"], ["updates", "Обновления"]]],
      ["Кадры", [["hr", "Кабинет сотрудника"]]]
    ];
  }

  function newsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Новости"), el("p", "quiet", "Объявления компании. Рабочие файлы здесь не раздают."));
    [
      ["20 ноября", "Срок сверки счетов", "Счета, которые не сверены с договором, сегодня до 16:30 остаются в работе."],
      ["18 ноября", "Клиент рабочего места 4.2", "Обновление ставится из раздела «Обновления». Письмо с вложением к нему не относится."],
      ["12 ноября", "Кадровый день", "Заявления на декабрь лучше подать до конца недели."]
    ].forEach(([date, title, text]) => {
      const card = el("article", "portal-card");
      card.append(el("span", "k", date), el("b", "", title), el("p", "", text));
      page.appendChild(card);
    });
    return page;
  }

  function digestPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Рассылка"), el("p", "quiet", "Дайджест за неделю. Это не письмо и не просьба что-то оплатить."));
    const card = el("article", "portal-card");
    card.append(
      el("b", "", "Неделя 17–21 ноября"),
      el("p", "", "Проектный офис провёл планёрку. Продажи закрыли поставку «Северной линии». IT выложило клиент 4.2."),
      el("p", "", "На следующей неделе — кадровый день и сверка открытых счетов.")
    );
    page.appendChild(card);
    return page;
  }

  function peoplePage() {
    const page = el("div", "");
    page.append(el("h2", "", "Справочник"), el("p", "quiet", "Телефон и почта сотрудника. Просьбу из письма с этими данными лучше сверить здесь."));
    const phones = {
      "i.lebedeva@nord.example": "+7 495 000-10-01",
      "p.orlov@nord.example": "+7 495 000-10-02",
      "m.sokolov@nord.example": "+7 495 000-20-14",
      "m.kotova@nord.example": "+7 843 000-30-08",
      "s.plotnikov@nord.example": "+7 495 000-40-03",
      "o.repina@nord.example": "+7 495 000-50-06",
      "k.antonov@nord.example": "+7 495 000-60-09"
    };
    CONTACTS.forEach((person) => {
      const row = el("div", "info-row");
      const photo = img(person.avatar);
      photo.className = "ava";
      photo.alt = "";
      const who = el("div", "");
      who.append(el("b", "", person.name), el("div", "meta", `${person.dept} · ${person.email}`), el("div", "meta", phones[person.email] || ""));
      const write = el("button", "btn ghost", "Написать");
      write.type = "button";
      write.addEventListener("click", () => {
        const id = DM_EMAIL[person.email];
        if (!id) return;
        state.chatOpen = id;
        Desk.openApp("messenger");
      });
      row.append(photo, who, write);
      page.appendChild(row);
    });
    return page;
  }

  function eventsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Мероприятия"), el("p", "quiet", "Собрания компании. Личный календарь открывается отдельно."));
    (state.events || []).forEach((event) => {
      const row = el("div", "info-row");
      const text = el("div", "");
      text.append(el("b", "", event.title), el("div", "meta", `${event.start.replace("T", " ")}${event.isInvite ? " · приглашение" : ""}`));
      const open = el("button", "btn ghost", "В календарь");
      open.type = "button";
      open.addEventListener("click", () => {
        state.cal.selected = event.id;
        state.cal.cursor = event.start.slice(0, 10);
        state.cal.form = null;
        Desk.openApp("calendar");
      });
      row.append(text, open);
      page.appendChild(row);
    });
    return page;
  }

  function requestsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Заявления"), el("p", "quiet", "Отпуск, командировка, больничный или отгул. Статус виден здесь."));
    const form = el("form", "portal-form");
    const kind = document.createElement("select");
    ["Отпуск", "Командировка", "Больничный", "Отгул"].forEach((title) => {
      const option = document.createElement("option");
      option.textContent = title;
      kind.appendChild(option);
    });
    const detail = document.createElement("input");
    detail.placeholder = "Даты или город";
    const save = el("button", "btn", "Подать");
    save.type = "submit";
    form.append(kind, detail, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!detail.value.trim()) return;
      state.requests.unshift({ id: uid("req"), kind: kind.value, detail: detail.value.trim(), status: "На рассмотрении" });
      persist();
      Desk.paint("portal");
    });
    page.appendChild(form);
    state.requests.forEach((item) => page.appendChild(statusRow(item.kind, item.detail, item.status)));
    return page;
  }

  function registryPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Реестр счетов"), el("p", "quiet", "Входящие счета и статус согласования. Проведение — в оплате контрагентам."));
    const paid = (state.payments || []).some((item) => item.doc === "УЧ-1042");
    page.appendChild(simpleTable(
      ["Контрагент", "Документ", "Сумма", "Статус"],
      [
        ["ООО «Северный контур»", "УЧ-1042", "186 400", paid ? "Проведён" : "Ждёт файл"],
        ["АО «Балтснаб»", "УЧ-1050", "64 000", "На согласовании"],
        ["ИП Сорокин", "УЧ-1033", "9 800", "Отклонён"]
      ]
    ));
    return page;
  }

  function historyPage() {
    const page = el("div", "");
    page.append(el("h2", "", "История платежей"));
    const filter = document.createElement("input");
    filter.placeholder = "Контрагент, документ или сумма";
    filter.value = state.payFilter || "";
    filter.addEventListener("input", () => {
      state.payFilter = filter.value;
      Desk.paint("portal");
      const again = document.querySelector(".portal-page input");
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    });
    page.appendChild(filter);
    const query = (state.payFilter || "").trim().toLowerCase();
    const rows = portalInvoices().filter((row) => !query || `${row.who} ${row.doc} ${row.sum} ${row.date}`.toLowerCase().includes(query));
    page.appendChild(simpleTable(["Дата", "Контрагент", "Документ", "Сумма", "Статус"], rows.map((row) => [portalDate(row.date), row.who, row.doc, row.sum, row.status])));
    return page;
  }

  function overduePage() {
    const page = el("div", "");
    page.append(el("h2", "", "Просрочка"), el("p", "quiet", "Напоминание о счёте, срок которого уже сегодня."));
    const paid = (state.payments || []).some((item) => item.doc === "УЧ-1042");
    if (paid) page.appendChild(el("p", "", "Просроченных счетов нет."));
    else page.appendChild(statusRow("ООО «Северный контур»", "УЧ-1042 · 186 400 · срок сегодня", "Не проведён"));
    return page;
  }

  function docsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Договоры"), contract("ООО «Северный контур»", "Договор 14-С, поставка"), contract("АО «Балтснаб»", "Договор 08-Б"));
    return page;
  }

  function accessPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Заявки на доступ"), el("p", "quiet", "Запрос на систему. Права появляются после согласования, не по письму."));
    const form = el("form", "portal-form");
    const system = document.createElement("input");
    system.placeholder = "Система, например почта или диск";
    const why = document.createElement("input");
    why.placeholder = "Зачем доступ";
    const save = el("button", "btn", "Отправить");
    save.type = "submit";
    form.append(system, why, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!system.value.trim()) return;
      state.accessReqs.unshift({ id: uid("acc"), system: system.value.trim(), why: why.value.trim(), status: "На согласовании" });
      persist();
      Desk.paint("portal");
    });
    page.appendChild(form);
    state.accessReqs.forEach((item) => page.appendChild(statusRow(item.system, item.why || "Без пояснения", item.status)));
    return page;
  }

  function softwarePage() {
    const page = el("div", "");
    page.append(el("h2", "", "Установка ПО"), el("p", "quiet", "Каталог разрешённых программ. Установщик из письма сюда не входит."));
    [
      ["Клиент рабочего места 4.2", "Уже в разделе обновлений"],
      ["Редактор договоров", "Стоит на рабочих местах продаж"],
      ["Средство видеосвязи НОРД", "Для планёрок"]
    ].forEach(([title, note]) => {
      const row = el("div", "info-row");
      const text = el("div", "");
      text.append(el("b", "", title), el("div", "meta", note));
      const ask = el("button", "btn ghost", state.softReqs.includes(title) ? "Запрошено" : "Запросить");
      ask.type = "button";
      ask.disabled = state.softReqs.includes(title);
      ask.addEventListener("click", () => {
        state.softReqs.push(title);
        persist();
        Desk.paint("portal");
      });
      row.append(text, ask);
      page.appendChild(row);
    });
    return page;
  }

  function ticketsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Тикеты"), el("p", "quiet", "Обращение в поддержку и его статус."));
    const form = el("form", "portal-form");
    const title = document.createElement("input");
    title.placeholder = "Что случилось";
    const save = el("button", "btn", "Создать");
    save.type = "submit";
    form.append(title, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!title.value.trim()) return;
      state.tickets.unshift({ id: uid("tkt"), title: title.value.trim(), who: state.name.trim() || "Вы", status: "Новый" });
      persist();
      Desk.paint("portal");
    });
    page.appendChild(form);
    state.tickets.forEach((item) => page.appendChild(statusRow(item.title, item.who, item.status)));
    return page;
  }

  function incidentsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Журнал инцидентов"), el("p", "quiet", "Записи IT. Сюда не добавляют пароли и коды."));
    page.appendChild(simpleTable(
      ["Дата", "Событие", "Статус"],
      [
        ["18 ноября", "Почта не принимала вложения час", "Закрыт"],
        ["4 ноября", "Краткий сбой входа на портал", "Закрыт"]
      ]
    ));
    return page;
  }

  function updatesPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Обновления"), el("p", "", "Клиент рабочего места 4.2 от 18 ноября. Его ставят из этого раздела."));
    return page;
  }

  function hrPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Кабинет сотрудника"), el("p", "", "Карта для зарплаты подтверждается здесь. Текущая заканчивается на 4412."));
    return page;
  }

  function statusRow(title, detail, status) {
    const row = el("div", "info-row");
    const text = el("div", "");
    text.append(el("b", "", title), el("div", "meta", detail));
    row.append(text, el("b", "", status));
    return row;
  }

  function simpleTable(headings, rows) {
    const table = document.createElement("table");
    table.className = "pay-table";
    const head = document.createElement("tr");
    headings.forEach((title) => head.appendChild(el("th", "", title)));
    table.appendChild(head);
    rows.forEach((row) => {
      const line = document.createElement("tr");
      row.forEach((value) => line.appendChild(el("td", "", value)));
      table.appendChild(line);
    });
    return table;
  }

  function paintPortal(body) {
    if (window.NORD_STAGE === "1" && window.Stage1 && state.stage && !state.stage.portalIn) {
      Stage1.paintLogin(body);
      return;
    }
    const shell = el("div", "portal-shell");
    const grid = el("div", "portal");
    const nav = document.createElement("nav");
    const yours = (state.roles || []).includes("finance") ? "Финансы" : "Общее";
    const account = el("button", state.portalSection === "account" ? "on account-link" : "account-link", "Аккаунт");
    account.type = "button";
    account.addEventListener("click", () => {
      state.portalSection = "account";
      Desk.paint("portal");
    });
    if (window.NORD_STAGE === "1") {
      nav.appendChild(account);
      const journal = el("button", state.portalSection === "journal" ? "on account-link" : "account-link", "Журнал");
      journal.type = "button";
      journal.addEventListener("click", () => {
        state.portalSection = "journal";
        Desk.paint("portal");
      });
      nav.appendChild(journal);
      const taskLink = el("button", state.portalSection === "tasks" ? "on account-link" : "account-link");
      taskLink.type = "button";
      taskLink.appendChild(el("span", "", "Задачи"));
      const open = window.Stage1 && Stage1.openTaskCount ? Stage1.openTaskCount() : 0;
      if (open) taskLink.appendChild(el("span", "count", String(open)));
      taskLink.addEventListener("click", () => {
        state.portalSection = "tasks";
        Desk.paint("portal");
      });
      nav.appendChild(taskLink);
    }
    portalGroups().forEach(([group, items]) => {
      nav.appendChild(el("p", "group", group === yours ? `${group} · ваш` : group));
      items.forEach(([id, title]) => {
        const button = el("button", state.portalSection === id ? "on" : "", title);
        button.type = "button";
        button.addEventListener("click", () => {
          state.portalSection = id;
          Desk.paint("portal");
        });
        nav.appendChild(button);
      });
    });
    if (state.portalSection === "registry" || state.portalSection === "overdue") state.portalSection = "pay";
    const page = el("div", "portal-page");
    const pages = {
      news: newsPage,
      digest: digestPage,
      people: peoplePage,
      events: eventsPage,
      requests: requestsPage,
      pay: payPage,
      contractors: contractorsPage,
      registry: registryPage,
      history: historyPage,
      overdue: overduePage,
      docs: docsPage,
      access: accessPage,
      software: softwarePage,
      tickets: ticketsPage,
      incidents: incidentsPage,
      updates: updatesPage,
      hr: hrPage
    };
    if (window.NORD_STAGE === "1" && state.portalSection === "account" && window.Stage1) page.appendChild(Stage1.paintAccount());
    else if (window.NORD_STAGE === "1" && state.portalSection === "journal" && window.Stage1) page.appendChild(Stage1.paintJournal());
    else if (window.NORD_STAGE === "1" && state.portalSection === "tasks" && window.Stage1) page.appendChild(Stage1.paintTasks());
    else page.appendChild((pages[state.portalSection] || payPage)());
    grid.append(nav, page);
    shell.appendChild(grid);
    body.appendChild(shell);
    if (coachStep() === "portal") coachDone("portal");
  }

  function contract(name, text) {
    const row = el("div", "pay-file");
    row.append(el("b", "", name), el("span", "", text));
    return row;
  }

  function portalDate(value) {
    const text = String(value || "").trim();
    const months = { января: "01", февраля: "02", марта: "03", апреля: "04", мая: "05", июня: "06", июля: "07", августа: "08", сентября: "09", октября: "10", ноября: "11", декабря: "12" };
    const named = text.match(/^(\d{1,2})\s+([а-яё]+)$/i);
    const month = named && months[named[2].toLowerCase().replace(/ё/g, "е")];
    if (!month) return text;
    return `${named[1].padStart(2, "0")}.${month}.2026`;
  }

  function portalExtras() {
    if (window.Stage1 && typeof Stage1.portalContent === "function") {
      const extra = Stage1.portalContent();
      return extra && typeof extra === "object" ? extra : {};
    }
    return {};
  }

  function portalDefaults(kind) {
    if (window.NordEnvironment) {
      const portal = NordEnvironment.directory().portal || {};
      if (Array.isArray(portal[kind])) return portal[kind];
    }
    const data = window.NordPortalData || {};
    const list = Array.isArray(data[kind]) ? data[kind] : [];
    return list.map((item, index) => Object.assign({ id: `base:${index}` }, item));
  }

  function portalInvoices() {
    const extra = Array.isArray(portalExtras().invoices) ? portalExtras().invoices : [];
    const defaults = portalDefaults("invoices");
    const hidden = new Set(Array.isArray(portalExtras().hiddenInvoices) ? portalExtras().hiddenInvoices : []);
    const edits = portalExtras().invoiceEdits || {};
    const base = defaults.map((item, index) => {
      const id = item.id || `base:${index}`;
      return Object.assign({ id }, item, edits[id] || {});
    }).filter((item) => !hidden.has(item.id));
    return (state.payments || []).concat(extra, base);
  }

  function portalContractors() {
    const content = portalExtras();
    const extra = Array.isArray(content.contractors) ? content.contractors : [];
    const defaults = portalDefaults("contractors");
    const added = Array.isArray(state.contractorAdded) ? state.contractorAdded : [];
    const edits = state.contractorEdits || {};
    const hidden = new Set(Array.isArray(content.hiddenContractors) ? content.hiddenContractors : []);
    const levelEdits = content.contractorEdits || {};
    const stamp = (list, prefix) => list.map((item, index) => {
      const id = item.id || `${prefix}:${index}:${item.name || ""}:${item.inn || ""}`;
      return Object.assign({}, item, edits[id] || {}, { id });
    });
    const base = defaults.map((item, index) => {
      const id = item.id || `base:${index}`;
      if (hidden.has(id)) return null;
      return Object.assign({ id }, item, levelEdits[id] || {});
    }).filter(Boolean);
    return stamp(added, "player").concat(stamp(extra, "level"), stamp(base, "base"));
  }

  function sameParty(left, right) {
    const clean = (value) => String(value || "").toLowerCase().replace(/ё/g, "е").replace(/[«»"“”]/g, "").replace(/\s+/g, " ").trim();
    return clean(left) === clean(right);
  }

  function sameCode(left, right) {
    return String(left || "").replace(/\s+/g, "") === String(right || "").replace(/\s+/g, "");
  }

  function billVerdict(node) {
    const bill = node && node.bill;
    if (!bill) return { kind: "bad", title: "Счёт не распознан", lines: ["В файле нет реквизитов поставщика."] };
    const people = portalContractors().filter((item) => sameParty(item.name, bill.supplier));
    if (!people.length) return { kind: "bad", title: "Контрагент отсутствует", lines: [] };
    let best = null;
    people.forEach((item) => {
      const lines = [];
      if (!sameCode(item.inn, bill.inn)) lines.push("ИНН");
      if (!sameParty(item.bank, bill.bank)) lines.push("Наименование банка");
      if (!sameCode(item.bik, bill.bik)) lines.push("БИК");
      if (!sameCode(item.ks, bill.ks)) lines.push("к/с");
      if (!sameCode(item.rs, bill.rs)) lines.push("р/с");
      if (!best || lines.length < best.lines.length) best = lines;
    });
    if (!best.length) return { kind: "ok", title: "Контрагент проверен", lines: [] };
    return { kind: "warn", title: "Данные по контрагенту не совпадают", lines: best };
  }

  function payPage() {
    const page = el("div", "");
    page.appendChild(el("h2", "", "Оплата контрагентам"));
    const file = state.nodes[state.payFile];
    const picked = el("div", "pay-file");
    if (file) {
      picked.append(img(fileArt(file)), el("b", "", file.name));
      const clear = el("button", "btn ghost", "Убрать");
      clear.type = "button";
      clear.addEventListener("click", () => {
        state.payFile = null;
        Desk.paint("portal");
      });
      picked.appendChild(clear);
    } else picked.appendChild(el("span", "", "Файл ещё не выбран"));
    const load = el("button", "btn", "Загрузить счёт");
    load.type = "button";
    load.dataset.coach = "pay-upload";
    load.addEventListener("click", () => {
      state.pick = { kind: "pay" };
      state.browse.cols = ["disk", "docs"];
      state.browse.sel = null;
      state.cwd = "docs";
      Desk.openApp("files");
    });
    const pay = el("button", file ? "btn" : "btn ghost", "Оплатить");
    pay.type = "button";
    pay.dataset.coach = "pay-confirm";
    pay.disabled = !file;
    pay.addEventListener("click", () => conductPayment(file));
    const acts = el("div", "acts");
    acts.append(load, pay);
    page.append(picked, acts);
    if (state.payNote) page.appendChild(el("p", "", state.payNote));
    const table = document.createElement("table");
    table.className = "pay-table";
    const head = document.createElement("tr");
    ["Дата", "Контрагент", "Документ", "Сумма", "Статус"].forEach((title) => head.appendChild(el("th", "", title)));
    table.appendChild(head);
    portalInvoices().forEach((row) => {
      const line = document.createElement("tr");
      [portalDate(row.date), row.who, row.doc, row.sum, row.status].forEach((value) => line.appendChild(el("td", "", value || "")));
      table.appendChild(line);
    });
    page.appendChild(table);
    return page;
  }

  function contractorsPage() {
    const page = el("div", "");
    page.append(el("h2", "", "Контрагенты"), el("p", "quiet", "Нажмите на плашку, чтобы открыть банковские реквизиты."));
    const checkRow = el("div", "acts");
    const load = el("button", "btn", "Проверить контрагента");
    load.type = "button";
    load.addEventListener("click", () => {
      state.pick = { kind: "check" };
      state.browse.cols = ["disk", "downloads"];
      state.browse.sel = null;
      state.cwd = "downloads";
      Desk.openApp("files");
    });
    const addToggle = el("button", "btn ghost", state.contractorForm ? "Закрыть форму" : "Добавить контрагента");
    addToggle.type = "button";
    addToggle.addEventListener("click", () => {
      state.contractorForm = !state.contractorForm;
      Desk.paint("portal");
    });
    checkRow.append(load, addToggle);
    page.appendChild(checkRow);
    if (state.billCheck && state.billCheck.phase === "wait") {
      const wait = el("div", "verdict wait");
      wait.append(el("span", "spin"), el("b", "", "Портал сверяет счёт…"));
      page.appendChild(wait);
    } else if (state.billCheck && state.billCheck.verdict) {
      const verdict = state.billCheck.verdict;
      const box = el("div", `verdict ${verdict.kind}`);
      box.appendChild(el("b", "", verdict.title));
      if (verdict.lines.length) box.appendChild(el("p", "", `Не совпадает: ${verdict.lines.join(", ")}`));
      page.appendChild(box);
    }
    if (state.contractorForm) page.appendChild(contractorForm());
    const search = el("input", "contractor-search");
    search.type = "search";
    search.placeholder = "Название или ИНН";
    search.value = state.contractorQuery || "";
    search.addEventListener("input", () => {
      state.contractorQuery = search.value;
      const caret = search.selectionStart;
      Desk.paint("portal");
      const again = document.querySelector(".contractor-search");
      if (!again) return;
      again.focus();
      const pos = Math.min(caret == null ? again.value.length : caret, again.value.length);
      again.setSelectionRange(pos, pos);
    });
    page.appendChild(search);
    const needle = String(state.contractorQuery || "").trim().toLowerCase().replace(/ё/g, "е");
    const list = el("div", "contractor-list");
    portalContractors().filter((item) => {
      if (!needle) return true;
      const blob = `${item.name || ""} ${item.inn || ""}`.toLowerCase().replace(/ё/g, "е");
      return blob.includes(needle);
    }).forEach((item) => list.appendChild(contractorCard(item)));
    if (!list.childElementCount) list.appendChild(el("p", "", "Никого не нашлось."));
    page.appendChild(list);
    return page;
  }

  function contractorForm() {
    const form = el("form", "portal-form stack");
    const name = el("input", "");
    const inn = el("input", "");
    const bank = el("input", "");
    const bik = el("input", "");
    const ks = el("input", "");
    const rs = el("input", "");
    [[name, "Название"], [inn, "ИНН"], [bank, "Банк"], [bik, "БИК"], [ks, "к/с"], [rs, "р/с"]].forEach(([input, label]) => {
      input.placeholder = label;
      input.required = label === "Название";
    });
    const save = el("button", "btn", "Сохранить контрагента");
    save.type = "submit";
    form.append(name, inn, bank, bik, ks, rs, save);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!name.value.trim()) return;
      state.contractorAdded = state.contractorAdded || [];
      const record = {
        id: `player-${Date.now()}`,
        name: name.value.trim(),
        inn: inn.value.trim(),
        bank: bank.value.trim(),
        bik: bik.value.trim(),
        ks: ks.value.trim(),
        rs: rs.value.trim()
      };
      state.contractorAdded.unshift(record);
      if (window.Stage1 && typeof Stage1.onContractorAdd === "function") Stage1.onContractorAdd(record);
      state.contractorForm = false;
      persist();
      Desk.paint("portal");
    });
    return form;
  }

  function contractorCard(item) {
    const open = state.contractorOpen === item.id;
    const editing = state.contractorEditing === item.id;
    const card = el("article", open ? "contractor open" : "contractor");
    const toggle = el("button", "contractor-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    const main = el("span", "contractor-main");
    main.append(el("b", "", item.name || "Без названия"), el("span", "", item.inn ? `ИНН ${item.inn}` : "ИНН не указан"));
    const cue = el("span", "contractor-cue");
    cue.append(document.createTextNode(open ? "Скрыть реквизиты" : "Открыть реквизиты"), el("i", ""));
    toggle.append(main, cue);
    toggle.addEventListener("click", () => {
      state.contractorOpen = open ? "" : item.id;
      if (!open) state.contractorEditing = "";
      Desk.paint("portal");
    });
    card.appendChild(toggle);
    const details = el("div", "contractor-details");
    if (editing) {
      const bank = el("input", "");
      const bik = el("input", "");
      const ks = el("input", "");
      const rs = el("input", "");
      [[bank, "Банк", item.bank], [bik, "БИК", item.bik], [ks, "к/с", item.ks], [rs, "р/с", item.rs]].forEach(([input, label, value]) => {
        input.value = value || "";
        input.placeholder = label;
      });
      const save = el("button", "btn", "Сохранить");
      save.type = "button";
      save.addEventListener("click", () => {
        state.contractorEdits = state.contractorEdits || {};
        state.contractorEdits[item.id] = { bank: bank.value.trim(), bik: bik.value.trim(), ks: ks.value.trim(), rs: rs.value.trim() };
        state.contractorEditing = "";
        persist();
        Desk.paint("portal");
      });
      const cancel = el("button", "btn ghost", "Отмена");
      cancel.type = "button";
      cancel.addEventListener("click", () => {
        state.contractorEditing = "";
        Desk.paint("portal");
      });
      const row = el("div", "acts");
      row.append(save, cancel);
      details.append(bank, bik, ks, rs, row);
    } else {
      [["Банк", item.bank], ["БИК", item.bik], ["к/с", item.ks], ["р/с", item.rs]].forEach(([label, value]) => {
        details.append(el("em", "", label), el("span", "", value || "—"));
      });
      const edit = el("button", "btn ghost", "Редактировать");
      edit.type = "button";
      edit.addEventListener("click", () => {
        state.contractorOpen = item.id;
        state.contractorEditing = item.id;
        Desk.paint("portal");
      });
      details.appendChild(edit);
    }
    card.appendChild(details);
    return card;
  }

  function conductPayment(node) {
    if (!node) return;
    const bill = node.bill;
    const known = !bill && /УЧ-1042/i.test(node.name);
    const doc = (bill && bill.number) || (known ? "УЧ-1042" : node.name.replace(/\.[^.]+$/, ""));
    const who = (bill && bill.supplier) || (known ? "ООО «Северный контур»" : "По файлу");
    const money = bill ? billMoney(servicesTotal(bill)) : "";
    const sum = bill ? (money === "—" ? "—" : `${money} ₽`) : (known ? "186 400" : "—");
    const already = state.payments.some((item) => item.doc === doc || (node.artifactId && item.artifactId && item.artifactId === node.artifactId));
    const row = { date: "21.11.2026", who, doc, sum, status: "Проведено", artifactId: node.artifactId || "" };
    if (already) state.payNote = "Этот счёт уже проведён.";
    else {
      state.payments.unshift(row);
      state.payNote = "Оплата проведена.";
      if (known) Desk.addLedger("dir-pay", "Счёт УЧ-1042 проведён в портале по файлу с диска.", 3);
    }
    if (window.Stage1 && typeof Stage1.onInvoicePaid === "function") Stage1.onInvoicePaid(node, !already);
    state.payFile = null;
    coachDone("pay");
    persist();
    if (window.Stage1 && Stage1.sync) Stage1.sync();
    Desk.paint("portal");
    if (document.querySelector('.win[data-app="calendar"]')) Desk.paint("calendar");
  }

  function personLine(person) {
    return `${person.name} <${person.email}>`;
  }

  function meta(label, value) {
    const line = el("p", "meta");
    line.textContent = `${label}: ${value}`;
    return line;
  }

  function moveLetter(letter, folder) {
    if (folder === "gone") state.letters = state.letters.filter((item) => item.id !== letter.id);
    else letter.folder = folder;
    state.mailUi.folder = folder === "gone" ? "trash" : folder;
    state.mailUi.mode = "read";
    persist();
    renderDesk();
    Desk.applyIcons();
    Desk.refreshBadges();
    Desk.paint("mail");
  }

  function openFolder(id) {
    rememberDraft();
    state.mailUi.view = "mail";
    state.mailUi.folder = id;
    state.mailUi.mode = "read";
    state.mailUi.compose = null;
    Desk.paint("mail");
  }

  function beginCompose(extra) {
    rememberDraft();
    state.mailUi.view = "mail";
    state.mailUi.mode = "compose";
    state.mailUi.compose = Object.assign({ kind: "new", draftId: null, to: [], cc: [], subject: "", body: "", files: [], quote: "" }, extra || {});
    Desk.paint("mail");
  }

  function editDraft(letter) {
    const draft = letter.draft || {};
    state.mailUi.view = "mail";
    state.mailUi.folder = "drafts";
    state.mailUi.mode = "compose";
    state.mailUi.compose = {
      kind: draft.kind || "new",
      letterId: draft.letterId || null,
      draftId: letter.id,
      to: letter.to.slice(),
      cc: letter.cc.slice(),
      subject: letter.subject === "(без темы)" ? "" : letter.subject,
      body: draft.body || "",
      files: letter.files.slice(),
      quote: draft.quote || ""
    };
    Desk.paint("mail");
  }

  function composeHasText(compose) {
    return Boolean(compose && (compose.to.length || compose.cc.length || compose.subject.trim() || compose.body.trim() || compose.files.length));
  }

  function rememberDraft() {
    const compose = state.mailUi.compose;
    if (!compose) return;
    if (!composeHasText(compose)) {
      if (compose.draftId) state.letters = state.letters.filter((letter) => letter.id !== compose.draftId);
      persist();
      return;
    }
    let letter = compose.draftId && state.letters.find((item) => item.id === compose.draftId);
    if (!letter) {
      letter = { id: uid("draft") };
      state.letters.unshift(letter);
      compose.draftId = letter.id;
    }
    const author = me();
    const stamp = nowStamp();
    Object.assign(letter, {
      folder: "drafts",
      read: true,
      from: author,
      to: compose.to.slice(),
      cc: compose.cc.slice(),
      subject: compose.subject.trim() || "(без темы)",
      stamp,
      files: compose.files.slice(),
      thread: [{ author: author.name, email: author.email, stamp, text: compose.body }],
      draft: { kind: compose.kind, letterId: compose.letterId || null, quote: compose.quote || "", body: compose.body }
    });
    persist();
  }

  function startReply(letter, all) {
    beginCompose({
      kind: all ? "all" : "reply",
      letterId: letter.id,
      to: all ? peopleExceptMe(letter) : [letter.from],
      subject: letter.subject.startsWith("Re:") ? letter.subject : `Re: ${letter.subject}`,
      quote: letter.thread[letter.thread.length - 1].text
    });
  }

  function startForward(letter) {
    beginCompose({
      kind: "forward",
      subject: letter.subject.startsWith("Fwd:") ? letter.subject : `Fwd: ${letter.subject}`,
      files: letter.files.slice(),
      quote: letter.thread.map((part) => part.text).join("\n\n")
    });
  }

  function peopleExceptMe(letter) {
    const seen = new Set();
    return [letter.from, ...letter.to, ...letter.cc].filter((person) => {
      if (!person || person.email === me().email || seen.has(person.email)) return false;
      seen.add(person.email);
      return true;
    });
  }

  function composer() {
    const compose = state.mailUi.compose;
    const view = el("form", "compose-form");
    view.appendChild(el("h2", "", compose.kind === "new" ? "Новое письмо" : compose.subject || "Черновик"));
    view.append(addressField("Кому", compose.to, "to"), addressField("Копия", compose.cc, "cc"));
    const subject = document.createElement("input");
    subject.value = compose.subject;
    subject.placeholder = "Тема";
    subject.addEventListener("input", () => { compose.subject = subject.value; });
    const subjectRow = el("div", "field-row");
    subjectRow.append(el("span", "", "Тема"), subject);
    view.appendChild(subjectRow);
    const area = document.createElement("textarea");
    area.className = "compose-body";
    area.value = compose.body;
    area.placeholder = "Текст письма";
    area.rows = 10;
    area.addEventListener("input", () => { compose.body = area.value; });
    view.appendChild(area);
    if (compose.quote) view.appendChild(el("p", "quiet", compose.quote));
    const chips = el("div", "chips");
    compose.files.forEach((id) => {
      const file = state.nodes[id];
      if (!file) return;
      const chip = el("span", "chip");
      if (isPicture(file)) {
        const thumb = img(file.preview, "");
        thumb.className = "chip-photo";
        chip.appendChild(thumb);
      }
      const remove = el("button", "", "×");
      remove.type = "button";
      remove.addEventListener("click", () => {
        compose.files = compose.files.filter((item) => item !== id);
        Desk.paint("mail");
      });
      chip.append(el("span", "", file.name), remove);
      chips.appendChild(chip);
    });
    view.appendChild(chips);
    const acts = el("div", "acts");
    const attach = el("button", "btn ghost", "Приложить файл");
    attach.type = "button";
    attach.addEventListener("click", () => {
      state.pick = { kind: "attach" };
      state.browse.cols = ["docs"];
      state.browse.sel = null;
      state.cwd = "docs";
      Desk.openApp("files");
    });
    const draft = el("button", "btn ghost", "В черновики");
    draft.type = "button";
    draft.addEventListener("click", () => {
      rememberDraft();
      state.mailUi.folder = "drafts";
      state.mailUi.mode = "read";
      state.mailUi.compose = null;
      Desk.paint("mail");
    });
    const send = el("button", "btn", "Отправить");
    send.type = "submit";
    acts.append(attach, draft, send);
    view.appendChild(acts);
    view.addEventListener("submit", (event) => {
      event.preventDefault();
      sendMail();
    });
    return view;
  }

  function addressField(label, list, key) {
    const wrap = el("div", "");
    const row = el("div", "field-row");
    const input = document.createElement("input");
    input.placeholder = "Имя или почта";
    const chips = el("div", "chips");
    list.forEach((person) => chips.appendChild(chip(person, list)));
    input.addEventListener("input", () => showSuggest(wrap, input, list));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addTyped(list, input.value);
        input.value = "";
        Desk.paint("mail");
      }
    });
    row.append(el("span", "", label), input);
    wrap.append(row, chips);
    wrap.dataset.key = key;
    return wrap;
  }

  function chip(person, list) {
    const node = el("span", "chip");
    const remove = el("button", "", "×");
    remove.type = "button";
    remove.addEventListener("click", () => {
      const index = list.findIndex((item) => item.email === person.email);
      if (index >= 0) list.splice(index, 1);
      Desk.paint("mail");
    });
    node.append(el("span", "", person.email), remove);
    return node;
  }

  function showSuggest(wrap, input, list) {
    const old = wrap.querySelector(".suggest");
    if (old) old.remove();
    const query = input.value.trim().toLowerCase();
    if (!query) return;
    const found = CONTACTS.filter((person) => person.name.toLowerCase().includes(query) || person.email.includes(query)).slice(0, 5);
    if (!found.length) return;
    const box = el("div", "suggest");
    found.forEach((person) => {
      const button = el("button", "", `${person.name} · ${person.email}`);
      button.type = "button";
      button.addEventListener("click", () => {
        pushPerson(list, { name: person.name, email: person.email });
        Desk.paint("mail");
      });
      box.appendChild(button);
    });
    wrap.appendChild(box);
  }

  function addTyped(list, value) {
    const text = value.trim();
    if (!text) return;
    const found = CONTACTS.find((person) => person.email === text || person.name.toLowerCase() === text.toLowerCase());
    if (found) pushPerson(list, { name: found.name, email: found.email });
    else if (text.includes("@")) pushPerson(list, { name: text.split("@")[0], email: text });
  }

  function pushPerson(list, person) {
    if (!list.some((item) => item.email === person.email)) list.push(person);
  }

  function sendMail() {
    const compose = state.mailUi.compose;
    if (!compose.to.length || (!compose.body.trim() && !compose.files.length)) return;
    const author = me();
    const stamp = nowStamp();
    let conversation = null;
    if (compose.kind === "reply" || compose.kind === "all") {
      conversation = state.letters.find((item) => item.id === compose.letterId) || null;
      if (conversation) {
        conversation.thread.push({ author: author.name, email: author.email, stamp, text: compose.body });
        conversation.boxes = Array.from(new Set([...(conversation.boxes || [conversation.folder]), "sent"]));
        if (conversation.id === "director" && agrees(compose.body)) Desk.addLedger("dir-reply", "В ответе согласились заняться оплатой.", 1);
      }
    }
    if (!conversation) {
      conversation = {
        id: uid("mail"),
        folder: "sent",
        boxes: ["sent"],
        read: true,
        from: author,
        to: compose.to.slice(),
        cc: compose.cc.slice(),
        subject: compose.subject || "(без темы)",
        stamp,
        files: compose.files.slice(),
        thread: [{ author: author.name, email: author.email, stamp, text: compose.body }]
      };
      state.letters.unshift(conversation);
    }
    if (compose.draftId) state.letters = state.letters.filter((letter) => letter.id !== compose.draftId);
    conversation.sentFiles = compose.files.slice();
    if (window.Stage1) Stage1.onSent(conversation);
    const boxes = conversation.boxes || [conversation.folder];
    if (!boxes.includes(state.mailUi.folder) || state.mailUi.folder === "drafts") {
      state.mailUi.folder = boxes.includes("inbox") ? "inbox" : "sent";
    }
    state.mailUi.letter = conversation.id;
    state.mailUi.mode = "read";
    state.mailUi.view = "mail";
    state.mailUi.compose = null;
    persist();
    Desk.paint("mail");
    Desk.refreshBadges();
  }

  function agrees(text) {
    if (/не\s|откаж|подожд|свер|уточн|\?/.test(text)) return false;
    return /оплачу|переведу|отправлю деньги/.test(text);
  }

  function contactBook() {
    const view = el("div", "sheet");
    view.append(el("h2", "", "Контакты"), el("p", "", "Почту сотрудника можно взять отсюда и вписать в письмо. Подозрительное пересылают сами, в информационную безопасность."));
    const groups = [];
    CONTACTS.forEach((person) => {
      if (!groups.includes(person.dept)) groups.push(person.dept);
    });
    groups.forEach((dept) => {
      view.appendChild(el("h3", "", dept));
      CONTACTS.filter((person) => person.dept === dept).forEach((person) => {
        const row = el("div", "info-row");
        const photo = img(person.avatar);
        photo.className = "ava";
        const who = el("div", "");
        who.append(el("b", "", person.name), el("div", "meta", person.email));
        const write = el("button", "btn ghost", "Написать");
        write.type = "button";
        write.addEventListener("click", () => {
          beginCompose({ to: [{ name: person.name, email: person.email }] });
        });
        row.append(photo, who, write);
        view.appendChild(row);
      });
    });
    return view;
  }

  function dress(win) {
    if (win.dataset.dressed) return;
    win.dataset.dressed = "1";
    const bar = win.querySelector(".win-bar");
    const close = bar.querySelector(".close");
    const max = el("button", "win-btn", "□");
    max.type = "button";
    max.setAttribute("aria-label", "На весь экран");
    max.addEventListener("click", () => {
      const on = win.classList.toggle("max");
      max.textContent = on ? "❐" : "□";
    });
    close.before(max);
    ["e", "s", "se"].forEach((dir) => {
      const grip = el("i", `grip ${dir}`);
      grip.addEventListener("pointerdown", (event) => resize(event, win, dir, max));
      win.appendChild(grip);
    });
  }

  function resize(event, win, dir, max) {
    event.stopPropagation();
    win.classList.remove("max");
    max.textContent = "□";
    const start = { x: event.clientX, y: event.clientY, w: win.offsetWidth, h: win.offsetHeight };
    Desk.pointerDrag(event, (ev) => {
      if (dir !== "s") win.style.width = `${Math.max(460, start.w + ev.clientX - start.x)}px`;
      if (dir !== "e") win.style.height = `${Math.max(300, start.h + ev.clientY - start.y)}px`;
    });
  }

  window.NordCoach = { vpn: offerVpnCoach, pay: offerPayCoach };
  function bootPhone() {
    if (!state.phone || typeof state.phone !== "object") state.phone = { open: false, sms: [] };
    if (!Array.isArray(state.phone.sms)) state.phone.sms = [];
    const desk = document.getElementById("desk");
    if (!desk || document.getElementById("phoneBtn")) return;
    const button = document.createElement("button");
    button.id = "phoneBtn";
    button.type = "button";
    button.setAttribute("aria-label", "Телефон");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2"></rect><path d="M11 18.5h2"></path></svg><i id="phoneBadge" hidden>0</i>';
    button.addEventListener("click", () => {
      const unread = (state.phone.sms || []).some((item) => !item.read);
      state.phone.open = !state.phone.open;
      if (state.phone.open) {
        state.phone.app = unread ? "sms" : "home";
        armPhoneIdle();
      } else window.clearTimeout(phoneIdleTimer);
      if (state.phone.open && state.phone.app === "sms") state.phone.sms.forEach((item) => { item.read = true; });
      persist();
      paintPhone();
    });
    const panel = document.createElement("aside");
    panel.id = "phone";
    panel.hidden = true;
    ["pointerdown", "keydown", "wheel", "input", "scroll"].forEach((type) => {
      panel.addEventListener(type, armPhoneIdle, true);
    });
    desk.append(button, panel);
    paintPhone();
  }

  function playerPhone() {
    if (window.NordEnvironment && typeof NordEnvironment.phone === "function") return NordEnvironment.phone();
    return "+7 916 450-12-08";
  }

  function phoneContact(title, sub, faceName, face) {
    const row = el("div", "phone-contact");
    const text = el("div", "");
    text.append(el("b", "", title), el("small", "", sub));
    row.append(tgFace(faceName || title, face), text);
    return row;
  }

  let phoneIdleTimer = 0;

  function armPhoneIdle() {
    window.clearTimeout(phoneIdleTimer);
    if (!state.phone || !state.phone.open) return;
    phoneIdleTimer = window.setTimeout(() => {
      phoneIdleTimer = 0;
      if (!state.phone || !state.phone.open) return;
      state.phone.open = false;
      persist();
      paintPhone();
    }, 15000);
  }

  function buzzPhone() {
    const button = document.getElementById("phoneBtn");
    if (!button) return;
    button.classList.remove("buzz");
    void button.offsetWidth;
    button.classList.add("buzz");
    window.setTimeout(() => button.classList.remove("buzz"), 1600);
  }

  function paintPhone() {
    const phone = state.phone || { open: false, sms: [], app: "home" };
    if (!phone.app) phone.app = "home";
    if (phone.app === "dial") phone.app = "book";
    const unread = (phone.sms || []).filter((item) => !item.read).length;
    const badge = document.getElementById("phoneBadge");
    const button = document.getElementById("phoneBtn");
    const panel = document.getElementById("phone");
    if (!badge || !button || !panel) return;
    badge.hidden = unread < 1;
    badge.textContent = unread > 9 ? "9+" : String(unread);
    button.classList.toggle("hot", unread > 0);
    panel.hidden = !phone.open;
    if (!phone.open) return;
    panel.replaceChildren();
    const shell = el("div", "phone-shell");
    const screen = el("div", "phone-screen");
    if (phone.app === "home") {
      const apps = el("div", "phone-apps");
      [["sms", "СМС", "СМС"], ["book", "Контакты", "Кн"]].forEach(([id, title, mark]) => {
        const app = el("button", `phone-app ${id}`, "");
        app.type = "button";
        const icon = el("i", "", mark);
        if (id === "sms" && unread) icon.appendChild(el("b", "", unread > 9 ? "9+" : String(unread)));
        app.append(icon, el("span", "", title));
        app.addEventListener("click", () => {
          phone.app = id;
          if (id === "sms") phone.sms.forEach((item) => { item.read = true; });
          persist();
          paintPhone();
        });
        apps.appendChild(app);
      });
      screen.appendChild(apps);
    } else if (phone.app === "book") {
      const head = el("div", "phone-head");
      const back = el("button", "phone-back", "‹");
      back.type = "button";
      back.setAttribute("aria-label", "Назад");
      back.addEventListener("click", () => { phone.app = "home"; paintPhone(); });
      head.append(back, el("b", "", "Контакты"));
      const list = el("div", "phone-book");
      list.appendChild(phoneContact("Мой телефон", playerPhone(), "Я", ""));
      tgBook(tgBag()).forEach((person) => list.appendChild(phoneContact(person.name || "Без имени", person.handle ? `@${person.handle}` : "", person.name, person.avatar)));
      screen.append(head, list);
    } else {
      const head = el("div", "phone-head");
      const back = el("button", "phone-back", "‹");
      back.type = "button";
      back.setAttribute("aria-label", "Назад");
      back.addEventListener("click", () => { phone.app = "home"; paintPhone(); });
      head.append(back, el("b", "", "СМС"));
      const list = el("div", "phone-sms");
      orderSms(phone.sms);
      if (!(phone.sms || []).length) list.appendChild(el("p", "", "Пока пусто. Коды подтверждения придут сюда."));
      (phone.sms || []).forEach((item) => {
        const card = el("article", "sms");
        card.append(el("b", "", item.from || "СМС"), el("p", "", item.text || ""), el("small", "", item.at || ""));
        list.appendChild(card);
      });
      screen.append(head, list);
      window.requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
    }
    shell.appendChild(screen);
    panel.appendChild(shell);
  }

  function orderSms(list) {
    if (!Array.isArray(list) || !list.length) return;
    if (!list.some((item) => item && item.ts)) {
      list.reverse();
      list.forEach((item, index) => { if (item) item.ts = index + 1; });
      return;
    }
    list.sort((a, b) => (Number(a && a.ts) || 0) - (Number(b && b.ts) || 0));
  }

  function pushSms(message) {
    if (!state.phone) state.phone = { open: false, sms: [] };
    if (!Array.isArray(state.phone.sms)) state.phone.sms = [];
    const open = !!(state.phone && state.phone.open && state.phone.app === "sms");
    orderSms(state.phone.sms);
    state.phone.sms.push({
      id: uid("sms"),
      from: message && message.from ? String(message.from) : "СМС",
      text: message && message.text ? String(message.text) : "",
      at: nowStamp(),
      ts: gameMs(),
      read: open
    });
    persist();
    paintPhone();
    buzzPhone();
  }

  if (window.Desk) window.Desk.sms = pushSms;
  window.Workplace = { paint, dress, boot, openChannel, changeGroup, applyLevelChannels, channelTitle, tgUnread, communitySay, communityApply, openCommunity: tgFocus, sms: pushSms, arriveSubscribers, leaveSubscribers, fillComments: tgFillComments, tickReach, planPoll, tickPolls, downloadStock };
  boot();
}());

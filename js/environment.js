(function () {
  const KEY = "nord-environment-v1";
  const HOME = "env-company";
  const PLAYER_PHONE = "+7 916 450-12-08";

  const FACES = [
    { group: "Мужские", file: "assets/people/man_5.png" },
    { group: "Мужские", file: "assets/people/man_6.png" },
    { group: "Женские", file: "assets/people/woman_4.png" },
    { group: "Женские", file: "assets/people/woman_5.png" },
    { group: "Женские", file: "assets/people/woman_6.png" },
    { group: "Животные", file: "assets/people/animal_cat.jpg" },
    { group: "Животные", file: "assets/people/animal_fox.jpg" },
    { group: "Животные", file: "assets/people/animal_owl.jpg" },
    { group: "Животные", file: "assets/people/animal_dog.jpg" },
    { group: "Знаки", file: "assets/people/abstract_ring.jpg" },
    { group: "Знаки", file: "assets/people/abstract_sun.jpg" }
  ];

  const STOCK = [
    { id: "office-morning", file: "assets/desktop_wallpapers_6pack/wall_office_morning.jpg", name: "Утро в офисе", category: "Офис", about: "Светлый офис утром: рабочий стол у окна, мягкий дневной свет, людей нет." },
    { id: "office-evening", file: "assets/desktop_wallpapers_6pack/wall_office_evening.jpg", name: "Вечер в офисе", category: "Офис", about: "Офис вечером: тёплые лампы, пустые столы, за окном темно." },
    { id: "home", file: "assets/desktop_wallpapers_6pack/wall_home.jpg", name: "Дома", category: "Дом", about: "Жилая комната, домашний свет, мебель, людей нет." },
    { id: "pale", file: "assets/desktop_wallpapers_6pack/wall_light.jpg", name: "Светлая стена", category: "Свет", about: "Почти белая светлая поверхность, мало деталей." },
    { id: "warm", file: "assets/desktop_wallpapers_6pack/wall_warm.jpg", name: "Тёплый свет", category: "Свет", about: "Тёплый янтарный свет и мягкие тени, без людей и текста." },
    { id: "dark", file: "assets/desktop_wallpapers_6pack/wall_dark.jpg", name: "Тёмная комната", category: "Ночь", about: "Тёмное помещение, мало света, ночная сцена без людей." }
  ];

  const APPS = [
    { id: "mail", title: "Почта", icon: "assets/icons/icon-mail.png" },
    { id: "messenger", title: "Сообщения", icon: "assets/icons/icon-messenger.png" },
    { id: "community", title: "Сообщество", icon: "assets/icons/icon-messenger.png" },
    { id: "browser", title: "Браузер", icon: "assets/icons/icon-browser.png" },
    { id: "files", title: "Файлы", icon: "assets/icons/icon-files.png" },
    { id: "calendar", title: "Календарь", icon: "assets/icons/icon-calendar.png" },
    { id: "security", title: "Безопасность", icon: "assets/icons/icon-security.png" },
    { id: "portal", title: "Портал", icon: "assets/icons/icon-portal.png" },
    { id: "vpn", title: "VPN", icon: "assets/icons/icon-vpn.svg" }
  ];

  const ONBOARD = [
    { group: "Приветствие", id: "helloKicker", label: "Надзаголовок", value: "НОРД" },
    { group: "Приветствие", id: "helloTitle", label: "Заголовок", value: "Твой рабочий день" },
    { group: "Приветствие", id: "helloLead", label: "Текст", rows: 2, value: "Имя, фамилия и портрет. Дальше компьютер включится сам." },
    { group: "Приветствие", id: "helloStart", label: "Кнопка", value: "Дальше" },
    { group: "Имя и аватар", id: "whoKicker", label: "Надзаголовок", value: "Кто ты" },
    { group: "Имя и аватар", id: "whoTitle", label: "Заголовок", value: "Как к вам обращаться" },
    { group: "Имя и аватар", id: "whoLead", label: "Текст", rows: 2, value: "Имя, фамилия и портрет, которым тебя увидят." },
    { group: "Имя и аватар", id: "namePlaceholder", label: "Поле имени", value: "Имя" },
    { group: "Имя и аватар", id: "surnamePlaceholder", label: "Поле фамилии", value: "Фамилия" },
    { group: "Имя и аватар", id: "nameError", label: "Ошибка", value: "Имя и фамилия — только буквы, не короче двух." },
    { group: "Имя и аватар", id: "avatarLead", label: "Подпись к портретам", value: "Эти портреты свободны." },
    { group: "Имя и аватар", id: "whoNext", label: "Кнопка", value: "Дальше" },
    { group: "После загрузки", id: "welcomeKicker", label: "Надзаголовок", value: "НОРД" },
    { group: "После загрузки", id: "welcomeTitle", label: "Заголовок, {имя} подставит имя", value: "{имя}, добро пожаловать" },
    { group: "После загрузки", id: "welcomeButton", label: "Кнопка", value: "К рабочему столу" }
  ];

  function emptyItem(id, name) {
    return { id: id || HOME, name: name || "Компания", apps: {}, scales: [] };
  }

  function normalize(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const list = Array.isArray(source.list) ? source.list.filter((item) => item && item.id) : [];
    list.forEach((item) => {
      item.name = String(item.name || "").trim() || "Окружение";
      item.description = String(item.description || "");
      item.apps = item.apps && typeof item.apps === "object" ? item.apps : {};
      item.scales = Array.isArray(item.scales) ? item.scales : [];
      item.scenarioOrder = Array.isArray(item.scenarioOrder) ? item.scenarioOrder.map(String) : [];
    });
    const current = list.some((item) => item.id === source.current) ? source.current : (list[0] ? list[0].id : "");
    return { current, list };
  }

  function readRoot() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || ""); } catch (err) { raw = null; }
    if (!raw || typeof raw !== "object") return { current: "", list: [] };
    if (!Array.isArray(raw.list)) {
      return normalize({
        current: HOME,
        list: [Object.assign(emptyItem(), { apps: raw.apps || {}, scales: raw.scales || [] })]
      });
    }
    return normalize(raw);
  }

  function writeRoot(root) {
    localStorage.setItem(KEY, JSON.stringify(normalize(root)));
  }

  function currentItem(root) {
    const data = root || readRoot();
    if (!data.list.length) return null;
    return data.list.find((item) => item.id === data.current) || data.list[0];
  }

  function snapshot(item) {
    return {
      id: item.id,
      name: item.name,
      description: item.description || "",
      apps: item.apps,
      scales: (item.scales || []).map((scale) => Object.assign({}, scale)),
      onboard: Object.assign({}, item.onboard || {}),
      scenarioOrder: (item.scenarioOrder || []).slice(),
      directory: clone(shapeDirectory(item.directory)),
      phone: String(item.phone || "").trim() || PLAYER_PHONE,
      stock: stockState(item)
    };
  }

  function read() {
    ensure();
    return snapshot(currentItem());
  }

  function peek(id) {
    const root = readRoot();
    const item = root.list.find((entry) => entry.id === id) || currentItem(root);
    ensure(item.id);
    const next = readRoot();
    return snapshot(next.list.find((entry) => entry.id === item.id) || currentItem(next));
  }

  function write(data) {
    const root = readRoot();
    const item = root.list.find((entry) => entry.id === (data && data.id || root.current));
    if (!item) return;
    if (data.apps) item.apps = data.apps;
    if (data.scales) item.scales = data.scales;
    if (data.name != null) item.name = String(data.name).trim() || item.name;
    if (data.description != null) item.description = String(data.description);
    if (data.phone != null) item.phone = String(data.phone).trim() || PLAYER_PHONE;
    if (data.onboard && typeof data.onboard === "object") item.onboard = data.onboard;
    if (Array.isArray(data.scenarioOrder)) item.scenarioOrder = data.scenarioOrder.map(String);
    if (data.stock && typeof data.stock === "object") item.stock = data.stock;
    if (data.directory && typeof data.directory === "object") {
      item.directory = shapeDirectory(data.directory);
      item.directory.v = 1;
      item.directory.portalReady = true;
    }
    writeRoot(root);
  }

  function currentId() {
    return readRoot().current;
  }

  function list() {
    return readRoot().list.map((item) => ({ id: item.id, name: item.name }));
  }

  function select(id) {
    const root = readRoot();
    if (!root.list.some((item) => item.id === id)) return;
    root.current = id;
    writeRoot(root);
  }

  function create(name) {
    const root = readRoot();
    const item = emptyItem(`env${Date.now().toString(36)}`, String(name || "").trim() || "Новое окружение");
    root.list.push(item);
    root.current = item.id;
    writeRoot(root);
    return { id: item.id, name: item.name };
  }

  function remove(id) {
    const root = readRoot();
    root.list = root.list.filter((item) => item.id !== id);
    if (!root.list.some((item) => item.id === root.current)) root.current = root.list[0] ? root.list[0].id : "";
    writeRoot(root);
    return true;
  }

  function freshId(prefix) {
    return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  function pack(id, scenarios) {
    ensure(id);
    const item = readRoot().list.find((entry) => entry.id === id) || currentItem();
    return {
      kind: "nord-project",
      version: 1,
      name: item.name,
      description: item.description || "",
      apps: item.apps || {},
      scales: item.scales || [],
      onboard: item.onboard || {},
      scenarioOrder: (item.scenarioOrder || []).slice(),
      directory: clone(shapeDirectory(item.directory)),
      phone: String(item.phone || "").trim() || PLAYER_PHONE,
      stock: stockState(item),
      scenarios: (scenarios || []).map((level) => ({
        id: level.id,
        name: level.name || "Сценарий",
        savedAt: level.savedAt || Date.now(),
        diagram: level.diagram || { nodes: [], edges: [] }
      }))
    };
  }

  function adopt(data) {
    if (!data || data.kind !== "nord-project") throw new Error("Это не файл проекта");
    const root = readRoot();
    const id = freshId("env");
    const source = Array.isArray(data.scenarios) ? data.scenarios : [];
    const scenarios = source.map((level, index) => ({
      id: freshId("lvl"),
      name: String(level && level.name || "Сценарий").trim() || "Сценарий",
      savedAt: Date.now() + index,
      env: id,
      diagram: level && level.diagram && typeof level.diagram === "object" ? level.diagram : { nodes: [], edges: [] }
    }));
    const byOld = new Map();
    source.forEach((level, index) => {
      if (level && level.id) byOld.set(String(level.id), scenarios[index].id);
    });
    const mapped = (Array.isArray(data.scenarioOrder) ? data.scenarioOrder : []).map((old) => byOld.get(String(old))).filter(Boolean);
    const item = {
      id,
      name: String(data.name || "Проект").trim() || "Проект",
      description: String(data.description || ""),
      apps: data.apps && typeof data.apps === "object" ? data.apps : {},
      scales: Array.isArray(data.scales) ? data.scales : [],
      onboard: data.onboard && typeof data.onboard === "object" ? data.onboard : {},
      scenarioOrder: mapped.length ? mapped : scenarios.map((level) => level.id),
      directory: shapeDirectory(data.directory),
      phone: String(data.phone || "").trim() || PLAYER_PHONE,
      stock: data.stock && typeof data.stock === "object" ? data.stock : stockState(null)
    };
    item.directory.v = 1;
    item.directory.portalReady = true;
    root.list.push(item);
    root.current = id;
    writeRoot(root);
    return { id, scenarios };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value == null ? null : value));
  }

  const COMPANY_PEOPLE = [
    ["p-irina", "Ирина Лебедева", "i.lebedeva@nord.example", true, "Руководство"],
    ["p-sergey", "Сергей Плотников", "s.plotnikov@nord.example", true, "IT"],
    ["p-marina", "Марина Котова", "m.kotova@nord.example", true, "Финансы"],
    ["p-kirill", "Кирилл Антонов", "k.antonov@nord.example", true, "Информационная безопасность"],
    ["p-support", "Поддержка IT", "it-support@nord.example", true, "IT"],
    ["p-olga", "Ольга Репина", "o.repina@nord.example", true, "Кадры"],
    ["p-oleg", "Олег Березин", "o.berezin@nord-portal.example", false, ""],
    ["p-ilya", "Илья Фомин", "i.fomin@nord-portal.example", false, ""]
  ].map(([id, name, email, employee, dept]) => ({ id, name, email, employee, dept }));

  function companyChannels(people) {
    const byEmail = {};
    people.forEach((human) => { byEmail[human.email] = human.id; });
    const pick = (emails) => emails.map((email) => byEmail[email]).filter(Boolean);
    const staff = people.filter((human) => human.employee !== false).map((human) => human.id);
    return [
      { id: "c-general", title: "общий", topic: "Новости компании, без рабочих файлов", members: staff },
      { id: "c-sales", title: "продажи", topic: "Сделки и счета клиентов", members: pick(["m.sokolov@nord.example"]) },
      { id: "c-projects", title: "проектный-офис", topic: "Планёрки и сроки", members: pick(["m.kotova@nord.example", "p.orlov@nord.example"]) },
      { id: "c-it", title: "it", topic: "Доступ, обновления, сбои", members: pick(["s.plotnikov@nord.example"]) },
      { id: "c-hr", title: "кадры", topic: "Отпуска и данные сотрудников", members: pick(["o.repina@nord.example"]) }
    ];
  }

  function mentorPerson() {
    return {
      id: "tg-darya",
      name: "Дарья Левина",
      handle: "darya",
      status: "на связи",
      bio: "Наставник. Помогает собрать сообщество и держать его в безопасности.",
      contact: true,
      prompt: "Тебя зовут Дарья Левина, ты наставник игрока. Помогаешь придумать сообщество и вести его спокойно: не публиковать адрес, школу и документы, не открывать странные ссылки, не верить срочным просьбам от незнакомых. Говоришь коротко, по-доброму и по делу. Не пугаешь и не просишь личные данные."
    };
  }

  function companyCommunity() {
    return {
      people: [
        { id: "tg-anya", name: "Аня Волкова", handle: "anya", contact: true, status: "была недавно", bio: "Ищу историю своего края.", prompt: "Тебе около 16. Интересуешься краеведением и историями людей. Пишешь тепло и коротко, можешь спросить, откуда человек. Не давишь и не просишь адрес, школу и документы." },
        { id: "tg-timur", name: "Тимур Сафин", handle: "timur", contact: true, status: "был недавно", bio: "Волонтёр поискового отряда.", prompt: "Ты волонтёр поискового отряда. Говоришь спокойно и по делу: про поиск, память и аккуратность в переписке. Не просишь адрес, школу и документы." },
        mentorPerson()
      ],
      channels: []
    };
  }

  function shapeDirectory(raw) {
    const dir = raw && typeof raw === "object" ? raw : {};
    const community = dir.community && typeof dir.community === "object" ? dir.community : {};
    const portal = dir.portal && typeof dir.portal === "object" ? dir.portal : {};
    return {
      v: 1,
      portalReady: dir.portalReady === true,
      people: Array.isArray(dir.people) ? dir.people : [],
      channels: Array.isArray(dir.channels) ? dir.channels : [],
      community: {
        people: Array.isArray(community.people) ? community.people : [],
        channels: Array.isArray(community.channels) ? community.channels : []
      },
      portal: {
        contractors: Array.isArray(portal.contractors) ? portal.contractors : [],
        invoices: Array.isArray(portal.invoices) ? portal.invoices : []
      }
    };
  }

  function readJson(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "");
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function harvest(item) {
    const byId = new Map(item.directory.people.map((human) => [human.id, human]));
    const diagrams = [];
    const scratch = readJson("nord-construct-v1");
    if (scratch && Array.isArray(scratch.people)) diagrams.push(scratch);
    const levels = readJson("nord-levels-v1");
    if (Array.isArray(levels)) {
      levels.forEach((level) => {
        if (!level || !level.diagram || (level.env || HOME) !== item.id) return;
        diagrams.push(level.diagram);
      });
    }
    if (item.id === HOME) {
      const builtin = (window.NORD_BUILTIN_LEVELS || []).find((level) => level && level.id === "lvl-invoice-fraud");
      if (builtin && builtin.diagram) diagrams.unshift(builtin.diagram);
    }
    diagrams.forEach((diagram) => {
      (diagram.people || []).forEach((human) => {
        if (human && byId.has(human.id)) Object.assign(byId.get(human.id), human);
      });
      const settings = diagram.settings || {};
      if (Array.isArray(settings.channels)) item.directory.channels = clone(settings.channels);
      if (settings.community && Array.isArray(settings.community.people)) {
        item.directory.community = {
          people: clone(settings.community.people),
          channels: Array.isArray(settings.community.channels) ? clone(settings.community.channels) : []
        };
        if (!item.directory.community.people.some((human) => human.id === "tg-darya")) {
          item.directory.community.people.push(mentorPerson());
        }
      }
    });
  }

  function portalSeed() {
    const data = window.NordPortalData || {};
    const contractors = Array.isArray(data.contractors) ? data.contractors : [];
    const invoices = Array.isArray(data.invoices) ? data.invoices : [];
    return {
      contractors: contractors.map((item, index) => Object.assign({ id: `base:${index}` }, item)),
      invoices: invoices.map((item, index) => Object.assign({ id: `base:${index}`, status: item.status || "Проведено" }, item))
    };
  }

  function companyDirectory() {
    const people = clone(COMPANY_PEOPLE);
    return shapeDirectory({
      v: 1,
      people,
      channels: companyChannels(people),
      community: companyCommunity(),
      portal: { contractors: [], invoices: [] }
    });
  }

  function ensure(id) {
    const root = readRoot();
    const item = root.list.find((entry) => entry.id === (id || root.current)) || root.list[0];
    if (!item) return clone(shapeDirectory({}));
    let dirty = false;
    if (!item.directory || item.directory.v !== 1) {
      item.directory = item.id === HOME ? companyDirectory() : shapeDirectory({});
      if (item.id === HOME) harvest(item);
      item.directory.v = 1;
      dirty = true;
    } else {
      item.directory = shapeDirectory(item.directory);
    }
    if (item.id === HOME && !item.directory.portalReady && window.NordPortalData) {
      const portal = portalSeed();
      if (!item.directory.portal.contractors.length) item.directory.portal.contractors = portal.contractors;
      if (!item.directory.portal.invoices.length) item.directory.portal.invoices = portal.invoices;
      item.directory.portalReady = true;
      dirty = true;
    }
    if (!String(item.phone || "").trim()) {
      item.phone = PLAYER_PHONE;
      dirty = true;
    }
    if (dirty) writeRoot(root);
    return clone(item.directory);
  }

  function directory(id) {
    return ensure(id);
  }

  function appOn(item, id) {
    const custom = (item.apps || {})[id] || {};
    return id === "community" ? custom.on === true : custom.on !== false;
  }

  function books(id) {
    const root = readRoot();
    const item = root.list.find((entry) => entry.id === (id || root.current)) || root.list[0];
    if (!item) return { mail: true, messenger: true, community: false, portal: true };
    return {
      mail: appOn(item, "mail"),
      messenger: appOn(item, "messenger"),
      community: appOn(item, "community"),
      portal: appOn(item, "portal")
    };
  }

  function emptyRefine() {
    return {
      v: 1,
      people: { hide: [], add: [] },
      channels: { hide: [], add: [] },
      community: { people: { hide: [], add: [] }, channels: { hide: [], add: [] } }
    };
  }

  function bag(value) {
    return {
      hide: Array.isArray(value && value.hide) ? value.hide.map(String) : [],
      add: Array.isArray(value && value.add) ? value.add : []
    };
  }

  function normalizeRefine(raw) {
    const refine = raw || {};
    const community = refine.community || {};
    return {
      v: 1,
      people: bag(refine.people),
      channels: bag(refine.channels),
      community: { people: bag(community.people), channels: bag(community.channels) }
    };
  }

  function pair(base, stored) {
    if (!Array.isArray(stored)) return { hide: [], add: [] };
    const baseIds = new Set(base.map((item) => item && item.id).filter(Boolean));
    const have = new Set(stored.map((item) => item && item.id).filter(Boolean));
    return {
      hide: base.filter((item) => item && item.id && !have.has(item.id)).map((item) => item.id),
      add: stored.filter((item) => item && item.id && !baseIds.has(item.id)).map(clone)
    };
  }

  function inferRefine(base, diagram) {
    const settings = diagram && diagram.settings || {};
    if (settings.refine && settings.refine.v === 1) return normalizeRefine(settings.refine);
    const community = settings.community;
    const people = Array.isArray(diagram && diagram.people) && diagram.people.length ? diagram.people : null;
    return normalizeRefine({
      v: 1,
      people: pair(base.people, people),
      channels: pair(base.channels, Array.isArray(settings.channels) ? settings.channels : null),
      community: {
        people: pair(base.community.people, community && Array.isArray(community.people) ? community.people : null),
        channels: pair(base.community.channels, community && Array.isArray(community.channels) ? community.channels : null)
      }
    });
  }

  function applyList(base, refine) {
    const hide = new Set((refine && refine.hide) || []);
    const list = (base || []).filter((item) => item && !hide.has(item.id)).map(clone);
    ((refine && refine.add) || []).forEach((item) => {
      if (!item || !item.id || list.some((row) => row.id === item.id)) return;
      list.push(item);
    });
    return list;
  }

  function resolve(id, diagram) {
    const base = ensure(id);
    const refine = inferRefine(base, diagram || {});
    return {
      refine,
      people: applyList(base.people, refine.people),
      channels: applyList(base.channels, refine.channels),
      community: {
        people: applyList(base.community.people, refine.community.people),
        channels: applyList(base.community.channels, refine.community.channels)
      },
      portal: base.portal
    };
  }

  function faceGroups() {
    const groups = {};
    FACES.forEach((face) => {
      if (!groups[face.group]) groups[face.group] = [];
      groups[face.group].push(face.file);
    });
    return groups;
  }

  function stockState(item) {
    const raw = item && item.stock && typeof item.stock === "object" ? item.stock : {};
    const categories = Array.isArray(raw.categories) ? raw.categories.map((name) => String(name || "").trim()).filter(Boolean) : [];
    return {
      url: String(raw.url || "").trim() || "https://stock.nord.example",
      title: String(raw.title || "").trim() || "Кадр",
      categories: categories.length ? categories : ["Офис", "Дом", "Свет", "Ночь"],
      images: raw.images && typeof raw.images === "object" ? raw.images : {}
    };
  }

  function stockCards(item) {
    const stock = stockState(item || currentItem());
    return STOCK.map((base) => {
      const over = stock.images[base.id] || {};
      return {
        id: base.id,
        file: base.file,
        name: base.name,
        category: String(over.category || base.category || stock.categories[0] || "").trim(),
        about: over.about != null ? String(over.about) : base.about,
        on: over.on !== false
      };
    });
  }

  function stockSite() {
    const item = currentItem();
    const stock = stockState(item);
    return {
      url: stock.url,
      title: stock.title,
      categories: stock.categories.slice(),
      images: stockCards(item).filter((card) => card.on)
    };
  }

  function phone() {
    const item = currentItem();
    return String(item && item.phone || "").trim() || PLAYER_PHONE;
  }

  function app(id) {
    const base = APPS.find((item) => item.id === id);
    if (!base) return null;
    const current = currentItem();
    if (!current) {
      return { id: base.id, title: base.title, icon: base.icon, on: id !== "community", desk: true };
    }
    const custom = (current.apps || {})[id] || {};
    const title = String(custom.title || "").trim() || base.title;
    const on = id === "community" ? custom.on === true : custom.on !== false;
    return { id: base.id, title, icon: base.icon, on, desk: true };
  }

  function deskApps() {
    return APPS.map((item) => app(item.id)).filter((item) => item.on);
  }

  function onboardText(id) {
    const field = ONBOARD.find((item) => item.id === id);
    const current = currentItem();
    const custom = (current && current.onboard || {})[id];
    if (typeof custom === "string" && custom.trim()) return custom;
    return field ? field.value : "";
  }

  function onboardFields() {
    const current = currentItem();
    const custom = current && current.onboard || {};
    return ONBOARD.map((field) => ({
      id: field.id,
      group: field.group,
      label: field.label,
      rows: field.rows || 1,
      fallback: field.value,
      value: typeof custom[field.id] === "string" && custom[field.id].trim() ? custom[field.id] : field.value
    }));
  }

  function scales() {
    const current = currentItem();
    return ((current && current.scales) || []).filter((item) => item && item.id).map((item) => ({
      id: item.id,
      name: String(item.name || "").trim() || "Шкала",
      start: Number.isFinite(Number(item.start)) ? Number(item.start) : 0
    }));
  }

  window.NordEnvironment = {
    APPS, HOME, read, write, peek, app, deskApps, scales, onboardText, onboardFields, list, select, create, remove, currentId, pack, adopt, directory, books, resolve, emptyRefine, phone, faceGroups, stockCards, stockSite
  };
}());

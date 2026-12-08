(function onboard() {
  const desk = window.Desk;
  if (!desk || desk.state.onboardingDone) return;

  const { state, persist, paintWho, applyIcons, paintNotes, refreshBadges, ROLES } = desk;
  const root = document.getElementById("onboard");
  const installIds = ["mail", "messenger", "browser", "files", "calendar", "portal", "vpn"];
  let step = 0;
  let hintTimer = 0;
  let passwordLabel = "";

  const apps = [
    ["mail", "Почта", "assets/icons/icon-mail.png"],
    ["messenger", "Сообщения", "assets/icons/icon-messenger.png"],
    ["browser", "Браузер", "assets/icons/icon-browser.png"],
    ["files", "Файлы", "assets/icons/icon-files.png"],
    ["calendar", "Календарь", "assets/icons/icon-calendar.png"],
    ["portal", "Портал", "assets/icons/icon-portal.png"],
    ["vpn", "VPN", "assets/icons/icon-vpn.svg"]
  ];

  const project = !!window.NordEnvironment;
  const stage = window.NORD_STAGE === "1" && !project;
  root.hidden = false;
  draw();

  function line(id, fallback) {
    const custom = window.NordEnvironment && NordEnvironment.onboardText && NordEnvironment.onboardText(id);
    return custom || fallback;
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(label, onClick) {
    const node = el("button", "btn", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function crack(value) {
    const words = value.trim().split(/[\s-]+/).filter(Boolean);
    const mixed = /[a-zа-яё]/i.test(value) && /\d/.test(value);
    if (!value.trim()) return { label: line("crackEmpty", "пока пусто"), rank: 0 };
    if ((words.length >= 3 && value.trim().length >= 10) || (value.length >= 12 && mixed)) return { label: line("crackYears", "несколько лет"), rank: 4 };
    if (value.length >= 10) return { label: line("crackMonths", "несколько месяцев"), rank: 3 };
    if (value.length >= 8) return { label: line("crackDay", "около дня"), rank: 2 };
    if (value.length >= 6) return { label: line("crackHours", "пара часов"), rank: 1 };
    return { label: line("crackSeconds", "несколько секунд"), rank: 0 };
  }

  function leaveBoot() {
    document.getElementById("desk").classList.remove("booting", "show-tray");
    document.getElementById("tray").hidden = true;
  }

  function draw() {
    window.clearTimeout(hintTimer);
    leaveBoot();
    root.className = "";
    root.replaceChildren();
    if (project) {
      drawProject();
      return;
    }
    if (stage && step <= 3) {
      root.classList.add("osload");
      if (step < 3) root.classList.add("has-card");
      const gif = document.createElement("img");
      gif.src = "assets/brand/boot.gif?v=40";
      gif.alt = "";
      gif.className = "boot-gif";
      root.appendChild(gif);
      if (step === 3) {
        hintTimer = window.setTimeout(() => { step = 4; draw(); }, 2600);
        return;
      }
    }
    const card = el("div", "obCard");
    card.id = "obCard";
    if (step === 0) screenTeaser(card);
    else if (step === 1) screenWho(card);
    else if (step === 2) screenAvatar(card);
    else if (step === 3) screenBoot(card);
    else if (stage) screenWelcome(card);
    else if (step === 4) screenPassword(card);
    else if (step === 5) screenKey(card);
    else if (step === 6) screenApps(card);
    else screenRules(card);
    if (!stage) card.appendChild(skipControl());
    root.appendChild(card);
  }

  function skipControl() {
    const node = button("Пропустить онбординг", complete);
    node.classList.add("ghost", "skip");
    return node;
  }

  function drawProject() {
    if (step <= 1) {
      root.classList.add("osload", "has-card");
      const gif = document.createElement("img");
      gif.src = "assets/brand/boot.gif?v=40";
      gif.alt = "";
      gif.className = "boot-gif";
      root.appendChild(gif);
      const card = el("div", "obCard");
      card.id = "obCard";
      if (step <= 0) screenHello(card);
      else screenIdentity(card);
      root.appendChild(card);
      return;
    }
    if (step === 2) {
      root.classList.add("osload");
      const gif = document.createElement("img");
      gif.src = "assets/brand/boot.gif?v=40";
      gif.alt = "";
      gif.className = "boot-gif";
      root.appendChild(gif);
      hintTimer = window.setTimeout(() => { step = 3; draw(); }, 2600);
      return;
    }
    const card = el("div", "obCard");
    card.id = "obCard";
    screenDeskWelcome(card);
    root.appendChild(card);
  }

  function screenHello(card) {
    card.append(
      el("p", "ob-kicker", line("helloKicker", "НОРД")),
      el("h1", "", line("helloTitle", "Твой рабочий день")),
      el("p", "", line("helloLead", "Имя, фамилия и портрет. Дальше компьютер включится сам.")),
      button(line("helloStart", "Дальше"), () => { step = 1; draw(); })
    );
  }

  function screenIdentity(card) {
    card.append(
      el("p", "ob-kicker", line("whoKicker", "Кто ты")),
      el("h1", "", line("whoTitle", "Как к вам обращаться")),
      el("p", "", line("whoLead", "Имя, фамилия и портрет, которым тебя увидят."))
    );
    const name = document.createElement("input");
    name.placeholder = line("namePlaceholder", "Имя");
    name.value = state.name || "";
    name.style.cssText = "width:100%;margin:8px 0 12px;padding:10px 12px;border-radius:12px;border:1px solid rgba(27,42,74,.12)";
    const surname = document.createElement("input");
    surname.placeholder = line("surnamePlaceholder", "Фамилия");
    surname.value = state.surname || "";
    surname.style.cssText = name.style.cssText;
    const nameNote = el("p", "quiet", "");
    card.append(name, surname, nameNote, el("p", "", line("avatarLead", "Эти портреты свободны.")));
    let picked = state.avatar || "";
    const board = el("div", "face-board");
    Object.entries(desk.PLAYER_FACES).forEach(([title, files]) => {
      const group = el("div", "face-group");
      group.appendChild(el("p", "k", title));
      const row = el("div", "face-row");
      files.forEach((src) => {
        const choice = el("button", picked === src ? "face on" : "face");
        choice.type = "button";
        const photo = document.createElement("img");
        photo.src = src;
        photo.alt = "";
        choice.appendChild(photo);
        choice.addEventListener("click", () => {
          picked = src;
          board.querySelectorAll(".face").forEach((node) => node.classList.toggle("on", node === choice));
          sync();
        });
        row.appendChild(choice);
      });
      group.appendChild(row);
      board.appendChild(group);
    });
    const next = button(line("whoNext", "Дальше"), () => {
      if (!validName(name.value) || !validName(surname.value) || !picked) return;
      state.name = name.value.trim();
      state.surname = surname.value.trim();
      state.avatar = picked;
      state.roles = state.roles && state.roles.length ? state.roles : ["other"];
      persist();
      paintWho();
      step = 2;
      draw();
    });
    function sync() {
      const nameOk = validName(name.value);
      const surnameOk = validName(surname.value);
      next.disabled = !nameOk || !surnameOk || !picked;
      const dirty = name.value.trim() || surname.value.trim();
      nameNote.textContent = dirty && (!nameOk || !surnameOk) ? line("nameError", "Имя и фамилия — только буквы, не короче двух.") : "";
    }
    name.addEventListener("input", sync);
    surname.addEventListener("input", sync);
    card.append(board, next);
    sync();
  }

  function screenDeskWelcome(card) {
    const who = [state.name, state.surname].filter(Boolean).join(" ");
    card.append(
      el("p", "ob-kicker", line("welcomeKicker", "НОРД")),
      el("h1", "", line("welcomeTitle", "{имя}, добро пожаловать").replace(/\{имя\}/g, who)),
      button(line("welcomeButton", "К рабочему столу"), complete)
    );
  }

  function screenTeaser(card) {
    if (stage) {
      card.append(
        el("p", "ob-kicker", window.NORD_PLAY ? line("stageKickerPlay", "Пробный прогон") : line("stageKickerLevel", "Уровень 1 · Первое утро")),
        el("h1", "", line("stageTitle", "Твой рабочий день")),
        el("p", "", line("stageLead", "Имя, фамилия и аватар. Дальше компьютер включится сам.")),
        button(line("stageStart", "Получить рабочее место"), () => { step = 1; draw(); })
      );
      return;
    }
    card.append(
      el("p", "ob-kicker", line("sandKicker", "5 минут · только имя")),
      el("h1", "", line("sandTitle", "Твой рабочий день")),
      el("p", "", line("sandLead", "Твои данные. Твои правила. Без регистрации — только имя, и сразу рабочий стол.")),
      button(line("sandStart", "Получить рабочее место"), () => { step = 1; draw(); })
    );
  }

  function screenWho(card) {
    card.append(el("p", "ob-kicker", line("whoKicker", "Кто ты")), el("h1", "", stage ? line("whoTitleStage", "Как к вам обращаться") : line("whoTitleSand", "Твой рабочий день")), el("p", "", stage ? line("whoLeadStage", "Имя и фамилия попадут в логин портала.") : line("whoLeadSand", "Отметь всё, что подходит. Роль можно сменить позже.")));
    const name = document.createElement("input");
    name.placeholder = line("namePlaceholder", "Имя");
    name.value = state.name;
    name.style.cssText = "width:100%;margin:8px 0 12px;padding:10px 12px;border-radius:12px;border:1px solid rgba(27,42,74,.12)";
    const surname = document.createElement("input");
    if (stage) {
      surname.placeholder = line("surnamePlaceholder", "Фамилия");
      surname.value = state.surname || "";
      surname.style.cssText = name.style.cssText;
    }
    const box = el("div", "choices");
    ROLES.forEach(([id, title]) => {
      const label = el("label", "choice");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = id;
      input.checked = state.roles.includes(id);
      label.append(input, el("span", "", title));
      box.appendChild(label);
    });
    const nameNote = el("p", "quiet", "");
    const next = button(line("whoNext", "Дальше"), () => {
      const roles = [...box.querySelectorAll("input:checked")].map((input) => input.value);
      const nameOk = stage ? validName(name.value) : !!name.value.trim();
      const surnameOk = !stage || validName(surname.value);
      if (!nameOk || !surnameOk || !roles.length) return;
      state.name = name.value.trim();
      if (stage) state.surname = surname.value.trim();
      state.roles = roles;
      persist();
      paintWho();
      step = 2;
      draw();
    });
    function sync() {
      const nameOk = stage ? validName(name.value) : !!name.value.trim();
      const surnameOk = !stage || validName(surname.value);
      next.disabled = !nameOk || !surnameOk || !box.querySelector("input:checked");
      if (!stage) return;
      const dirty = name.value.trim() || surname.value.trim();
      nameNote.textContent = dirty && (!nameOk || !surnameOk) ? line("nameError", "Имя и фамилия — только буквы, не короче двух.") : "";
    }
    name.addEventListener("input", sync);
    if (stage) surname.addEventListener("input", sync);
    box.addEventListener("change", sync);
    card.append(name, stage ? surname : "", stage ? nameNote : "", box, next);
    sync();
  }

  function validName(value) {
    const text = String(value || "").trim();
    if (!/^[A-Za-zА-Яа-яЁё]+(?:-[A-Za-zА-Яа-яЁё]+)*$/.test(text)) return false;
    return text.replace(/-/g, "").length >= 2;
  }

  function screenWelcome(card) {
    const who = [state.name, state.surname].filter(Boolean).join(" ");
    card.append(
      el("p", "ob-kicker", line("welcomeKicker", "НОРД")),
      el("h1", "", line("welcomeTitle", "{имя}, добро пожаловать").replace(/\{имя\}/g, who)),
      button(window.NORD_PLAY ? line("welcomePlay", "Перейти к рабочему столу") : line("welcomeLevel", "К рабочему столу"), complete)
    );
  }

  function screenBoot(card) {
    root.classList.add("boot");
    document.getElementById("desk").classList.add("booting", "show-tray");
    const tray = document.getElementById("tray");
    const list = document.getElementById("noteList");
    tray.hidden = false;
    list.replaceChildren();
    const note = el("button", "note");
    note.type = "button";
    note.append(el("strong", "", line("bootNoteTitle", "Добро пожаловать")), el("p", "", line("bootNoteText", "Это тренажёр. Письма и платежи никуда не уходят.")));
    list.appendChild(note);
    card.append(
      el("h1", "", line("bootTitle", "Компьютер включается")),
      el("p", "", line("bootLead", "Это твой рабочий компьютер. Тут почта, мессенджер, файлы и остальные рабочие приложения. Всё как у тебя. Только деньги ненастоящие — это тренажёр.")),
      button(line("bootNext", "Дальше"), () => { step = 4; draw(); })
    );
  }

  function screenPassword(card) {
    card.append(el("p", "ob-kicker", line("passKicker", "Учётная запись от IT")), el("h1", "", line("passTitle", "Придумай пароль")), el("p", "", line("passLead", "Живой индикатор показывает, как быстро такой пароль перебирают.")));
    const field = document.createElement("input");
    field.type = "password";
    field.placeholder = line("passPlaceholder", "Пароль");
    field.autocomplete = "new-password";
    field.style.cssText = "width:100%;margin-top:8px;padding:10px 12px;border-radius:12px;border:1px solid rgba(27,42,74,.12)";
    const meter = el("div", "meter");
    meter.appendChild(el("i"));
    const label = el("p", "quiet", `${line("passMeter", "Время взлома:")} ${line("crackEmpty", "пока пусто")}`);
    const hint = el("p", "", "");
    hint.hidden = true;
    const next = button(line("passSave", "Сохранить пароль"), () => {
      if (!field.value.trim()) return;
      state.passwordLabel = `взлом: ${passwordLabel}`;
      persist();
      step = 5;
      draw();
    });
    next.disabled = true;
    field.addEventListener("input", () => {
      const result = crack(field.value);
      passwordLabel = result.label;
      meter.className = `meter r${result.rank}`;
      label.textContent = `${line("passMeter", "Время взлома:")} ${result.label}`;
      next.disabled = !field.value.trim();
    });
    hintTimer = window.setTimeout(() => {
      hint.hidden = false;
      hint.textContent = line("passHint", "Три слова подряд — уже хорошо. Например: синий-кот-молоко.");
    }, 3000);
    card.append(field, meter, label, hint, next);
  }

  function screenKey(card) {
    card.append(
      el("p", "ob-kicker", line("keyKicker", "Второй ключ")),
      el("h1", "", line("keyTitle", "Даже если пароль узнают")),
      el("p", "", line("keyLead", "Без второго ключа в учётную запись не войти. Включить можно сейчас или позже."))
    );
    const row = el("div", "acts");
    row.append(
      button(line("keyOn", "Включить"), () => chooseKey(true)),
      button(line("keyLater", "Позже"), () => chooseKey(false))
    );
    row.querySelectorAll(".btn")[1].classList.add("ghost");
    card.appendChild(row);
  }

  function chooseKey(on) {
    state.mfa = on;
    persist();
    step = 6;
    draw();
  }

  function screenAvatar(card) {
    card.append(el("p", "ob-kicker", line("avatarKicker", "Как тебя видят")), el("h1", "", line("avatarTitle", "Выбери аватар")), el("p", "", line("avatarLead", "Эти портреты свободны. Лица коллег уже заняты.")));
    let picked = state.avatar || "";
    const board = el("div", "face-board");
    Object.entries(desk.PLAYER_FACES).forEach(([title, files]) => {
      const group = el("div", "face-group");
      group.appendChild(el("p", "k", title));
      const row = el("div", "face-row");
      files.forEach((src) => {
        const choice = el("button", picked === src ? "face on" : "face");
        choice.type = "button";
        const photo = document.createElement("img");
        photo.src = src;
        photo.alt = "";
        choice.appendChild(photo);
        choice.addEventListener("click", () => {
          picked = src;
          board.querySelectorAll(".face").forEach((node) => node.classList.toggle("on", node === choice));
          next.disabled = false;
        });
        row.appendChild(choice);
      });
      group.appendChild(row);
      board.appendChild(group);
    });
    const next = button(line("avatarNext", "Дальше"), () => {
      if (!picked) return;
      state.avatar = picked;
      persist();
      paintWho();
      step = 3;
      draw();
    });
    next.disabled = !picked;
    card.append(board, next);
  }

  function screenApps(card) {
    card.append(el("p", "ob-kicker", line("appsKicker", "Рабочие приложения")), el("h1", "", line("appsTitle", "Что здесь есть")), el("p", "", line("appsLead", "Все приложения уже стоят. Ниже — зачем каждое нужно в работе и в учебном дне.")));
    const list = el("div", "app-blurbs");
    const about = {
      mail: [line("mailWork", "Письма коллег, контрагентов и служб компании."), line("mailDay", "Сюда приходят просьба директора, счёт и письмо про обновление.")],
      messenger: [line("messengerWork", "Короткая переписка с сотрудниками."), line("messengerDay", "Миша пишет про письмо директора, а Сергей из IT присылает инвайт-код для VPN.")],
      browser: [line("browserWork", "Открывает рабочие сайты."), line("browserDay", "Через него смотрят внутренний портал.")],
      files: [line("filesWork", "Документы и папки на компьютере."), line("filesDay", "Здесь лежат счёт, форма кадров и регламент.")],
      calendar: [line("calendarWork", "Встречи и сроки дня."), line("calendarDay", "Показывает, если по рабочему письму уже есть действие.")],
      portal: [line("portalWork", "Договоры, обновления и оплата контрагентам."), line("portalDay", "Счёт из письма проводят здесь: файл скачивают и загружают с диска.")],
      vpn: [line("vpnWork", "Подключение к сети компании по инвайт-коду."), line("vpnDay", "Код приходит сообщением от Сергея Плотникова. По регламенту портал без включённого VPN не открывают.")]
    };
    apps.forEach(([id, title, icon]) => {
      const named = window.NordEnvironment && NordEnvironment.app && NordEnvironment.app(id);
      title = named && named.title ? named.title : title;
      const row = el("div", "app-blurb");
      const image = document.createElement("img");
      image.src = icon;
      image.alt = "";
      const text = el("div", "");
      const [work, scene] = about[id];
      text.append(el("b", "", title), el("p", "", `${line("appsWork", "Для работы:")} ${work}`), el("p", "", `${line("appsDay", "В учебном дне:")} ${scene}`));
      row.append(image, text);
      list.appendChild(row);
    });
    card.append(list, button(line("appsNext", "Дальше"), () => { step = 7; draw(); }));
  }

  function screenRules(card) {
    const photo = document.createElement("img");
    photo.src = "assets/people/woman_1.png";
    photo.alt = "";
    photo.className = "ava";
    const who = el("span", "who-line");
    const text = el("span", "who-text");
    text.append(el("b", "", line("rulesName", "Марина Котова")), el("small", "", line("rulesRole", "заметка коллеги")));
    who.append(photo, text);
    const list = document.createElement("ol");
    list.className = "rules";
    [line("rules1", "Тут будут писать мошенники. И коллеги. Иногда их сложно отличить."), line("rules2", "Ошибаться можно. Важно, что ты сделаешь после."), line("rules3", "После сессии будет короткий разбор: что произошло и почему. Не оценка.")].forEach((item) => {
      list.appendChild(el("li", "", item));
    });
    card.append(who, el("h1", "", line("rulesTitle", "Пара правил")), list, button(line("rulesDone", "К рабочему столу"), complete));
  }

  function complete() {
    state.installed = installIds.slice();
    state.onboardingDone = true;
    persist();
    paintWho();
    applyIcons();
    paintNotes();
    refreshBadges();
    leaveBoot();
    root.hidden = true;
    root.replaceChildren();
    if (window.Stage1 && typeof Stage1.begin === "function") {
      Stage1.begin();
      return;
    }
    if (project) return;
    window.setTimeout(() => {
      desk.toast({
        app: "messenger",
        chat: "misha",
        icon: "assets/people/man_1.png",
        title: line("toastMishaTitle", "Миша Соколов"),
        text: line("toastMishaText", "Глянь почту. Там срочное от директора. Я бы сам не платил, пока реквизиты не сверены.")
      });
    }, 700);
    window.setTimeout(() => {
      desk.toast({
        app: "messenger",
        chat: "it",
        icon: "assets/people/man_4.png",
        title: line("toastSergeyTitle", "Сергей Плотников"),
        text: line("toastSergeyText", "Прислал инвайт-код для VPN. По регламенту в портал без включённого VPN заходить нельзя.")
      });
    }, 2200);
  }
}());

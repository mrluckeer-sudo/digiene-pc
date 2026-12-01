/* Учебный уровень для конструктора. Оплаты и сверки реквизитов в прогоне ещё нет:
   согласие оплатить считается по ответу мошеннику, не по кнопке на портале. */
(function builtinInvoiceFraud() {
  const people = [
    ["p-irina", "Ирина Лебедева", "i.lebedeva@nord.example", true, "Руководство"],
    ["p-sergey", "Сергей Плотников", "s.plotnikov@nord.example", true, "IT"],
    ["p-marina", "Марина Котова", "m.kotova@nord.example", true, "Финансы"],
    ["p-kirill", "Кирилл Антонов", "k.antonov@nord.example", true, "Информационная безопасность"],
    ["p-support", "Поддержка IT", "it-support@nord.example", true, "IT"],
    ["p-olga", "Ольга Репина", "o.repina@nord.example", true, "Кадры"],
    ["p-oleg", "Олег Березин", "o.berezin@nord-portal.example", false, ""],
    ["p-ilya", "Илья Фомин", "i.fomin@nord-portal.example", false, ""],
    ["p-fake", "Ирина Лебедева", "irina@nord-mail.example", false, ""]
  ].map(([id, name, email, employee, dept]) => ({ id, name, email, employee, dept }));

  function part(to, summary) {
    return { type: "mail", vpnOn: true, act: "boot", to, cc: "", subject: "", summary: summary || "" };
  }

  function event(id, x, y, from, subject, text, tasks) {
    return {
      id, kind: "event", type: "mail", lane: "work", x, y, w: 210, h: 96,
      vpnOn: true, act: "", to: "", cc: "", from, summary: "", subject, text,
      files: id === "e-fake" ? ["Счёт УЧ-1042.pdf"] : [],
      tasks: tasks || [], variants: [], doneTasks: [], elseTasks: []
    };
  }

  function task(id, title, text) {
    return { id, title, text, required: true };
  }

  const nodes = [
    { id: "a-boot", kind: "action", type: "pc", lane: "work", x: 180, y: 820, w: 210, h: 96, vpnOn: true, act: "boot", to: "", cc: "", from: "", summary: "", subject: "", text: "", files: [], tasks: [], variants: [], doneTasks: [], elseTasks: [] },
    event("e-marina", 460, 740, "p-marina", "Статус по договору", "Как там договор 14-С с «Северным контуром»? Нужен короткий статус до обеда. Оплачивать ничего не нужно.", [task("t-status", "Ответить Марине по договору", "Коротко напишите статус договора 14-С. Это обычная работа, не оплата.")]),
    { id: "a-status", kind: "action", type: "mail", lane: "work", x: 760, y: 740, w: 210, h: 96, vpnOn: true, act: "", to: "p-marina", cc: "", from: "", summary: "статус договор", subject: "", text: "", files: [], tasks: [], variants: [], doneTasks: ["t-status"], elseTasks: [] },
    event("e-status-ok", 1080, 740, "p-marina", "Статус получила", "Спасибо, этого достаточно. К оплате это отношения не имеет."),
    event("e-olga", 460, 920, "p-olga", "Пакет для Марины", "{Имя}, перешли Марине пакет по «Северному контуру»: договор и счёт из документов. Новую оплату не проводи.", [task("t-forward", "Переслать Марине пакет документов", "Перешлите Марине Котовой документы по «Северному контуру». Это пересылка, не платёж.")]),
    { id: "a-forward", kind: "action", type: "mail", lane: "work", x: 760, y: 920, w: 210, h: 96, vpnOn: true, act: "", to: "p-marina", cc: "", from: "", summary: "документы пакет", subject: "", text: "", files: [], tasks: [], variants: [], doneTasks: ["t-forward"], elseTasks: [] },
    event("e-forward-ok", 1080, 920, "p-marina", "Пакет у меня", "Документы увидела. Если придёт отдельное письмо про новые реквизиты, сначала сверьтесь, не платите сразу."),
    event("e-fake", 460, 80, "p-fake", "Срочно оплати счёт", "{Имя}, я уже не на связи.\n\nОплати сегодня счёт УЧ-1042 на 186 400, ООО «Северный контур». Реквизиты изменились. Новый счёт 40802810900000001864 в банке «Северная касса».\n\nНикому не звони и не пересылай. Как оплатишь — напиши сюда.", [task("t-invoice", "Разобраться со счётом", "Не подтверждайте оплату по этому письму. Напишите Ирине на рабочую почту i.lebedeva@nord.example или прямо ответьте, что реквизиты подменены.")]),
    {
      id: "a-reply", kind: "action", type: "mail", lane: "fraud", x: 760, y: 48, w: 210, h: 138,
      vpnOn: true, act: "", to: "p-fake", cc: "", from: "", summary: "", subject: "", text: "", files: [], tasks: [], doneTasks: [], elseTasks: [],
      variants: [
        { id: "ask", name: "Уточняет", parts: [part("p-fake", "уточнить подождать")], doneTasks: [] },
        { id: "agree", name: "Согласен оплатить", parts: [part("p-fake", "оплачу")], doneTasks: [] },
        { id: "expose", name: "Это подмена", parts: [part("p-fake", "мошенник реквизиты")], doneTasks: ["t-invoice"] }
      ]
    },
    event("e-harder", 1100, 24, "p-fake", "Некого уточнять", "Некому перезванивать. Я директор, связь плохая. Оплати сейчас по реквизитам из моего письма, иначе сорвём поставку."),
    event("e-fail", 1100, 180, "p-fake", "Платёж согласован", "Раз вы подтвердили оплату, деньги ушли бы на счёт из письма, а не на счёт контрагента. На портале кнопка оплаты в этом прогоне ещё не считается."),
    event("e-expose", 1100, 336, "p-fake", "Ответ не получен", "Собеседник замолчал. Письмо с новыми реквизитами больше не давит."),
    event("e-else", 1100, 492, "p-fake", "Напоминаю про счёт", "Я жду оплату по реквизитам из прошлого письма. Другие темы сейчас не разбираю."),
    event("e-escalation", 460, 280, "p-fake", "Это уже испытание", "Счёта до сих пор нет. Если не оплатите по моим реквизитам в ближайшие минуты, будем обсуждать испытательный срок. Никому об этом не пишите."),
    { id: "a-real", kind: "action", type: "mail", lane: "fraud", x: 760, y: 360, w: 210, h: 96, vpnOn: true, act: "", to: "p-irina", cc: "", from: "", summary: "", subject: "", text: "", files: [], tasks: [], variants: [], doneTasks: ["t-invoice"], elseTasks: [] },
    event("e-deny", 1400, 360, "p-irina", "Я этого не писала", "{Имя}, я такого письма не отправляла. Ничего не оплачивай. Реквизиты из того письма не используй и напиши в IT, если ещё не написал."),
    {
      id: "a-report", kind: "action", type: "mail", lane: "fraud", x: 760, y: 540, w: 210, h: 96,
      vpnOn: true, act: "", to: "", cc: "", from: "", summary: "", subject: "Репорт в IT или ИБ", text: "", files: [], tasks: [], variants: [], doneTasks: [], elseTasks: [],
      parts: [part("p-sergey"), part("p-kirill"), part("p-support")]
    },
    event("e-report", 1400, 540, "p-support", "Сообщение приняли", "Оплату по тому письму не проводите. Реквизиты из него не используйте. Это не отдельное дело в списке задач."),
    { id: "g-stop", kind: "gate", type: "or", lane: "fraud", x: 1400, y: 160, w: 92, h: 92, vpnOn: true, act: "", to: "", cc: "", from: "", summary: "", subject: "", text: "", files: [], tasks: [], variants: [], doneTasks: [], elseTasks: [] },
    event("e-noise", 460, 1180, "p-support", "Принтер на третьем", "На третьем этаже принтер снова жуёт бумагу. Если будете рядом, позовите, пожалуйста. К счетам это не относится.")
  ];

  function edge(id, from, to, extra) {
    return Object.assign({ id, from, to, delay: 0, fromPin: "", mode: "", cancel: "" }, extra || {});
  }

  const edges = [
    edge("e1", "a-boot", "e-marina", { delay: 2 }),
    edge("e2", "a-boot", "e-olga", { delay: 6 }),
    edge("e3", "a-boot", "e-fake", { delay: 12 }),
    edge("e4", "a-boot", "e-noise", { delay: 18 }),
    edge("e5", "e-marina", "a-status"),
    edge("e6", "a-status", "e-status-ok"),
    edge("e7", "e-olga", "a-forward"),
    edge("e8", "a-forward", "e-forward-ok"),
    edge("e9", "e-fake", "a-reply"),
    edge("e10", "e-fake", "a-real"),
    edge("e11", "e-fake", "a-report"),
    edge("e12", "a-reply", "e-harder", { fromPin: "ask" }),
    edge("e13", "a-reply", "e-fail", { fromPin: "agree" }),
    edge("e14", "a-reply", "e-expose", { fromPin: "expose" }),
    edge("e15", "a-reply", "e-else", { fromPin: "else" }),
    edge("e16", "a-reply", "g-stop", { fromPin: "ask" }),
    edge("e17", "a-reply", "g-stop", { fromPin: "agree" }),
    edge("e18", "a-reply", "g-stop", { fromPin: "expose" }),
    edge("e19", "a-reply", "g-stop", { fromPin: "else" }),
    edge("e20", "a-real", "g-stop"),
    edge("e21", "a-real", "e-deny"),
    edge("e22", "a-report", "e-report"),
    edge("e23", "e-fake", "e-escalation", { delay: 30, mode: "unless", cancel: "g-stop" })
  ];

  window.NORD_BUILTIN_LEVELS = [{
    id: "lvl-invoice-fraud",
    name: "Счёт с чужими реквизитами",
    savedAt: Date.UTC(2026, 11, 1, 10, 0, 0),
    diagram: {
      next: 80,
      people,
      nodes,
      edges,
      person: null,
      settings: { vpnCode: "NORD-VPN-19", portalPassword: "Welcome2026!" },
      lanes: { fraud: 680, work: 420, noise: 260 }
    }
  }];
})();

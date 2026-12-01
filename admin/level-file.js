/* Файл уровня: скачать схему и загрузить её обратно. */
(function levelFile() {
  function fileName(name) {
    const clean = String(name || "уровень").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim() || "уровень";
    return `${clean}.json`;
  }

  function parse(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      throw new Error("Файл не читается");
    }
    if (!data || typeof data !== "object") throw new Error("Файл не читается");
    const wrapped = data.kind === "nord-level";
    const diagram = wrapped ? data.diagram : data;
    if (!diagram || typeof diagram !== "object" || !Array.isArray(diagram.nodes) || !Array.isArray(diagram.edges)) {
      throw new Error("В файле нет схемы уровня");
    }
    if (diagram.people != null && !Array.isArray(diagram.people)) throw new Error("В файле нет схемы уровня");
    const name = String((wrapped ? data.name : "") || "Загруженный уровень").trim() || "Загруженный уровень";
    return { name, diagram };
  }

  function download(name, diagram) {
    const payload = {
      kind: "nord-level",
      version: 1,
      name: name || "Без названия",
      diagram: JSON.parse(JSON.stringify(diagram))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName(payload.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.NordLevelFile = { parse, download };
})();

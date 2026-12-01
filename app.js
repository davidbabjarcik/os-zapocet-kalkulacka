(function () {
  "use strict";

  const STORAGE_KEY = "os-zapocet-kalkulacka";
  const $ = (id) => document.getElementById(id);

  const FIELDS = {
    assignments: [
      ["copymaster", "COPYMASTER"],
      ["ipc", "IPC"],
      ["ipcDoc", "IPC – dokumentácia"],
    ],
    extras: [
      ["copymasterCheck", "COPYMASTER – priebežná kontrola"],
      ["quizzes", "Bleskovky"],
      ["pretests", "Pretesty"],
      ["tasks", "Samostatné úlohy"],
    ],
  };
  const TESTS = [["z1", "Zápočtovka 1"], ["z2", "Zápočtovka 2"]];
  const CHECKS = [
    "quizzesInLimit", "reqQuizzes", "reqCopymaster", "reqIpc",
    "z1ModePoints", "z1ModePercent", "z2ModePoints", "z2ModePercent",
  ];

  const GRADES = {
    yes: ["Dobre", "Bodovo by to na zápočet malo stačiť."],
    check: ["Dobre, ale tesne", "Je to viac ako polovica, ale menej ako 21. Over si to u cvičiaceho."],
    no: ["Zle", "Na zápočet to zatiaľ nestačí, v MAISe treba viac ako 20 bodov."],
  };

  const number = (n) => n.toLocaleString("sk-SK", { maximumFractionDigits: 2 });
  // Zaokrúhľuje nadol, aby sa napríklad 20,996 nezobrazilo ako 21.
  const floored = (n) => number(Math.floor(n * 100 + 1e-6) / 100);

  const testInput = (id, caption, label, errorId) => `
    <label class="stack"><small>${caption}</small>
      <input id="${id}" type="text" inputmode="decimal" aria-label="${label}" aria-describedby="${errorId}">
    </label>`;

  const modeInput = (id, suffix, caption, checked) => `
    <label><input type="radio" name="${id}Mode" id="${id}Mode${suffix}"${checked}><span>${caption}</span></label>`;

  $("tests").innerHTML = TESTS.map(([id, label]) => `
    <fieldset class="test">
      <legend>${label}</legend>
      <div class="test-row">
        <div class="mode">
          ${modeInput(id, "Points", "Body", " checked")}
          ${modeInput(id, "Percent", "Percentá", "")}
        </div>
        <div class="pair" id="${id}PointsBox">
          ${testInput(`${id}Points`, "Moje body", `${label}: moje body`, `${id}Error`)}
          <span>z</span>
          ${testInput(`${id}Max`, "Maximum", `${label}: maximum`, `${id}Error`)}
        </div>
        <div class="pair" id="${id}PercentBox" hidden>
          ${testInput(`${id}Percent`, "Výsledok", `${label}: výsledok v percentách`, `${id}Error`)}
          <span>%</span>
        </div>
      </div>
      <output id="${id}Info" for="${id}Points ${id}Max ${id}Percent"></output>
      <p class="error" id="${id}Error"></p>
    </fieldset>`).join("");

  for (const [container, fields] of Object.entries(FIELDS)) {
    $(container).innerHTML = fields.map(([id, label]) => `
      <div class="row">
        <label class="name" for="${id}">${label}</label>
        <span class="pair">
          <input id="${id}" type="text" inputmode="decimal" aria-describedby="${id}Error">
          <span class="max">z ${Calc.LIMITS[id]}</span>
        </span>
        <p class="error" id="${id}Error"></p>
      </div>`).join("");
  }

  const textInputs = [...document.querySelectorAll('input[type="text"]')];

  // null = prázdne, NaN = neplatné
  function read(id) {
    const text = $(id).value.trim().replace(",", ".");
    if (text === "") return null;
    return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : NaN;
  }

  function showError(id, inputIds, message) {
    $(`${id}Error`).textContent = message;
    inputIds.forEach((el) => $(el).setAttribute("aria-invalid", String(Boolean(message))));
  }

  function readTest(id) {
    const byPercent = $(`${id}ModePercent`).checked;
    $(`${id}PointsBox`).hidden = byPercent;
    $(`${id}PercentBox`).hidden = !byPercent;

    const points = read(byPercent ? `${id}Percent` : `${id}Points`);
    const max = byPercent ? 100 : read(`${id}Max`);
    let error = "";
    if (Number.isNaN(points) || Number.isNaN(max)) error = "Zadaj nezáporné číslo.";
    else if (byPercent && points > 100) error = "Zadaj najviac 100 %.";
    else if (max === 0) error = "Maximum musí byť väčšie ako 0.";
    else if (points !== null && max === null) error = "Doplň maximum testu.";
    else if (points !== null && points > max) error = "Body nemôžu byť vyššie ako maximum.";
    showError(id, [`${id}Points`, `${id}Max`, `${id}Percent`], error);

    const percent = !error && points !== null ? Calc.toPercent(points, max) : null;
    $(`${id}Info`).textContent = percent === null
      ? ""
      : `${number(percent)} % = ${number((percent / 100) * Calc.TEST_MAX)} z 30 b.`;
    return { percent, max: error ? null : max, error: Boolean(error) };
  }

  function readField(id) {
    const value = read(id);
    const max = Calc.LIMITS[id];
    let error = "";
    if (Number.isNaN(value)) error = "Zadaj nezáporné číslo.";
    else if (value > max) error = `Najviac ${max}.`;
    showError(id, [id], error);
    return { value: value || 0, error: Boolean(error) };
  }

  function setGrade(kind, title, text, missing) {
    $("result").dataset.kind = kind;
    $("grade").textContent = title;
    $("verdict").textContent = text;
    $("missing").textContent = missing.length
      ? `Na zápočet ešte chýba: ${missing.join(", ")}.`
      : "";
  }

  function requiredText(data, id, target, max) {
    const percent = Calc.requiredPercent(data, id, target);
    if (percent === null) return "nedá sa";
    const points = max && max !== 100
      ? ` (${number(Math.ceil(percent * max - 1e-6) / 100)} z ${number(max)} b.)`
      : "";
    return `${percent} %${points}`;
  }

  function renderRequired(data, tests) {
    const rows = TESTS.map(([id, label]) => {
      const other = id === "z1" ? "z2" : "z1";
      if (tests[other].percent === null) {
        return `<tr><th scope="row">${label}</th><td colspan="2">Najprv zadaj druhý test.</td></tr>`;
      }
      const cell = (target) => `<td>${requiredText(data, id, target, tests[id].max)}</td>`;
      return `<tr><th scope="row">${label}</th>${cell("half")}${cell("safe")}</tr>`;
    });
    $("required").innerHTML = `<table>
      <thead><tr><th scope="col">Test</th><th scope="col">Viac ako 20</th><th scope="col">Aspoň 21</th></tr></thead>
      <tbody>${rows.join("")}</tbody></table>`;
  }

  function update() {
    const tests = { z1: readTest("z1"), z2: readTest("z2") };
    const data = {
      z1: tests.z1.percent,
      z2: tests.z2.percent,
      quizzesInLimit: $("quizzesInLimit").checked,
    };
    let invalid = tests.z1.error || tests.z2.error;
    for (const [id] of Object.values(FIELDS).flat()) {
      const field = readField(id);
      data[id] = field.value;
      invalid = invalid || field.error;
    }

    if (invalid) {
      $("total").textContent = "–";
      $("mais").textContent = "–";
      $("breakdown").innerHTML = "";
      $("required").innerHTML = "";
      setGrade("empty", "Skontroluj body", "Oprav označené políčka.", []);
      return;
    }

    const r = Calc.calculate(data);
    $("total").textContent = floored(r.total);
    $("mais").textContent = floored(r.mais);

    const rows = [
      [data.quizzesInLimit ? "Povinné body" : "Povinné body a bleskovky", number(r.base)],
      ["Získané bonusy", number(r.bonus)],
      ["Limit bonusov", r.limit === null ? "bez limitu" : number(r.limit)],
      ["Započítané bonusy", number(r.counted)],
      ["Nezapočítané bonusy", number(r.lost)],
    ];
    if (r.examBonus) rows.push(["Pripočíta sa ku skúške", floored(r.examBonus)]);
    $("breakdown").innerHTML = rows
      .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");

    const missing = [];
    if (tests.z1.percent === null) missing.push("zápočtovka 1");
    if (tests.z2.percent === null) missing.push("zápočtovka 2");
    if (!$("reqQuizzes").checked) missing.push("5 bleskoviek");
    if (!$("reqCopymaster").checked) missing.push("funkčný COPYMASTER");
    if (!$("reqIpc").checked) missing.push("funkčné IPC s dokumentáciou");

    const empty = tests.z1.percent === null && tests.z2.percent === null
      && Object.values(FIELDS).flat().every(([id]) => read(id) === null);
    if (empty) {
      setGrade("empty", "Zadaj body", "Potom sa ukáže, či je výsledok dobrý alebo zlý.", []);
    } else {
      const kind = Calc.verdict(r.mais);
      setGrade(kind, ...GRADES[kind], missing);
    }

    renderRequired(data, tests);
  }

  function save() {
    const state = {};
    textInputs.forEach((el) => { state[el.id] = el.value; });
    CHECKS.forEach((id) => { state[id] = $(id).checked; });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* bez ukladania */ }
  }

  function load() {
    try {
      const state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      textInputs.forEach((el) => { if (typeof state[el.id] === "string") el.value = state[el.id]; });
      CHECKS.forEach((id) => { if (typeof state[id] === "boolean") $(id).checked = state[id]; });
    } catch { /* bez uložených údajov */ }
  }

  $("form").addEventListener("submit", (event) => event.preventDefault());
  $("form").addEventListener("input", () => { update(); save(); });
  $("clear").addEventListener("click", () => {
    $("form").reset();
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* bez ukladania */ }
    update();
  });

  load();
  update();
})();

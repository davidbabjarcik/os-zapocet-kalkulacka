(function (root) {
  "use strict";

  const TEST_MAX = 30;
  const TEST_THRESHOLD = 20;
  const MAIS_COEF = 0.4;
  const MAIS_MAX = 40;
  const EPS = 1e-5;

  const LIMITS = {
    copymaster: 9,
    ipc: 9,
    ipcDoc: 2,
    copymasterCheck: 4,
    quizzes: 20,
    pretests: 8,
    tasks: 32,
  };

  const clean = (n) => Math.round(n * 1e6) / 1e6;

  // Body z testu s ľubovoľným maximom -> percentá.
  function toPercent(points, max) {
    return clean((points / max) * 100);
  }

  // Vstup: z1 a z2 v percentách, ostatné aktivity v bodoch.
  function calculate(input) {
    const v = (key) => input[key] || 0;
    const z1 = clean((v("z1") / 100) * TEST_MAX);
    const z2 = clean((v("z2") / 100) * TEST_MAX);
    const inLimit = input.quizzesInLimit !== false;

    const quizzesOutside = inLimit ? 0 : v("quizzes");
    const base = z1 + z2 + v("copymaster") + v("ipc") + v("ipcDoc") + quizzesOutside;
    const bonus =
      v("copymasterCheck") + v("pretests") + v("tasks") + (inLimit ? v("quizzes") : 0);

    const limited = z1 < TEST_THRESHOLD - EPS || z2 < TEST_THRESHOLD - EPS;
    const limit = limited ? clean((z1 + z2) / 2) : null;
    const counted = limited ? Math.min(bonus, limit) : bonus;

    const total = clean(base + counted);
    const raw = clean(total * MAIS_COEF);

    return {
      z1,
      z2,
      base: clean(base),
      bonus: clean(bonus),
      limit,
      counted: clean(counted),
      lost: clean(bonus - counted),
      total,
      mais: Math.min(raw, MAIS_MAX),
      examBonus: raw > MAIS_MAX ? clean((raw - MAIS_MAX) / 3) : 0,
    };
  }

  // "no" = najviac 20, "check" = viac ako 20 a menej ako 21, "yes" = aspoň 21
  function verdict(mais) {
    if (mais <= 20) return "no";
    return mais < 21 ? "check" : "yes";
  }

  // Najmenšie celé percento z testu, pri ktorom výsledok stačí. null = nedá sa.
  function requiredPercent(input, test, target) {
    for (let p = 0; p <= 100; p++) {
      const result = verdict(calculate({ ...input, [test]: p }).mais);
      if (result === "yes" || (target === "half" && result === "check")) return p;
    }
    return null;
  }

  const api = { LIMITS, TEST_MAX, toPercent, calculate, verdict, requiredPercent };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof self !== "undefined" ? self : this);

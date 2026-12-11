import { mc, shuffledChoice, typed, typedQuestion, wrongNumbers } from "../build";
import { dot, label, line, num, r2, svgDoc, svgUri } from "../svg";
import type { QuestionGenerator, QuizPack } from "../Types";

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Solve ax + b = c (multiple choice, Desmos graphing underneath). */
const linearEquation: QuestionGenerator = {
  id: "linear-equation",
  generate(rng) {
    const a = rng.int(2, 9);
    let x = rng.int(-9, 12);
    if (x === 0) x = rng.int(1, 9);
    let b = rng.int(-12, 12);
    if (b === 0) b = rng.int(1, 9);
    const c = a * x + b;

    const wrong = wrongNumbers(rng, x, [-x, (c + b) / a, x + 1, x - 1, c - b]);
    return shuffledChoice(
      rng,
      `Solve for x: ${a}x ${b > 0 ? "+" : "\u2212"} ${Math.abs(b)} = ${num(c)}`,
      `x = ${num(x)}`,
      wrong.map((n) => `x = ${num(n)}`),
      { topic: "Linear equations", embed: { type: "desmos-graphing" } },
    );
  },
};

/** Slope through two points on a generated coordinate grid (typed, self-graded). */
const slope: QuestionGenerator = {
  id: "slope-from-points",
  generate(rng) {
    const N = 5;
    const dx0 = rng.int(1, 4);
    let dy0 = rng.int(-4, 4);
    if (dy0 === 0) dy0 = rng.int(1, 4);
    const x1 = rng.int(-N, N - dx0);
    const y1 = rng.int(Math.max(-N, -N - dy0), Math.min(N, N - dy0));
    let p = { x: x1, y: y1 };
    let q = { x: x1 + dx0, y: y1 + dy0 };
    if (rng.next() < 0.5) [p, q] = [q, p];

    const dy = q.y - p.y;
    const dx = q.x - p.x;
    const g = gcd(dy, dx);
    let sn = dy / g;
    let sd = dx / g;
    if (sd < 0) {
      sn = -sn;
      sd = -sd;
    }
    const answer = sd === 1 ? `${sn}` : `${sn}/${sd} (= ${r2(sn / sd)})`;

    // coordinate grid
    const S = 40;
    const W = 2 * (N + 1) * S;
    const O = W / 2;
    const px = (v: number) => O + v * S;
    const py = (v: number) => O - v * S;
    let body = `<clipPath id="clip"><rect x="${px(-N - 0.6)}" y="${py(N + 0.6)}" width="${(2 * N + 1.2) * S}" height="${(2 * N + 1.2) * S}"/></clipPath>`;
    for (let i = -N; i <= N; i++) {
      const axis = i === 0;
      const stroke = axis ? "#111" : "#e5e7eb";
      const sw = axis ? 2 : 1;
      body += `<line x1="${px(i)}" y1="${py(-N - 0.6)}" x2="${px(i)}" y2="${py(N + 0.6)}" stroke="${stroke}" stroke-width="${sw}"/>`;
      body += `<line x1="${px(-N - 0.6)}" y1="${py(i)}" x2="${px(N + 0.6)}" y2="${py(i)}" stroke="${stroke}" stroke-width="${sw}"/>`;
      if (!axis) {
        body += `<text x="${px(i)}" y="${py(0) + 16}" text-anchor="middle" font-size="12" fill="#6b7280">${num(i)}</text>`;
        body += `<text x="${px(0) - 8}" y="${py(i) + 4}" text-anchor="end" font-size="12" fill="#6b7280">${num(i)}</text>`;
      }
    }
    const m = dy / dx;
    const lx1 = -N - 0.6;
    const lx2 = N + 0.6;
    body += `<g clip-path="url(#clip)">${line(
      { x: px(lx1), y: py(p.y + m * (lx1 - p.x)) },
      { x: px(lx2), y: py(p.y + m * (lx2 - p.x)) },
      "#2563eb",
      3,
    )}</g>`;
    body += dot({ x: px(p.x), y: py(p.y) }, 6, "#dc2626") + dot({ x: px(q.x), y: py(q.y) }, 6, "#dc2626");
    body += label({ x: px(p.x), y: py(p.y) - 18 }, `A(${num(p.x)}, ${num(p.y)})`, { size: 15, bold: true });
    body += label({ x: px(q.x), y: py(q.y) - 18 }, `B(${num(q.x)}, ${num(q.y)})`, { size: 15, bold: true });

    return typedQuestion(
      "Find the slope of the line through A and B. Give an integer or a fraction like 3/2.",
      `slope = (y\u2082 \u2212 y\u2081) / (x\u2082 \u2212 x\u2081)\n= (${q.y} - ${p.y}) / (${q.x} - ${p.x})\n= ${dy}/${dx}\n= ${answer}`,
      { topic: "Slope", content: { type: "whiteboard", image: svgUri(svgDoc(W, W, body)) } },
    );
  },
};

const pack: QuizPack = {
  id: "algebra",
  title: "Algebra (W.I.P)",
  description: "Linear equations, slope and a few formulas. Desmos graphing on some.",
  icon: "fa-solid fa-square-root-variable",
  items: [
    mc("slope-intercept", "What is the slope of y = 3x \u2212 7?", ["3", "\u22127", "7", "1/3"], 0, {
      topic: "Slope",
      embed: { type: "desmos-graphing" },
    }),
    linearEquation,
    slope,
  ],
};

export default pack;
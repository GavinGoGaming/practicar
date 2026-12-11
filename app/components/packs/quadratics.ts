import { mc, typed, typedQuestion, shuffledChoice } from "../build";
import { QuestionGenerator, QuizPack } from "../Types";
import type { Rng } from "../rng";
import { coordinatePlane, num, svgDoc, svgUri } from "../svg";

/* ------------------------------------------------------------------ *
 *  Shared: one graph (grid + axes + curve, NO marked points)
 * ------------------------------------------------------------------ */

const N = 8; // grid runs from -8 to 8 in both directions
const S = 32; // pixels per unit

/** Graph of y = f(x) on a unit grid. Only the curve is drawn: students read it off the grid. */
function parabolaImage(f: (x: number) => number): string {
  const plane = coordinatePlane(N, S);
  let d = "";
  const steps = Math.round((2 * plane.ext) / 0.05);
  for (let i = 0; i <= steps; i++) {
    const x = -plane.ext + i * 0.05;
    d += `${i === 0 ? "M" : "L"}${plane.px(x)} ${plane.py(f(x))}`;
  }
  const curve = `<g clip-path="url(#plane)"><path d="${d}" fill="none" stroke="#2563eb" stroke-width="3" stroke-linejoin="round"/></g>`;
  return svgUri(svgDoc(plane.W, plane.W, plane.body + curve));
}

const content = (f: (x: number) => number) => ({
  type: "whiteboard" as const,
  image: parabolaImage(f),
});

/** y = a(x - h)^2 + k with the vertex comfortably inside the window. */
function randomParabola(rng: Rng) {
  const a = rng.pick([1, -1, 2, -2]);
  const h = rng.int(-5, 5);
  const k = a > 0 ? rng.int(-6, 3) : rng.int(-3, 6);
  return { a, h, k };
}

const vertexFn = (a: number, h: number, k: number) => (x: number) => a * (x - h) ** 2 + k;

/** "y = 2(x − 3)² + 4", "y = −x² − 5", ... */
function vertexForm(a: number, h: number, k: number): string {
  const lead = a === 1 ? "" : a === -1 ? "\u2212" : num(a);
  const inner = h === 0 ? "x" : `(x ${h > 0 ? "\u2212" : "+"} ${Math.abs(h)})`;
  const tail = k === 0 ? "" : ` ${k > 0 ? "+" : "\u2212"} ${Math.abs(k)}`;
  return `y = ${lead}${inner}\u00b2${tail}`;
}

const point = (x: number, y: number) => `(${num(x)}, ${num(y)})`;

const pairText = (p: number, q: number) => {
  const [lo, hi] = p <= q ? [p, q] : [q, p];
  return `x = ${num(lo)} and x = ${num(hi)}`;
};

/** 3 wrong answers: plausible mistakes first, filler only if there aren't enough. */
function choose3(rng: Rng, correct: string, plausible: string[], filler: string[]): string[] {
  const uniq = (list: string[]) => [...new Set(list)].filter((s) => s !== correct);
  const picked = rng.shuffle(uniq(plausible)).slice(0, 3);
  for (const f of uniq(filler)) {
    if (picked.length >= 3) break;
    if (!picked.includes(f)) picked.push(f);
  }
  return picked;
}

/* ------------------------------------------------------------------ *
 *  Generators
 * ------------------------------------------------------------------ */

/** Read the vertex off the graph. */
export const quadraticVertex: QuestionGenerator = {
  id: "quadratic-vertex",
  generate(rng) {
    const { a, h, k } = randomParabola(rng);
    const correct = point(h, k);
    const wrong = choose3(
      rng,
      correct,
      [point(k, h), point(-h, k), point(h, -k), point(-h, -k)],
      [point(h + 1, k), point(h, k + 1), point(h - 1, k), point(h, k - 1), point(h + 2, k), point(h, k + 2)],
    );
    return shuffledChoice(rng, "What is the vertex of the parabola?", correct, wrong, {
      topic: "Quadratics",
      content: content(vertexFn(a, h, k)),
    });
  },
};

/** Read the x-intercepts (roots) off the graph. */
export const quadraticRoots: QuestionGenerator = {
  id: "quadratic-roots",
  generate(rng) {
    const a = rng.pick([1, -1, 2, -2]);
    // keep the vertex inside the window: |k| = |a|·d²/4 <= 7.5
    const maxD = Math.floor(Math.sqrt(30 / Math.abs(a)));
    const d = rng.int(2, maxD);
    const r1 = rng.int(-7, 7 - d);
    const r2 = r1 + d;

    const correct = pairText(r1, r2);
    const wrong = choose3(
      rng,
      correct,
      [pairText(-r1, -r2), pairText(r1, -r2), pairText(-r1, r2), pairText(r1 + 1, r2 + 1), pairText(r1 - 1, r2 - 1)],
      [pairText(r1, r2 + 1), pairText(r1 - 1, r2), pairText(r1 + 2, r2 + 2), pairText(r1 - 2, r2 - 2)],
    );
    return shuffledChoice(rng, "What are the x-intercepts of the parabola?", correct, wrong, {
      topic: "Quadratics",
      content: content((x) => a * (x - r1) * (x - r2)),
    });
  },
};

/** Match the graph to its vertex-form equation (Desmos graphing underneath to test guesses). */
export const quadraticEquation: QuestionGenerator = {
  id: "quadratic-equation",
  generate(rng) {
    const { a, h, k } = randomParabola(rng);
    const altA = Math.abs(a) === 1 ? a * 2 : a / 2;
    const correct = vertexForm(a, h, k);
    const wrong = choose3(
      rng,
      correct,
      [
        vertexForm(a, -h, k),
        vertexForm(a, h, -k),
        vertexForm(-a, h, k),
        vertexForm(a, -h, -k),
        vertexForm(altA, h, k),
      ],
      [vertexForm(a, h + 1, k), vertexForm(a, h - 1, k), vertexForm(a, h, k + 1), vertexForm(a, h, k - 1)],
    );
    return shuffledChoice(rng, "Which equation matches the graph?", correct, wrong, {
      topic: "Quadratics",
      content: content(vertexFn(a, h, k)),
      embed: { type: "desmos-graphing" },
    });
  },
};

/** How many times does the parabola cross the x-axis? */
export const quadraticSolutions: QuestionGenerator = {
  id: "quadratic-solutions",
  generate(rng) {
    const a = rng.pick([1, -1, 2, -2]);
    const h = rng.int(-5, 5);
    const count = rng.pick([0, 1, 2]);
    const up = a > 0;
    const k = count === 1 ? 0 : count === 2 ? (up ? rng.int(-6, -1) : rng.int(1, 6)) : up ? rng.int(1, 4) : rng.int(-4, -1);

    const correct = String(count);
    const wrong = ["0", "1", "2", "3"].filter((s) => s !== correct);
    return shuffledChoice(
      rng,
      "The graph shows y = f(x). How many real solutions does f(x) = 0 have?",
      correct,
      wrong,
      { topic: "Quadratics", content: content(vertexFn(a, h, k)) },
    );
  },
};

/** Typed + self-graded: axis of symmetry and y-intercept. */
export const quadraticAxisIntercept: QuestionGenerator = {
  id: "quadratic-axis-intercept",
  generate(rng) {
    let { a, h, k } = randomParabola(rng);
    for (let tries = 0; tries < 60 && Math.abs(a * h * h + k) > 7; tries++) {
      ({ a, h, k } = randomParabola(rng));
    }
    if (Math.abs(a * h * h + k) > 7) {
      a = 1;
      h = 1;
      k = -2;
    }
    const y0 = a * h * h + k;
    return typedQuestion(
      "Find the axis of symmetry and the y-intercept of the parabola.",
      `Axis of symmetry: x = ${num(h)} (the vertical line through the vertex at ${point(h, k)}).\ny-intercept: where the graph crosses the y-axis, at y = ${num(y0)}, so ${point(0, y0)}.`,
      { topic: "Quadratics", content: content(vertexFn(a, h, k)) },
    );
  },
};

const complexConjugate: QuestionGenerator = {
    id: "complex-conjugate",
    generate(rng) {
        let a = rng.int(-5, 10);
        let b = rng.int(-5, 10);
        if(b == 0) b = 1;
        if(a == 0) a = 1;
        let c = `${a} + ${b}i`;
        return typedQuestion(
            "Find the complex conjugate of " + c,
            `${a} - ${b}i`
        );
    }
}

const pack4: QuizPack = {
  id: "project",
  title: "Quadratics",
  description: "Solving quadratic equations, complex numbers, graphs",
  items: [
    complexConjugate,
    quadraticVertex,
    quadraticRoots,
    quadraticEquation,
    quadraticSolutions,
    quadraticAxisIntercept,
  ],
  icon: "fa-solid fa-bezier-curve"
}
export default { pack4 };
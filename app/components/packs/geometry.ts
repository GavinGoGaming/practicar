import { mc, shuffledChoice, wrongNumbers } from "../build";
import { dot, label, line, svgDoc, svgUri, unit } from "../svg";
import type { Pt } from "../svg";
import type { QuestionGenerator, QuizPack } from "../Types";

const DEG = Math.PI / 180;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Central vs inscribed angle on the same arc (generated SVG image). */
const circleAngle: QuestionGenerator = {
  id: "circle-angle",
  generate(rng) {
    const theta = rng.int(4, 16) * 10; // central angle of the minor arc AB: 40..160
    const inscribed = theta / 2;
    const findCentral = rng.next() < 0.5;

    const W = 520;
    const H = 450;
    const cx = 260;
    const cy = 225;
    const r = 165;
    const at = (deg: number, radius = r): Pt => ({
      x: cx + radius * Math.cos(deg * DEG),
      y: cy + radius * Math.sin(deg * DEG), // SVG y points down
    });

    const O = { x: cx, y: cy };
    const A = at(90 + theta / 2);
    const B = at(90 - theta / 2);
    const cDeg = 270 + rng.int(-35, 35); // C anywhere on the major arc
    const C = at(cDeg);
    const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };

    const dC = clamp(20 / Math.tan((inscribed / 2) * DEG), 42, 130);
    const dO = clamp(20 / Math.tan((theta / 2) * DEG), 42, r * 0.8);
    const uC = unit(C, M);
    const cLabel = { x: C.x + uC.x * dC, y: C.y + uC.y * dC };
    const oLabel = { x: cx, y: cy + dO };

    const x = { bold: true, color: "#dc2626" };
    const body =
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#111" stroke-width="2.5"/>` +
      line(O, A, "#2563eb") +
      line(O, B, "#2563eb") +
      line(C, A, "#dc2626") +
      line(C, B, "#dc2626") +
      dot(O) +
      label({ x: cx + 16, y: cy - 14 }, "O", { size: 18 }) +
      label(at(90 + theta / 2, r + 24), "A", { size: 18 }) +
      label(at(90 - theta / 2, r + 24), "B", { size: 18 }) +
      label(at(cDeg, r + 24), "C", { size: 18 }) +
      label(oLabel, findCentral ? "x\u00b0" : `${theta}\u00b0`, findCentral ? x : {}) +
      label(cLabel, findCentral ? `${inscribed}\u00b0` : "x\u00b0", findCentral ? {} : x);

    const correct = findCentral ? theta : inscribed;
    const candidates = findCentral
      ? [inscribed, 180 - theta, 180 - inscribed, 360 - theta]
      : [theta, theta * 2, 180 - theta, 180 - inscribed];
    const wrong = wrongNumbers(rng, correct, candidates, { min: 5, max: 360, step: 10 });

    return shuffledChoice(
      rng,
      "O is the center of the circle. What is the value of x?",
      `${correct}\u00b0`,
      wrong.map((n) => `${n}\u00b0`),
      { topic: "Circle angles", content: { type: "whiteboard", image: svgUri(svgDoc(W, H, body)) } },
    );
  },
};

/** Missing angle of a triangle (drawn to scale from the law of sines). */
const triangleAngle: QuestionGenerator = {
  id: "triangle-angle",
  generate(rng) {
    let alpha = 60;
    let beta = 60;
    let gamma = 60;
    for (let i = 0; i < 50; i++) {
      alpha = rng.int(5, 18) * 5;
      beta = rng.int(5, 18) * 5;
      gamma = 180 - alpha - beta;
      if (gamma >= 25 && gamma <= 120) break;
    }
    if (gamma < 25 || gamma > 120) {
      alpha = beta = gamma = 60;
    }

    // P has angle alpha, Q has angle beta, R has angle gamma (base PQ has length 1)
    const b = Math.sin(beta * DEG) / Math.sin(gamma * DEG);
    const raw: Pt[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: b * Math.cos(alpha * DEG), y: -b * Math.sin(alpha * DEG) },
    ];
    const W = 520;
    const H = 400;
    const m = 80;
    const xs = raw.map((p) => p.x);
    const ys = raw.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const bw = Math.max(...xs) - minX;
    const bh = Math.max(...ys) - minY;
    const s = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh);
    const ox = (W - bw * s) / 2;
    const oy = (H - bh * s) / 2;
    const mirror = rng.next() < 0.5;
    const verts: Pt[] = raw.map((p) => {
      const x = ox + (p.x - minX) * s;
      return { x: mirror ? W - x : x, y: oy + (p.y - minY) * s };
    });
    const angles = [alpha, beta, gamma];
    const names = ["A", "B", "C"];
    const unknown = rng.int(0, 2);
    const centroid = {
      x: (verts[0].x + verts[1].x + verts[2].x) / 3,
      y: (verts[0].y + verts[1].y + verts[2].y) / 3,
    };

    let body = `<polygon points="${verts.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(" ")}" fill="none" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>`;
    verts.forEach((v, i) => {
      const u1 = unit(v, verts[(i + 1) % 3]);
      const u2 = unit(v, verts[(i + 2) % 3]);
      const bis = unit({ x: 0, y: 0 }, { x: u1.x + u2.x, y: u1.y + u2.y });
      const toCentroid = Math.hypot(centroid.x - v.x, centroid.y - v.y);
      const d = Math.min(clamp(22 / Math.tan((angles[i] / 2) * DEG), 36, 110), toCentroid * 0.85);
      const isX = i === unknown;
      body +=
        label({ x: v.x + bis.x * d, y: v.y + bis.y * d }, isX ? "x\u00b0" : `${angles[i]}\u00b0`, {
          bold: isX,
          color: isX ? "#dc2626" : "#111",
        }) + label({ x: v.x - bis.x * 22, y: v.y - bis.y * 22 }, names[i], { size: 18 });
    });

    const others = angles.filter((_, i) => i !== unknown);
    const correct = angles[unknown];
    const wrong = wrongNumbers(
      rng,
      correct,
      [others[0] + others[1], 180 - others[0], 180 - others[1], 90 - others[0]],
      { min: 5, max: 175, step: 5 },
    );

    return shuffledChoice(
      rng,
      "The angles of a triangle add up to 180\u00b0. What is the value of x?",
      `${correct}\u00b0`,
      wrong.map((n) => `${n}\u00b0`),
      { topic: "Triangles", content: { type: "whiteboard", image: svgUri(svgDoc(W, H, body)) } },
    );
  },
};

const pack: QuizPack = {
  id: "geometry",
  title: "Geometry (W.I.P)",
  description: "Angles in circles and triangles, with generated diagrams.",
  icon: "fa-solid fa-shapes",
  items: [
    mc("circle-png", "What is the value of x?", ["60", "120", "240", "30"], 1, {
      topic: "Circle angles",
      content: { type: "whiteboard", image: "/circle.png" },
    }),
    circleAngle,
    triangleAngle,
  ],
};

export default pack;
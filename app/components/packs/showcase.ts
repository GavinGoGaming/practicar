import { createRng } from "../rng";
import type { Rng } from "../rng";
import { shuffledChoice, typedQuestion, wrongNumbers } from "../build";
import { svgDoc, svgUri } from "../svg";
import type { ContentSpec, EmbedSpec, GeneratedQuestion, PackItem, QuizPack } from "../Types";

/**
 * Every combination of  answer type x content x embed,
 * once as a static question and once as a generator (3 x 3 x 4 x 2 = 72 items).
 */

const ANSWERS = [
  { id: "mc", label: "Multiple choice" },
  { id: "typed", label: "Typed (normal)" },
  { id: "typed-code", label: "Typed (code)" },
] as const;

const CONTENTS = [
  { id: "wb-image", label: "Whiteboard + image" },
  { id: "wb", label: "Whiteboard" },
  { id: "code", label: "Code compiler" },
] as const;

const EMBEDS: { label: string; spec: EmbedSpec }[] = [
  { label: "No embed", spec: { type: "none" } },
  { label: "Desmos graphing", spec: { type: "desmos-graphing" } },
  { label: "Desmos scientific", spec: { type: "desmos-scientific" } },
  { label: "Any URL", spec: { type: "url", url: "https://www.desmos.com/geometry", title: "Desmos Geometry" } },
];

/** a rows x b columns of dots (an "area model" picture for a x b) */
function dotGrid(a: number, b: number) {
  const gap = 30;
  const W = 60 + (b - 1) * gap;
  const H = 60 + (a - 1) * gap;
  let body = "";
  for (let i = 0; i < a; i++) {
    for (let j = 0; j < b; j++) {
      body += `<circle cx="${30 + j * gap}" cy="${30 + i * gap}" r="10" fill="#2563eb"/>`;
    }
  }
  return svgUri(svgDoc(W, H, body));
}

function build(
  rng: Rng,
  a: number,
  b: number,
  answer: (typeof ANSWERS)[number]["id"],
  content: (typeof CONTENTS)[number]["id"],
  embed: EmbedSpec,
  topic: string,
): GeneratedQuestion {
  const p = a * b;
  const contentSpec: ContentSpec =
    content === "wb-image"
      ? { type: "whiteboard", image: dotGrid(a, b) }
      : content === "wb"
        ? { type: "whiteboard" }
        : { type: "code" };
  const extras = { topic, content: contentSpec, embed };

  if (answer === "mc") {
    const wrong = wrongNumbers(rng, p, [a + b, p + a, p - b, (a + 1) * b, a * (b - 1)], { min: 1 });
    return shuffledChoice(rng, `What is ${a} \u00d7 ${b}?`, String(p), wrong.map(String), extras);
  }
  if (answer === "typed") {
    return typedQuestion(
      `What is ${a} \u00d7 ${b}? Explain how you got it.`,
      `${a} \u00d7 ${b} = ${p}. Think of ${a} groups of ${b} (or ${b} groups of ${a}).`,
      { ...extras, mode: "normal" },
    );
  }
  return typedQuestion(
    `Write a Java expression for ${a} times ${b}.`,
    `${a} * ${b}`,
    { ...extras, mode: "code" },
  );
}

const items: PackItem[] = [];
let k = 0;
for (const answer of ANSWERS) {
  for (const content of CONTENTS) {
    for (const embed of EMBEDS) {
      const seed = ++k;
      const combo = `${answer.label} \u00b7 ${content.label} \u00b7 ${embed.label}`;
      items.push({
        id: `static-${seed}`,
        ...build(createRng(seed), 6, 7, answer.id, content.id, embed.spec, `Static \u00b7 ${combo}`),
      });
      items.push({
        id: `gen-${seed}`,
        generate: (rng) =>
          build(rng, rng.int(3, 9), rng.int(3, 9), answer.id, content.id, embed.spec, `Generator \u00b7 ${combo}`),
      });
    }
  }
}

const pack: QuizPack = {
  id: "showcase",
  title: "Showcase pack",
  description: "Demo pack that has each combo of answer, content, and embed",
  icon: "fa-solid fa-flask",
  items,
};

export default pack;
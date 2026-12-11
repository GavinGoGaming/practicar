import type { Rng } from "./rng";
import type { ContentSpec, EmbedSpec, GeneratedQuestion, Question } from "./Types";

const LETTERS = "abcdefghij";

export interface Extras {
  topic?: string;
  content?: ContentSpec;
  embed?: EmbedSpec;
}

/** Multiple choice with a fixed option order. */
export function choiceQuestion(
  prompt: string,
  options: string[],
  correctIndex: number,
  extras: Extras = {},
): GeneratedQuestion {
  return {
    prompt,
    topic: extras.topic,
    answer: {
      type: "choice",
      options: options.map((text, i) => ({ id: LETTERS[i], text })),
      correctId: LETTERS[correctIndex],
    },
    content: extras.content ?? { type: "whiteboard" },
    embed: extras.embed ?? { type: "none" },
  };
}

/** Multiple choice for generators: picks 3 distractors and shuffles all four options. */
export function shuffledChoice(
  rng: Rng,
  prompt: string,
  correct: string,
  wrong: string[],
  extras: Extras = {},
): GeneratedQuestion {
  const distractors = [...new Set(wrong)].filter((w) => w !== correct);
  if (distractors.length < 3) throw new Error(`Need 3 distractors for "${prompt}"`);
  const texts = rng.shuffle([correct, ...rng.shuffle(distractors).slice(0, 3)]);
  return choiceQuestion(prompt, texts, texts.indexOf(correct), extras);
}

/** Typed + self-graded. */
export function typedQuestion(
  prompt: string,
  guide: string,
  extras: Extras & { mode?: "normal" | "code" } = {},
): GeneratedQuestion {
  return {
    prompt,
    topic: extras.topic,
    answer: { type: "typed", mode: extras.mode ?? "normal", guide },
    content: extras.content ?? { type: "whiteboard" },
    embed: extras.embed ?? { type: "none" },
  };
}

/** Static question helpers (give them an id). */
export const mc = (
  id: string,
  prompt: string,
  options: string[],
  correctIndex: number,
  extras: Extras = {},
): Question => ({ id, ...choiceQuestion(prompt, options, correctIndex, extras) });

export const typed = (
  id: string,
  prompt: string,
  guide: string,
  extras: Extras & { mode?: "normal" | "code" } = {},
): Question => ({ id, ...typedQuestion(prompt, guide, extras) });

/**
 * Distractor numbers: keeps the sensible candidates, then pads with
 * correct ± step, 2·step, ... so there are always at least 3.
 */
export function wrongNumbers(
  rng: Rng,
  correct: number,
  candidates: number[],
  { min = -Infinity, max = Infinity, step = 1 } = {},
): number[] {
  const ok = (n: number) => Number.isInteger(n) && n !== correct && n >= min && n <= max;
  const out = new Set<number>(candidates.filter(ok));
  for (let k = 1; out.size < 3 && k < 60; k++) {
    for (const n of [correct + step * k, correct - step * k]) if (ok(n)) out.add(n);
  }
  return rng.shuffle([...out]);
}
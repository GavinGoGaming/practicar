import { createRng } from "./rng";
import { isGenerator } from "./Types";
import type { Question, QuizPack, SessionQuestion } from "./Types";

export const MAX_QUESTIONS = 100;

export function packStats(pack: QuizPack) {
  const generators = pack.items.filter(isGenerator).length;
  return { questions: pack.items.length - generators, generators };
}

/** The "full quiz" pack among the given ones, if any (it takes over the whole session). */
export const fixedPackOf = (packs: QuizPack[]) => packs.find((p) => p.fixed);

/** Infinity when any selected pack has a generator (they never run out). */
export function maxQuestions(packs: QuizPack[]): number {
  const fixed = fixedPackOf(packs);
  if (fixed) return fixed.items.length;
  let total = 0;
  for (const pack of packs) {
    const { questions, generators } = packStats(pack);
    if (generators > 0) return Infinity;
    total += questions;
  }
  return total;
}

/** Every item of a fixed pack, in order. Generators produce one question each. */
function buildFixed(pack: QuizPack, seed: number): SessionQuestion[] {
  const rng = createRng(seed);
  return pack.items.map((item, i) => {
    const q: Question = isGenerator(item) ? { id: item.id, ...item.generate(rng.child()) } : item;
    return { ...q, uid: `${pack.id}:${q.id}:${i}`, packId: pack.id, packTitle: pack.title };
  });
}

/**
 * Picks `count` questions across the packs.
 * If one of the packs is `fixed`, the session is that whole pack in order instead.
 *
 * Each draw: choose a pack uniformly (so a big pack doesn't drown a small one),
 * then an item uniformly inside it. Static questions are used once; generators
 * can be drawn again and again. Same seed => same quiz.
 */
export function buildSession(packs: QuizPack[], count: number, seed: number): SessionQuestion[] {
  const fixed = fixedPackOf(packs);
  if (fixed) return buildFixed(fixed, seed);

  const rng = createRng(seed);
  const pools = packs.map((pack) => ({
    pack,
    statics: pack.items.filter((i): i is Question => !isGenerator(i)),
    gens: pack.items.filter(isGenerator),
  }));

  const out: SessionQuestion[] = [];
  const seen = new Set<string>();

  while (out.length < count) {
    const live = pools.filter((p) => p.statics.length + p.gens.length > 0);
    if (live.length === 0) break;
    const pool = rng.pick(live);
    const slot = rng.int(0, pool.statics.length + pool.gens.length - 1);

    let question: Question;
    if (slot < pool.statics.length) {
      question = pool.statics.splice(slot, 1)[0];
    } else {
      const gen = pool.gens[slot - pool.statics.length];
      let generated = gen.generate(rng.child());
      // re-roll a few times to avoid showing the same generated problem twice
      for (let tries = 0; tries < 6; tries++) {
        const key = JSON.stringify([generated.prompt, generated.content]);
        if (!seen.has(key)) break;
        generated = gen.generate(rng.child());
      }
      question = { id: gen.id, ...generated };
    }

    seen.add(JSON.stringify([question.prompt, question.content]));
    out.push({
      ...question,
      uid: `${pool.pack.id}:${question.id}:${out.length}`,
      packId: pool.pack.id,
      packTitle: pool.pack.title,
    });
  }
  return out;
}
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { packs as categories } from "./packs/packs";
import { MAX_QUESTIONS, maxQuestions, packStats } from "./session";
import type { QuizPack } from "./Types";

const PRESETS = [5, 10, 20];

// Your category order is kept. Inside each category, full quizzes come first.
const sections = categories
  .map((c) => ({
    title: c.title,
    packs: [...c.packs.filter((p) => p.fixed), ...c.packs.filter((p) => !p.fixed)],
  }))
  .filter((c) => c.packs.length > 0);
const allPacks = sections.flatMap((c) => c.packs);

export default function PackPicker() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(10);

  const chosen = allPacks.filter((p) => selected.includes(p.id));
  const fixedChosen = chosen.find((p) => p.fixed);
  const available = chosen.length ? maxQuestions(chosen) : Infinity;
  const cap = Math.min(MAX_QUESTIONS, available);
  const n = fixedChosen ? fixedChosen.items.length : Math.max(1, Math.min(count, cap));

  // while a full quiz is selected, every other pack is locked
  const isLocked = (pack: QuizPack) => Boolean(fixedChosen) && pack.id !== fixedChosen?.id;

  const toggle = (pack: QuizPack) => {
    if (isLocked(pack)) return;
    setSelected((prev) => {
      if (pack.fixed) return prev.includes(pack.id) ? [] : [pack.id]; // replaces any other selection
      return prev.includes(pack.id) ? prev.filter((x) => x !== pack.id) : [...prev, pack.id];
    });
  };

  /** Select (or deselect) every practice pack in one category. Full quizzes are never bulk-selected. */
  const toggleCategory = (ids: string[]) =>
    setSelected((prev) =>
      ids.every((id) => prev.includes(id))
        ? prev.filter((id) => !ids.includes(id))
        : [...new Set([...prev, ...ids])],
    );

  const start = () => {
    const seed = Math.floor(Math.random() * 2 ** 31);
    const ids = chosen.map((p) => p.id).join(",");
    router.push(`/quiz?packs=${ids}${fixedChosen ? "" : `&n=${n}`}&seed=${seed}`);
  };

  const card = (pack: QuizPack) => {
    const on = selected.includes(pack.id);
    const locked = isLocked(pack);
    const { questions, generators } = packStats(pack);
    return (
      <button
        key={pack.id}
        type="button"
        className={`pack-card${on ? " selected" : ""}${locked ? " locked" : ""}`}
        aria-pressed={on}
        disabled={locked}
        onClick={() => toggle(pack)}
      >
        <i className={`${pack.icon} pack-icon`} aria-hidden="true" />
        <span className="pack-title">{pack.title}</span>
        <span className="pack-desc">{pack.description}</span>
        {pack.fixed ? (
          <span className="pack-badge">
            <i className="fa-solid fa-list-ol" aria-hidden="true" /> Full quiz · {pack.items.length} in order
          </span>
        ) : (
          <span className="pack-meta">
            {questions} question{questions === 1 ? "" : "s"}
            {generators > 0 && ` · ${generators} generator${generators === 1 ? "" : "s"}`}
          </span>
        )}
        {locked && <span className="pack-meta">Locked while a full quiz is selected</span>}
        <i
          className={`fa-solid ${locked ? "fa-lock pack-lock" : "fa-circle-check pack-check"}`}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <div className="home">
      <div className="home-scroll">
        <div className="home-inner">
          <h1>Choose your packs</h1>
          <p className="home-sub">Mix packs and pick how many questions, or take a quiz. Site built by Gavin Fox.</p>
          <div className="pack-actions">
            <button
              type="button"
              className="link-btn"
              disabled={selected.length === 0}
              onClick={() => setSelected([])}
            >
              Clear selection
            </button>
          </div>

          {sections.map((section) => {
            const practiceIds = section.packs.filter((p) => !p.fixed).map((p) => p.id);
            const allOn = practiceIds.length > 0 && practiceIds.every((id) => selected.includes(id));
            return (
              <section key={section.title} className="pack-category">
                <div className="pack-section-head">
                  <h2>{section.title}</h2>
                  {practiceIds.length > 0 && (
                    <span className="pack-actions">
                      <button
                        type="button"
                        className="link-btn"
                        disabled={Boolean(fixedChosen)}
                        onClick={() => toggleCategory(practiceIds)}
                      >
                        {allOn ? "Deselect all" : "Select all"}
                      </button>
                    </span>
                  )}
                </div>
                <div className="pack-grid">{section.packs.map(card)}</div>
              </section>
            );
          })}
        </div>
      </div>

      <div className="start-bar">
        {fixedChosen ? (
          <div className="fixed-summary">
            <i className="fa-solid fa-lock" aria-hidden="true" />
            <span>
              <strong>{fixedChosen.title}</strong>: all {fixedChosen.items.length} questions, in order. Other packs
              are locked.
            </span>
            <button type="button" className="link-btn" onClick={() => setSelected([])}>
              Unlock
            </button>
          </div>
        ) : (
          <>
            <div className="count-controls">
              <span>Questions</span>
              <button type="button" aria-label="Fewer" onClick={() => setCount(Math.max(1, n - 1))}>
                <i className="fa-solid fa-minus" aria-hidden="true" />
              </button>
              <input
                type="number"
                min={1}
                max={Number.isFinite(cap) ? cap : MAX_QUESTIONS}
                value={n}
                aria-label="Number of questions"
                onChange={(e) => setCount(Math.max(1, Number.parseInt(e.target.value, 10) || 1))}
              />
              <button type="button" aria-label="More" onClick={() => setCount(Math.min(cap, n + 1))}>
                <i className="fa-solid fa-plus" aria-hidden="true" />
              </button>
              {PRESETS.map((p) => (
                <button key={p} type="button" className="preset" onClick={() => setCount(p)}>
                  {p}
                </button>
              ))}
            </div>
            {Number.isFinite(available) && count > available && (
              <span className="start-note">Only {available} available in these packs</span>
            )}
          </>
        )}
        <button type="button" className="btn-primary start-btn" disabled={chosen.length === 0} onClick={start}>
          {chosen.length === 0 ? "Select a pack" : `Start (${n})`}
        </button>
      </div>
    </div>
  );
}
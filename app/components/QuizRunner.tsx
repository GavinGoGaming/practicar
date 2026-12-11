"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getPack } from "./packs/packs";
import { MAX_QUESTIONS, buildSession } from "./session";
import type { AnswerState, QuizPack, SessionQuestion } from "./Types";
import AnswerPanel from "./AnswerPanel";
import ContentPane from "./ContentPane";
import Embed from "./Embed";
import { useIsMobile } from "../hooks/useIsMobile";

const EMPTY: AnswerState = { text: "", revealed: false };

interface Config {
  packs: QuizPack[];
  count: number;
  seed: number;
  /** set when the link points at a full (fixed-order) quiz */
  fixed?: QuizPack;
}

function parseConfig(sp: { get(name: string): string | null }): Config {
  const found = (sp.get("packs") ?? "")
    .split(",")
    .map((id) => getPack(id.trim()))
    .filter((p): p is QuizPack => Boolean(p));
  // a full quiz can't be mixed with anything else (also guards hand-edited links)
  const fixed = found.find((p) => p.fixed);
  const packs = fixed ? [fixed] : found;
  const n = Number.parseInt(sp.get("n") ?? "", 10);
  const seed = Number.parseInt(sp.get("seed") ?? "", 10);
  return {
    packs,
    fixed,
    count: fixed
      ? fixed.items.length
      : Number.isFinite(n)
        ? Math.min(MAX_QUESTIONS, Math.max(1, n))
        : 10,
    seed: Number.isFinite(seed) ? seed : 1,
  };
}

/** Reads ?packs=a,b&n=10&seed=123 and builds the question list. */
export default function QuizRunner() {
  const sp = useSearchParams();
  const router = useRouter();
  const config = useMemo(() => parseConfig(sp), [sp]);
  const session = useMemo(
    () => (config.packs.length ? buildSession(config.packs, config.count, config.seed) : []),
    [config],
  );

  if (session.length === 0) {
    return (
      <div className="home">
        <div className="home-scroll">
          <div className="home-inner">
            <h1>No questions</h1>
            <p className="home-sub">That link doesn&apos;t match any quiz packs.</p>
            <Link className="btn-primary" href="/">
              Back to packs
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const newSet = () =>
    router.push(
      `/quiz?packs=${config.packs.map((p) => p.id).join(",")}${config.fixed ? "" : `&n=${config.count}`}&seed=${Math.floor(Math.random() * 2 ** 31)}`,
    );

  // key: a new link (new seed) starts a fresh run
  return <QuizSession key={sp.toString()} session={session} fixed={config.fixed} onNewSet={newSet} />;
}

function QuizSession({
  session,
  fixed,
  onNewSet,
}: {
  session: SessionQuestion[];
  fixed?: QuizPack;
  onNewSet: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [finished, setFinished] = useState(false);
  const [collapsed, setCollapsed] = useState(false); // mobile bottom sheet
  const mobile = useIsMobile();

  const q = session[index];
  const state = answers[q.uid] ?? EMPTY;
  const update = (patch: Partial<AnswerState>) =>
    setAnswers((prev) => ({ ...prev, [q.uid]: { ...(prev[q.uid] ?? EMPTY), ...patch } }));

  if (finished) {
    const correct = session.filter((s) => answers[s.uid]?.correct === true).length;
    return (
      <div className="home">
        <div className="home-scroll">
          <div className="home-inner">
            <h1>
              {correct} / {session.length} correct
            </h1>
            {fixed && <p className="home-sub">{fixed.title}</p>}
            <ul className="review">
              {session.map((s, i) => {
                const r = answers[s.uid]?.correct;
                return (
                  <li key={s.uid} className={r === true ? "ok" : r === false ? "bad" : "skip"}>
                    <i
                      className={`fa-solid ${r === true ? "fa-check" : r === false ? "fa-xmark" : "fa-minus"}`}
                      aria-hidden="true"
                    />
                    <span className="review-text">
                      {s.topic && <small>{s.topic}</small>}
                      {s.prompt}
                    </span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setIndex(i);
                        setFinished(false);
                      }}
                    >
                      Review
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="summary-actions">
              <button type="button" className="btn-primary" onClick={onNewSet}>
                {fixed ? "Retake" : "New set"}
              </button>
              <Link className="btn-secondary" href="/">
                Back to packs
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const last = index === session.length - 1;

  return (
    <div className="content">
      <div className={`content-left${collapsed ? " collapsed" : ""}`}>
        {/* mobile only (hidden by CSS on desktop): tap to collapse / expand the sheet */}
        <button
          type="button"
          className="sheet-handle"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((c) => !c)}
        >
          <span className="sheet-grabber" aria-hidden="true" />
          <span className="sheet-label">
            question {index + 1} of {session.length}
          </span>
          <span className="sheet-prompt">{q.prompt}</span>
          <i className="fa-solid fa-chevron-down sheet-chevron" aria-hidden="true" />
        </button>
        <div className="question-area">
          {fixed && (
            <>
              <span className="mode-badge">
                <i className="fa-solid fa-list-ol" aria-hidden="true" /> {fixed.title} · in order
              </span>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={session.length}
                aria-valuenow={index + 1}
              >
                <div style={{ width: `${((index + 1) / session.length) * 100}%` }} />
              </div>
            </>
          )}
          <i>
            question {index + 1} of {session.length}
          </i>
          {q.topic && <span className="topic">{q.topic}</span>}
          <h2>{q.prompt}</h2>
          <AnswerPanel key={q.uid} question={q} state={state} onChange={update} />
          <div className="quiz-nav">
            <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Previous
            </button>
            {last ? (
              <button type="button" onClick={() => setFinished(true)}>
                Finish
              </button>
            ) : (
              <button type="button" onClick={() => setIndex(index + 1)}>
                Next
              </button>
            )}
          </div>
        </div>
        {/* key: each question gets a fresh calculator; never loaded on phones */}
        {mobile === false && <Embed key={q.uid} embed={q.embed} />}
      </div>
      <div className="content-right">
        {/* key resets the board (and re-locks the new image) per question */}
        <ContentPane key={q.uid} content={q.content} />
      </div>
    </div>
  );
}
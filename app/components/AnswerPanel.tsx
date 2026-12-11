"use client";

import type { AnswerState, Question } from "./Types";

interface Props {
  question: Question;
  state: AnswerState;
  onChange: (patch: Partial<AnswerState>) => void;
}

export default function AnswerPanel({ question, state, onChange }: Props) {
  const { answer } = question;

  if (answer.type === "choice") {
    const locked = state.correct !== undefined;
    return (
      <div className="options">
        {answer.options.map((opt, i) => {
          const result = !locked
            ? ""
            : opt.id === answer.correctId
              ? "correct"
              : opt.id === state.choiceId
                ? "wrong"
                : "";
          const pick = () => {
            if (!locked) onChange({ choiceId: opt.id, correct: opt.id === answer.correctId });
          };
          return (
            <div
              key={opt.id}
              role="button"
              tabIndex={0}
              className={`option ${result}`}
              onClick={pick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pick();
                }
              }}
            >
              <div className="icon">{String.fromCharCode(65 + i)}</div>
              <span>{opt.text}</span>
            </div>
          );
        })}
      </div>
    );
  }

  const code = answer.mode === "code";
  return (
    <div className="typed-wrap">
      <textarea
        className={`typed${code ? " code" : ""}`}
        rows={code ? 5 : 3}
        value={state.text}
        placeholder={code ? "// type your code" : "Type your answer"}
        onChange={(e) => onChange({ text: e.target.value })}
        // code mode: plain text only, no browser "help"
        spellCheck={code ? false : undefined}
        autoCorrect={code ? "off" : undefined}
        autoCapitalize={code ? "off" : undefined}
        autoComplete={code ? "off" : undefined}
        data-gramm={code ? "false" : undefined}
      />
      {!state.revealed ? (
        <button type="button" className="btn-primary" onClick={() => onChange({ revealed: true })}>
          Show guide answer
        </button>
      ) : (
        <>
          <div className="guide-label">Guide answer</div>
          {code ? (
            <pre className="guide code">{answer.guide}</pre>
          ) : (
            <div className="guide">{answer.guide}</div>
          )}
          <div className="grade-row">
            <span>How did you do?</span>
            <button
              type="button"
              className={`grade right${state.correct === true ? " active" : ""}`}
              onClick={() => onChange({ correct: true })}
            >
              <i className="fa-solid fa-check" aria-hidden="true" /> Got it
            </button>
            <button
              type="button"
              className={`grade wrong${state.correct === false ? " active" : ""}`}
              onClick={() => onChange({ correct: false })}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" /> Missed it
            </button>
          </div>
        </>
      )}
    </div>
  );
}
import type { Rng } from "./rng";

/** What sits under the question on desktop. */
export type EmbedSpec =
  | { type: "none" }
  | { type: "desmos-graphing" }
  | { type: "desmos-scientific" }
  /** Any page that allows iframes (sites that send X-Frame-Options won't load). */
  | { type: "url"; url: string; title?: string };

/** What fills the right-hand pane. */
export type ContentSpec =
  /** image is shown on the board, locked in place */
  | { type: "whiteboard"; image?: string }
  /** placeholder for the future code compiler; blank for now */
  | { type: "code" };

export interface ChoiceOption {
  id: string;
  text: string;
}

export type AnswerSpec =
  | { type: "choice"; options: ChoiceOption[]; correctId: string }
  /** self-graded: the student types, reveals the guide, then marks themselves right/wrong */
  | { type: "typed"; mode: "normal" | "code"; guide: string };

export interface Question {
  id: string;
  prompt: string;
  /** small tag shown above the prompt */
  topic?: string;
  answer: AnswerSpec;
  content: ContentSpec;
  embed: EmbedSpec;
}

export type GeneratedQuestion = Omit<Question, "id">;

/** Code that produces a fresh question every time (same seed => same question). */
export interface QuestionGenerator {
  id: string;
  generate: (rng: Rng) => GeneratedQuestion;
}

export type PackItem = Question | QuestionGenerator;

export interface QuizPack {
  id: string;
  title: string;
  description: string;
  /** FontAwesome classes, e.g. "fa-solid fa-shapes" */
  icon: string;
  items: PackItem[];
  /**
   * A full, traditional quiz: every item is included, in the order listed
   * (each generator produces one question). Selecting it locks out all other
   * packs and ignores the question-count setting.
   */
  fixed?: boolean;
}

export function isGenerator(item: PackItem): item is QuestionGenerator {
  return "generate" in item;
}

/** A question as it appears in a running quiz. */
export interface SessionQuestion extends Question {
  uid: string;
  packId: string;
  packTitle: string;
}

export interface AnswerState {
  choiceId?: string;
  text: string;
  revealed: boolean;
  /** undefined = not answered / not graded yet */
  correct?: boolean;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
}
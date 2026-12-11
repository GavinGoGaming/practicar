import type { Quiz } from "./components/Types";
import circles from "./components/Quiz";

// To add a quiz: create another file like ./quiz.ts, import it, add it here.
export const quizzes: Quiz[] = [circles];
export type { Quiz, Question, QuizOption } from "./components/Types";
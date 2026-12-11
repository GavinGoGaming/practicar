import { mc, shuffledChoice, typed, wrongNumbers } from "../build";
import type { QuestionGenerator, QuizPack } from "../Types";

/** What does a % b evaluate to? (multiple choice, code-compiler pane) */
const modExpression: QuestionGenerator = {
  id: "java-mod",
  generate(rng) {
    const a = rng.int(10, 99);
    const b = rng.int(2, 9);
    const correct = a % b;
    const wrong = wrongNumbers(rng, correct, [Math.floor(a / b), b, correct + 1, b - correct], {
      min: 0,
    });
    return shuffledChoice(
      rng,
      `What does ${a} % ${b} evaluate to in Java?`,
      String(correct),
      wrong.map(String),
      { topic: "Java operators", content: { type: "code" } },
    );
  },
};

const pack: QuizPack = {
  id: "programming",
  title: "Java (W.I.P)",
  description: "Basic Java questions.",
  icon: "fa-solid fa-code",
  items: [
    mc(
      "int-division",
      "What does System.out.println(7 / 2); print in Java?",
      ["3", "3.5", "4", "3.0"],
      0,
      { topic: "Java operators" },
    ),
    modExpression,
  ],
};

export default pack;
import type { Quiz } from "./Types";

const quiz: Quiz = {
  id: "circles-1",
  title: "Circles",
  questions: [
    {
      id: "q1",
      prompt: "What is the value of x?",
      content: { type: "whiteboard", image: "/circle.png" },
      answer: {
        type: "choice",
        options: [
          { id: "a", text: "60" },
          { id: "b", text: "120" },
          { id: "c", text: "240" },
          { id: "d", text: "30" },
        ],
        correctId: "b", // TODO: set to the real answer for circle.png
      },
      embed: { type: "desmos-scientific" },
    },
  ],
};

export default quiz;
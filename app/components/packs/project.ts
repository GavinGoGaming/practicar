import { mc } from "../build";
import { QuizPack } from "../Types";

const pack4: QuizPack = {
  id: "p4",
  title: "Unit 4 - Quadratics",
  description: "Math 2+ Quadratics Practice",
  icon: "fa-solid fa-project-diagram",
  fixed: true,
  items: [
    mc('cts_graph', 'Write the function in vertex form [y = a(x-h)^2 + k] and match it with a graph', [
        'y = (x+3)^2 - 6',
        'y = (x+3)^2 + 6',
        'y = (x-3)^2 - 6',
        'y = (x-3)^2 + 6'
    ], 0, {
        content: {
            type: 'whiteboard',
            image: '/cts_graph.png'
        }
    }),
  ]
};
export default pack4;
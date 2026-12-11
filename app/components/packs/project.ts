import { mc, typed } from "../build";
import { QuizPack } from "../Types";

const pack4: QuizPack = {
  id: "p4",
  title: "Unit 4 - Quadratics",
  description: "Math 2+ Quadratics Practice",
  icon: "fa-solid fa-project-diagram",
  fixed: true,
  items: [
    typed('cts_graph', 'Write the function in vertex form and match it with the right graph: y = x^2 + 6x + 3', 
      'y = (x+3)^2 - 6, graph D', {
        content: {
            type: 'whiteboard',
            image: '/cts_graph.png'
        }
    }),
    mc('imagine', 'Simplify the expression: -3 + (8 + 2i) + 7i', [
      '5 + 9i',
      '5 + 5i',
      '11 + 9i',
      '5 + 7i'
    ], 0),
    mc('salt', `Vincent spots a moth in the air far away from him. Having an irrational fear of moths, he picks up his salt-pellet gun and shoots at the moth.
He steps up on a 3 foot tall apple box and shoots it into the air, traveling 32ft/s. How long until the salt hits the moth 15ft in the air?`, [
      '0.25 seconds',
      '0.5 seconds',
      '0.75 seconds',
      '1 second'
    ], 1, {
      content: {
        type: 'whiteboard',
        image: '/salt.png'
      }
    }),
    typed('arch', 'A truck is 11ft tall and 7ft wide. It is trying to travel under an arch that is modeled by y=-0.0625x^2 + 1.25x + 5.75. Will the truck fit under the arch?', 
      'Find the vertex using x=(-b/2a) to find (10, 12). Since 12 is the highest point of the arch, the 11ft truck will fit under.',
      {
        content: {
          type: 'whiteboard',
          image: '/arch.png'
        }
      }
    ),
    mc('parabola', 'Find the vertex, axis of symmetry, focus, and directrix of the parabola y = x^2 + 8x + 16', [
      '(-8, 0), x = -8, F(-8, 1/2), d: y = -1/2',
      '(-4, 0), x = -4, F(-4, -1/4), d: y = 1/4',
      '(-4, 0), x = -4, F(-4, 1/4), d: y = -1/4',
      '(4, 0), x = 4, F(4, 0), d: y = 1/4'
    ], 2)
  ]
};

const pack5: QuizPack = {
  id: "p5",
  title: "Unit 5 - Probability",
  description: "Math 2+ Probability Practice",
  icon: "fa-solid fa-dice",
  fixed: true,
  items: [
    mc('probability', 'A bag contains 5 red marbles, 3 blue marbles, and 2 green marbles. If a marble is drawn at random, what is the probability of drawing a blue marble?', [
      '3/10',
      '1/3',
      '2/5',
      '1/2'
    ], 0),
    mc('probability2', 'A bag contains 10 dark chocolates, 5 milk chocolates, and 15 white chocolates. Wesjanson decides to eat 3 random chocolates. What is the probability that he eats 3 dark chocolates in a row?', [
      '3.33%',
      '3.70%',
      '11.11%',
      '2.96%',
    ], 3),
    mc('probability3', '2237 people that actually touch grass are chosen to report their favorite sport. From the chart, what is the chance that a randomly selected person enjoys watching Baseball or College Football?', [
      '26%',
      '13%',
      '15%',
      '36%'
    ], 0, {
      content: {
        type: 'whiteboard',
        image: '/sports.png'
      }
    }),
    mc('probability4', 'If a random person is selected specifically from the group people who studied, what are the odds that they passed the test?', [
      '95%',
      '89%',
      '75%',
      '12%'
    ], 1, {content:{type:'whiteboard',image:'/study.png'}}),
    typed('probability5', 'What is the sum of 5P2 + 8C3?', '5P2 = 20, 8C3 = 56, so the result is 76')
  ]
}

const pack9: QuizPack = {
  id: "p9",
  title: "Unit 9 - Trigonometry",
  description: "Math 2+ Trigonometry Practice",
  icon: "fa-solid fa-triangle",
  fixed: true,
  items: [
    mc('trig1', 'What is the value of x?', [
      '13.9',
      '24',
      '6.9',
      '6.7'
    ], 2, {
      content: {
        type: 'whiteboard',
        image: '/triangle.png'
      }
    }),
    mc('trianglearea', 'Find the area of the triangle', [
      '336 m^2',
      '672 m^2',
      '168 m^2',
      '650 m^2'
    ], 1, {
      content: {
        type: 'whiteboard',
        image: '/trianglearea.png'
      }
    }),
    mc('trig2', 'What is the area of the triangle?', [
      '96',
      '240',
      '320',
      '110'
    ], 0, {
      content: {
        type: 'whiteboard',
        image: '/area.png'
      }
    }),
    mc('depression', 'Greg\'s glove is perfectly in the middle of this hill. The angle of depression of the hill is 21 degrees, and from top to bottom it is 1200 ft. How far does Luke have to huss-huss-huss to get Greg\'s gloves back?', [
      '~3346.2 ft',
      '~2146.2 ft',
      '~1346.2 ft',
      '~1673.1 ft'
    ], 3, {
      content: {
        type: 'whiteboard',
        image: '/depression.png'
      }
    }),
    mc('classify', 'Classify the triangle with side lengths 30, 34, and 16.', [
      'Right triangle',
      'Acute triangle',
      'Obtuse triangle',
      'Does not form a triangle'
    ], 0)
  ]
};

const pack10: QuizPack = {
  id: "p10",
  title: "Unit 10 - Circles",
  description: "Math 2+ Circles Practice",
  icon: "fa-solid fa-circle",
  fixed: true,
  items: [
    mc('circle1', 'What is the standard form of a circle with center (3, -2) and radius 5?', [
      '(x - 3)^2 + (y + 2)^2 = 25',
      '(x + 3)^2 + (y - 2)^2 = 25',
      '(x - 3)^2 + (y - 2)^2 = 25',
      '(x + 3)^2 + (y + 2)^2 = 25'
    ], 0),
    typed('tricircle', 'Find the measure of the red angle in the triangle inscribed in the circle.', '51 degrees', {
      content: {
        type: 'whiteboard',
        image: '/tricircle.png'
      }
    }),
    typed('half', 'Find the measure of x', 'x = 1/2 * 120 = 60 degrees', {
      content: {
        type: 'whiteboard',
        image: '/half.png'
      }
    }),
    typed('circ', 'The radius of the circle drawn from Miguel\'s forehead to bottom lip is 6.7cm. What is the circumference?', 'C = 2pi*r = 2pi*6.7 = 42.1 cm', {
      content: {
        type: 'whiteboard',
        image: '/gerb.png'
      }
    }),
    mc('pizza', 'A large Pizza Guys pizza has a 14 inch diameter. If a slice (a sector) of pizza is cut with a central angle of 60 degrees, what is the area of the slice?', [
      '51.8 in^2',
      '25.7 in^2',
      '75.6 in^2',
      '103.6 in^2'
    ], 1, {
      content: {
        type: 'whiteboard',
        image: '/pizza.png'
      }
    })
  ]
};

export default {pack4, pack5, pack9, pack10};

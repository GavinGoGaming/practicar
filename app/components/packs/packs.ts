import type { QuizPack } from "../Types";
import geometry from "./geometry";
import algebra from "./algebra";
import programming from "./programming";
import showcase from "./showcase";
import quadratics from "./quadratics";
import pack4 from "./project";

export const packs: {title: string, packs: QuizPack[]}[] = [
    // { title: "DEMO", packs: [showcase] },
    { title: "Math 2+ Practice Final", packs: [pack4] },
    { title: "Math", packs: [geometry, algebra, quadratics.pack4] },
    { title: "Comp Sci", packs: [programming] },
];

export const getPack = (id: string) => packs.flatMap(g => g.packs).find((p) => p.id === id);
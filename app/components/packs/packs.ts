import type { QuizPack } from "../Types";
import geometry from "./geometry";
import algebra from "./algebra";
import programming from "./programming";
import showcase from "./showcase";
import quadratics from "./quadratics";
import project from "./project";

export const packs: {title: string, packs: QuizPack[]}[] = [
    // { title: "DEMO", packs: [showcase] },
    { title: "Math 2+ Practice Final", packs: [project.pack4, project.pack5, project.pack9, project.pack10] },
    // { title: "Math", packs: [geometry, algebra, quadratics.pack4] },
    // { title: "Comp Sci", packs: [programming] },
];

export const getPack = (id: string) => packs.flatMap(g => g.packs).find((p) => p.id === id);
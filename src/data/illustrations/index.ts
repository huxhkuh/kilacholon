import { finance } from "./finance.ts";
import { foundation } from "./foundation.ts";
import { macro } from "./macro.ts";
import { micro } from "./micro.ts";
import type { Illustrations } from "./types.ts";

export const illustrations: Illustrations = { ...foundation, ...finance, ...macro, ...micro };

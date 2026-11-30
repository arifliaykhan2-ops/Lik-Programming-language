// Messages between the page and the worker that runs the program.

import type { LoopInfo } from "../../src/index.ts";

export interface RunRequest {
  js: string;
  lineMap: number[];
  loops: LoopInfo[];
  source: string;
  fileName: string;
  shared: SharedArrayBuffer | null; // null when the page is not cross-origin isolated
}

export type FromWorker =
  | { type: "out"; lines: string[] }
  | { type: "ask"; question: string }
  | { type: "done" }
  | { type: "error"; text: string };

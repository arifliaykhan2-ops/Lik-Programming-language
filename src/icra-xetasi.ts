// Turns an exception thrown by a running Lik program into a Lik error
// (code, Lik line, message). Shared by the terminal runner and the online editor.

import type { ErrorLike } from "./errors.ts";
import type { LoopInfo } from "./generator.ts";
import { LikRuntimeError } from "./icra.ts";

// Finds the Lik line of the innermost stack frame that belongs to the program module.
export function likLineFromStack(e: unknown, moduleUrl: string, lineMap: number[]): number | null {
  const stack = e instanceof Error ? e.stack ?? "" : "";
  for (const frame of stack.split("\n")) {
    const at = frame.indexOf(moduleUrl);
    if (at < 0) continue;
    const m = /:(\d+):\d+\)?$/.exec(frame.slice(at + moduleUrl.length));
    if (m) {
      const likLine = lineMap[Number(m[1]) - 1];
      if (likLine) return likLine;
    }
  }
  return null;
}

// Returns null for exceptions that are not the learner's mistake (bugs in Lik itself).
export function runtimeError(e: unknown, likLine: number | null, loops: LoopInfo[]): ErrorLike | null {
  const at = (line: number | null) => (line ? { line, col: 1, len: 0 } : null);
  if (e instanceof LikRuntimeError) {
    const loop = e.loop ? loops[e.loop - 1] : undefined;
    if (loop) return { code: e.code, message: e.message, hint: loop.hint, span: loop.span };
    return { code: e.code, message: e.message, hint: e.hint, span: at(likLine) };
  }
  if (e instanceof RangeError && /call stack|recursion/i.test(e.message)) {
    return {
      code: "X408",
      span: at(likLine),
      message: "Funksiya özünü həddən artıq çox çağırdı və proqram dayandı.",
      hint: "funksiyanın özünü çağırmağı dayandıran şərti yoxla (məsələn: əgər n <= 1: qaytar 1).",
    };
  }
  return null;
}

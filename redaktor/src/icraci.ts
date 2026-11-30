// Page side of running a program ("icraçı" = runner): compiles the source with
// the loop guard, starts a fresh worker, relays output and answers, and can stop it.

import { compile, formatError } from "../../src/index.ts";
import type { FromWorker, RunRequest } from "./mesajlar.ts";

export type RunEnd = { kind: "ok" } | { kind: "error"; text: string } | { kind: "stopped" };

export interface RunHooks {
  output(lines: string[]): void;
  ask(question: string): Promise<string>;
  end(result: RunEnd): void;
}

const ANSWER_BYTES = 64 * 1024;

export class Runner {
  private worker: Worker | null = null;
  private hooks: RunHooks | null = null;

  get running() {
    return this.worker !== null;
  }

  run(source: string, fileName: string, hooks: RunHooks) {
    this.stop();
    const compiled = compile(source, { fileName, loopGuard: true });
    if (!compiled.ok) {
      hooks.end({ kind: "error", text: formatError(compiled.error, source, fileName) });
      return;
    }

    const shared = crossOriginIsolated ? new SharedArrayBuffer(8 + ANSWER_BYTES) : null;
    const worker = new Worker(new URL("./isci.ts", import.meta.url), { type: "module", name: "lik-proqram" });
    this.worker = worker;
    this.hooks = hooks;

    worker.onmessage = async (event: MessageEvent<FromWorker>) => {
      const m = event.data;
      if (worker !== this.worker) return;
      if (m.type === "out") hooks.output(m.lines);
      else if (m.type === "ask") {
        const answer = await hooks.ask(m.question);
        if (worker !== this.worker || !shared) return;
        const control = new Int32Array(shared, 0, 2);
        // Browsers refuse to encode straight into shared memory, so copy.
        const bytes = new TextEncoder().encode(answer).subarray(0, ANSWER_BYTES);
        new Uint8Array(shared, 8).set(bytes);
        const written = bytes.length;
        Atomics.store(control, 1, written);
        Atomics.store(control, 0, 1);
        Atomics.notify(control, 0);
      } else if (m.type === "done") this.finish({ kind: "ok" });
      else if (m.type === "error") this.finish({ kind: "error", text: m.text });
    };
    worker.onerror = (event) => {
      event.preventDefault();
      this.finish({ kind: "error", text: `Proqramı işə salmaq alınmadı: ${event.message || "naməlum səbəb"}` });
    };

    const request: RunRequest = {
      js: compiled.js, lineMap: compiled.lineMap, loops: compiled.loops, source, fileName, shared,
    };
    worker.postMessage(request);
  }

  stop() {
    if (this.worker) this.finish({ kind: "stopped" });
  }

  private finish(result: RunEnd) {
    this.worker?.terminate();
    this.worker = null;
    const hooks = this.hooks;
    this.hooks = null;
    hooks?.end(result);
  }
}

// Web Worker that runs one compiled Lik program ("işçi" = worker).
// The page can stop it at any moment with worker.terminate(), so an endless
// loop never freezes the editor. «soruş» blocks on Atomics.wait until the page
// writes the answer into the shared buffer.

import { formatError } from "../../src/errors.ts";
import * as icra from "../../src/icra.ts";
import { likLineFromStack, runtimeError } from "../../src/icra-xetasi.ts";
import type { FromWorker, RunRequest } from "./mesajlar.ts";

const scope = self as unknown as {
  postMessage(m: FromWorker): void;
  onmessage: ((e: MessageEvent<RunRequest>) => void) | null;
};

(globalThis as { __likIcra?: unknown }).__likIcra = icra;

// Output is sent in small batches: one message per line is slow for big loops.
let pending: string[] = [];
let flushTimer = 0;
function flush() {
  if (pending.length) scope.postMessage({ type: "out", lines: pending });
  pending = [];
}
function write(line: string) {
  pending.push(line);
  if (pending.length >= 200) flush();
  // A synchronous program never yields, so the timer only fires after it ends;
  // the explicit flushes in ask() and at the end keep the order right.
  if (!flushTimer) flushTimer = setTimeout(() => { flushTimer = 0; flush(); }, 30) as unknown as number;
}

scope.onmessage = async (event) => {
  const { js, lineMap, loops, source, fileName, shared } = event.data;
  const control = shared ? new Int32Array(shared, 0, 2) : null; // [0] answered?, [1] byte length
  const bytes = shared ? new Uint8Array(shared, 8) : null;

  icra.setIO({
    write,
    ask(question) {
      if (!control || !bytes) {
        throw new icra.LikRuntimeError("X410", "Bu brauzerdə «soruş» işləmir: cavabı gözləmək üçün icazə yoxdur.",
          "səhifəni yenidən yüklə. Kömək etməsə, başqa brauzerdə (Chrome, Firefox, Safari) aç.");
      }
      flush();
      Atomics.store(control, 0, 0);
      scope.postMessage({ type: "ask", question });
      Atomics.wait(control, 0, 0);
      return new TextDecoder().decode(bytes.slice(0, Atomics.load(control, 1)));
    },
  });

  // Same line count as the compiled code, so stack line numbers still match lineMap.
  const code = js.replace(/^import \* as lik from "[^"]*";$/m, "const lik = globalThis.__likIcra;");
  const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  try {
    await import(/* @vite-ignore */ url);
    flush();
    scope.postMessage({ type: "done" });
  } catch (e) {
    flush();
    const err = runtimeError(e, likLineFromStack(e, url, lineMap), loops);
    const text = err
      ? formatError(err, source, fileName, true)
      : `Lik-in özündə gözlənilməz xəta baş verdi: ${e instanceof Error ? e.message : String(e)}`;
    scope.postMessage({ type: "error", text });
  } finally {
    URL.revokeObjectURL(url);
  }
};

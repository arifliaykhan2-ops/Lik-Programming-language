// Runs a Lik program in Node: compile, write the JS to a temporary module,
// import it, and translate runtime errors back to Lik line numbers.

import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { formatError } from "./errors.ts";
import { compile } from "./index.ts";
import * as icra from "./icra.ts";

const runtimeURL = new URL(`./icra${import.meta.url.endsWith(".ts") ? ".ts" : ".js"}`, import.meta.url).href;

export interface RunResult {
  ok: boolean;
  error?: string; // formatted error text
}

let counter = 0;

export async function runSource(source: string, fileName: string, io?: Partial<icra.IO>): Promise<RunResult> {
  const compiled = compile(source, { fileName, runtimeImport: runtimeURL });
  if (!compiled.ok) return { ok: false, error: formatError(compiled.error, source, fileName) };

  const dir = realpathSync(mkdtempSync(join(tmpdir(), "lik-")));
  const file = join(dir, `proqram-${++counter}.mjs`);
  writeFileSync(file, compiled.js);
  icra.setIO(io ?? {});
  try {
    await import(pathToFileURL(file).href);
    return { ok: true };
  } catch (e) {
    const likLine = likLineFromStack(e, file, compiled.lineMap);
    if (e instanceof icra.LikRuntimeError) {
      return {
        ok: false,
        error: formatError({ code: e.code, message: e.message, hint: e.hint, span: likLine ? { line: likLine, col: 1, len: 0 } : null },
          source, fileName, true),
      };
    }
    if (e instanceof RangeError && /call stack/i.test(e.message)) {
      return {
        ok: false,
        error: formatError({
          code: "X408", span: likLine ? { line: likLine, col: 1, len: 0 } : null,
          message: "Funksiya özünü həddən artıq çox çağırdı və proqram dayandı.",
          hint: "funksiyanın özünü çağırmağı dayandıran şərti yoxla (məsələn: əgər n <= 1: qaytar 1).",
        }, source, fileName, true),
      };
    }
    throw e;
  } finally {
    icra.setIO({});
    rmSync(dir, { recursive: true, force: true });
  }
}

function likLineFromStack(e: unknown, file: string, lineMap: number[]): number | null {
  const stack = e instanceof Error ? e.stack ?? "" : "";
  const url = pathToFileURL(file).href;
  for (const frame of stack.split("\n")) {
    const at = frame.indexOf(url);
    if (at < 0) continue;
    const m = /:(\d+):\d+\)?$/.exec(frame.slice(at + url.length));
    if (m) {
      const likLine = lineMap[Number(m[1]) - 1];
      if (likLine) return likLine;
    }
  }
  return null;
}

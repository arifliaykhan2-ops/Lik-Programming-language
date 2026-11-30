// Runs a Lik program in Node: compile, write the JS to a temporary module,
// import it, and translate runtime errors back to Lik line numbers.

import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { formatError } from "./errors.ts";
import { compile } from "./index.ts";
import * as icra from "./icra.ts";
import { likLineFromStack, runtimeError } from "./icra-xetasi.ts";

const runtimeURL = new URL(`./icra${import.meta.url.endsWith(".ts") ? ".ts" : ".js"}`, import.meta.url).href;

export interface RunResult {
  ok: boolean;
  error?: string; // formatted error text
}

let counter = 0;

export interface RunOptions {
  loopGuard?: boolean; // stop «nə qədər ki» loops that never end (X405), as the online editor does
}

export async function runSource(source: string, fileName: string, io?: Partial<icra.IO>, options: RunOptions = {}): Promise<RunResult> {
  const compiled = compile(source, { fileName, runtimeImport: runtimeURL, loopGuard: options.loopGuard });
  if (!compiled.ok) return { ok: false, error: formatError(compiled.error, source, fileName) };

  const dir = realpathSync(mkdtempSync(join(tmpdir(), "lik-")));
  const file = join(dir, `proqram-${++counter}.mjs`);
  writeFileSync(file, compiled.js);
  icra.setIO(io ?? {});
  try {
    await import(pathToFileURL(file).href);
    return { ok: true };
  } catch (e) {
    const likLine = likLineFromStack(e, pathToFileURL(file).href, compiled.lineMap);
    const err = runtimeError(e, likLine, compiled.loops);
    if (err) return { ok: false, error: formatError(err, source, fileName, true) };
    throw e;
  } finally {
    icra.setIO({});
    rmSync(dir, { recursive: true, force: true });
  }
}

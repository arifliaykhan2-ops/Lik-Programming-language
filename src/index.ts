// Public API: compile Lik source to JavaScript.

import { check } from "./checker.ts";
import { LikError, formatError } from "./errors.ts";
import { Generator } from "./generator.ts";
import { tokenize } from "./lexer.ts";
import { Parser } from "./parser.ts";

export { LikError, formatError } from "./errors.ts";

export interface CompileOptions {
  fileName?: string;
  runtimeImport?: string; // module specifier of the runtime, default "lik/icra"
}

export type CompileResult =
  | { ok: true; js: string; lineMap: number[] }
  | { ok: false; error: LikError };

export function compile(source: string, options: CompileOptions = {}): CompileResult {
  const fileName = options.fileName ?? "proqram.lik";
  try {
    const lex = tokenize(source);
    const program = new Parser(lex.tokens, lex.lines).parseProgram();
    check(program, lex.lines);
    const out = new Generator({
      fileName,
      runtimeImport: options.runtimeImport ?? "lik/icra",
      comments: lex.comments,
      blankLines: lex.blankLines,
    }).generate(program.body);
    return { ok: true, js: out.js, lineMap: out.lineMap };
  } catch (e) {
    if (e instanceof LikError) return { ok: false, error: e };
    throw e;
  }
}

// Compiles and returns the formatted error text, or null when there is none.
export function checkSource(source: string, fileName = "proqram.lik"): string | null {
  const r = compile(source, { fileName });
  return r.ok ? null : formatError(r.error, source, fileName);
}

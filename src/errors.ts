// Error type shared by the lexer, parser and checker, plus the formatter that
// renders an error in the standard Lik layout (see docs/dil-qaydalari.md §15).

export interface Span {
  line: number; // 1-based
  col: number; // 1-based
  len: number; // number of characters to underline; 0 = no caret line
}

export class LikError extends Error {
  code: string;
  span: Span | null;
  hint: string;

  constructor(code: string, span: Span | null, message: string, hint = "") {
    super(message);
    this.name = "LikError";
    this.code = code;
    this.span = span;
    this.hint = hint;
  }
}

export interface ErrorLike {
  code: string;
  span: Span | null;
  message: string;
  hint: string;
}

export function formatError(
  err: ErrorLike,
  source: string,
  fileName: string,
  runtime = false,
): string {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let head = `Xəta ${err.code} — ${fileName}`;
  if (err.span) head += `, sətir ${err.span.line}`;
  if (runtime) head += ", proqram işləyərkən";
  const out = [head, ""];

  if (err.span) {
    const num = String(err.span.line);
    const text = lines[err.span.line - 1] ?? "";
    out.push(`  ${num} | ${text}`);
    if (err.span.len > 0) {
      out.push(`  ${" ".repeat(num.length)} | ${" ".repeat(err.span.col - 1)}${"^".repeat(err.span.len)}`);
    }
  }
  for (const line of err.message.split("\n")) out.push(`  ${line}`);
  if (err.hint) {
    out.push("");
    const [first, ...rest] = err.hint.split("\n");
    out.push(`  Məsləhət: ${first}`.trimEnd());
    for (const line of rest) out.push(`  ${line}`);
  }
  return out.join("\n");
}

// Folds Azerbaijani letters to their closest ASCII form. Used to recognise words
// typed without an Azerbaijani keyboard ("eger" → "əgər").
export function foldAscii(word: string): string {
  return word
    .toLocaleLowerCase("az")
    .replace(/ə/g, "e")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u");
}

export function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

// Picks the most similar candidate, or null when nothing is close enough.
export function suggest(word: string, candidates: Iterable<string>): string | null {
  const folded = foldAscii(word);
  let best: string | null = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    if (c === word) continue;
    if (foldAscii(c) === folded) return c;
    const d = levenshtein(word, c);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  const limit = word.length <= 3 ? 1 : 2;
  return bestDist <= limit ? best : null;
}

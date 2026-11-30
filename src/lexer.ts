// Turns Lik source text into tokens. Indentation becomes INDENT/DEDENT tokens
// (Python style), multi-word keywords ("hər biri üçün") become one token, and
// "{...}" parts inside strings are kept as raw source for the parser.

import { LikError, foldAscii } from "./errors.ts";

export type TokenKind = "num" | "str" | "ident" | "kw" | "op" | "newline" | "indent" | "dedent" | "eof";

export type StrPart =
  | { kind: "text"; value: string }
  | { kind: "expr"; source: string; line: number; col: number };

export interface Token {
  kind: TokenKind;
  value: string;
  line: number;
  col: number;
  len: number;
  parts?: StrPart[];
}

export interface Comment {
  line: number;
  text: string;
  trailing: boolean;
}

export interface LexResult {
  tokens: Token[];
  comments: Comment[];
  blankLines: Set<number>;
  lines: string[];
}

export const KEYWORDS = new Set([
  "dəyişən", "əgər", "yoxsa", "yoxsa əgər", "təkrarla", "dəfə", "hər biri üçün", "içində",
  "nə qədər ki", "funksiya", "qaytar", "yaz", "soruş", "doğru", "yanlış", "boş",
  "və", "və ya", "deyil", "dayan", "növbəti",
]);

// Words that only exist as part of a multi-word keyword.
const PHRASE_PARTS: Record<string, string> = {
  hər: "hər biri üçün",
  biri: "hər biri üçün",
  üçün: "hər biri üçün",
  nə: "nə qədər ki",
  qədər: "nə qədər ki",
  ki: "nə qədər ki",
  ya: "və ya",
};

// ASCII spellings of keywords → the correct keyword (for error X104).
const ASCII_KEYWORDS = new Map<string, string>();
for (const kw of KEYWORDS) {
  if (!kw.includes(" ")) ASCII_KEYWORDS.set(foldAscii(kw), kw);
}
for (const [part, phrase] of Object.entries(PHRASE_PARTS)) {
  if (!ASCII_KEYWORDS.has(foldAscii(part))) ASCII_KEYWORDS.set(foldAscii(part), phrase);
}

const TWO_CHAR_OPS = new Set(["==", "!=", "<=", ">="]);
const ONE_CHAR_OPS = new Set(["+", "-", "*", "/", "%", "<", ">", "=", "(", ")", "[", "]", "{", "}", ",", ":"]);
const CLOSERS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

const isLetter = (ch: string) => /\p{L}/u.test(ch);
const isIdentChar = (ch: string) => /[\p{L}\p{M}\p{N}_]/u.test(ch);
const isDigit = (ch: string) => ch >= "0" && ch <= "9";

interface Bracket {
  ch: string;
  line: number;
  col: number;
}

class Scanner {
  tokens: Token[] = [];
  comments: Comment[] = [];
  brackets: Bracket[] = [];
  inInterpolation: boolean;

  constructor(inInterpolation: boolean) {
    this.inInterpolation = inInterpolation;
  }

  push(kind: TokenKind, value: string, line: number, col: number, len: number, parts?: StrPart[]) {
    const tok: Token = { kind, value, line, col, len };
    if (parts) tok.parts = parts;
    this.tokens.push(tok);
  }

  // Scans `text` (one physical line, or the inside of a "{...}" part).
  // `colOffset` is the 1-based column of text[0] in the original line.
  scan(text: string, line: number, colOffset: number) {
    let i = 0;
    const col = (idx: number) => colOffset + idx;

    while (i < text.length) {
      const ch = text[i];

      if (ch === " ") {
        i++;
        continue;
      }
      if (ch === "\t") {
        throw new LikError("X110", { line, col: col(i), len: 1 },
          "Tab işarəsi kodda işlənmir.", "Tab yerinə boşluq yaz (girinti üçün 4 boşluq).");
      }
      if (ch === "#") {
        if (this.inInterpolation) {
          throw new LikError("X111", { line, col: col(i), len: 1 }, "Mətnin içindəki { } hissəsində # işlənmir.");
        }
        const before = text.slice(0, i).trim();
        this.comments.push({ line, text: text.slice(i + 1).trim(), trailing: before.length > 0 });
        return;
      }

      // Numbers
      if (isDigit(ch)) {
        let j = i;
        while (j < text.length && isDigit(text[j])) j++;
        if (text[j] === "." && isDigit(text[j + 1] ?? "")) {
          j++;
          while (j < text.length && isDigit(text[j])) j++;
        }
        const raw = text.slice(i, j);
        if (text[j] === "," && isDigit(text[j + 1] ?? "") && this.brackets.length === 0) {
          let k = j + 1;
          while (k < text.length && isDigit(text[k])) k++;
          const wrong = text.slice(i, k);
          throw new LikError("X107", { line, col: col(j), len: 1 },
            "Kəsr ədədlər Lik-də vergüllə yox, nöqtə ilə yazılır.",
            `\n    ${text.trim().replace(wrong, wrong.replace(",", "."))}`);
        }
        if (j < text.length && isLetter(text[j])) {
          throw new LikError("X111", { line, col: col(i), len: j - i + 1 },
            "Ad rəqəmlə başlaya bilməz.", "Adın əvvəlinə hərf yaz, məsələn: say2");
        }
        this.push("num", raw, line, col(i), j - i);
        i = j;
        continue;
      }

      // Words: identifiers and keywords
      if (isLetter(ch)) {
        let j = i;
        while (j < text.length && isIdentChar(text[j])) j++;
        const word = text.slice(i, j);
        i = this.word(word, text, i, j, line, colOffset);
        continue;
      }

      if (ch === '"') {
        i = this.string(text, i, line, colOffset);
        continue;
      }

      if (ch === "«" || ch === "»" || ch === "“" || ch === "”" || ch === "'") {
        throw new LikError("X109", { line, col: col(i), len: 1 },
          `«${ch}» dırnaq işarəsi kodda işlənmir.`,
          'Mətni klaviaturadakı adi qoşa dırnaq arasında yaz: "Salam"');
      }

      const two = text.slice(i, i + 2);
      if (TWO_CHAR_OPS.has(two)) {
        this.push("op", two, line, col(i), 2);
        i += 2;
        continue;
      }
      if (two === "&&" || two === "||") {
        const word = two === "&&" ? "və" : "və ya";
        throw new LikError("X111", { line, col: col(i), len: 2 },
          `«${two}» Lik-də işlənmir.`, `Bunun yerinə «${word}» yaz.`);
      }
      if (ONE_CHAR_OPS.has(ch)) {
        if (ch === "(" || ch === "[" || ch === "{") this.brackets.push({ ch, line, col: col(i) });
        if (CLOSERS[ch]) {
          const open = this.brackets.pop();
          if (!open) {
            throw new LikError("X111", { line, col: col(i), len: 1 },
              `Bu «${ch}» mötərizəsi artıqdır: ondan əvvəl açılan «${CLOSERS[ch]}» yoxdur.`);
          }
          if (open.ch !== CLOSERS[ch]) {
            throw new LikError("X111", { line, col: col(i), len: 1 },
              `Sətir ${open.line}-dəki «${open.ch}» mötərizəsi «${ch}» ilə bağlana bilməz.`,
              `«${open.ch}» mötərizəsini «${closerOf(open.ch)}» ilə bağla.`);
          }
        }
        this.push("op", ch, line, col(i), 1);
        i++;
        continue;
      }
      if (ch === ";") {
        throw new LikError("X111", { line, col: col(i), len: 1 },
          "Lik-də nöqtəli vergül (;) lazım deyil.", "Hər əmri ayrı sətirdə yaz.");
      }
      if (ch === "!") {
        throw new LikError("X111", { line, col: col(i), len: 1 },
          "«!» işarəsi tək işlənmir.", "«Deyil» mənasında «deyil» sözünü yaz, «bərabər deyil» üçün isə «!=».");
      }
      throw new LikError("X111", { line, col: col(i), len: 1 }, `«${ch}» işarəsini tanımıram.`);
    }
  }

  // Handles one word; returns the index after the (possibly multi-word) token.
  word(word: string, text: string, start: number, end: number, line: number, colOffset: number): number {
    const col = colOffset + start;

    const peek = (from: number): { word: string; start: number; end: number } | null => {
      let k = from;
      while (text[k] === " ") k++;
      if (!isLetter(text[k] ?? "")) return null;
      let m = k;
      while (m < text.length && isIdentChar(text[m])) m++;
      return { word: text.slice(k, m), start: k, end: m };
    };

    const phrase = (parts: string[]): number => {
      let pos = end;
      for (const expected of parts) {
        const next = peek(pos);
        if (!next || next.word !== expected) {
          const full = [word, ...parts].join(" ");
          throw new LikError("X114", { line, col, len: (next ? next.end : end) - start },
            `«${full}» açar sözü tam yazılmayıb.`, `Bu söz həmişə belə yazılır: ${full}`);
        }
        pos = next.end;
      }
      this.push("kw", [word, ...parts].join(" "), line, col, pos - start);
      return pos;
    };

    if (word === "hər") return phrase(["biri", "üçün"]);
    if (word === "nə") return phrase(["qədər", "ki"]);
    if (word === "yoxsa" || word === "və") {
      const next = peek(end);
      const follow = word === "yoxsa" ? "əgər" : "ya";
      if (next && next.word === follow) {
        this.push("kw", `${word} ${follow}`, line, col, next.end - start);
        return next.end;
      }
      this.push("kw", word, line, col, end - start);
      return end;
    }
    if (KEYWORDS.has(word)) {
      this.push("kw", word, line, col, end - start);
      return end;
    }
    if (PHRASE_PARTS[word]) {
      throw new LikError("X114", { line, col, len: end - start },
        `«${word}» sözü tək işlənmir, o «${PHRASE_PARTS[word]}» açar sözünün hissəsidir.`,
        `Ad kimi başqa söz seç, və ya açar sözü tam yaz: ${PHRASE_PARTS[word]}`);
    }
    const lower = word.toLocaleLowerCase("az");
    if (lower !== word && (KEYWORDS.has(lower) || PHRASE_PARTS[lower])) {
      throw new LikError("X104", { line, col, len: end - start },
        `«${word}» sözünü tanımıram.`,
        `Açar sözlər həmişə kiçik hərflə yazılır: ${PHRASE_PARTS[lower] ?? lower}`);
    }
    const ascii = ASCII_KEYWORDS.get(foldAscii(word));
    if (ascii && ascii !== word) {
      throw new LikError("X104", { line, col, len: end - start },
        `«${word}» sözünü tanımıram.`,
        `bəlkə «${ascii}» demək istəyirdin? Lik-də açar sözlər\nAzərbaycan hərfləri ilə yazılır: ə, ş, ç, ğ, ı, ö, ü.`);
    }
    this.push("ident", word, line, col, end - start);
    return end;
  }

  // Scans a string literal starting at text[start] === '"'.
  string(text: string, start: number, line: number, colOffset: number): number {
    const parts: StrPart[] = [];
    let buf = "";
    let i = start + 1;
    const unterminated = () =>
      new LikError("X106", { line, col: colOffset + start, len: 1 },
        "Mətn burada başlayır, amma sətrin sonuna qədər bağlanmır.",
        `mətnin sonuna da dırnaq qoy:\n    ${text.trim()}"`);

    while (true) {
      if (i >= text.length) throw unterminated();
      const ch = text[i];
      if (ch === '"') {
        i++;
        break;
      }
      if (ch === "\\") {
        const next = text[i + 1];
        const map: Record<string, string> = { '"': '"', "\\": "\\", n: "\n", t: "\t", "{": "{", "}": "}" };
        if (next === undefined || !(next in map)) {
          throw new LikError("X111", { line, col: colOffset + i, len: 2 },
            `«\\${next ?? ""}» xüsusi simvolunu tanımıram.`,
            'Mümkün olanlar: \\" \\\\ \\n \\t \\{ \\}');
        }
        buf += map[next];
        i += 2;
        continue;
      }
      if (ch === "{") {
        // Find the matching "}", skipping nested braces and strings.
        let depth = 1;
        let j = i + 1;
        let inStr = false;
        while (j < text.length && depth > 0) {
          const c = text[j];
          if (inStr) {
            if (c === "\\") j++;
            else if (c === '"') inStr = false;
          } else if (c === '"') inStr = true;
          else if (c === "{") depth++;
          else if (c === "}") depth--;
          if (depth > 0) j++;
        }
        if (depth > 0) {
          throw new LikError("X106", { line, col: colOffset + i, len: 1 },
            "Mətnin içində «{» açılıb, amma «}» ilə bağlanmayıb.",
            "Fiqurlu mötərizənin özünü yazmaq istəyirsənsə: \\{");
        }
        const inner = text.slice(i + 1, j);
        if (inner.trim() === "") {
          throw new LikError("X111", { line, col: colOffset + i, len: 2 },
            "Fiqurlu mötərizənin içi boşdur.", "İçinə dəyişən adı yaz, məsələn: {ad}");
        }
        if (buf) parts.push({ kind: "text", value: buf });
        buf = "";
        parts.push({ kind: "expr", source: inner, line, col: colOffset + i + 1 });
        i = j + 1;
        continue;
      }
      buf += ch;
      i++;
    }
    if (buf || parts.length === 0) parts.push({ kind: "text", value: buf });
    this.push("str", text.slice(start, i), line, colOffset + start, i - start, parts);
    return i;
  }
}

function closerOf(open: string): string {
  return open === "(" ? ")" : open === "[" ? "]" : "}";
}

export function tokenize(source: string): LexResult {
  const lines = source.normalize("NFC").replace(/\r\n?/g, "\n").split("\n");
  const sc = new Scanner(false);
  const blankLines = new Set<number>();
  const indents = [0];

  for (let n = 0; n < lines.length; n++) {
    const lineNo = n + 1;
    const text = lines[n];

    if (sc.brackets.length > 0) {
      // Inside brackets: newlines and indentation do not matter.
      sc.scan(text, lineNo, 1);
      if (sc.brackets.length === 0) sc.push("newline", "", lineNo, text.length + 1, 0);
      continue;
    }

    let indent = 0;
    while (text[indent] === " ") indent++;
    if (text[indent] === "\t") {
      throw new LikError("X110", { line: lineNo, col: indent + 1, len: 1 },
        "Girinti üçün Tab işlənmir.", "Tab yerinə 4 boşluq yaz (redaktor bunu özü edə bilər).");
    }
    const rest = text.slice(indent);
    if (rest.trim() === "") {
      blankLines.add(lineNo);
      continue;
    }
    if (rest.startsWith("#")) {
      sc.comments.push({ line: lineNo, text: rest.slice(1).trim(), trailing: false });
      continue;
    }

    const top = indents[indents.length - 1];
    if (indent > top) {
      indents.push(indent);
      sc.push("indent", "", lineNo, 1, indent);
    } else if (indent < top) {
      let popped = top;
      while (indent < indents[indents.length - 1]) {
        popped = indents.pop()!;
        sc.push("dedent", "", lineNo, 1, 0);
      }
      if (indent !== indents[indents.length - 1]) {
        throw new LikError("X103", { line: lineNo, col: indent + 1, len: 1 },
          "Bu sətir yuxarıdakı sətirlərlə eyni qədər sağa çəkilməyib\n" +
            `(yuxarıda ${popped} boşluq, burada ${indent} boşluq var).`,
          "bir blokun bütün sətirlərini eyni qədər sağa çək.");
      }
    }

    sc.scan(rest, lineNo, indent + 1);
    if (sc.brackets.length === 0) sc.push("newline", "", lineNo, text.length + 1, 0);
  }

  if (sc.brackets.length > 0) {
    const open = sc.brackets[sc.brackets.length - 1];
    throw new LikError("X112", { line: open.line, col: open.col, len: 1 },
      `Bu «${open.ch}» mötərizəsi açılıb, amma bağlanmayıb.`,
      `mötərizəni «${closerOf(open.ch)}» ilə bağla.`);
  }
  const last = lines.length;
  while (indents.length > 1) {
    indents.pop();
    sc.push("dedent", "", last + 1, 1, 0);
  }
  sc.push("eof", "", last + 1, 1, 0);
  return { tokens: sc.tokens, comments: sc.comments, blankLines, lines };
}

// Tokenizes the source of a "{...}" part inside a string.
export function tokenizeInline(source: string, line: number, col: number): Token[] {
  const sc = new Scanner(true);
  sc.scan(source, line, col);
  if (sc.brackets.length > 0) {
    const open = sc.brackets[sc.brackets.length - 1];
    throw new LikError("X112", { line: open.line, col: open.col, len: 1 },
      `Bu «${open.ch}» mötərizəsi açılıb, amma bağlanmayıb.`);
  }
  sc.push("eof", "", line, col + source.length, 0);
  return sc.tokens;
}

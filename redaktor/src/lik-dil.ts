// Lik support for CodeMirror ("dil" = language): highlighting, indentation,
// Azerbaijani letter shortcuts and keyword completion that understands
// ASCII spellings ("eger" → "əgər").

import { type Completion, type CompletionContext, type CompletionResult, autocompletion } from "@codemirror/autocomplete";
import { indentUnit, indentService, HighlightStyle, StreamLanguage, syntaxHighlighting, type StreamParser } from "@codemirror/language";
import { EditorSelection, type Extension } from "@codemirror/state";
import { EditorView, type KeyBinding } from "@codemirror/view";
import { indentLess, indentMore } from "@codemirror/commands";
import { tags as t } from "@lezer/highlight";
import { BUILTINS } from "../../src/ast.ts";
import { foldAscii } from "../../src/errors.ts";
import { KEYWORDS } from "../../src/lexer.ts";

export const INDENT = "    ";

// ---------- highlighting ----------

const VALUES = new Set(["doğru", "yanlış", "boş"]);
const PHRASE = /^(yoxsa əgər|hər biri üçün|nə qədər ki|və ya)(?![\p{L}\p{N}_])/u;
const WORD = /^[\p{L}_][\p{L}\p{N}_]*/u;

interface State {
  inString: boolean;
  afterFunksiya: boolean;
}

const parser: StreamParser<State> = {
  name: "lik",
  startState: () => ({ inString: false, afterFunksiya: false }),
  token(stream, state) {
    if (state.inString) {
      if (stream.match(/^\{[^}"]*\}?/)) return "special";
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === "\\") stream.next();
        else if (ch === '"') { state.inString = false; return "string"; }
        else if (stream.peek() === "{") return "string";
      }
      state.inString = false; // strings end at the line end (X106)
      return "string";
    }
    if (stream.eatSpace()) return null;
    const ch = stream.peek();
    if (ch === "#") { stream.skipToEnd(); return "comment"; }
    if (ch === '"') {
      stream.next();
      state.inString = true;
      if (stream.peek() === "{") return "string";
      return parser.token(stream, state) ?? "string";
    }
    if (stream.match(/^\d+(\.\d+)?/)) return "number";
    if (stream.match(PHRASE)) return "keyword";
    const word = stream.match(WORD) as RegExpMatchArray | null;
    if (word) {
      const w = word[0];
      if (state.afterFunksiya) { state.afterFunksiya = false; return "definition"; }
      if (w === "funksiya") { state.afterFunksiya = true; return "keyword"; }
      if (VALUES.has(w)) return "atom";
      if (KEYWORDS.has(w)) return "keyword";
      if (BUILTINS.has(w)) return "builtin";
      if (stream.match(/^\s*\(/, false)) return "function";
      return "variable";
    }
    if (stream.match(/^(==|!=|<=|>=|[-+*/%<>=])/)) return "operator";
    stream.next();
    return "punctuation";
  },
  tokenTable: {
    special: t.special(t.string),
    definition: t.definition(t.function(t.variableName)),
    builtin: t.standard(t.function(t.variableName)),
    function: t.function(t.variableName),
    variable: t.variableName,
    punctuation: t.punctuation,
  },
  languageData: { commentTokens: { line: "#" } },
};

export const likLanguage = StreamLanguage.define(parser);

export const likHighlight = HighlightStyle.define([
  { tag: t.keyword, color: "var(--hl-keyword)", fontWeight: "600" },
  { tag: t.atom, color: "var(--hl-atom)", fontWeight: "600" },
  { tag: t.number, color: "var(--hl-number)" },
  { tag: t.string, color: "var(--hl-string)" },
  { tag: t.special(t.string), color: "var(--hl-special)" },
  { tag: t.comment, color: "var(--hl-comment)", fontStyle: "italic" },
  { tag: t.definition(t.function(t.variableName)), color: "var(--hl-function)", fontWeight: "600" },
  { tag: t.standard(t.function(t.variableName)), color: "var(--hl-builtin)" },
  { tag: t.function(t.variableName), color: "var(--hl-function)" },
  { tag: t.operator, color: "var(--hl-operator)" },
  // JavaScript panel
  { tag: [t.propertyName, t.className], color: "var(--hl-function)" },
  { tag: [t.bool, t.null], color: "var(--hl-atom)" },
  { tag: t.controlKeyword, color: "var(--hl-keyword)", fontWeight: "600" },
  { tag: t.definitionKeyword, color: "var(--hl-keyword)", fontWeight: "600" },
]);

// ---------- indentation ----------

// The new line keeps the indentation of the line above, one step more after «:».
const likIndent = indentService.of((cx, pos) => {
  let line = cx.lineAt(pos, -1);
  while (line.from > 0 && line.text.trim() === "") line = cx.lineAt(line.from - 1, -1);
  const indent = /^ */.exec(line.text)![0].length;
  const code = line.text.replace(/#.*$/, "").trimEnd();
  return code.endsWith(":") ? indent + INDENT.length : indent;
});

// Tab inside a line inserts spaces up to the next step; at the line start
// (or with a selection) it indents the whole lines. Shift+Tab un-indents.
const tabKey: KeyBinding = {
  key: "Tab",
  run(view) {
    const { state } = view;
    const inText = state.selection.ranges.every((r) => {
      const line = state.doc.lineAt(r.head);
      return r.empty && /\S/.test(line.text.slice(0, r.head - line.from));
    });
    if (!inText) return indentMore(view);
    view.dispatch(state.changeByRange((r) => {
      const col = r.head - state.doc.lineAt(r.head).from;
      const spaces = " ".repeat(INDENT.length - (col % INDENT.length));
      return { changes: { from: r.head, insert: spaces }, range: EditorSelection.cursor(r.head + spaces.length) };
    }));
    return true;
  },
  shift: indentLess,
};

// ---------- Azerbaijani letters ----------

export const LETTERS: [string, string][] = [
  ["ə", "Ə"], ["ı", "I"], ["ö", "Ö"], ["ü", "Ü"], ["ğ", "Ğ"], ["ş", "Ş"], ["ç", "Ç"],
];

// Letter followed by a backtick: e` → ə, s` → ş, i` → ı, I` → İ ...
const BACKTICK: Record<string, string> = {
  e: "ə", E: "Ə", i: "ı", I: "İ", o: "ö", O: "Ö", u: "ü", U: "Ü",
  g: "ğ", G: "Ğ", s: "ş", S: "Ş", c: "ç", C: "Ç",
};

const backtickLetters = EditorView.inputHandler.of((view, from, to, text) => {
  if (text !== "`" || from !== to || from === 0) return false;
  const before = view.state.doc.sliceString(from - 1, from);
  const letter = BACKTICK[before];
  if (!letter) return false;
  view.dispatch({ changes: { from: from - 1, to, insert: letter }, selection: { anchor: from }, userEvent: "input.type" });
  return true;
});

// ---------- completion ----------

const WORDS: Completion[] = [
  ...[...KEYWORDS].map((k) => ({ label: k, type: "keyword", boost: 2 })),
  ...[...BUILTINS].map((b) => ({ label: b, type: "function", apply: `${b}(`, detail: "hazır funksiya" })),
];

function declaredNames(text: string): Completion[] {
  const out = new Map<string, Completion>();
  for (const m of text.matchAll(/dəyişən\s+([\p{L}_][\p{L}\p{N}_]*)/gu)) out.set(m[1], { label: m[1], type: "variable" });
  for (const m of text.matchAll(/hər biri üçün\s+([\p{L}_][\p{L}\p{N}_]*)/gu)) out.set(m[1], { label: m[1], type: "variable" });
  for (const m of text.matchAll(/funksiya\s+([\p{L}_][\p{L}\p{N}_]*)\s*\(([^)]*)\)/gu)) {
    out.set(m[1], { label: m[1], type: "function", apply: `${m[1]}(` });
    for (const p of m[2].split(",")) if (p.trim()) out.set(p.trim(), { label: p.trim(), type: "variable" });
  }
  return [...out.values()];
}

function complete(cx: CompletionContext): CompletionResult | null {
  const word = cx.matchBefore(/[\p{L}_][\p{L}\p{N}_]*/u);
  if (!word && !cx.explicit) return null;
  const typed = word?.text ?? "";
  const folded = foldAscii(typed);
  const options = [...WORDS, ...declaredNames(cx.state.doc.toString())]
    .filter((o) => o.label !== typed && foldAscii(o.label).startsWith(folded));
  if (!options.length) return null;
  return { from: word?.from ?? cx.pos, options, filter: false };
}

// ---------- everything together ----------

export function lik(): Extension {
  return [
    likLanguage,
    syntaxHighlighting(likHighlight),
    indentUnit.of(INDENT),
    likIndent,
    backtickLetters,
    autocompletion({ override: [complete], icons: false }),
  ];
}

export const likKeys: KeyBinding[] = [tabKey];

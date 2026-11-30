// Emits readable JavaScript from a checked syntax tree (rules: docs/dil-qaydalari.md §16).
// Where the checker proved the types, plain JS operators are used; otherwise the
// call goes through a checking helper of the runtime (`lik.topla`, `lik.al`, ...).

import type { Expr, Stmt, Type } from "./ast.ts";
import { BUILTINS } from "./ast.ts";
import type { Comment } from "./lexer.ts";

const JS_RESERVED = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do",
  "else", "enum", "export", "extends", "false", "finally", "for", "function", "if", "import", "in",
  "instanceof", "new", "null", "return", "super", "switch", "this", "throw", "true", "try", "typeof",
  "var", "void", "while", "with", "yield", "let", "static", "implements", "interface", "package",
  "private", "protected", "public", "await", "async", "arguments", "eval", "undefined", "NaN",
  "Infinity", "Object", "lik", "globalThis", "console",
]);

export const jsName = (name: string) => (JS_RESERVED.has(name) ? `_${name}` : name);

// JavaScript operator precedence (higher binds tighter).
const PREC = { atom: 20, unary: 15, mul: 13, add: 12, rel: 10, eq: 9, and: 5, or: 4 } as const;

interface Code {
  code: string;
  prec: number;
}

const k = (t: Type | undefined) => t?.k ?? "unknown";
const isNum = (e: Expr) => k(e.type) === "num";
const isStr = (e: Expr) => k(e.type) === "str";
const isPrimitive = (e: Expr) => ["num", "str", "bool", "null"].includes(k(e.type));

export interface GenOptions {
  fileName: string;
  runtimeImport: string;
  comments: Comment[];
  blankLines: Set<number>;
}

export interface GenResult {
  js: string;
  lineMap: number[]; // lineMap[i] = Lik line of JS line i + 1 (0 = none)
}

export class Generator {
  out: string[] = [];
  lineMap: number[] = [];
  level = 0;
  itemsInBlock = 0;
  comments: Comment[];
  commentIdx = 0;
  blankLines: Set<number>;
  tmp = 0;
  trailingFor = 0;
  opts: GenOptions;

  constructor(opts: GenOptions) {
    this.opts = opts;
    this.comments = [...opts.comments].sort((a, b) => a.line - b.line);
    this.blankLines = opts.blankLines;
  }

  generate(body: Stmt[]): GenResult {
    this.line(`// Bu fayl Lik kompilyatoru ilə yaradılıb: ${this.opts.fileName}`, 0);
    this.line(`import * as lik from "${this.opts.runtimeImport}";`, 0);
    this.line("", 0);
    this.itemsInBlock = 0;
    this.block(body);
    this.flushComments(Infinity);
    return { js: this.out.join("\n") + "\n", lineMap: this.lineMap };
  }

  // Writes one or more physical lines at the current indentation.
  line(text: string, likLine: number) {
    const pad = "  ".repeat(this.level);
    text.split("\n").forEach((part, i) => {
      let l = part === "" ? "" : (i === 0 ? pad : "") + part;
      if (i === 0 && this.trailingFor) {
        const c = this.comments[this.commentIdx];
        if (c && c.trailing && c.line === this.trailingFor) {
          l += ` // ${c.text}`;
          this.commentIdx++;
        }
        this.trailingFor = 0;
      }
      this.out.push(l);
      this.lineMap.push(likLine);
    });
  }

  // Starts a new statement or comment; keeps one blank line where the source had one.
  beginItem(likLine: number) {
    if (this.itemsInBlock > 0 && this.blankLines.has(likLine - 1)) this.line("", 0);
    this.itemsInBlock++;
  }

  flushComments(before: number) {
    while (this.commentIdx < this.comments.length && this.comments[this.commentIdx].line < before) {
      const c = this.comments[this.commentIdx++];
      this.beginItem(c.line);
      this.line(`// ${c.text}`, c.line);
    }
  }

  block(body: Stmt[]) {
    for (const s of body) {
      this.flushComments(s.line);
      this.beginItem(s.line);
      this.trailingFor = s.line;
      this.stmt(s);
      this.trailingFor = 0;
    }
  }

  nested(body: Stmt[]) {
    const saved = this.itemsInBlock;
    this.level++;
    this.itemsInBlock = 0;
    this.block(body);
    this.level--;
    this.itemsInBlock = saved;
  }

  // ---------- statements ----------

  stmt(s: Stmt) {
    const L = s.line;
    switch (s.kind) {
      case "var":
        this.line(`let ${jsName(s.name)} = ${this.expr(s.value).code};`, L);
        return;
      case "assign":
        if (s.target.kind === "index") {
          this.line(`lik.qoy(${this.args([s.target.target, s.target.index, s.value])});`, L);
        } else {
          this.line(`${this.expr(s.target).code} = ${this.expr(s.value).code};`, L);
        }
        return;
      case "print":
        this.line(`lik.yaz(${this.args(s.args)});`, L);
        return;
      case "expr":
        this.line(`${this.expr(s.expr).code};`, L);
        return;
      case "if":
        s.branches.forEach((b, i) => {
          const head = `if (${this.cond(b.cond)}) {`;
          if (i === 0) this.line(head, L);
          else this.line(`} else ${head}`, b.cond.loc.line);
          this.nested(b.body);
        });
        if (s.elseBody) {
          this.line("} else {", s.elseLine);
          this.nested(s.elseBody);
        }
        this.line("}", L);
        return;
      case "while": {
        const cond = s.cond.kind === "bool" && s.cond.value ? "true" : this.cond(s.cond);
        this.line(`while (${cond}) {`, L);
        this.nested(s.body);
        this.line("}", L);
        return;
      }
      case "repeat": {
        const n = ++this.tmp;
        const c = s.count;
        if (c.kind === "num" && Number.isInteger(c.value)) {
          this.line(`for (let _t${n} = 0; _t${n} < ${c.raw}; _t${n}++) {`, L);
        } else {
          this.line(`for (let _t${n} = 0, _n${n} = lik.dəfə(${this.expr(c).code}); _t${n} < _n${n}; _t${n}++) {`, L);
        }
        this.nested(s.body);
        this.line("}", L);
        return;
      }
      case "foreach": {
        const v = jsName(s.varName);
        const it = s.iter;
        const intLit = (e: Expr) => e.kind === "num" && Number.isInteger(e.value);
        if (it.kind === "call" && it.callee === "aralıq" && it.args.length === 2 && intLit(it.args[0]) && intLit(it.args[1])) {
          const [a, b] = it.args as [Extract<Expr, { kind: "num" }>, Extract<Expr, { kind: "num" }>];
          this.line(`for (let ${v} = ${a.raw}; ${v} <= ${b.raw}; ${v}++) {`, L);
        } else if (k(it.type) === "list" || k(it.type) === "str") {
          this.line(`for (const ${v} of ${this.expr(it).code}) {`, L);
        } else if (k(it.type) === "dict") {
          this.line(`for (const ${v} of Object.keys(${this.expr(it).code})) {`, L);
        } else {
          this.line(`for (const ${v} of lik.gəz(${this.expr(it).code})) {`, L);
        }
        this.nested(s.body);
        this.line("}", L);
        return;
      }
      case "break":
        this.line("break;", L);
        return;
      case "continue":
        this.line("continue;", L);
        return;
      case "func":
        this.line(`function ${jsName(s.name)}(${s.params.map((p) => jsName(p.name)).join(", ")}) {`, L);
        this.nested(s.body);
        this.line("}", L);
        return;
      case "return":
        this.line(s.value ? `return ${this.expr(s.value).code};` : "return null;", L);
        return;
    }
  }

  // ---------- expressions ----------

  args(list: Expr[]): string {
    return list.map((e) => this.expr(e).code).join(", ");
  }

  wrap(c: Code, min: number): string {
    return c.prec < min ? `(${c.code})` : c.code;
  }

  // A condition must be doğru/yanlış; unknown values are checked at run time.
  cond(e: Expr): string {
    const c = this.expr(e);
    return k(e.type) === "bool" ? c.code : `lik.şərt(${c.code})`;
  }

  condCode(e: Expr): Code {
    const c = this.expr(e);
    return k(e.type) === "bool" ? c : { code: `lik.şərt(${c.code})`, prec: PREC.atom };
  }

  helper(name: string, list: Expr[]): Code {
    return { code: `lik.${name}(${this.args(list)})`, prec: PREC.atom };
  }

  expr(e: Expr): Code {
    switch (e.kind) {
      case "num":
        return { code: e.raw, prec: PREC.atom };
      case "bool":
        return { code: e.value ? "true" : "false", prec: PREC.atom };
      case "null":
        return { code: "null", prec: PREC.atom };
      case "name":
        return { code: jsName(e.name), prec: PREC.atom };
      case "str":
        return { code: this.string(e.parts), prec: PREC.atom };
      case "list":
        return { code: this.collection("[", "]", e.items.map((i) => this.expr(i).code), e.multiline), prec: PREC.atom };
      case "dict":
        return {
          code: this.collection("{", "}", e.entries.map(({ key, value }) => `${this.dictKey(key)}: ${this.expr(value).code}`), e.multiline, true),
          prec: PREC.atom,
        };
      case "index":
        return this.helper("al", [e.target, e.index]);
      case "ask":
        return this.helper("soruş", [e.prompt]);
      case "call":
        return BUILTINS.has(e.callee)
          ? this.helper(e.callee, e.args)
          : { code: `${jsName(e.callee)}(${this.args(e.args)})`, prec: PREC.atom };
      case "unary": {
        if (e.op === "deyil") return { code: `!${this.wrap(this.condCode(e.operand), PREC.unary)}`, prec: PREC.unary };
        if (!isNum(e.operand)) return this.helper("mənfi", [e.operand]);
        const inner = this.expr(e.operand);
        const code = inner.prec < PREC.unary || inner.code.startsWith("-") ? `(${inner.code})` : inner.code;
        return { code: `-${code}`, prec: PREC.unary };
      }
      case "binary":
        return this.binary(e);
    }
  }

  binary(e: Extract<Expr, { kind: "binary" }>): Code {
    const { left, right } = e;
    const plain = (op: string, prec: number): Code => ({
      code: `${this.wrap(this.expr(left), prec)} ${op} ${this.wrap(this.expr(right), prec + 1)}`,
      prec,
    });
    const bothNum = isNum(left) && isNum(right);

    switch (e.op) {
      case "+":
        return bothNum || (isStr(left) && isStr(right)) ? plain("+", PREC.add) : this.helper("topla", [left, right]);
      case "-":
        return bothNum ? plain("-", PREC.add) : this.helper("çıx", [left, right]);
      case "*":
        return bothNum ? plain("*", PREC.mul) : this.helper("vur", [left, right]);
      case "%":
        return bothNum ? plain("%", PREC.mul) : this.helper("qalıq", [left, right]);
      case "/":
        return isNum(left) && right.kind === "num" && right.value !== 0 ? plain("/", PREC.mul) : this.helper("böl", [left, right]);
      case "<":
      case ">":
      case "<=":
      case ">=":
        if (bothNum) return plain(e.op, PREC.rel);
        return { code: `lik.müqayisə(${this.expr(left).code}, "${e.op}", ${this.expr(right).code})`, prec: PREC.atom };
      case "==":
      case "!=":
        if (isPrimitive(left) || isPrimitive(right)) return plain(e.op === "==" ? "===" : "!==", PREC.eq);
        return e.op === "=="
          ? this.helper("bərabər", [left, right])
          : { code: `!${this.helper("bərabər", [left, right]).code}`, prec: PREC.unary };
      case "içində":
        return this.helper("içində", [left, right]);
      case "və":
      case "və ya": {
        const prec = e.op === "və" ? PREC.and : PREC.or;
        const op = e.op === "və" ? "&&" : "||";
        return {
          code: `${this.wrap(this.condCode(left), prec)} ${op} ${this.wrap(this.condCode(right), prec + 1)}`,
          prec,
        };
      }
    }
  }

  string(parts: (string | Expr)[]): string {
    if (parts.every((p) => typeof p === "string")) return JSON.stringify(parts.join(""));
    let out = "`";
    for (const p of parts) {
      if (typeof p === "string") {
        out += p
          .replace(/\\/g, "\\\\")
          .replace(/`/g, "\\`")
          .replace(/\$\{/g, "\\${")
          .replace(/\n/g, "\\n")
          .replace(/\t/g, "\\t");
      } else {
        const c = this.expr(p).code;
        out += isStr(p) ? `\${${c}}` : `\${lik.mətn(${c})}`;
      }
    }
    return out + "`";
  }

  dictKey(key: Expr): string {
    if (key.kind === "str" && key.parts.every((p) => typeof p === "string")) {
      const text = key.parts.join("");
      return text === "__proto__" ? `[${JSON.stringify(text)}]` : JSON.stringify(text);
    }
    return `[${this.expr(key).code}]`;
  }

  collection(open: string, close: string, items: string[], multiline: boolean, spaced = false): string {
    if (items.length === 0) return open + close;
    if (!multiline) return spaced ? `${open} ${items.join(", ")} ${close}` : `${open}${items.join(", ")}${close}`;
    const pad = "  ".repeat(this.level + 1);
    const closePad = "  ".repeat(this.level);
    return `${open}\n${items.map((i) => `${pad}${i},`).join("\n")}\n${closePad}${close}`;
  }
}

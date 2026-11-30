// Recursive-descent parser: tokens → syntax tree. Stops at the first error.

import type { BinaryOp, Expr, IfBranch, Loc, Param, Program, Stmt } from "./ast.ts";
import { LikError, suggest } from "./errors.ts";
import { tokenizeInline, type Token } from "./lexer.ts";

const STATEMENT_KEYWORDS = ["dəyişən", "əgər", "təkrarla", "funksiya", "qaytar", "yaz", "soruş", "dayan", "növbəti"];
const COMPARISON_OPS = new Set(["==", "!=", "<", ">", "<=", ">="]);

const tokLoc = (t: Token): Loc => ({ line: t.line, col: t.col, len: Math.max(t.len, 1) });

function spanLoc(a: Loc, b: Loc): Loc {
  if (a.line !== b.line) return { ...a };
  return { line: a.line, col: a.col, len: Math.max(b.col + b.len - a.col, 1) };
}

function describe(t: Token): string {
  switch (t.kind) {
    case "newline":
    case "eof":
      return "sətrin sonu";
    case "indent":
    case "dedent":
      return "girinti";
    default:
      return `«${t.value}»`;
  }
}

export class Parser {
  tokens: Token[];
  lines: string[];
  pos = 0;
  blockDepth = 0;

  constructor(tokens: Token[], lines: string[]) {
    this.tokens = tokens;
    this.lines = lines;
  }

  get cur(): Token {
    return this.tokens[this.pos];
  }

  peek(n = 1): Token {
    return this.tokens[Math.min(this.pos + n, this.tokens.length - 1)];
  }

  advance(): Token {
    const t = this.tokens[this.pos];
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  isOp(value: string, t = this.cur): boolean {
    return t.kind === "op" && t.value === value;
  }

  isKw(value: string, t = this.cur): boolean {
    return t.kind === "kw" && t.value === value;
  }

  lineText(line: number): string {
    return (this.lines[line - 1] ?? "").trim();
  }

  unexpected(t = this.cur, hint = ""): LikError {
    const message =
      t.kind === "newline" || t.kind === "eof"
        ? "Sətir burada yarımçıq qalıb."
        : `Bu yerdə ${describe(t)} gözləmirdim.`;
    const loc = t.kind === "newline" || t.kind === "eof" ? { line: t.line, col: t.col, len: 1 } : tokLoc(t);
    return new LikError("X111", loc, message, hint);
  }

  // ---------- statements ----------

  parseProgram(): Program {
    const body: Stmt[] = [];
    while (this.cur.kind !== "eof") body.push(this.parseStatement());
    return { body };
  }

  parseStatement(): Stmt {
    const t = this.cur;
    if (t.kind === "indent") {
      throw new LikError("X103", { line: t.line, col: 1, len: t.len }, "Bu sətir səbəbsiz sağa çəkilib.",
        "yalnız iki nöqtə (:) ilə bitən sətirdən sonra gələn sətirlər sağa çəkilir.");
    }
    if (t.kind === "kw") {
      switch (t.value) {
        case "dəyişən": return this.parseVar();
        case "əgər": return this.parseIf();
        case "təkrarla": return this.parseRepeat();
        case "hər biri üçün": return this.parseForeach();
        case "nə qədər ki": return this.parseWhile();
        case "funksiya": return this.parseFunc();
        case "qaytar": return this.parseReturn();
        case "yaz": return this.parsePrint();
        case "dayan":
        case "növbəti": {
          this.advance();
          this.expectEnd();
          return { kind: t.value === "dayan" ? "break" : "continue", line: t.line, loc: tokLoc(t) };
        }
        case "yoxsa":
        case "yoxsa əgər":
          throw new LikError("X111", tokLoc(t), `«${t.value}» yalnız «əgər» blokundan sonra gəlir.`,
            "«yoxsa» sətri öz «əgər» sətri ilə eyni qədər sağa çəkilməlidir.");
      }
    }
    if (t.kind === "ident") this.checkUnknownCommand(t);
    return this.parseExprStatement();
  }

  // `word value` at the start of a line is never valid Lik: it is a misspelt
  // or suffixed keyword (X104 / X105).
  checkUnknownCommand(t: Token) {
    const next = this.peek();
    const looksLikeArgument =
      next.kind === "str" || next.kind === "num" || next.kind === "ident" ||
      (next.kind === "kw" && ["doğru", "yanlış", "boş", "soruş"].includes(next.value));
    if (!looksLikeArgument) return;

    const word = t.value;
    const base = STATEMENT_KEYWORDS.filter((kw) => word.startsWith(kw) && word.length > kw.length)
      .sort((a, b) => b.length - a.length)[0];
    if (base) {
      throw new LikError("X105", tokLoc(t), `«${word}» sözünü tanımıram.`,
        "Lik-də açar sözlər şəkilçisiz yazılır. Bəlkə bunu nəzərdə tuturdun:\n" +
          `    ${this.lineText(t.line).replace(word, base)}`);
    }
    const close = suggest(word, STATEMENT_KEYWORDS);
    throw new LikError("X104", tokLoc(t), `«${word}» sözünü tanımıram.`,
      close
        ? `bəlkə «${close}» demək istəyirdin?`
        : "Lik-də əmrlər bu sözlərlə başlayır: dəyişən, əgər, təkrarla, hər biri üçün,\nnə qədər ki, funksiya, qaytar, yaz.");
  }

  expectEnd() {
    if (this.cur.kind === "newline") {
      this.advance();
      return;
    }
    if (this.cur.kind === "eof" || this.cur.kind === "dedent") return;
    throw this.unexpected(this.cur, "Hər əmr ayrı sətirdə yazılır.");
  }

  parseVar(): Stmt {
    const kw = this.advance();
    const nameTok = this.cur;
    if (nameTok.kind === "kw") {
      throw new LikError("X204", tokLoc(nameTok), `«${nameTok.value}» açar sözdür, onu ad kimi işlətmək olmaz.`,
        "Dəyişənə başqa ad ver.");
    }
    if (nameTok.kind !== "ident") {
      throw new LikError("X111", nameTok.kind === "newline" ? { line: kw.line, col: kw.col + kw.len, len: 1 } : tokLoc(nameTok),
        "«dəyişən» sözündən sonra yeni dəyişənin adı gəlməlidir.", "\n    dəyişən xal = 0");
    }
    this.advance();
    if (!this.isOp("=")) {
      if (this.isOp("==")) {
        throw new LikError("X111", tokLoc(this.cur), "Yeni dəyişənə dəyər vermək üçün bir bərabərlik işarəsi (=) yazılır.",
          `\n    ${this.lineText(kw.line).replace("==", "=")}`);
      }
      throw new LikError("X111", this.cur.kind === "newline" ? { line: nameTok.line, col: nameTok.col + nameTok.len, len: 1 } : tokLoc(this.cur),
        `Yeni dəyişənin ilk dəyərini yaz.`, `\n    dəyişən ${nameTok.value} = 0`);
    }
    this.advance();
    const value = this.parseExpr();
    this.expectEnd();
    return { kind: "var", line: kw.line, name: nameTok.value, nameLoc: tokLoc(nameTok), value };
  }

  parseCondition(): Expr {
    const e = this.parseExpr();
    if (this.isOp("=")) {
      const line = this.lineText(this.cur.line);
      throw new LikError("X108", tokLoc(this.cur), "Bir bərabərlik işarəsi (=) dəyər vermək üçündür.",
        "iki dəyəri müqayisə etmək üçün iki işarə yaz (==):\n" +
          `    ${line.replace(/(?<![=!<>])=(?!=)/, "==")}`);
    }
    return e;
  }

  parseBlock(kwName: string, headerLine: number): Stmt[] {
    if (!this.isOp(":")) {
      if (this.cur.kind === "newline" || this.cur.kind === "eof") {
        const prev = this.tokens[this.pos - 1];
        throw new LikError("X101", { line: prev.line, col: prev.col + prev.len, len: 1 },
          "Sətrin sonunda iki nöqtə (:) yoxdur.",
          `«${kwName}» sətri iki nöqtə ilə bitir:\n    ${this.lineText(headerLine)}:`);
      }
      throw this.unexpected(this.cur, "Burada iki nöqtə (:) gözləyirdim.");
    }
    const colon = this.advance();
    const afterColon: Token = this.cur;
    if (afterColon.kind !== "newline") {
      throw new LikError("X111", tokLoc(afterColon), "Blokun içi yeni sətirdən başlamalıdır.",
        "iki nöqtədən sonrakı hissəni yeni sətrə keçir və 4 boşluq sağa çək.");
    }
    this.advance();
    const t: Token = this.cur;
    if (t.kind !== "indent") {
      const next = t.kind === "eof" ? "" : this.lineText(t.line);
      throw new LikError("X102",
        t.kind === "eof" ? { line: colon.line, col: colon.col, len: 1 } : { line: t.line, col: t.col, len: 1 },
        `«${kwName}» blokunun içi boşdur.`,
        next
          ? `blokun içindəki sətirləri 4 boşluq sağa çək:\n    ${this.lineText(headerLine)}\n        ${next}`
          : "iki nöqtədən sonra ən azı bir sətir yaz və onu 4 boşluq sağa çək.");
    }
    this.advance();
    this.blockDepth++;
    const body: Stmt[] = [];
    while (this.cur.kind !== "dedent" && this.cur.kind !== "eof") body.push(this.parseStatement());
    if (this.cur.kind === "dedent") this.advance();
    this.blockDepth--;
    return body;
  }

  parseIf(): Stmt {
    const kw = this.advance();
    const branches: IfBranch[] = [];
    const cond = this.parseCondition();
    branches.push({ cond, body: this.parseBlock("əgər", kw.line) });
    while (this.isKw("yoxsa əgər")) {
      const t = this.advance();
      const c = this.parseCondition();
      branches.push({ cond: c, body: this.parseBlock("yoxsa əgər", t.line) });
    }
    let elseBody: Stmt[] | null = null;
    let elseLine = 0;
    if (this.isKw("yoxsa")) {
      const t = this.advance();
      elseLine = t.line;
      elseBody = this.parseBlock("yoxsa", t.line);
    }
    return { kind: "if", line: kw.line, branches, elseBody, elseLine };
  }

  parseRepeat(): Stmt {
    const kw = this.advance();
    const count = this.parseExpr();
    if (!this.isKw("dəfə")) {
      throw new LikError("X111", this.cur.kind === "newline" || this.isOp(":") ? { line: kw.line, col: count.loc.col + count.loc.len, len: 1 } : tokLoc(this.cur),
        "Sayın arxasınca «dəfə» sözü gəlməlidir.", "\n    təkrarla 5 dəfə:");
    }
    this.advance();
    const body = this.parseBlock("təkrarla", kw.line);
    return { kind: "repeat", line: kw.line, count, body };
  }

  parseForeach(): Stmt {
    const kw = this.advance();
    const nameTok = this.cur;
    if (nameTok.kind !== "ident") {
      throw new LikError("X111", nameTok.kind === "newline" ? { line: kw.line, col: kw.col + kw.len, len: 1 } : tokLoc(nameTok),
        "«hər biri üçün» sözlərindən sonra dəyişən adı gəlməlidir.", "\n    hər biri üçün meyvə içində meyvələr:");
    }
    this.advance();
    if (!this.isKw("içində")) {
      throw new LikError("X111", this.cur.kind === "newline" ? { line: nameTok.line, col: nameTok.col + nameTok.len, len: 1 } : tokLoc(this.cur),
        "Dəyişən adından sonra «içində» sözü gəlməlidir.",
        `\n    hər biri üçün ${nameTok.value} içində siyahı:`);
    }
    this.advance();
    const iter = this.parseExpr();
    const body = this.parseBlock("hər biri üçün", kw.line);
    return { kind: "foreach", line: kw.line, varName: nameTok.value, varLoc: tokLoc(nameTok), iter, body };
  }

  parseWhile(): Stmt {
    const kw = this.advance();
    const cond = this.parseCondition();
    const body = this.parseBlock("nə qədər ki", kw.line);
    return { kind: "while", line: kw.line, cond, body };
  }

  parseFunc(): Stmt {
    const kw = this.advance();
    if (this.blockDepth > 0) {
      throw new LikError("X116", tokLoc(kw), "Funksiya başqa blokun içində yaradıla bilməz.",
        "funksiyanı proqramın əsas səviyyəsində (sağa çəkmədən) yarat.");
    }
    const nameTok = this.cur;
    if (nameTok.kind !== "ident") {
      throw new LikError("X111", nameTok.kind === "newline" ? { line: kw.line, col: kw.col + kw.len, len: 1 } : tokLoc(nameTok),
        "«funksiya» sözündən sonra funksiyanın adı gəlməlidir.", "\n    funksiya kvadrat(x):");
    }
    this.advance();
    if (!this.isOp("(")) {
      throw new LikError("X111", this.cur.kind === "newline" || this.isOp(":") ? { line: nameTok.line, col: nameTok.col + nameTok.len, len: 1 } : tokLoc(this.cur),
        "Funksiyanın adından sonra mötərizə gəlməlidir.",
        `parametr yoxdursa da mötərizə yaz:\n    funksiya ${nameTok.value}():`);
    }
    this.advance();
    const params: Param[] = [];
    while (!this.isOp(")")) {
      const p = this.cur;
      if (p.kind !== "ident") throw this.unexpected(p, "Mötərizənin içində parametrlərin adları vergüllə ayrılır: funksiya topla(a, b):");
      this.advance();
      params.push({ name: p.value, loc: tokLoc(p) });
      if (this.isOp(",")) this.advance();
      else if (!this.isOp(")")) throw this.unexpected(this.cur, "Parametrləri vergüllə ayır.");
    }
    this.advance();
    const body = this.parseBlock("funksiya", kw.line);
    return { kind: "func", line: kw.line, name: nameTok.value, nameLoc: tokLoc(nameTok), params, body };
  }

  parseReturn(): Stmt {
    const kw = this.advance();
    let value: Expr | null = null;
    if (this.cur.kind !== "newline" && this.cur.kind !== "eof" && this.cur.kind !== "dedent") value = this.parseExpr();
    this.expectEnd();
    return { kind: "return", line: kw.line, loc: tokLoc(kw), value };
  }

  parsePrint(): Stmt {
    const kw = this.advance();
    const args: Expr[] = [];
    if (this.cur.kind !== "newline" && this.cur.kind !== "eof" && this.cur.kind !== "dedent") {
      args.push(this.parseExpr());
      while (this.isOp(",")) {
        this.advance();
        args.push(this.parseExpr());
      }
    }
    if (this.isOp("=")) {
      throw new LikError("X111", tokLoc(this.cur), "«yaz» əmrinin içində bərabərlik işarəsi (=) işlənmir.",
        "müqayisənin nəticəsini görmək istəyirsənsə, iki işarə yaz: ==");
    }
    this.expectEnd();
    return { kind: "print", line: kw.line, args };
  }

  parseExprStatement(): Stmt {
    const start = this.cur;
    const expr = this.parseExpr();
    if (this.isOp("=")) {
      if (expr.kind !== "name" && expr.kind !== "index") {
        throw new LikError("X115", expr.loc, "Bərabərlik işarəsinin solunda dəyişən adı olmalıdır.",
          "dəyər vermək üçün:  ad = dəyər\nmüqayisə üçün iki işarə yaz: ==");
      }
      this.advance();
      const value = this.parseExpr();
      this.expectEnd();
      return { kind: "assign", line: start.line, target: expr, value };
    }
    if (expr.kind !== "call" && expr.kind !== "ask") {
      if (this.cur.kind === "ident" || this.cur.kind === "str" || this.cur.kind === "num") throw this.unexpected();
      throw new LikError("X113", expr.loc, "Bu sətir heç nə etmir.",
        `nəticəni ekranda görmək istəyirsənsə:\n    yaz ${this.lineText(start.line)}`);
    }
    this.expectEnd();
    return { kind: "expr", line: start.line, expr };
  }

  // ---------- expressions ----------

  parseExpr(): Expr {
    return this.parseOr();
  }

  binary(op: BinaryOp, left: Expr, right: Expr, opTok: Token): Expr {
    return { kind: "binary", op, left, right, opLoc: tokLoc(opTok), loc: spanLoc(left.loc, right.loc) };
  }

  parseOr(): Expr {
    let left = this.parseAnd();
    while (this.isKw("və ya")) {
      const t = this.advance();
      left = this.binary("və ya", left, this.parseAnd(), t);
    }
    return left;
  }

  parseAnd(): Expr {
    let left = this.parseNot();
    while (this.isKw("və")) {
      const t = this.advance();
      left = this.binary("və", left, this.parseNot(), t);
    }
    return left;
  }

  parseNot(): Expr {
    if (this.isKw("deyil")) {
      const t = this.advance();
      const operand = this.parseNot();
      return { kind: "unary", op: "deyil", operand, loc: spanLoc(tokLoc(t), operand.loc) };
    }
    return this.parseComparison();
  }

  parseComparison(): Expr {
    let left = this.parseAdditive();
    while ((this.cur.kind === "op" && COMPARISON_OPS.has(this.cur.value)) || this.isKw("içində")) {
      const t = this.advance();
      left = this.binary(t.value as BinaryOp, left, this.parseAdditive(), t);
    }
    return left;
  }

  parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.isOp("+") || this.isOp("-")) {
      const t = this.advance();
      left = this.binary(t.value as BinaryOp, left, this.parseMultiplicative(), t);
    }
    return left;
  }

  parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (this.isOp("*") || this.isOp("/") || this.isOp("%")) {
      const t = this.advance();
      left = this.binary(t.value as BinaryOp, left, this.parseUnary(), t);
    }
    return left;
  }

  parseUnary(): Expr {
    if (this.isOp("-")) {
      const t = this.advance();
      const operand = this.parseUnary();
      return { kind: "unary", op: "-", operand, loc: spanLoc(tokLoc(t), operand.loc) };
    }
    return this.parsePostfix();
  }

  parsePostfix(): Expr {
    let e = this.parsePrimary();
    while (true) {
      if (this.isOp("[")) {
        this.advance();
        const index = this.parseExpr();
        const close = this.cur;
        if (!this.isOp("]")) throw this.unexpected(close, "Kvadrat mötərizəni «]» ilə bağla.");
        this.advance();
        e = { kind: "index", target: e, index, loc: spanLoc(e.loc, tokLoc(close)) };
      } else if (this.isOp("(")) {
        throw new LikError("X111", tokLoc(this.cur), "Yalnız funksiyanın adından sonra mötərizə açmaq olar.",
          "iki dəyəri vurmaq istəyirsənsə, aralarına * yaz.");
      } else {
        return e;
      }
    }
  }

  parseArgs(close: string): Expr[] {
    const args: Expr[] = [];
    while (!this.isOp(close)) {
      args.push(this.parseExpr());
      if (this.isOp(",")) this.advance();
      else if (!this.isOp(close)) throw this.unexpected(this.cur, "Dəyərləri vergüllə ayır.");
    }
    return args;
  }

  parsePrimary(): Expr {
    const t = this.cur;
    switch (t.kind) {
      case "num":
        this.advance();
        return { kind: "num", raw: t.value, value: Number(t.value), loc: tokLoc(t) };
      case "str":
        this.advance();
        return this.parseString(t);
      case "ident": {
        this.advance();
        if (this.isOp("(")) {
          this.advance();
          const args = this.parseArgs(")");
          const close = this.advance();
          return { kind: "call", callee: t.value, calleeLoc: tokLoc(t), args, loc: spanLoc(tokLoc(t), tokLoc(close)) };
        }
        return { kind: "name", name: t.value, loc: tokLoc(t) };
      }
      case "kw":
        if (t.value === "doğru" || t.value === "yanlış") {
          this.advance();
          return { kind: "bool", value: t.value === "doğru", loc: tokLoc(t) };
        }
        if (t.value === "boş") {
          this.advance();
          return { kind: "null", loc: tokLoc(t) };
        }
        if (t.value === "soruş") {
          this.advance();
          if (this.cur.kind === "newline" || this.cur.kind === "eof" || this.isOp(")")) {
            throw new LikError("X111", { line: t.line, col: t.col + t.len, len: 1 },
              "«soruş» sözündən sonra sual gəlməlidir.", '\n    soruş "Adın nədir?"');
          }
          const prompt = this.parseExpr();
          return { kind: "ask", prompt, loc: spanLoc(tokLoc(t), prompt.loc) };
        }
        throw new LikError("X111", tokLoc(t), `«${t.value}» açar sözü burada işlənə bilməz.`);
      case "op":
        if (t.value === "(") {
          this.advance();
          const e = this.parseExpr();
          if (!this.isOp(")")) throw this.unexpected(this.cur, "Mötərizəni «)» ilə bağla.");
          this.advance();
          return e;
        }
        if (t.value === "[") {
          this.advance();
          const multiline = this.cur.line !== t.line;
          const items = this.parseArgs("]");
          const close = this.advance();
          return { kind: "list", items, multiline: multiline || close.line !== t.line, loc: spanLoc(tokLoc(t), tokLoc(close)) };
        }
        if (t.value === "{") {
          this.advance();
          const entries: { key: Expr; value: Expr }[] = [];
          while (!this.isOp("}")) {
            const key = this.parseExpr();
            if (!this.isOp(":")) throw this.unexpected(this.cur, 'Lüğətdə açarla dəyər iki nöqtə ilə ayrılır: {"ad": "Aysel"}');
            this.advance();
            const value = this.parseExpr();
            entries.push({ key, value });
            if (this.isOp(",")) this.advance();
            else if (!this.isOp("}")) throw this.unexpected(this.cur, "Cütləri vergüllə ayır.");
          }
          const close = this.advance();
          return { kind: "dict", entries, multiline: close.line !== t.line, loc: spanLoc(tokLoc(t), tokLoc(close)) };
        }
        if (t.value === "=") {
          throw new LikError("X111", tokLoc(t), "Bu yerdə bərabərlik işarəsi (=) gözləmirdim.",
            "müqayisə üçün iki işarə yaz: ==");
        }
        throw this.unexpected(t);
      default:
        throw new LikError("X111",
          { line: t.line, col: t.col, len: 1 },
          t.kind === "newline" || t.kind === "eof" ? "Sətir burada yarımçıq qalıb: burada bir dəyər gözləyirdim." : `Bu yerdə ${describe(t)} gözləmirdim.`);
    }
  }

  parseString(t: Token): Expr {
    const parts: (string | Expr)[] = [];
    for (const p of t.parts ?? []) {
      if (p.kind === "text") {
        parts.push(p.value);
      } else {
        const sub = new Parser(tokenizeInline(p.source, p.line, p.col), this.lines);
        const e = sub.parseExpr();
        if (sub.cur.kind !== "eof") throw sub.unexpected(sub.cur, "Fiqurlu mötərizənin içində yalnız bir ifadə yazılır.");
        parts.push(e);
      }
    }
    return { kind: "str", parts, loc: tokLoc(t) };
  }
}

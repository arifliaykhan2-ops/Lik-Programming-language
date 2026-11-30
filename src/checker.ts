// Static checks before the program runs: names, function calls and types.
//
// Types are inferred: a variable keeps the type of its first value. Function
// parameter and return types are inferred from the call sites, so the checker
// runs in passes until those stop changing; errors from the final pass win.
// Every expression gets its `type` annotated for the generator.

import { BUILTINS, type Expr, type Loc, type Program, type Stmt, type Type } from "./ast.ts";
import { LikError, suggest } from "./errors.ts";

const NUM: Type = { k: "num" };
const STR: Type = { k: "str" };
const BOOL: Type = { k: "bool" };
const NULL: Type = { k: "null" };
const UNKNOWN: Type = { k: "unknown" };

export function typeKey(t: Type): string {
  if (t.k === "list") return `list<${typeKey(t.el)}>`;
  if (t.k === "dict") return `dict<${typeKey(t.val)}>`;
  return t.k;
}

const isKnown = (t: Type) => t.k !== "unknown" && t.k !== "hole";

// "ədəd", "mətn", ... — the noun form.
export function typeName(t: Type): string {
  switch (t.k) {
    case "num": return "ədəd";
    case "str": return "mətn";
    case "bool": return "məntiqi dəyər";
    case "null": return "boş";
    case "list": return "siyahı";
    case "dict": return "lüğət";
    default: return "naməlum";
  }
}

// "ədəddir", "mətndir", ... — the predicate form.
function typeIs(t: Type): string {
  switch (t.k) {
    case "num": return "ədəddir";
    case "str": return "mətndir";
    case "bool": return "məntiqi dəyərdir (doğru/yanlış)";
    case "null": return "boşdur";
    case "list": return "siyahıdır";
    case "dict": return "lüğətdir";
    default: return "naməlumdur";
  }
}

function join(a: Type | null, b: Type): Type {
  if (a === null || a.k === "hole") return b;
  if (b.k === "hole") return a;
  if (a.k === "unknown" || b.k === "unknown") return UNKNOWN;
  if (a.k === "list" && b.k === "list") return { k: "list", el: join(a.el, b.el) };
  if (a.k === "dict" && b.k === "dict") return { k: "dict", val: join(a.val, b.val) };
  return a.k === b.k ? a : UNKNOWN;
}

// Short description of an expression for messages: «yaş», 5, "salam".
function show(e: Expr): string {
  switch (e.kind) {
    case "name": return `«${e.name}»`;
    case "num": return e.raw;
    case "str": return e.parts.every((p) => typeof p === "string") ? `"${e.parts.join("")}"` : "bu mətn";
    case "bool": return e.value ? "doğru" : "yanlış";
    case "call": return `«${e.callee}(...)»`;
    default: return "bu ifadə";
  }
}

interface VarInfo {
  type: Type;
  line: number;
  loopVar: boolean;
  fromAsk?: boolean;
}

class Scope {
  vars = new Map<string, VarInfo>();
  parent: Scope | null;
  constructor(parent: Scope | null) {
    this.parent = parent;
  }
  lookup(name: string): VarInfo | undefined {
    return this.vars.get(name) ?? this.parent?.lookup(name);
  }
  allNames(): string[] {
    return [...this.vars.keys(), ...(this.parent?.allNames() ?? [])];
  }
}

interface FuncInfo {
  decl: Extract<Stmt, { kind: "func" }>;
  paramTypes: Type[];
  returnType: Type;
  nextParams: (Type | null)[];
  nextReturn: Type | null;
}

interface Ctx {
  scope: Scope;
  func: FuncInfo | null;
  loopDepth: number;
}

interface BuiltinSig {
  min: number;
  max: number;
  params: string;
}

const BUILTIN_SIGS: Record<string, BuiltinSig> = {
  ədəd: { min: 1, max: 1, params: "x" },
  mətn: { min: 1, max: 1, params: "x" },
  uzunluq: { min: 1, max: 1, params: "x" },
  aralıq: { min: 2, max: 2, params: "başlanğıc, son" },
  təsadüfi: { min: 2, max: 2, params: "ən_kiçik, ən_böyük" },
  yuvarla: { min: 1, max: 2, params: "x, rəqəm_sayı" },
  əlavə_et: { min: 2, max: 2, params: "siyahı, dəyər" },
  sil: { min: 2, max: 2, params: "siyahı, yer" },
  sırala: { min: 1, max: 1, params: "siyahı" },
  açarlar: { min: 1, max: 1, params: "lüğət" },
  kiçik_hərf: { min: 1, max: 1, params: "mətn" },
  böyük_hərf: { min: 1, max: 1, params: "mətn" },
};

export class Checker {
  program: Program;
  funcs = new Map<string, FuncInfo>();
  errors: LikError[] = [];
  lines: string[];

  constructor(program: Program, lines: string[]) {
    this.program = program;
    this.lines = lines;
  }

  error(code: string, loc: Loc | null, message: string, hint = "") {
    this.errors.push(new LikError(code, loc, message, hint));
  }

  run(): void {
    for (const s of this.program.body) {
      if (s.kind !== "func") continue;
      if (this.funcs.has(s.name)) {
        this.errors.push(new LikError("X203", s.nameLoc, `«${s.name}» adlı funksiya artıq var (sətir ${this.funcs.get(s.name)!.decl.line}).`,
          "funksiyaya başqa ad ver."));
        continue;
      }
      if (BUILTINS.has(s.name)) {
        this.errors.push(new LikError("X204", s.nameLoc, `«${s.name}» Lik-in hazır funksiyasıdır, bu adı başqa funksiyaya vermək olmaz.`,
          "funksiyaya başqa ad ver."));
        continue;
      }
      this.funcs.set(s.name, {
        decl: s,
        paramTypes: s.params.map(() => UNKNOWN),
        returnType: UNKNOWN,
        nextParams: s.params.map(() => null),
        nextReturn: null,
      });
    }
    const declErrors = this.errors;

    for (let pass = 0; pass < 8; pass++) {
      this.errors = [...declErrors];
      for (const f of this.funcs.values()) {
        f.nextParams = f.decl.params.map(() => null);
        f.nextReturn = null;
      }
      this.checkPass();
      let changed = false;
      for (const f of this.funcs.values()) {
        const params = f.nextParams.map((t) => t ?? UNKNOWN);
        const ret = f.nextReturn ?? NULL;
        if (params.some((t, i) => typeKey(t) !== typeKey(f.paramTypes[i])) || typeKey(ret) !== typeKey(f.returnType)) {
          changed = true;
        }
        f.paramTypes = params;
        f.returnType = ret;
      }
      if (!changed) break;
    }

    if (this.errors.length > 0) {
      const sorted = [...this.errors].sort((a, b) =>
        (a.span?.line ?? 0) - (b.span?.line ?? 0) || (a.span?.col ?? 0) - (b.span?.col ?? 0));
      throw sorted[0];
    }
  }

  checkPass() {
    const global = new Scope(null);
    const ctx: Ctx = { scope: global, func: null, loopDepth: 0 };
    for (const s of this.program.body) if (s.kind !== "func") this.stmt(s, ctx);
    for (const s of this.program.body) {
      if (s.kind !== "func") continue;
      const f = this.funcs.get(s.name);
      if (!f || f.decl !== s) continue;
      const scope = new Scope(global);
      s.params.forEach((p, i) => {
        if (scope.vars.has(p.name)) this.error("X203", p.loc, `«${p.name}» parametri iki dəfə yazılıb.`);
        scope.vars.set(p.name, { type: f.paramTypes[i], line: s.line, loopVar: false });
      });
      this.block(s.body, { scope, func: f, loopDepth: 0 });
    }
  }

  block(body: Stmt[], ctx: Ctx) {
    for (const s of body) this.stmt(s, ctx);
  }

  child(ctx: Ctx, extra: Partial<Ctx> = {}): Ctx {
    return { ...ctx, scope: new Scope(ctx.scope), ...extra };
  }

  // ---------- statements ----------

  stmt(s: Stmt, ctx: Ctx) {
    switch (s.kind) {
      case "var": {
        this.checkNewName(s.name, s.nameLoc, ctx);
        let t = this.expr(s.value, ctx);
        if (t.k === "null") t = UNKNOWN;
        if (ctx.scope.vars.has(s.name)) {
          this.error("X203", s.nameLoc, `«${s.name}» adlı dəyişən bu blokda artıq yaradılıb (sətir ${ctx.scope.vars.get(s.name)!.line}).`,
            `dəyərini dəyişmək istəyirsənsə, «dəyişən» sözünü yazma:\n    ${s.name} = ...`);
          return;
        }
        ctx.scope.vars.set(s.name, { type: t, line: s.line, loopVar: false, fromAsk: s.value.kind === "ask" });
        return;
      }
      case "assign":
        return this.assign(s.target, s.value, ctx);
      case "print":
        for (const a of s.args) this.expr(a, ctx);
        return;
      case "expr":
        this.expr(s.expr, ctx);
        return;
      case "if":
        for (const b of s.branches) {
          this.condition(b.cond, ctx, "əgər");
          this.block(b.body, this.child(ctx));
        }
        if (s.elseBody) this.block(s.elseBody, this.child(ctx));
        return;
      case "while":
        this.condition(s.cond, ctx, "nə qədər ki");
        this.block(s.body, this.child(ctx, { loopDepth: ctx.loopDepth + 1 }));
        return;
      case "repeat": {
        const t = this.expr(s.count, ctx);
        if (isKnown(t) && t.k !== "num") {
          this.error("X307", s.count.loc, `«təkrarla» sözündən sonra ədəd gəlməlidir, ${show(s.count)} isə ${typeIs(t)}.`,
            t.k === "str" ? `mətni ədədə çevir:\n    təkrarla ədəd(${s.count.kind === "name" ? s.count.name : "..."}) dəfə:` : "");
        }
        this.block(s.body, this.child(ctx, { loopDepth: ctx.loopDepth + 1 }));
        return;
      }
      case "foreach": {
        const t = this.expr(s.iter, ctx);
        let el: Type = UNKNOWN;
        if (t.k === "list") el = t.el.k === "hole" ? UNKNOWN : t.el;
        else if (t.k === "str" || t.k === "dict") el = STR;
        else if (isKnown(t)) {
          this.error("X308", s.iter.loc, `${show(s.iter)} ${typeIs(t)}, onun üzərində gəzmək olmaz.`,
            t.k === "num"
              ? `ədədləri saymaq istəyirsənsə, aralıq işlət:\n    hər biri üçün ${s.varName} içində aralıq(1, ${s.iter.kind === "name" ? s.iter.name : "10"}):`
              : "«hər biri üçün» siyahı, mətn və ya lüğət üzərində işləyir.");
        }
        const inner = this.child(ctx, { loopDepth: ctx.loopDepth + 1 });
        this.checkNewName(s.varName, s.varLoc, ctx);
        inner.scope.vars.set(s.varName, { type: el, line: s.line, loopVar: true });
        this.block(s.body, inner);
        return;
      }
      case "break":
      case "continue":
        if (ctx.loopDepth === 0) {
          const word = s.kind === "break" ? "dayan" : "növbəti";
          this.error("X207", s.loc, `«${word}» yalnız dövrün içində yazıla bilər.`,
            "dövrlər: təkrarla, hər biri üçün, nə qədər ki.");
        }
        return;
      case "return": {
        if (!ctx.func) {
          this.error("X206", s.loc, "«qaytar» yalnız funksiyanın içində yazıla bilər.",
            s.value ? `ekrana yazmaq istəyirsənsə, «yaz» işlət:  yaz ${s.value.kind === "num" ? s.value.raw : "..."}` : "");
          if (s.value) this.expr(s.value, ctx);
          return;
        }
        const t = s.value ? this.expr(s.value, ctx) : NULL;
        ctx.func.nextReturn = join(ctx.func.nextReturn, t);
        return;
      }
      case "func":
        return; // nested functions are rejected by the parser
    }
  }

  checkNewName(name: string, loc: Loc, ctx: Ctx) {
    if (BUILTINS.has(name)) {
      this.error("X204", loc, `«${name}» Lik-in hazır funksiyasıdır, bu adı dəyişənə vermək olmaz.`, "başqa ad seç.");
    } else if (this.funcs.has(name)) {
      this.error("X204", loc, `«${name}» adlı funksiya var (sətir ${this.funcs.get(name)!.decl.line}), bu adı dəyişənə vermək olmaz.`, "başqa ad seç.");
    } else if (ctx.scope.lookup(name)?.loopVar) {
      this.error("X203", loc, `«${name}» artıq dövrün dəyişənidir.`, "başqa ad seç.");
    }
  }

  assign(target: Expr, value: Expr, ctx: Ctx) {
    const vt = this.expr(value, ctx);
    if (target.kind === "name") {
      const info = ctx.scope.lookup(target.name);
      if (!info) {
        if (this.funcs.has(target.name) || BUILTINS.has(target.name)) {
          this.error("X204", target.loc, `«${target.name}» funksiyadır, ona dəyər vermək olmaz.`);
          return;
        }
        this.error("X202", target.loc, `«${target.name}» adlı dəyişən hələ yaradılmayıb, ona görə dəyərini dəyişmək olmur.`,
          this.nameHint(target.name, ctx) ?? `yeni dəyişəni «dəyişən» sözü ilə yarat:\n    dəyişən ${target.name} = ...`);
        return;
      }
      if (info.loopVar) {
        this.error("X208", target.loc, `«${target.name}» dövrün dəyişənidir, onu dövrün içində dəyişmək olmaz.`,
          "başqa dəyişən yarat və onu dəyiş.");
        return;
      }
      target.type = info.type;
      this.compatible(info.type, vt, value, () =>
        this.error("X303", value.loc, `«${target.name}» ${typeIs(info.type)} (sətir ${info.line}), ona ${typeName(vt)} yazmaq olmaz.`,
          vt.k === "str" && info.type.k === "num" && value.kind === "ask"
            ? `cavabı ədədə çevir:\n    ${target.name} = ədəd(soruş ...)`
            : `${typeName(vt)} saxlamaq istəyirsənsə, yeni dəyişən yarat.`));
      return;
    }
    if (target.kind === "index") {
      const ct = this.expr(target.target, ctx);
      const it = this.expr(target.index, ctx);
      if (ct.k === "list") {
        if (isKnown(it) && it.k !== "num") this.error("X307", target.index.loc, `Siyahının yeri ədədlə göstərilir, ${show(target.index)} isə ${typeIs(it)}.`);
        if (ct.el.k === "hole") ct.el = vt;
        else this.compatible(ct.el, vt, value, () =>
          this.error("X309", value.loc, `Bu siyahının elementləri ${typeIs(ct.el)}, ona ${typeName(vt)} yazmaq olmaz.`));
        target.type = ct.el;
      } else if (ct.k === "dict") {
        if (isKnown(it) && it.k !== "str") this.error("X307", target.index.loc, `Lüğətin açarı mətn olmalıdır, ${show(target.index)} isə ${typeIs(it)}.`);
        if (ct.val.k === "hole") ct.val = vt;
        else if (isKnown(ct.val) && isKnown(vt) && typeKey(ct.val) !== typeKey(vt)) ct.val = UNKNOWN;
        target.type = ct.val;
      } else if (ct.k === "str") {
        this.error("X307", target.loc, "Mətnin hərfini dəyişmək olmaz.", "yeni mətn yarat: söz = ...");
      } else if (isKnown(ct)) {
        this.error("X307", target.target.loc, `${show(target.target)} ${typeIs(ct)}, onun içinə [ ] ilə yazmaq olmaz.`);
      }
    }
  }

  // Calls onError when a value of type `vt` cannot go where `want` is expected.
  // Fills holes in list/dict types along the way.
  compatible(want: Type, vt: Type, value: Expr, onError: () => void) {
    if (!isKnown(want) || !isKnown(vt) || vt.k === "null") return;
    if (want.k !== vt.k) return onError();
    if (want.k === "list" && vt.k === "list") {
      if (want.el.k === "hole") want.el = vt.el;
      else if (vt.el.k !== "hole") this.compatible(want.el, vt.el, value, onError);
    } else if (want.k === "dict" && vt.k === "dict") {
      if (want.val.k === "hole") want.val = vt.val;
    }
  }

  condition(e: Expr, ctx: Ctx, word: string) {
    const t = this.expr(e, ctx);
    if (isKnown(t) && t.k !== "bool") {
      this.error("X304", e.loc, `«${word}» sözündən sonra doğru və ya yanlış olan bir şərt lazımdır, ${show(e)} isə ${typeIs(t)}.`,
        t.k === "str" && e.kind === "name"
          ? `nəyi yoxlamaq istədiyini yaz, məsələn:\n    ${word} ${e.name} != "":`
          : t.k === "num" && e.kind === "name"
            ? `nəyi yoxlamaq istədiyini yaz, məsələn:\n    ${word} ${e.name} > 0:`
            : "müqayisə yaz, məsələn: x > 0");
    }
  }

  nameHint(name: string, ctx: Ctx): string | null {
    const close = suggest(name, [...ctx.scope.allNames(), ...this.funcs.keys(), ...BUILTINS]);
    if (!close) return null;
    const info = ctx.scope.lookup(close);
    return `bəlkə «${close}» demək istəyirdin?${info ? ` (sətir ${info.line}-də yaradılıb)` : ""}`;
  }

  // ---------- expressions ----------

  expr(e: Expr, ctx: Ctx): Type {
    const t = this.exprInner(e, ctx);
    e.type = t;
    return t;
  }

  exprInner(e: Expr, ctx: Ctx): Type {
    switch (e.kind) {
      case "num": return NUM;
      case "bool": return BOOL;
      case "null": return NULL;
      case "str":
        for (const p of e.parts) if (typeof p !== "string") this.expr(p, ctx);
        return STR;
      case "name": {
        const info = ctx.scope.lookup(e.name);
        if (info) return info.type;
        if (this.funcs.has(e.name) || BUILTINS.has(e.name)) {
          this.error("X201", e.loc, `«${e.name}» funksiyadır, onu çağırmaq üçün mötərizə yaz.`, `\n    ${e.name}(...)`);
        } else {
          this.error("X201", e.loc, `«${e.name}» adlı dəyişən yoxdur.`,
            this.nameHint(e.name, ctx) ?? `əvvəlcə onu yarat:\n    dəyişən ${e.name} = ...`);
        }
        return UNKNOWN;
      }
      case "list": {
        let el: Type | null = null;
        let first: Expr | null = null;
        for (const item of e.items) {
          const t = this.expr(item, ctx);
          if (t.k === "null") continue; // boş fits in any list
          if (el && isKnown(el) && isKnown(t) && typeKey(el) !== typeKey(t) && first) {
            this.error("X309", item.loc, `Siyahının bütün elementləri eyni tipdə olmalıdır: ${show(first)} ${typeIs(el)}, ${show(item)} isə ${typeIs(t)}.`,
              "qarışıq məlumat saxlamaq üçün lüğət işlət.");
          }
          if (!first) first = item;
          el = join(el, t);
        }
        return { k: "list", el: el ?? { k: "hole" } };
      }
      case "dict": {
        let val: Type | null = null;
        for (const { key, value } of e.entries) {
          const kt = this.expr(key, ctx);
          if (isKnown(kt) && kt.k !== "str") this.error("X307", key.loc, `Lüğətin açarı mətn olmalıdır, ${show(key)} isə ${typeIs(kt)}.`);
          val = join(val, this.expr(value, ctx));
        }
        return { k: "dict", val: val ?? { k: "hole" } };
      }
      case "index": {
        const ct = this.expr(e.target, ctx);
        const it = this.expr(e.index, ctx);
        if (ct.k === "list" || ct.k === "str") {
          if (isKnown(it) && it.k !== "num") {
            this.error("X307", e.index.loc, `${ct.k === "list" ? "Siyahının" : "Mətnin"} yeri ədədlə göstərilir, ${show(e.index)} isə ${typeIs(it)}.`);
          }
          if (ct.k === "str") return STR;
          return ct.el.k === "hole" ? UNKNOWN : ct.el;
        }
        if (ct.k === "dict") {
          if (isKnown(it) && it.k !== "str") this.error("X307", e.index.loc, `Lüğətin açarı mətn olmalıdır, ${show(e.index)} isə ${typeIs(it)}.`);
          return ct.val.k === "hole" ? UNKNOWN : ct.val;
        }
        if (isKnown(ct)) this.error("X307", e.target.loc, `${show(e.target)} ${typeIs(ct)}, onun içinə [ ] ilə baxmaq olmaz.`);
        return UNKNOWN;
      }
      case "ask":
        this.expr(e.prompt, ctx);
        return STR;
      case "unary": {
        const t = this.expr(e.operand, ctx);
        if (e.op === "-") {
          if (isKnown(t) && t.k !== "num") this.error("X302", e.loc, `Mənfi işarəsi yalnız ədədlə işləyir, ${show(e.operand)} isə ${typeIs(t)}.`);
          return NUM;
        }
        if (isKnown(t) && t.k !== "bool") {
          this.error("X306", e.operand.loc, `«deyil» yalnız doğru/yanlış dəyərlə işləyir, ${show(e.operand)} isə ${typeIs(t)}.`);
        }
        return BOOL;
      }
      case "binary":
        return this.binary(e, ctx);
      case "call":
        return this.call(e, ctx);
    }
  }

  binary(e: Extract<Expr, { kind: "binary" }>, ctx: Ctx): Type {
    const lt = this.expr(e.left, ctx);
    const rt = this.expr(e.right, ctx);
    const both = isKnown(lt) && isKnown(rt);

    switch (e.op) {
      case "+": {
        if (both && lt.k !== rt.k) {
          const strNum = (lt.k === "str" && rt.k === "num") || (lt.k === "num" && rt.k === "str");
          const textSide = lt.k === "str" ? e.left : e.right;
          let hint = "";
          if (strNum) {
            const info = textSide.kind === "name" ? ctx.scope.lookup(textSide.name) : undefined;
            const declLine = info ? (this.lines[info.line - 1] ?? "").trim() : "";
            if (info?.fromAsk && declLine.includes("soruş")) {
              hint = "«soruş» həmişə mətn qaytarır. Cavabı ədədə çevir:\n    " +
                declLine.replace(/soruş (.*)$/, "ədəd(soruş $1)");
            } else {
              hint = 'ədədi mətnə qoşmaq üçün mətnin içində {…} yaz, məsələn: "Cəm: {cəm}"\n' +
                "mətndəki ədədlə hesablamaq üçün onu çevir: ədəd(...)";
            }
          }
          this.error("X301", e.loc, `${show(e.left)} ${typeIs(lt)}, ${show(e.right)} isə ${typeIs(rt)}. ` +
            (strNum ? "Mətnlə ədədi toplamaq olmaz." : "Bunları toplamaq olmaz."), hint);
          return UNKNOWN;
        }
        if (both && !["num", "str", "list"].includes(lt.k)) {
          this.error("X302", e.opLoc, `«+» ${typeName(lt)} ilə işləmir.`);
          return UNKNOWN;
        }
        if (isKnown(lt)) return lt.k === "list" && isKnown(rt) ? join(lt, rt) : lt;
        if (isKnown(rt)) return rt;
        return UNKNOWN;
      }
      case "-":
      case "*":
      case "/":
      case "%": {
        for (const [side, t] of [[e.left, lt], [e.right, rt]] as const) {
          if (isKnown(t) && t.k !== "num") {
            this.error("X302", side.loc, `«${e.op}» yalnız ədədlərlə işləyir, ${show(side)} isə ${typeIs(t)}.`,
              t.k === "str" && side.kind === "name" ? `mətni ədədə çevir: ədəd(${side.name})` : "");
            break;
          }
        }
        return NUM;
      }
      case "<":
      case ">":
      case "<=":
      case ">=": {
        if (e.left.kind === "binary" && ["<", ">", "<=", ">=", "==", "!="].includes(e.left.op)) {
          const mid = e.left.right;
          this.error("X302", e.opLoc, "İki müqayisəni bir-birinin ardınca yazmaq olmaz.",
            `iki şərti «və» ilə birləşdir, məsələn:\n    1 < x və x < 10${mid.kind === "name" ? `  (burada x əvəzinə ${mid.name})` : ""}`);
          return BOOL;
        }
        if (both && (lt.k !== rt.k || (lt.k !== "num" && lt.k !== "str"))) {
          this.error("X302", e.loc, `${show(e.left)} ${typeIs(lt)}, ${show(e.right)} isə ${typeIs(rt)}. «${e.op}» ilə yalnız iki ədədi və ya iki mətni müqayisə etmək olar.`,
            lt.k === "str" && e.left.kind === "name" ? `mətni ədədə çevir: ədəd(${e.left.name})` : rt.k === "str" && e.right.kind === "name" ? `mətni ədədə çevir: ədəd(${e.right.name})` : "");
        }
        return BOOL;
      }
      case "==":
      case "!=": {
        if (both && lt.k !== rt.k && lt.k !== "null" && rt.k !== "null") {
          const strSide = lt.k === "str" ? e.left : rt.k === "str" ? e.right : null;
          this.error("X305", e.loc, `${show(e.left)} ${typeIs(lt)}, ${show(e.right)} isə ${typeIs(rt)}; onlar heç vaxt bərabər olmur.`,
            strSide && strSide.kind === "name" && (lt.k === "num" || rt.k === "num")
              ? `«soruş» mətn qaytarır. Ədədlə müqayisə üçün çevir: ədəd(${strSide.name})`
              : "eyni tipli dəyərləri müqayisə et.");
        }
        return BOOL;
      }
      case "içində": {
        if (rt.k === "str") {
          if (isKnown(lt) && lt.k !== "str") this.error("X307", e.left.loc, `Mətnin içində yalnız mətn axtarmaq olar, ${show(e.left)} isə ${typeIs(lt)}.`);
        } else if (rt.k === "list") {
          if (isKnown(lt) && isKnown(rt.el) && typeKey(lt) !== typeKey(rt.el)) {
            this.error("X305", e.left.loc, `Siyahının elementləri ${typeIs(rt.el)}, ${show(e.left)} isə ${typeIs(lt)}; o, bu siyahıda ola bilməz.`);
          }
        } else if (rt.k === "dict") {
          if (isKnown(lt) && lt.k !== "str") this.error("X307", e.left.loc, `Lüğətin açarları mətndir, ${show(e.left)} isə ${typeIs(lt)}.`);
        } else if (isKnown(rt)) {
          this.error("X307", e.right.loc, `«içində» sağında siyahı, mətn və ya lüğət olmalıdır, ${show(e.right)} isə ${typeIs(rt)}.`);
        }
        return BOOL;
      }
      case "və":
      case "və ya": {
        for (const [side, t] of [[e.left, lt], [e.right, rt]] as const) {
          if (isKnown(t) && t.k !== "bool") {
            this.error("X306", side.loc, `«${e.op}» yalnız doğru/yanlış dəyərləri birləşdirir, ${show(side)} isə ${typeIs(t)}.`,
              "hər tərəfdə müqayisə yaz, məsələn: x > 0 və x < 10");
          }
        }
        return BOOL;
      }
    }
  }

  call(e: Extract<Expr, { kind: "call" }>, ctx: Ctx): Type {
    const argTypes = e.args.map((a) => this.expr(a, ctx));

    const f = this.funcs.get(e.callee);
    if (f) {
      const params = f.decl.params;
      if (params.length !== e.args.length) {
        this.error("X205", e.loc,
          `«${e.callee}» funksiyası ${params.length} dəyər gözləyir${params.length ? ` (${params.map((p) => p.name).join(", ")})` : ""}, sən ${e.args.length} dəyər verdin.`,
          e.args.length < params.length
            ? `çatmayan dəyəri də yaz, məsələn:  ${e.callee}(${params.map((_, i) => (i < e.args.length ? "…" : String(i + 1))).join(", ")})`
            : "artıq dəyərləri sil.");
        return f.returnType;
      }
      argTypes.forEach((t, i) => {
        f.nextParams[i] = join(f.nextParams[i], t);
      });
      return f.returnType;
    }

    if (!BUILTINS.has(e.callee)) {
      if (ctx.scope.lookup(e.callee)) {
        this.error("X209", e.calleeLoc, `«${e.callee}» dəyişəndir, funksiya deyil; onu mötərizə ilə çağırmaq olmaz.`,
          "dəyişənlə vurma lazımdırsa, aralarına * yaz.");
        return UNKNOWN;
      }
      const close = suggest(e.callee, [...this.funcs.keys(), ...BUILTINS]);
      this.error("X209", e.calleeLoc, `«${e.callee}» adlı funksiya yoxdur.`,
        close ? `bəlkə «${close}» demək istəyirdin?` : `əvvəlcə onu yarat:\n    funksiya ${e.callee}(...):`);
      return UNKNOWN;
    }

    const sig = BUILTIN_SIGS[e.callee];
    if (e.args.length < sig.min || e.args.length > sig.max) {
      const want = sig.min === sig.max ? `${sig.min}` : `${sig.min} və ya ${sig.max}`;
      this.error("X205", e.loc, `«${e.callee}» funksiyası ${want} dəyər gözləyir (${sig.params}), sən ${e.args.length} dəyər verdin.`);
      return UNKNOWN;
    }

    const expect = (i: number, ok: Type["k"][], what: string): boolean => {
      const t = argTypes[i];
      if (isKnown(t) && !ok.includes(t.k)) {
        this.error("X307", e.args[i].loc, `«${e.callee}» funksiyasına ${what} lazımdır, ${show(e.args[i])} isə ${typeIs(t)}.`);
        return false;
      }
      return true;
    };

    switch (e.callee) {
      case "ədəd":
        expect(0, ["str", "num"], "mətn");
        return NUM;
      case "mətn":
        return STR;
      case "uzunluq":
        expect(0, ["str", "list", "dict"], "mətn, siyahı və ya lüğət");
        return NUM;
      case "aralıq":
      case "təsadüfi":
        expect(0, ["num"], "ədəd");
        expect(1, ["num"], "ədəd");
        return e.callee === "aralıq" ? { k: "list", el: NUM } : NUM;
      case "yuvarla":
        expect(0, ["num"], "ədəd");
        if (e.args.length > 1) expect(1, ["num"], "ədəd");
        return NUM;
      case "əlavə_et": {
        const lt = argTypes[0];
        if (expect(0, ["list"], "siyahı") && lt.k === "list") {
          if (lt.el.k === "hole") { if (argTypes[1].k !== "null") lt.el = argTypes[1]; }
          else if (isKnown(lt.el) && isKnown(argTypes[1]) && argTypes[1].k !== "null" && typeKey(lt.el) !== typeKey(argTypes[1])) {
            this.error("X309", e.args[1].loc, `Bu siyahının elementləri ${typeIs(lt.el)}, ona ${typeName(argTypes[1])} əlavə etmək olmaz.`);
          }
        }
        return NULL;
      }
      case "sil": {
        const lt = argTypes[0];
        expect(0, ["list"], "siyahı");
        expect(1, ["num"], "ədəd (elementin yeri)");
        return lt.k === "list" && lt.el.k !== "hole" ? lt.el : UNKNOWN;
      }
      case "sırala": {
        const lt = argTypes[0];
        expect(0, ["list"], "siyahı");
        return lt.k === "list" ? { k: "list", el: lt.el } : { k: "list", el: UNKNOWN };
      }
      case "açarlar":
        expect(0, ["dict"], "lüğət");
        return { k: "list", el: STR };
      case "kiçik_hərf":
      case "böyük_hərf":
        expect(0, ["str"], "mətn");
        return STR;
    }
    return UNKNOWN;
  }
}

export function check(program: Program, lines: string[]): void {
  new Checker(program, lines).run();
}

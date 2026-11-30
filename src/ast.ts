// Syntax tree produced by the parser. The checker fills in `type` on every
// expression; the generator reads it to decide how to emit JavaScript.

export interface Loc {
  line: number;
  col: number;
  len: number;
}

// Lik value types. A list/dict type is a mutable object: an empty list starts
// as list<hole> and the hole is filled by the first value written into it.
export type Type =
  | { k: "num" }
  | { k: "str" }
  | { k: "bool" }
  | { k: "null" }
  | { k: "unknown" }
  | { k: "hole" }
  | { k: "list"; el: Type }
  | { k: "dict"; val: Type };

interface ExprBase {
  loc: Loc;
  type?: Type;
}

export type BinaryOp =
  | "+" | "-" | "*" | "/" | "%"
  | "==" | "!=" | "<" | ">" | "<=" | ">="
  | "içində" | "və" | "və ya";

export type Expr =
  | (ExprBase & { kind: "num"; raw: string; value: number })
  | (ExprBase & { kind: "str"; parts: (string | Expr)[] })
  | (ExprBase & { kind: "bool"; value: boolean })
  | (ExprBase & { kind: "null" })
  | (ExprBase & { kind: "name"; name: string })
  | (ExprBase & { kind: "list"; items: Expr[]; multiline: boolean })
  | (ExprBase & { kind: "dict"; entries: { key: Expr; value: Expr }[]; multiline: boolean })
  | (ExprBase & { kind: "index"; target: Expr; index: Expr })
  | (ExprBase & { kind: "call"; callee: string; calleeLoc: Loc; args: Expr[] })
  | (ExprBase & { kind: "ask"; prompt: Expr })
  | (ExprBase & { kind: "unary"; op: "-" | "deyil"; operand: Expr })
  | (ExprBase & { kind: "binary"; op: BinaryOp; left: Expr; right: Expr; opLoc: Loc });

export interface Param {
  name: string;
  loc: Loc;
}

export interface IfBranch {
  cond: Expr;
  body: Stmt[];
}

export type Stmt =
  | { kind: "var"; line: number; name: string; nameLoc: Loc; value: Expr }
  | { kind: "assign"; line: number; target: Expr; value: Expr }
  | { kind: "print"; line: number; args: Expr[] }
  | { kind: "if"; line: number; branches: IfBranch[]; elseBody: Stmt[] | null; elseLine: number }
  | { kind: "repeat"; line: number; count: Expr; body: Stmt[] }
  | { kind: "foreach"; line: number; varName: string; varLoc: Loc; iter: Expr; body: Stmt[] }
  | { kind: "while"; line: number; cond: Expr; body: Stmt[] }
  | { kind: "break"; line: number; loc: Loc }
  | { kind: "continue"; line: number; loc: Loc }
  | { kind: "func"; line: number; name: string; nameLoc: Loc; params: Param[]; body: Stmt[] }
  | { kind: "return"; line: number; loc: Loc; value: Expr | null }
  | { kind: "expr"; line: number; expr: Expr };

export interface Program {
  body: Stmt[];
}

export const BUILTINS = new Set([
  "ədəd", "mətn", "uzunluq", "aralıq", "təsadüfi", "yuvarla", "əlavə_et", "sil",
  "sırala", "açarlar", "kiçik_hərf", "böyük_hərf",
]);

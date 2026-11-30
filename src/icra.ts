// Lik runtime ("icra" = execution). Every compiled program imports it as `lik`.
// Exported names that compiled code calls are in Azerbaijani; they check their
// arguments and throw LikRuntimeError with a message for the learner.

export class LikRuntimeError extends Error {
  code: string;
  hint: string;
  loop = 0; // X405: id of the loop that did not stop (1-based)

  constructor(code: string, message: string, hint = "") {
    super(message);
    this.name = "LikRuntimeError";
    this.code = code;
    this.hint = hint;
  }
}

// ---------- loop guard (online editor, X405) ----------

export const DÖVR_HƏDDİ = 100_000;

export function dayanmayanDövr(id: number): never {
  const e = new LikRuntimeError("X405", "Bu dövr 100 000 dəfədən çox fırlandı və dayanmır. Proqramı dayandırdım.");
  e.loop = id;
  throw e;
}

const fail = (code: string, message: string, hint = ""): never => {
  throw new LikRuntimeError(code, message, hint);
};

// ---------- input / output ----------

export interface IO {
  write(line: string): void;
  ask(question: string): string;
}

const defaultIO: IO = {
  write: (line) => console.log(line),
  ask: (question) => {
    const p = (globalThis as { prompt?: (q: string) => string | null }).prompt;
    if (typeof p !== "function") return fail("X410", "Bu mühitdə «soruş» işləmir: cavab yazmaq üçün yer yoxdur.");
    return p(question) ?? "";
  },
};

let io: IO = defaultIO;

// Lets the host (terminal, editor, tests) decide where output goes and where answers come from.
export function setIO(next: Partial<IO>): void {
  io = { ...defaultIO, ...next };
}

// ---------- values ----------

type Dict = Record<string, unknown>;

const isList = (x: unknown): x is unknown[] => Array.isArray(x);
const isDict = (x: unknown): x is Dict => typeof x === "object" && x !== null && !Array.isArray(x);

function typeName(x: unknown): string {
  if (x === null || x === undefined) return "boş";
  if (typeof x === "number") return "ədəd";
  if (typeof x === "string") return "mətn";
  if (typeof x === "boolean") return "məntiqi dəyər";
  if (isList(x)) return "siyahı";
  return "lüğət";
}

function showNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  if (!Number.isFinite(n)) return String(n);
  return String(parseFloat(n.toPrecision(10)));
}

function show(x: unknown, nested: boolean): string {
  if (x === null || x === undefined) return "boş";
  if (typeof x === "number") return showNumber(x);
  if (typeof x === "string") return nested ? JSON.stringify(x) : x;
  if (typeof x === "boolean") return x ? "doğru" : "yanlış";
  if (isList(x)) return `[${x.map((e) => show(e, true)).join(", ")}]`;
  if (isDict(x)) return `{${Object.keys(x).map((k) => `${JSON.stringify(k)}: ${show(x[k], true)}`).join(", ")}}`;
  return String(x);
}

function typeIs(x: unknown): string {
  const n = typeName(x);
  return n === "boş" ? "boşdur" : n === "məntiqi dəyər" ? "məntiqi dəyərdir" : n === "ədəd" ? "ədəddir" : n === "mətn" ? "mətndir" : n === "siyahı" ? "siyahıdır" : "lüğətdir";
}

const quote = (x: unknown) => (typeof x === "string" ? `"${x}"` : show(x, true));

// ---------- output and input ----------

export function yaz(...values: unknown[]): void {
  io.write(values.map((v) => show(v, false)).join(" "));
}

export function soruş(question: unknown): string {
  return io.ask(show(question, false));
}

// ---------- conversions ----------

export function mətn(x: unknown): string {
  return show(x, false);
}

export function ədəd(x: unknown): number {
  if (typeof x === "number") return x;
  if (typeof x !== "string") return fail("X406", `${typeName(x)} ədədə çevrilə bilmir.`);
  let t = x.trim();
  if (/^[+-]?\d+,\d+$/.test(t)) t = t.replace(",", "."); // "2,5" — Azerbaijani decimal comma
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)) {
    return fail("X401", `«${x}» ədədə çevrilə bilmir.`, "ədədi rəqəmlərlə yaz, məsələn: 12");
  }
  return Number(t);
}

// ---------- built-in functions ----------

function needNumber(x: unknown, fn: string): number {
  if (typeof x !== "number") return fail("X406", `«${fn}» funksiyasına ədəd lazımdır, ${quote(x)} isə ${typeIs(x)}.`);
  return x;
}

function needInt(x: unknown, fn: string): number {
  const n = needNumber(x, fn);
  if (!Number.isInteger(n)) fail("X409", `«${fn}» funksiyasına tam ədəd lazımdır, ${showNumber(n)} isə kəsr ədəddir.`, "yuvarla(...) ilə tam ədədə çevir.");
  return n;
}

function needList(x: unknown, fn: string): unknown[] {
  if (!isList(x)) return fail("X406", `«${fn}» funksiyasına siyahı lazımdır, ${quote(x)} isə ${typeIs(x)}.`);
  return x;
}

export function uzunluq(x: unknown): number {
  if (typeof x === "string") return [...x].length;
  if (isList(x)) return x.length;
  if (isDict(x)) return Object.keys(x).length;
  return fail("X406", `${quote(x)} ${typeIs(x)}, onun uzunluğu yoxdur.`, "uzunluq mətn, siyahı və lüğət üçün hesablanır.");
}

export function aralıq(start: unknown, end: unknown): number[] {
  const a = needInt(start, "aralıq");
  const b = needInt(end, "aralıq");
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

export function təsadüfi(min: unknown, max: unknown): number {
  const a = needInt(min, "təsadüfi");
  const b = needInt(max, "təsadüfi");
  if (a > b) fail("X409", `«təsadüfi» funksiyasında birinci ədəd ikincidən böyük ola bilməz (${a} > ${b}).`);
  return a + Math.floor(Math.random() * (b - a + 1));
}

export function yuvarla(x: unknown, digits: unknown = 0): number {
  const n = needNumber(x, "yuvarla");
  const d = needInt(digits, "yuvarla");
  if (d < 0) fail("X409", "Vergüldən sonrakı rəqəmlərin sayı mənfi ola bilməz.");
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

export function əlavə_et(list: unknown, value: unknown): null {
  needList(list, "əlavə_et").push(value);
  return null;
}

function checkIndex(list: unknown[] | string[], i: unknown): number {
  if (typeof i !== "number" || !Number.isInteger(i)) {
    return fail("X406", `Siyahının yeri tam ədədlə göstərilir, ${quote(i)} isə ${typeof i === "number" ? "kəsr ədəddir" : typeIs(i)}.`);
  }
  if (i < 0 || i >= list.length) {
    const range = list.length === 0 ? "Siyahı boşdur." : `Siyahıda ${list.length} element var, onların yerləri: 0 … ${list.length - 1}.`;
    return fail("X402", `${range} Sən ${i} nömrəli yeri istədin.`,
      list.length === 0 ? "əvvəlcə əlavə_et(...) ilə element əlavə et." : "saymaq 0-dan başlayır. Sonuncu element: siyahı[uzunluq(siyahı) - 1]");
  }
  return i;
}

export function sil(list: unknown, i: unknown): unknown {
  const l = needList(list, "sil");
  return l.splice(checkIndex(l, i), 1)[0];
}

export function sırala(list: unknown): unknown[] {
  const l = [...needList(list, "sırala")];
  if (l.every((x) => typeof x === "number")) return l.sort((a, b) => (a as number) - (b as number));
  if (l.every((x) => typeof x === "string")) return l.sort((a, b) => (a as string).localeCompare(b as string, "az"));
  return fail("X406", "Yalnız ədədlərdən və ya yalnız mətnlərdən ibarət siyahını sıralamaq olar.");
}

export function açarlar(dict: unknown): string[] {
  if (!isDict(dict)) return fail("X406", `«açarlar» funksiyasına lüğət lazımdır, ${quote(dict)} isə ${typeIs(dict)}.`);
  return Object.keys(dict);
}

export function kiçik_hərf(s: unknown): string {
  if (typeof s !== "string") return fail("X406", `«kiçik_hərf» funksiyasına mətn lazımdır, ${quote(s)} isə ${typeIs(s)}.`);
  return s.toLocaleLowerCase("az");
}

export function böyük_hərf(s: unknown): string {
  if (typeof s !== "string") return fail("X406", `«böyük_hərf» funksiyasına mətn lazımdır, ${quote(s)} isə ${typeIs(s)}.`);
  return s.toLocaleUpperCase("az");
}

// ---------- helpers used by compiled code ----------

// s[i]
export function al(s: unknown, i: unknown): unknown {
  if (isList(s)) return s[checkIndex(s, i)];
  if (typeof s === "string") {
    const chars = [...s];
    return chars[checkIndex(chars, i)];
  }
  if (isDict(s)) {
    if (typeof i !== "string") return fail("X406", `Lüğətin açarı mətn olmalıdır, ${quote(i)} isə ${typeIs(i)}.`);
    if (!Object.hasOwn(s, i)) {
      const keys = Object.keys(s);
      return fail("X403", `Lüğətdə «${i}» açarı yoxdur.${keys.length ? `\nOlan açarlar: ${keys.map((k) => `«${k}»`).join(", ")}.` : " Lüğət boşdur."}`,
        `oxumazdan əvvəl yoxla:\n    əgər "${i}" içində lüğət:`);
    }
    return s[i];
  }
  return fail("X406", `${quote(s)} ${typeIs(s)}, onun içinə [ ] ilə baxmaq olmaz.`);
}

// s[i] = value
export function qoy(s: unknown, i: unknown, value: unknown): void {
  if (isList(s)) {
    s[checkIndex(s, i)] = value;
    return;
  }
  if (isDict(s)) {
    if (typeof i !== "string") return void fail("X406", `Lüğətin açarı mətn olmalıdır, ${quote(i)} isə ${typeIs(i)}.`);
    Object.defineProperty(s, i, { value, writable: true, enumerable: true, configurable: true });
    return;
  }
  if (typeof s === "string") return void fail("X406", "Mətnin hərfini dəyişmək olmaz.", "yeni mətn yarat.");
  fail("X406", `${quote(s)} ${typeIs(s)}, onun içinə [ ] ilə yazmaq olmaz.`);
}

export function içində(x: unknown, s: unknown): boolean {
  if (typeof s === "string") {
    if (typeof x !== "string") return fail("X406", `Mətnin içində yalnız mətn axtarmaq olar, ${quote(x)} isə ${typeIs(x)}.`);
    return s.includes(x);
  }
  if (isList(s)) return s.some((e) => bərabər(e, x));
  if (isDict(s)) return typeof x === "string" && Object.hasOwn(s, x);
  return fail("X406", `«içində» sağında siyahı, mətn və ya lüğət olmalıdır, ${quote(s)} isə ${typeIs(s)}.`);
}

export function bərabər(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if ((a === null || a === undefined) && (b === null || b === undefined)) return true;
  if (isList(a) && isList(b)) return a.length === b.length && a.every((x, i) => bərabər(x, b[i]));
  if (isDict(a) && isDict(b)) {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => Object.hasOwn(b, k) && bərabər(a[k], b[k]));
  }
  return false;
}

function arith(op: string, a: unknown, b: unknown): [number, number] {
  if (typeof a !== "number" || typeof b !== "number") {
    const bad = typeof a !== "number" ? a : b;
    return fail("X406", `«${op}» yalnız ədədlərlə işləyir, ${quote(bad)} isə ${typeIs(bad)}.`,
      typeof bad === "string" ? "mətni ədədə çevir: ədəd(...)" : "");
  }
  return [a, b];
}

export function topla(a: unknown, b: unknown): unknown {
  if (typeof a === "number" && typeof b === "number") return a + b;
  if (typeof a === "string" && typeof b === "string") return a + b;
  if (isList(a) && isList(b)) return [...a, ...b];
  return fail("X301", `${quote(a)} ${typeIs(a)}, ${quote(b)} isə ${typeIs(b)}. Bunları toplamaq olmaz.`,
    typeof a === "string" || typeof b === "string"
      ? 'ədədi mətnə qoşmaq üçün mətnin içində {…} yaz, məsələn: "Cəm: {cəm}"\nmətndəki ədədlə hesablamaq üçün onu çevir: ədəd(...)'
      : "");
}

export function çıx(a: unknown, b: unknown): number {
  const [x, y] = arith("-", a, b);
  return x - y;
}

export function vur(a: unknown, b: unknown): number {
  const [x, y] = arith("*", a, b);
  return x * y;
}

export function böl(a: unknown, b: unknown): number {
  const [x, y] = arith("/", a, b);
  if (y === 0) return fail("X404", "Sıfıra bölmək olmaz.", "bölməzdən əvvəl yoxla:  əgər bölən != 0:");
  return x / y;
}

export function qalıq(a: unknown, b: unknown): number {
  const [x, y] = arith("%", a, b);
  if (y === 0) return fail("X404", "Sıfıra bölmək olmaz (qalıq tapılmır).");
  return x % y;
}

export function mənfi(a: unknown): number {
  if (typeof a !== "number") return fail("X406", `Mənfi işarəsi yalnız ədədlə işləyir, ${quote(a)} isə ${typeIs(a)}.`);
  return -a;
}

export function müqayisə(a: unknown, op: string, b: unknown): boolean {
  let c: number;
  if (typeof a === "number" && typeof b === "number") c = a - b;
  else if (typeof a === "string" && typeof b === "string") c = a.localeCompare(b, "az");
  else {
    return fail("X406", `${quote(a)} ${typeIs(a)}, ${quote(b)} isə ${typeIs(b)}. «${op}» ilə yalnız iki ədədi və ya iki mətni müqayisə etmək olar.`);
  }
  switch (op) {
    case "<": return c < 0;
    case ">": return c > 0;
    case "<=": return c <= 0;
    default: return c >= 0;
  }
}

export function şərt(x: unknown): boolean {
  if (typeof x !== "boolean") {
    return fail("X304", `Şərt doğru və ya yanlış olmalıdır, ${quote(x)} isə ${typeIs(x)}.`, "müqayisə yaz, məsələn: x > 0");
  }
  return x;
}

export function gəz(x: unknown): Iterable<unknown> {
  if (isList(x)) return x;
  if (typeof x === "string") return [...x];
  if (isDict(x)) return Object.keys(x);
  return fail("X308", `${quote(x)} ${typeIs(x)}, onun üzərində gəzmək olmaz.`,
    typeof x === "number" ? "ədədləri saymaq üçün aralıq(...) işlət." : "");
}

export function dəfə(n: unknown): number {
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0) {
    return fail("X407", `«təkrarla» sözündən sonra mənfi olmayan tam ədəd lazımdır, ${quote(n)} isə uyğun deyil.`,
      typeof n === "string" ? "mətni ədədə çevir: ədəd(...)" : "");
  }
  return n;
}

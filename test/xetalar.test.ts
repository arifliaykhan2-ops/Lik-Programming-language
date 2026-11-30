// Every error code is produced by a small wrong program, at the right line.

import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, formatError } from "../src/index.ts";
import { run } from "./helpers.ts";

const COMPILE_ERRORS: [string, string, number][] = [
  ["X101", "əgər 1 > 0\n    yaz 1", 1],
  ["X102", 'təkrarla 3 dəfə:\nyaz "Salam"', 2],
  ["X103", "əgər doğru:\n    yaz 1\n   yaz 2", 3],
  ["X103", "yaz 1\n    yaz 2", 2],
  ["X104", "eger 1 > 0:\n    yaz 1", 1],
  ["X104", 'çap "Salam"', 1],
  ["X104", "Əgər doğru:\n    yaz 1", 1],
  ["X105", 'yazın "Salam"', 1],
  ["X105", "əgərsə doğru:\n    yaz 1", 1],
  ["X106", 'yaz "Salam', 1],
  ["X107", "dəyişən q = 2,50", 1],
  ["X108", "dəyişən c = 5\nəgər c = 5:\n    yaz c", 2],
  ["X109", "yaz «Salam»", 1],
  ["X110", "əgər doğru:\n\tyaz 1", 2],
  ["X111", "yaz 1;", 1],
  ["X111", "yaz 1 && 2", 1],
  ["X112", "yaz (1 + 2", 1],
  ["X113", "dəyişən x = 1\nx + 1", 2],
  ["X114", "hər meyvə içində s:\n    yaz 1", 1],
  ["X114", "dəyişən ki = 1", 1],
  ["X115", "1 = 2", 1],
  ["X116", "əgər doğru:\n    funksiya f():\n        qaytar 1", 2],
  ["X201", "dəyişən yaş = 12\nyaz yas", 2],
  ["X202", "cəm = 0", 1],
  ["X203", "dəyişən a = 1\ndəyişən a = 2", 2],
  ["X204", "dəyişən uzunluq = 5", 1],
  ["X204", "dəyişən yaz = 5", 1],
  ["X205", "funksiya topla(a, b):\n    qaytar a + b\nyaz topla(5)", 3],
  ["X205", "yaz uzunluq()", 1],
  ["X206", "qaytar 5", 1],
  ["X207", "dayan", 1],
  ["X208", "hər biri üçün i içində aralıq(1, 3):\n    i = 5", 2],
  ["X209", "funksiya topla(a, b):\n    qaytar a + b\nyaz topl(1, 2)", 3],
  ["X301", 'dəyişən a = "5"\nyaz a + 3', 2],
  ["X302", 'yaz "a" * 2', 1],
  ["X302", "dəyişən x = 5\nyaz 1 < x < 10", 2],
  ["X303", 'dəyişən xal = 0\nxal = "çox"', 2],
  ["X304", 'dəyişən ad = "A"\nəgər ad:\n    yaz ad', 2],
  ["X305", 'dəyişən c = soruş "?"\nəgər c == 5:\n    yaz c', 2],
  ["X306", "yaz deyil 5", 1],
  ["X307", 'dəyişən s = [1]\nyaz s["a"]', 2],
  ["X307", 'təkrarla "üç" dəfə:\n    yaz 1', 1],
  ["X308", "hər biri üçün i içində 5:\n    yaz i", 1],
  ["X309", 'dəyişən s = [1, "a"]', 1],
  ["X309", 'dəyişən s = [1]\nəlavə_et(s, "a")', 2],
];

for (const [code, source, line] of COMPILE_ERRORS) {
  test(`${code}: ${source.split("\n").pop()}`, () => {
    const r = compile(source);
    assert.equal(r.ok, false, "xəta gözlənilirdi");
    if (r.ok) return;
    assert.equal(r.error.code, code, r.error.message);
    assert.equal(r.error.span?.line, line);
  });
}

const RUNTIME_ERRORS: [string, string, string[], number][] = [
  ["X401", 'yaz ədəd(soruş "?")', ["abc"], 1],
  ["X402", "dəyişən s = [1]\nyaz s[1]", [], 2],
  ["X403", 'dəyişən d = {"a": 1}\nyaz d["b"]', [], 2],
  ["X404", "dəyişən a = 0\nyaz 5 / a", [], 2],
  ["X407", 'dəyişən n = ədəd(soruş "?")\ntəkrarla n dəfə:\n    yaz 1', ["-2"], 2],
  ["X408", "funksiya f(n):\n    qaytar f(n + 1)\nyaz f(1)", [], 2],
  // The parameter gets both a number and a boolean, so the check moves to run time.
  ["X304", "funksiya f(x):\n    əgər x:\n        yaz 1\nf(doğru)\nf(1)", [], 2],
];

for (const [code, source, answers, line] of RUNTIME_ERRORS) {
  test(`${code} (icra zamanı): ${source.split("\n").pop()}`, async () => {
    const r = await run(source, answers);
    assert.equal(r.ok, false);
    assert.match(r.error ?? "", new RegExp(`^Xəta ${code} — test\\.lik, sətir ${line}, proqram işləyərkən`));
  });
}

test("xəta mesajı sənəddəki formatdadır (X301)", () => {
  const source = 'dəyişən yaş = soruş "Neçə yaşın var?"\nyaz yaş + 1\n';
  const r = compile(source, { fileName: "yaş.lik" });
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(formatError(r.error, source, "yaş.lik"), [
    "Xəta X301 — yaş.lik, sətir 2",
    "",
    "  2 | yaz yaş + 1",
    "    |     ^^^^^^^",
    "  «yaş» mətndir, 1 isə ədəddir. Mətnlə ədədi toplamaq olmaz.",
    "",
    "  Məsləhət: «soruş» həmişə mətn qaytarır. Cavabı ədədə çevir:",
    '      dəyişən yaş = ədəd(soruş "Neçə yaşın var?")',
  ].join("\n"));
});

test("xəta mesajı sənəddəki formatdadır (X101)", () => {
  const source = 'əgər yaş >= 18\n    yaz "Böyüksən"\n';
  const r = compile(source, { fileName: "yaş.lik" });
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(formatError(r.error, source, "yaş.lik"), [
    "Xəta X101 — yaş.lik, sətir 1",
    "",
    "  1 | əgər yaş >= 18",
    "    |               ^",
    "  Sətrin sonunda iki nöqtə (:) yoxdur.",
    "",
    "  Məsləhət: «əgər» sətri iki nöqtə ilə bitir:",
    "      əgər yaş >= 18:",
  ].join("\n"));
});

// Golden tests: every numuneler/*.lik must compile to exactly the .js next to it,
// and the programs must print the expected output.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { compile } from "../src/index.ts";
import { run } from "./helpers.ts";

const dir = new URL("../numuneler/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, dir), "utf8");
const examples = readdirSync(dir).filter((f) => f.endsWith(".lik")).sort();

test("13 nümunə var", () => {
  assert.equal(examples.length, 13);
});

for (const file of examples) {
  test(`${file} gözlənilən JavaScript-ə çevrilir`, () => {
    const result = compile(read(file), { fileName: file });
    assert.ok(result.ok, result.ok ? "" : `${result.error.code}: ${result.error.message}`);
    assert.equal(result.js, read(file.replace(/\.lik$/, ".js")));
  });
}

const RUNS: [string, string[], string][] = [
  ["01-salam-dunya.lik", [], "Salam, dünya!"],
  ["02-ad-sorusmaq.lik", ["Aysel", "12"],
    "Adın nədir? Aysel\nSalam, Aysel! Lik-ə xoş gəldin.\nNeçə yaşın var? 12\nGələn il 13 yaşın olacaq."],
  ["03-ulduz-ucbucagi.lik", ["3"], "Üçbucağın hündürlüyü neçə olsun? 3\n*\n**\n***"],
  ["04-cut-tek.lik", ["7"], "Bir tam ədəd yaz: 7\n7 tək ədəddir."],
  ["04-cut-tek.lik", ["2,5"], "Bir tam ədəd yaz: 2,5\n2.5 tam ədəd deyil, ona görə nə cüt, nə də tək sayılır."],
  ["05-kalkulyator.lik", ["7", "2", "/"], "Birinci ədəd: 7\nİkinci ədəd: 2\nƏməl seç (+, -, *, /): /\nNəticə: 3.5"],
  ["05-kalkulyator.lik", ["7", "0", "/"], "Birinci ədəd: 7\nİkinci ədəd: 0\nƏməl seç (+, -, *, /): /\nSıfıra bölmək olmaz!"],
  ["07-siyahi.lik", [],
    'Siyahıda 4 meyvə var.\nBirinci meyvə: nar\nHeyva əlavə olundu: ["nar", "üzüm", "alma", "çiyələk", "heyva"]\n' +
    'İkinci meyvəni dəyişdik: ["nar", "gilas", "alma", "çiyələk", "heyva"]\nSilindi: nar\nƏlifba sırası ilə:\n' +
    "- alma\n- çiyələk\n- gilas\n- heyva"],
  ["08-saitleri-say.lik", ["İLKİN"], "Bir söz yaz: İLKİN\n«ilkin» sözündə 2 sait var."],
  ["11-sade-ededler.lik", [],
    "Sadə ədədlər: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]\nCəmi 15 ədəd tapıldı."],
  ["13-sagird-jurnali.lik", [],
    "Şagird sayı: 6\nOrta bal: 4.33\nBirinci ən yüksək bal: Aysel (5)\n«5» alanlar (əlifba sırası ilə):\n- Aysel\n- Kamran\n- Leyla"],
];

for (const [file, answers, expected] of RUNS) {
  test(`${file} işləyir (${answers.join(", ") || "girişsiz"})`, async () => {
    const r = await run(read(file), answers, file);
    assert.equal(r.error, undefined);
    assert.equal(r.output, expected);
  });
}

test("06-vurma-cedveli.lik cədvəli düz hesablayır", async () => {
  const r = await run(read("06-vurma-cedveli.lik"), ["7"]);
  assert.ok(r.output.includes("7 × 10 = 70"));
  assert.ok(r.output.includes("5\t10\t15\t20\t25\t"));
});

test("09-faktorial.lik 10! = 3628800", async () => {
  const r = await run(read("09-faktorial.lik"));
  assert.ok(r.output.includes("10! = 3628800"));
  assert.ok(r.output.endsWith("Dövrlə hesablanan 10! = 3628800"));
});

test("10-eded-tapma-oyunu.lik: ədəd tapılanda bitir", async () => {
  const guesses = Array.from({ length: 100 }, (_, i) => String(i + 1));
  const r = await run(read("10-eded-tapma-oyunu.lik"), guesses);
  assert.match(r.output, /Afərin! \d+ cəhddə tapdın\.$/);
});

test("12-alis-veris-sebeti.lik endirimi hesablayır", async () => {
  const r = await run(read("12-alis-veris-sebeti.lik"), ["pendir", "pendir", "pendir", "süd", "kartof", "bitdi"]);
  assert.ok(r.output.includes("Bizdə «kartof» yoxdur."));
  assert.ok(r.output.endsWith("10% endirim!\nÖdəniləcək: 19.17 AZN"));
});

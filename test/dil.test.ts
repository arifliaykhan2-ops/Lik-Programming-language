// Language semantics: small programs and what they print.

import assert from "node:assert/strict";
import { test } from "node:test";
import { run } from "./helpers.ts";

const CASES: [string, string, string][] = [
  ["əməllərin ardıcıllığı", "yaz 2 + 3 * 4\nyaz (2 + 3) * 4\nyaz 7 % 2", "14\n20\n1"],
  ["deyil müqayisədən sonra", "yaz deyil 5 > 3", "yanlış"],
  ["və / və ya", "yaz doğru və yanlış, doğru və ya yanlış", "yanlış doğru"],
  ["kəsr ədədlər səliqəli görünür", "yaz 0.1 + 0.2\nyaz 7 / 2", "0.3\n3.5"],
  ["mətn içində ifadə", 'dəyişən ad = "Murad"\ndəyişən yaş = 12\nyaz "Salam, {ad}! {yaş + 1}"', "Salam, Murad! 13"],
  ["xüsusi simvollar", 'yaz "a\\tb \\"c\\" \\{x\\}"', 'a\tb "c" {x}'],
  ["siyahı və lüğət görünüşü", 'yaz [1, 2], {"a": "b"}, [doğru, boş]', '[1, 2] {"a": "b"} [doğru, boş]'],
  ["siyahı 0-dan sayılır", 'dəyişən s = ["a", "b", "c"]\nyaz s[0], s[2]\ns[1] = "x"\nyaz s', 'a c\n["a", "x", "c"]'],
  ["mətnin hərfi", 'dəyişən m = "salam"\nyaz m[0], uzunluq(m)', "s 5"],
  ["Azərbaycan əlifbası ilə sıralama", 'yaz sırala(["ü", "u", "ç", "c", "ı", "i"])', '["c", "ç", "ı", "i", "u", "ü"]'],
  ["böyük və kiçik hərf", 'yaz böyük_hərf("ilk"), kiçik_hərf("IŞIQ")', "İLK ışıq"],
  ["içində", 'yaz "a" içində "alma", 3 içində [1, 2], "x" içində {"x": 1}', "doğru yanlış doğru"],
  ["siyahıların bərabərliyi", "yaz [1, 2] == [1, 2], [1] != [2]", "doğru doğru"],
  ["yuvarla", "yaz yuvarla(2.567, 1), yuvarla(2.5)", "2.6 3"],
  ["ədəd vergüllü yazılışı qəbul edir", 'yaz ədəd("2,5") + 1', "3.5"],
  ["dayan və növbəti", "hər biri üçün i içində aralıq(1, 10):\n    əgər i % 2 == 0:\n        növbəti\n    əgər i > 7:\n        dayan\n    yaz i", "1\n3\n5\n7"],
  ["nə qədər ki", "dəyişən say = 10\nnə qədər ki say > 0:\n    yaz say\n    say = say - 4", "10\n6\n2"],
  ["lüğət üzərində dövr", 'dəyişən d = {"Bakı": 1, "Gəncə": 2}\nhər biri üçün ş içində d:\n    yaz ş, d[ş]', "Bakı 1\nGəncə 2"],
  ["boş siyahı ilk əlavədən tip alır", "dəyişən s = []\nəlavə_et(s, 5)\nyaz s[0] + 1", "6"],
  ["funksiya əvvəl çağırılıb sonra yaradıla bilər", "yaz kvadrat(7)\nfunksiya kvadrat(x):\n    qaytar x * x", "49"],
  ["müxtəlif tiplə çağırılan funksiya", "funksiya göstər(x):\n    yaz x\ngöstər(1)\ngöstər(\"a\")", "1\na"],
  ["qaytar-sız funksiya boş qaytarır", "funksiya f():\n    yaz \"f\"\nyaz f()", "f\nboş"],
  ["JS ehtiyat sözü ad kimi", "dəyişən new = 1\ndəyişən class = 2\nyaz new + class", "3"],
  ["funksiya qlobal dəyişəni görür", "dəyişən sayğac = 0\nfunksiya artır():\n    sayğac = sayğac + 1\nartır()\nartır()\nyaz sayğac", "2"],
  ["blokdakı dəyişən kölgə salır", "dəyişən x = 1\nəgər doğru:\n    dəyişən x = 2\n    yaz x\nyaz x", "2\n1"],
  ["yaz boş sətir", 'yaz "a"\nyaz\nyaz "b"', "a\n\nb"],
];

for (const [name, source, expected] of CASES) {
  test(name, async () => {
    const r = await run(source);
    assert.equal(r.error, undefined);
    assert.equal(r.output, expected);
  });
}

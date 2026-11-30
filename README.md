# Lik

**Azərbaycan dilində proqramlaşdırma dili.** Ana dilində kod yaz, kompüter onu başa düşsün,
səhv etsən səhvini də ana dilində izah etsin.

```lik
dəyişən ad = soruş "Adın nədir?"
yaz "Salam, {ad}!"

hər biri üçün i içində aralıq(1, 5):
    əgər i % 2 == 0:
        yaz i, "cütdür"
    yoxsa:
        yaz i, "təkdir"
```

## Niyə Lik?

Proqramlaşdırma öyrənən uşaq eyni anda iki çətinliklə qarşılaşır: **alqoritm düşünməyi**
öyrənir və **yad dildə** yazmağı. Lik ikinci çətinliyi aradan qaldırır.

- **Açar sözlər Azərbaycancadır** və sabit formada yazılır: `əgər`, `yoxsa`, `təkrarla 5 dəfə`,
  `hər biri üçün`, `nə qədər ki`, `funksiya`, `qaytar`, `yaz`, `soruş`.
- **Bloklar girinti ilə** ayrılır, Python kimi: mötərizə və nöqtəli vergül yoxdur.
- **Xəta mesajları aydındır.** «SyntaxError: Unexpected token» yox:

  ```
  Xəta X301 — yaş.lik, sətir 2

    2 | yaz yaş + 1
      |     ^^^^^^^
    «yaş» mətndir, 1 isə ədəddir. Mətnlə ədədi toplamaq olmaz.

    Məsləhət: «soruş» həmişə mətn qaytarır. Cavabı ədədə çevir:
        dəyişən yaş = ədəd(soruş "Neçə yaşın var?")
  ```

- **Hər Lik proqramı oxunaqlı JavaScript-ə çevrilir.** Brauzerdə işləyir, quraşdırma tələb etmir.
  İstəyən şagird öz kodunun JavaScript qarşılığına baxıb növbəti addımı ata bilər.

İlk auditoriya: **proqramlaşdırmanı öyrənən məktəblilər və tələbələr**, onların müəllimləri.

## Sına

[Node.js](https://nodejs.org) 22.18 və ya daha yeni versiya lazımdır.

```bash
git clone https://github.com/arifliaykhan2-ops/Lik-Programming-language.git
cd Lik-Programming-language
npm install
npm run lik -- işlət numuneler/10-eded-tapma-oyunu.lik
```

Onlayn redaktoru kompüterində açmaq üçün:

```bash
npm run redaktor
```

Brauzerdə `http://localhost:5173` açılır: solda kod, sağda proqramın ekranı və JavaScript qarşılığı.
Klaviaturada Azərbaycan hərfləri yoxdursa: hərfdən sonra `` ` `` bas (`e` + `` ` `` → `ə`, `s` + `` ` `` → `ş`)
və ya redaktorun altındakı düymələrdən istifadə et. `eger` yazanda redaktor `əgər` təklif edir.

Terminal əmrləri:

| Əmr | Nə edir |
|---|---|
| `lik işlət fayl.lik` | proqramı işə salır |
| `lik çevir fayl.lik` | yanında `fayl.js` yazır |
| `lik yoxla fayl.lik` | yalnız xətaları yoxlayır |

## Vəziyyət

| Mərhələ | Vəziyyət |
|---|---|
| 1. Dilin dizaynı | hazırdır |
| 2. Kompilyator (TypeScript) | **hazırdır**: lexer, parser, yoxlayıcı, JavaScript generatoru, icra kitabxanası, `lik` əmri, 116 test |
| 3. Onlayn redaktor | **hazırdır**: rəngləmə, yazdıqca xəta, `soruş` üçün cavab qutusu, sonsuz dövr qoruyucusu, JavaScript paneli, nümunələr, link ilə paylaşma |

| Sənəd | Nə var |
|---|---|
| [docs/dil-qaydalari.md](docs/dil-qaydalari.md) | dilin bütün qaydaları, xəta mesajları, açıq suallar |
| [numuneler/](numuneler/) | 13 nümunə proqram (`.lik`) və kompilyatorun onlardan yazdığı JavaScript (`.js`) |
| [docs/plan.md](docs/plan.md) | növbəti mərhələlər: onlayn redaktor, veb əmrləri, AI köməkçisi |
| [src/](src/) | kompilyatorun kodu |
| [redaktor/](redaktor/) | onlayn redaktor (CodeMirror 6, Vite) |

## Necə kömək etmək olar?

- Qaydaları oxu və [«Açıq suallar»](docs/dil-qaydalari.md#17-açıq-suallar) bölməsi barədə fikrini Issue kimi yaz.
- Müəllimsənsə: nümunələri dərsdə necə işlədərdin? Hansı xəta mesajı şagirdin işinə yarayardı?
- Yeni nümunə proqram təklif et: `.lik` faylı və onun JavaScript qarşılığı.

## Lisenziya

[MIT](LICENSE). Sərbəst istifadə et, dəyiş, paylaş.

---

## In English

**Lik** is a small programming language with **Azerbaijani keywords**, designed for
school and university students who are learning to code. Keywords are fixed words
(no suffixes), blocks are defined by indentation (Python-style), and every error
message explains *where*, *what* and *how to fix it* in plain Azerbaijani.
Lik programs compile to readable JavaScript and run in the browser.

Status: the language design and the **TypeScript compiler** are done (lexer, parser,
type checker, JavaScript generator, runtime, `lik` CLI) and the **online editor** are done.
Try the editor with `npm install && npm run redaktor`, or the CLI with
`npm run lik -- işlət numuneler/01-salam-dunya.lik`.
See [docs/dil-qaydalari.md](docs/dil-qaydalari.md) (language rules),
[numuneler/](numuneler/) (13 example programs with their compiled JavaScript) and
[docs/plan.md](docs/plan.md) (roadmap: web commands, AI assistant).
Licensed under MIT.

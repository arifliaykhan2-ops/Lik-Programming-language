# Lik: növbəti mərhələlər

| Mərhələ | Nə | Vəziyyət |
|---|---|---|
| 1 | Dilin dizaynı, qaydalar, nümunələr | **hazırdır** (bu repo) |
| 2 | TypeScript kompilyatoru | **hazırdır** (`src/`, `test/`) |
| 3 | Onlayn redaktor | **hazırdır** (`redaktor/`) |
| 4 | Veb əmrləri | |
| 5 | AI köməkçisi | |

---

## 2. Kompilyator (TypeScript) — hazırdır

> **Görülən iş (2026-11-30).** Aşağıdakı hissələrin hamısı yazılıb. Fayl adları:
> `src/lexer.ts`, `src/parser.ts`, `src/checker.ts` (yoxlayıcı), `src/generator.ts`, `src/icra.ts`,
> `src/errors.ts` (xəta formatı), `src/run.ts`, `src/cli.ts`. Xəta mesajları kataloq faylında deyil,
> xətanın tutulduğu yerdədir; kodların siyahısı qaydalar sənədinin 15-ci bölməsindədir.
> Hələ edilməyənlər: source map faylı (icra xətalarının sətri yığın izindən tapılır),
> sonsuz dövr qoruyucusu X405 sonradan redaktorla birlikdə əlavə olundu.
>
> Yoxlama: `npm run verify` (tip yoxlaması + 116 test). Testlər: hər nümunə yanındakı `.js` ilə
> hərfbəhərf eyni çıxmalıdır, hər xəta kodunun öz testi var.

Məqsəd: `.lik` faylını oxuyub [qaydalardakı](dil-qaydalari.md#16-javascript-ə-çevrilmə-kompilyator-üçün-qeydlər)
kimi oxunaqlı JavaScript yazan kompilyator. Kompilyator həm Node-da (terminal), həm brauzerdə (redaktor) işləməlidir,
ona görə xarici asılılığı minimum olmalıdır.

Hissələr:

1. **Lexer** (`src/lexer.ts`) — mətni tokenlərə bölür.
   - Girintini `GİRİNTİ` / `ÇIXINTI` tokenlərinə çevirir (Python üsulu, girinti yığını ilə);
     mötərizənin içində yeni sətir və girinti nəzərə alınmır.
   - Çox sözlü açar sözləri (`yoxsa əgər`, `hər biri üçün`, `nə qədər ki`, `və ya`) tək token kimi tanıyır.
   - Mətn içindəki `{ifadə}` hissələrini ayrıca tokenləşdirir.
   - Hər tokenin sətir və sütun yeri saxlanılır (xəta mesajları üçün).
   - Unicode normallaşdırma (NFC): `ə` müxtəlif yollarla yazıla bilər.
2. **Parser** (`src/parser.ts`) — tokenlərdən sintaksis ağacı (AST) qurur.
   - Əmrlər üçün rekursiv enmə, ifadələr üçün Pratt üsulu (operator ardıcıllığı qaydalarda).
   - İlk xətada dayanır və X1xx xətası qaytarır.
3. **Yoxlayıcı** (`src/yoxlayici.ts`) — proqramı işə salmadan yoxlayır.
   - Adlar: yaradılmamış dəyişən (X201), `dəyişən` sözü unudulub (X202), oxşar ad təklifi (Levenshtein məsafəsi).
   - Funksiyalar: arqument sayı (X205), `qaytar` funksiyadan kənarda (X206), `dayan`/`növbəti` dövrdən kənarda.
   - Tiplər: ilk dəyərdən tip çıxarışı, funksiya parametrlərinin tipini çağırışlardan çıxarmaq,
     X301/X303/X304 xətaları. Tip bilinməyəndə generatora «köməkçi işlət» işarəsi verir.
4. **JavaScript generatoru** (`src/generator.ts`) — AST-dən JS yazır.
   - Şərhləri saxlayır, 2 boşluqlu girinti ilə səliqəli kod yazır.
   - Source map yaradır: icra xətası JS-də baş versə də, mesaj `.lik` faylının sətrini göstərir.
5. **İcra kitabxanası** (`lik/icra`) — `yaz`, `soruş`, hazır funksiyalar, `lik.al`/`lik.qoy`/`lik.böl` kimi
   yoxlayan köməkçilər və X4xx xətaları. Azərbaycan dili üçün: `localeCompare(…, "az")`, `toLocaleUpperCase("az")`.
6. **Xəta kataloqu** (`src/xetalar.ts`) — bütün mesajlar bir yerdə, kodla (X101 …). Mesajlar koddan ayrıdır ki,
   müəllimlər və redaktorlar onları asanlıqla düzəldə bilsin.
7. **Terminal əmri** (`lik`):
   - `lik işlət salam.lik` — çevirir və işə salır;
   - `lik çevir salam.lik` — `salam.js` yazır;
   - `lik yoxla salam.lik` — yalnız xətaları göstərir.

Testlər:

- `numuneler/` qovluğu **qızıl testdir**: hər `.lik` faylı çevriləndə yanındakı `.js` faylı ilə eyni nəticə alınmalıdır.
- Hər xəta kodu üçün ən azı bir test: səhv proqram → gözlənilən mesaj (sətir, sütun, mətn).
- İcra testləri: nümunələri hazır cavablarla (`soruş`) işə salıb ekran çıxışını müqayisə etmək.

Həll olunan açıq suallar: siyahılar 0-dan sayılır; `soruş` sinxron qalır
(bax: [Açıq suallar](dil-qaydalari.md#17-açıq-suallar), 1 və 2).

## 3. Onlayn redaktor — hazırdır

> **Görülən iş (2026-11-30).** Kod `redaktor/` qovluğundadır, Vite ilə yığılır, server tələb etmir.
> Yerli işə salmaq: `npm run redaktor`. Yığmaq: `npm run redaktor:build` (`redaktor/dist/`).
> GitHub Pages-ə `.github/workflows/redaktor.yml` yerləşdirir (repo ayarlarında Pages → Source: GitHub Actions).
>
> Plandan fərqlər:
> - Rəngləmə Lezer qrammatikası ilə yox, CodeMirror `StreamLanguage` ilə yazılıb (`redaktor/src/lik-dil.ts`):
>   girintili dil üçün sadədir, xətaları onsuz da kompilyator özü tapır.
> - Proqram `iframe`-də yox, **Web Worker**-də işləyir (`redaktor/src/isci.ts`): DOM-a çıxışı yoxdur,
>   «Dayandır» düyməsi onu dərhal öldürür. Veb əmrləri (4-cü mərhələ) üçün sandbox `iframe` sonra lazım olacaq.
> - `soruş` sinxron qalıb: işçi `SharedArrayBuffer` + `Atomics.wait` ilə cavabı gözləyir. Bunun üçün səhifə
>   «cross-origin isolated» olmalıdır; GitHub Pages bu başlıqları göndərmədiyi üçün `redaktor/public/coi-sw.js`
>   (kiçik service worker) onları əlavə edir, ilk açılışda səhifə bir dəfə yenilənir.
> - Sonsuz dövr qoruyucusu X405 yalnız `nə qədər ki` dövrlərinə qoyulur; məsləhət şərtdəki dəyişənlərin
>   dövrdə dəyişib-dəyişmədiyinə baxır (`src/generator.ts`).
>
> Hələ edilməyənlər: proqramı fayl kimi yükləmək/saxlamaq, bir neçə fayl (tab), müəllim üçün tapşırıq rejimi.

Quraşdırma tələb etməyən, məktəb kompüterində və telefonda açılan redaktor.

- **CodeMirror 6**: Lik üçün sintaksis rəngləmə (Lezer qrammatikası), avtomatik girinti, Tab → 4 boşluq.
- Yazdıqca yoxlama: xətanın altı qırmızı xəttlə çəkilir, mesaj yanında görünür.
- «İşə sal» düyməsi: kod brauzerdə çevrilir və təhlükəsiz `iframe`-də (sandbox) işləyir; sonsuz dövr qoruyucusu (X405).
- `soruş` üçün redaktorun içində gözəl cavab qutusu (`prompt()` əvəzinə).
- «JavaScript-ə bax» paneli: Lik kodu ilə yaranan JS yan-yana.
- Klaviaturada Azərbaycan hərfləri yoxdursa: `e` + `` ` `` → `ə` kimi qısa yollar və ya ekran düymələri; `eger` → `əgər` avtomatik təklifi.
- Nümunələr menyusu (`numuneler/`), proqramı link ilə paylaşmaq.
- Yerləşdirmə: statik sayt (GitHub Pages və ya oxşar), server tələb etmir.

## 4. Veb əmrləri

Şagird konsoldan çıxıb öz veb səhifəsini qurur. Əmrlər brauzer DOM-una (sonradan React-ə) çevrilir.

```lik
səhifə "Mənim saytım"

başlıq "Salam, dünya!"
mətn_yaz "Bu mənim ilk saytımdır."

dəyişən say = 0
dəyişən göstərici = yazı "Basılıb: 0"

düymə "Bas məni" basılanda:
    say = say + 1
    göstərici.mətn = "Basılıb: {say}"
```

Planlaşdırılan əmrlər: `səhifə`, `başlıq`, `mətn_yaz`, `şəkil`, `düymə ... basılanda`, `giriş_qutusu`, `siyahı_göstər`, rəng və ölçü üçün sadə xüsusiyyətlər.
Bu mərhələdə nöqtə ilə xüsusiyyətə müraciət (`göstərici.mətn`) və hadisə blokları (`basılanda`) dilə əlavə olunur.

## 5. AI köməkçisi

Redaktorun içində, Azərbaycan dilində danışan köməkçi.

- **Xətanı izah edir**: kompilyatorun mesajından sonra «Niyə?» düyməsi şagirdin öz kodu üzərində daha ətraflı izah verir.
- **Hazır cavab vermir, ipucu verir**: müəllim rejimində köməkçi kodu şagirdin yerinə yazmır, düşünməyə yönəldir.
- «Bu kod nə edir?» — seçilmiş hissəni sadə dillə izah edir.
- Tapşırıq generatoru: müəllim üçün səviyyəyə uyğun məşq tapşırıqları və yoxlama testləri.
- Uşaq auditoriyası üçün təhlükəsizlik: məzmun filtri, şəxsi məlumat toplanmaması, müəllimin nəzarəti.

## Ümumi işlər

- `.lik` uzantısının başqa proqramlarla toqquşmadığını yoxlamaq; npm paket adı (`lik` tutulubsa: `lik-dili` və s.).
- `CONTRIBUTING.md`, Issue şablonları, davranış kodeksi.
- Müəllimlərlə pilot dərs: 2–3 məktəbdə nümunələri sınamaq, xəta mesajlarını şagirdlərin real səhvlərinə görə düzəltmək.

# Lik dilinin qaydaları

> Versiya: **0.1 (layihə)**. Bu sənəd dilin dizaynıdır, kompilyator hələ yazılmayıb.
> Burada yazılan hər şey müzakirəyə açıqdır; mübahisəli məqamlar sonda,
> [«Açıq suallar»](#17-açıq-suallar) bölməsindədir.

Lik proqramlaşdırmanı ana dildə öyrənmək üçün sadə dildir. Lik-də yazılan kod
oxunaqlı JavaScript-ə çevrilir və brauzerdə işləyir.

## Əsas prinsiplər

1. **Açar sözlər sabitdir.** `əgər` həmişə `əgər` yazılır: `əgərsə`, `əgər ki` olmaz.
   Şəkilçi ilə oynamaq yoxdur. Bu, həm öyrənməni, həm də kompilyatoru sadələşdirir.
2. **Bir sətir, bir əmr.** Nöqtəli vergül (`;`) yoxdur.
3. **Bloklar girinti ilə açılır.** Blok iki nöqtə (`:`) ilə başlayır, içi sağa çəkilir.
4. **Xəta gizlənmir, izah olunur.** Kompüter səhv gördükdə səhvin harada olduğunu,
   nə baş verdiyini və necə düzəltmək olduğunu Azərbaycanca, uşağın anlayacağı dildə deyir.
5. **Proqram işə düşməzdən əvvəl yoxlanır.** Səhvlərin çoxu proqram işləməmiş tutulur.
6. **Hər Lik proqramı oxunaqlı JavaScript-ə çevrilir.** Şagird istəsə, öz kodunun
   JavaScript qarşılığına baxıb «böyüklərin dilini» öyrənə bilər.

---

## 1. Fayl

- Fayl uzantısı **`.lik`**-dir: `salam.lik`.
- Kodlaşdırma həmişə **UTF-8**-dir, Azərbaycan hərfləri (ə, ö, ü, ğ, ı, ş, ç) sərbəst yazılır.
- Proqram yuxarıdan aşağı, sətir-sətir icra olunur.

```lik
# salam.lik
yaz "Salam, dünya!"
```

## 2. Şərhlər

`#` işarəsindən sətrin sonuna qədər olan hər şey şərhdir; kompüter onu oxumur.
Şərhlər JavaScript-ə `//` şərhi kimi köçürülür.

```lik
# Bu proqram salam deyir
yaz "Salam!"   # bu da şərhdir
```

## 3. Adlar

Dəyişənlərin və funksiyaların adları:

- **hərflə** başlayır: Azərbaycan əlifbasının bütün hərfləri və latın hərfləri olar;
- sonra hərf, rəqəm və alt xətt (`_`) gələ bilər: `ad`, `yaş`, `ən_yüksək_bal`, `şagird2`;
- boşluq ola bilməz, iki sözü `_` ilə birləşdir: `gələn_il`;
- böyük və kiçik hərf fərqlidir: `Ad` və `ad` ayrı adlardır;
- açar sözlər və hazır funksiyaların adları ad kimi işlədilə bilməz.

```lik
dəyişən şagirdin_adı = "Aysel"
dəyişən sinif2 = 6
```

## 4. Açar sözlər

Açar sözlər həmişə **kiçik hərflə** və **şəkilçisiz** yazılır. İki və üç sözlü açar
sözlər (`yoxsa əgər`, `hər biri üçün`, `nə qədər ki`, `və ya`) tək bir söz kimi oxunur:
sözlərin arasında bir boşluq olur.

| Açar söz | Mənası | JavaScript-də |
|---|---|---|
| `dəyişən` | yeni dəyişən yaradır | `let` |
| `əgər` | şərt | `if` |
| `yoxsa əgər` | əks halda, başqa şərt | `else if` |
| `yoxsa` | əks halda | `else` |
| `təkrarla N dəfə` | bloku N dəfə təkrarlayır | `for (…; i < N; …)` |
| `hər biri üçün … içində` | siyahının hər elementi üçün | `for (const … of …)` |
| `nə qədər ki` | şərt doğru olduqca təkrarlayır | `while` |
| `dayan` | dövrü dayandırır | `break` |
| `növbəti` | dövrün növbəti addımına keçir | `continue` |
| `funksiya` | funksiya yaradır | `function` |
| `qaytar` | funksiyadan nəticə qaytarır | `return` |
| `yaz` | ekrana yazır | `lik.yaz(…)` |
| `soruş` | istifadəçidən mətn soruşur | `lik.soruş(…)` |
| `doğru`, `yanlış` | məntiqi dəyərlər | `true`, `false` |
| `boş` | «heç nə» dəyəri | `null` |
| `və`, `və ya`, `deyil` | məntiqi əməllər | `&&`, `\|\|`, `!` |
| `içində` | «… içində varmı?» yoxlaması | `lik.içində(…)` |

Açar sözlərin hissələri olan `dəfə`, `hər`, `biri`, `üçün`, `nə`, `qədər`, `ki`, `ya`
sözləri də ad kimi işlədilə bilməz.

## 5. Dəyişənlər

Yeni dəyişən `dəyişən` sözü ilə yaradılır. Sonra onun dəyəri `dəyişən` sözü olmadan dəyişdirilir.

```lik
dəyişən xal = 0
xal = xal + 10
yaz xal        # 10
```

Qaydalar:

- Dəyişəni yaratmadan ona dəyər vermək olmaz (bax: xəta [X202](#x202)).
- Eyni blokda eyni adlı iki dəyişən yaratmaq olmaz.
- **Dəyişənin tipi ilk dəyərindən götürülür və sonra dəyişmir.** `yaş` ədəd kimi yaranıbsa,
  ona sonradan mətn yazmaq olmaz (bax: xəta [X303](#x303)). Bu, səhvləri proqram işləməzdən əvvəl tutmağa imkan verir.
- Blokun içində yaradılan dəyişən yalnız o blokda görünür.

```lik
əgər doğru:
    dəyişən mesaj = "salam"
yaz mesaj      # Xəta: «mesaj» bu yerdə görünmür
```

## 6. Tiplər

| Tip | Nümunə | Qeyd |
|---|---|---|
| **ədəd** | `12`, `-3`, `2.5` | tam və kəsr ədədlər bir tipdir |
| **mətn** | `"Salam"` | həmişə qoşa dırnaqda |
| **məntiqi** | `doğru`, `yanlış` | şərtlərin nəticəsi |
| **siyahı** | `[1, 2, 3]` | sıralı elementlər, **0-dan** sayılır |
| **lüğət** | `{"ad": "Aysel"}` | açar → dəyər cütləri |
| **boş** | `boş` | dəyər olmadığını bildirir |

### 6.1. Ədəd

Kəsr hissə **nöqtə** ilə yazılır: `2.5` (vergül olmaz, çünki vergül siyahıda ayırıcıdır).

```lik
dəyişən qiymət = 2.50
dəyişən say = 7
yaz qiymət * say    # 17.5
```

### 6.2. Mətn

Mətn qoşa dırnaq arasında yazılır. Mətnin içində fiqurlu mötərizədə yazılan ifadə
onun dəyəri ilə əvəz olunur:

```lik
dəyişən ad = "Murad"
dəyişən yaş = 12
yaz "Salam, {ad}! Gələn il {yaş + 1} yaşın olacaq."
```

Xüsusi simvollar:

| Yazılış | Mənası |
|---|---|
| `\"` | dırnaq işarəsi |
| `\{` və `\}` | fiqurlu mötərizənin özü |
| `\n` | yeni sətir |
| `\t` | tab (cədvəl boşluğu) |
| `\\` | tərs xətt |

### 6.3. Məntiqi dəyərlər

`doğru` və ya `yanlış`. Müqayisələrin nəticəsi məntiqi dəyərdir.
`əgər` və `nə qədər ki` sözlərindən sonra **yalnız məntiqi dəyər** gələ bilər:
`əgər 5:` və ya `əgər ad:` yazmaq olmaz (bax: xəta [X304](#x304)).

```lik
dəyişən böyükdür = 10 > 3
yaz böyükdür    # doğru
```

### 6.4. Siyahı

Elementlər kvadrat mötərizədə, vergüllə ayrılır. **Saymaq 0-dan başlayır**, JavaScript-də
və əksər proqramlaşdırma dillərində olduğu kimi: birinci element `[0]`, ikinci `[1]`-dir.
Elementin nömrəsi onun siyahının əvvəlindən nə qədər uzaqda olduğunu göstərir.
Bir siyahıda bütün elementlər eyni tipdə olur.

```lik
dəyişən rənglər = ["qırmızı", "yaşıl", "mavi"]
yaz rənglər[0]          # qırmızı
rənglər[1] = "sarı"
əlavə_et(rənglər, "ağ")
yaz rənglər             # ["qırmızı", "sarı", "mavi", "ağ"]
yaz uzunluq(rənglər)    # 4
```

### 6.5. Lüğət

Açar-dəyər cütləri fiqurlu mötərizədə yazılır. Açarlar mətndir. Dəyərə açarla müraciət olunur.

```lik
dəyişən paytaxtlar = {"Azərbaycan": "Bakı", "Türkiyə": "Ankara"}
yaz paytaxtlar["Azərbaycan"]       # Bakı
paytaxtlar["Gürcüstan"] = "Tbilisi"

hər biri üçün ölkə içində paytaxtlar:
    yaz ölkə, "→", paytaxtlar[ölkə]
```

Mötərizənin (`()`, `[]`, `{}`) içində sətri sərbəst bölmək olar:

```lik
dəyişən qiymətlər = {
    "çörək": 0.70,
    "süd": 1.80
}
```

### 6.6. Tipi çevirmək

| Funksiya | Nə edir | Nümunə |
|---|---|---|
| `ədəd(x)` | mətni ədədə çevirir | `ədəd("12")` → `12` |
| `mətn(x)` | istənilən dəyəri mətnə çevirir | `mətn(12)` → `"12"` |

```lik
dəyişən yaş = ədəd(soruş "Neçə yaşın var?")
yaz "On ildən sonra " + mətn(yaş + 10) + " yaşın olacaq."
```

`ədəd()` istifadəçinin vergüllə yazdığı kəsri də qəbul edir: `ədəd("2,5")` → `2.5`.
Kodun özündə isə kəsr həmişə nöqtə ilə yazılır.

`boş` istənilən tipli dəyişənə və siyahıya yazıla bilər. `boş` ilə yaradılan dəyişənin
tipi sabit olmur.

## 7. Operatorlar

| Operator | Mənası | Nümunə | Nəticə |
|---|---|---|---|
| `+` | toplama; mətnləri və siyahıları birləşdirmə | `2 + 3`, `"a" + "b"` | `5`, `"ab"` |
| `-` | çıxma | `7 - 2` | `5` |
| `*` | vurma | `4 * 3` | `12` |
| `/` | bölmə | `7 / 2` | `3.5` |
| `%` | bölmədən qalıq | `7 % 2` | `1` |
| `==` | bərabərdir | `3 == 3` | `doğru` |
| `!=` | bərabər deyil | `3 != 4` | `doğru` |
| `<` `>` `<=` `>=` | kiçik, böyük, kiçik-bərabər, böyük-bərabər | `2 < 5` | `doğru` |
| `içində` | içində varmı | `"a" içində "alma"` | `doğru` |
| `və` | hər ikisi doğrudur | `doğru və yanlış` | `yanlış` |
| `və ya` | ən azı biri doğrudur | `doğru və ya yanlış` | `doğru` |
| `deyil` | tərsinə çevirir | `deyil doğru` | `yanlış` |

`+` yalnız **eyni tipləri** birləşdirir: `2 + 3` və `"a" + "b"` olar, `"5" + 3` olmaz
(bax: xəta [X301](#x301)). Səbəbi: `soruş` həmişə mətn qaytarır və uşaqlar `"5" + 3`
yazıb `53` görəndə çaşırlar.

Əməllərin ardıcıllığı (yuxarıdakı əvvəl icra olunur):

1. `( )`, funksiya çağırışı, `[ ]`
2. mənfi işarəsi `-x`
3. `*`, `/`, `%`
4. `+`, `-`
5. `==`, `!=`, `<`, `>`, `<=`, `>=`, `içində`
6. `deyil`
7. `və`
8. `və ya`

```lik
yaz 2 + 3 * 4         # 14
yaz (2 + 3) * 4       # 20
yaz deyil 5 > 3       # yanlış  (əvvəl 5 > 3, sonra deyil)
```

## 8. Ekrana yazmaq və soruşmaq

`yaz` ondan sonra gələn dəyərləri ekrana yazır. Bir neçə dəyəri vergüllə ayırmaq olar,
ekranda onların arasına boşluq qoyulur.

```lik
yaz "Salam!"
yaz "Cəm:", 2 + 3          # Cəm: 5
yaz ""                     # boş sətir
```

Ekranda:

- `doğru` / `yanlış` Azərbaycanca yazılır (`true` yox);
- kəsr ədədlər ən çox 10 əhəmiyyətli rəqəmlə göstərilir: `0.1 + 0.2` → `0.3`;
- siyahılar və lüğətlər koddakı kimi göstərilir: `["alma", "nar"]`.

`soruş` istifadəçiyə sual verir və cavabı **həmişə mətn** kimi qaytarır.
Ədəd lazımdırsa, `ədəd(...)` ilə çevir.

```lik
dəyişən ad = soruş "Adın nədir?"
dəyişən yaş = ədəd(soruş "Neçə yaşın var?")
```

## 9. Bloklar və girinti

Blok iki nöqtə (`:`) ilə açılır. Növbəti sətirlər sağa çəkilir (girinti). Girinti
bitəndə blok da bitir.

```lik
əgər xal >= 50:
    yaz "Keçdin!"          # blokun içi
    yaz "Təbriklər!"       # blokun içi
yaz "Oyun bitdi."          # blokdan sonra
```

Qaydalar:

- Girinti **boşluqla** edilir, tövsiyə: **4 boşluq**. Tab işarəsi qəbul olunmur
  (redaktor Tab düyməsini özü 4 boşluğa çevirir).
- Bir blokun bütün sətirləri eyni qədər sağa çəkilməlidir.
- Blok boş ola bilməz: iki nöqtədən sonra ən azı bir əmr olmalıdır.
- Blok içində blok ola bilər; hər səviyyə bir az da sağa çəkilir.

## 10. Şərt: `əgər`, `yoxsa əgər`, `yoxsa`

```lik
dəyişən bal = 78

əgər bal >= 90:
    yaz "Əla"
yoxsa əgər bal >= 70:
    yaz "Yaxşı"
yoxsa əgər bal >= 50:
    yaz "Kafi"
yoxsa:
    yaz "Qeyri-kafi"
```

`yoxsa əgər` istənilən qədər, `yoxsa` isə ən çox bir dəfə və ən sonda yazılır.

## 11. Dövrlər

### 11.1. `təkrarla N dəfə`

Bloku dəqiq N dəfə təkrarlayır. N mənfi olmayan tam ədəd olmalıdır.

```lik
təkrarla 3 dəfə:
    yaz "Hip-hip, ura!"
```

### 11.2. `hər biri üçün ... içində`

Siyahının hər elementi, mətnin hər hərfi və ya lüğətin hər açarı üçün bloku bir dəfə icra edir.

```lik
dəyişən dostlar = ["Aysel", "Murad", "Leyla"]
hər biri üçün dost içində dostlar:
    yaz "Salam, {dost}!"
```

Ədədləri ardıcıl saymaq üçün `aralıq(başlanğıc, son)` işlənir. **Son daxildir**:
`aralıq(1, 5)` → `[1, 2, 3, 4, 5]`.

```lik
hər biri üçün i içində aralıq(1, 5):
    yaz i * i
```

### 11.3. `nə qədər ki`

Şərt doğru olduqca bloku təkrarlayır. Şərt əvvəlcə yoxlanır.

```lik
dəyişən say = 10
nə qədər ki say > 0:
    yaz say
    say = say - 3
```

### 11.4. `dayan` və `növbəti`

`dayan` dövrdən dərhal çıxır, `növbəti` isə dövrün qalan hissəsini buraxıb növbəti addıma keçir.
Hər ikisi yalnız dövrün içində yazıla bilər.

```lik
hər biri üçün i içində aralıq(1, 10):
    əgər i % 2 == 0:
        növbəti          # cüt ədədləri burax
    əgər i > 7:
        dayan            # 7-dən sonra dayan
    yaz i                # 1, 3, 5, 7
```

## 12. Funksiyalar

Funksiya `funksiya` sözü ilə yaradılır, nəticəni `qaytar` ilə qaytarır.
`qaytar` olmayan funksiya `boş` qaytarır.

```lik
funksiya kvadrat(x):
    qaytar x * x

funksiya salamla(ad, dil):
    əgər dil == "az":
        yaz "Salam, {ad}!"
    yoxsa:
        yaz "Hello, {ad}!"

yaz kvadrat(7)          # 49
salamla("Leyla", "az")
```

Qaydalar:

- Funksiyanı çağırarkən mötərizə həmişə yazılır: `kvadrat(7)`.
- Funksiyaya onun gözlədiyi qədər dəyər verilməlidir (bax: xəta [X205](#x205)).
- Funksiya proqramın istənilən yerində yarana bilər, ondan əvvəl də çağırıla bilər.
- Funksiya özünü çağıra bilər (rekursiya).
- Parametrlərin tipi funksiyanın necə çağırıldığından müəyyən olunur.

## 13. Hazır funksiyalar

| Funksiya | Nə edir | Nümunə |
|---|---|---|
| `ədəd(x)` | mətni ədədə çevirir | `ədəd("3.5")` → `3.5` |
| `mətn(x)` | dəyəri mətnə çevirir | `mətn(doğru)` → `"doğru"` |
| `uzunluq(x)` | mətnin, siyahının, lüğətin uzunluğu | `uzunluq("salam")` → `5` |
| `aralıq(a, b)` | `a`-dan `b`-yə qədər ədədlər (b daxil) | `aralıq(1, 3)` → `[1, 2, 3]` |
| `təsadüfi(a, b)` | `a` ilə `b` arasında təsadüfi tam ədəd (hər ikisi daxil) | `təsadüfi(1, 6)` |
| `yuvarla(x, n)` | `x`-i vergüldən sonra `n` rəqəmə qədər yuvarlaqlaşdırır (`n` verilməsə 0) | `yuvarla(2.567, 1)` → `2.6` |
| `əlavə_et(siyahı, x)` | siyahının sonuna `x` əlavə edir | `əlavə_et(s, 5)` |
| `sil(siyahı, n)` | siyahının `n` nömrəli elementini silir və onu qaytarır | `sil(s, 0)` |
| `sırala(siyahı)` | sıralanmış **yeni** siyahı qaytarır (Azərbaycan əlifbası ilə) | `sırala(["ü", "u", "ç"])` → `["ç", "u", "ü"]` |
| `açarlar(lüğət)` | lüğətin açarlarının siyahısı | `açarlar({"a": 1})` → `["a"]` |
| `kiçik_hərf(m)` | mətni kiçik hərflə yazır (`İ` → `i`, `I` → `ı`) | `kiçik_hərf("İLK")` → `"ilk"` |
| `böyük_hərf(m)` | mətni böyük hərflə yazır (`i` → `İ`, `ı` → `I`) | `böyük_hərf("ilk")` → `"İLK"` |

`sırala`, `kiçik_hərf` və `böyük_hərf` Azərbaycan dilinin qaydalarını bilir:
`ç` `c`-dən, `ü` `u`-dan sonra gəlir; `i` böyüyəndə `İ` olur, `I` deyil.

## 14. Siyahı və lüğətlə iş: əlavə qaydalar

- Siyahıda olmayan yerə müraciət xətadır: 3 elementli siyahının yerləri `[0]`, `[1]`, `[2]`-dir,
  `[3]` və ya `[-1]` yoxdur (bax: xəta [X402](#x402)). Sonuncu element: `s[uzunluq(s) - 1]`.
- Lüğətdə olmayan açarı oxumaq xətadır (bax: xəta [X403](#x403)). Yoxlamaq üçün: `əgər açar içində lüğət:`.
- Lüğətə yeni açar yazmaq olar: `lüğət["yeni"] = 1`.
- `hər biri üçün` dövrü gedərkən həmin siyahıya element əlavə etmək və ya silmək olmaz.

---

## 15. Xəta mesajları

Lik-in ən vacib xüsusiyyəti budur. Hər xəta mesajı üç suala cavab verir:

1. **Harada?** — faylın adı, sətrin nömrəsi və işarə (`^`) ilə dəqiq yer.
2. **Nə baş verdi?** — sadə, qısa cümlə, texniki terminsiz.
3. **Necə düzəldim?** — «Məsləhət» hissəsi, mümkünsə düzgün yazılışla.

Mesaj yazma qaydaları:

- İstifadəçiyə **«sən»** deyə müraciət olunur, mehriban və sakit tonda; «səhv etdin» yox, «… yoxdur», «… lazımdır».
- Sıra sayı şəkilçisi avtomatik qoşulmur (`3-cü sətir` yox, **`sətir 3`**), çünki şəkilçi ədədə görə dəyişir.
- Dəyişən və söz adları «» dırnaqlarında göstərilir.
- Bir anda **bir** xəta göstərilir: ilk xəta düzələndən sonra növbəti göstərilir. Yeni başlayana on xəta birdən göstərmək ruhdan salır.
- Hər xətanın kodu var (`X101`). Kodla sənədin bu bölməsinə keçid verilir.

Xəta növləri:

| Kod | Növ | Nə vaxt tutulur |
|---|---|---|
| `X1xx` | yazılış xətası | proqram oxunarkən |
| `X2xx` | ad xətası | proqram yoxlanarkən |
| `X3xx` | tip xətası | proqram yoxlanarkən (bəzən icra zamanı) |
| `X4xx` | icra xətası | proqram işləyərkən |

Bütün kodlar:

| Kod | Nə vaxt |
|---|---|
| X101 | blok açan sətrin sonunda iki nöqtə yoxdur |
| X102 | blokun içi boşdur (sətirlər sağa çəkilməyib) |
| X103 | girinti uyğun gəlmir və ya sətir səbəbsiz sağa çəkilib |
| X104 | tanınmayan söz (məsələn, Azərbaycan hərfləri olmadan `eger`) |
| X105 | açar söz şəkilçi ilə yazılıb (`yazın`) |
| X106 | mətnin dırnağı və ya `{` bağlanmayıb |
| X107 | kəsr ədəddə vergül (`2,5`) |
| X108 | şərtdə bir bərabərlik işarəsi (`=` əvəzinə `==`) |
| X109 | `«»`, `“”` və ya `'` dırnaqları |
| X110 | Tab işarəsi |
| X111 | gözlənilməyən söz və ya işarə |
| X112 | mötərizə bağlanmayıb |
| X113 | sətir heç nə etmir (`x + 1`) |
| X114 | çox sözlü açar söz yarımçıqdır (`hər meyvə …`) |
| X115 | `=` işarəsinin solunda dəyişən yoxdur |
| X116 | funksiya başqa blokun içində yaradılıb |
| X201 | belə dəyişən yoxdur |
| X202 | dəyişən `dəyişən` sözü ilə yaradılmayıb |
| X203 | eyni ad bu blokda artıq var |
| X204 | ad açar sözdür, hazır funksiyadır və ya funksiyanın adıdır |
| X205 | funksiyaya verilən dəyərlərin sayı səhvdir |
| X206 | `qaytar` funksiyadan kənarda |
| X207 | `dayan` / `növbəti` dövrdən kənarda |
| X208 | dövrün dəyişəni dövrün içində dəyişdirilir |
| X209 | belə funksiya yoxdur |
| X301 | mətnlə ədəd (və ya başqa fərqli tiplər) toplanır |
| X302 | əməl bu tiplə işləmir (`"a" * 2`, `1 < x < 10`) |
| X303 | dəyişənin tipi dəyişdirilir |
| X304 | şərt doğru/yanlış deyil |
| X305 | heç vaxt bərabər ola bilməyən dəyərlər müqayisə olunur |
| X306 | `və`, `və ya`, `deyil` doğru/yanlış olmayan dəyərlə |
| X307 | funksiyaya, indeksə və ya `təkrarla`-ya səhv tipli dəyər |
| X308 | ədədin və ya məntiqi dəyərin üzərində `hər biri üçün` |
| X309 | siyahıya başqa tipli element |
| X401 | mətn ədədə çevrilmir |
| X402 | siyahıda belə yer yoxdur |
| X403 | lüğətdə belə açar yoxdur |
| X404 | sıfıra bölmə |
| X405 | dövr dayanmır (onlayn redaktorda) |
| X406 | icra zamanı tip xətası (tipi əvvəlcədən bilinməyən dəyərlərdə) |
| X407 | `təkrarla` üçün mənfi və ya kəsr say |
| X408 | funksiya özünü həddən artıq çox çağırıb |
| X409 | hazır funksiyaya uyğunsuz ədəd (`təsadüfi(5, 1)`) |
| X410 | bu mühitdə `soruş` işləmir |

### Nümunələr

<a id="x101"></a>
**X101 — iki nöqtə unudulub**

```lik
əgər yaş >= 18
    yaz "Böyüksən"
```

```
Xəta X101 — yaş.lik, sətir 1

  1 | əgər yaş >= 18
    |               ^
  Sətrin sonunda iki nöqtə (:) yoxdur.

  Məsləhət: «əgər» sətri iki nöqtə ilə bitir:
      əgər yaş >= 18:
```

<a id="x102"></a>
**X102 — blok sağa çəkilməyib**

```lik
təkrarla 3 dəfə:
yaz "Salam"
```

```
Xəta X102 — salam.lik, sətir 2

  2 | yaz "Salam"
    | ^
  «təkrarla» blokunun içi boşdur.

  Məsləhət: təkrarlanacaq sətirləri 4 boşluq sağa çək:
      təkrarla 3 dəfə:
          yaz "Salam"
```

<a id="x103"></a>
**X103 — girinti uyğun gəlmir**

```lik
əgər xal > 10:
    yaz "Afərin"
   yaz "Davam et"
```

```
Xəta X103 — xal.lik, sətir 3

  3 |    yaz "Davam et"
    |    ^
  Bu sətir yuxarıdakı sətirlərlə eyni qədər sağa çəkilməyib
  (yuxarıda 4 boşluq, burada 3 boşluq var).

  Məsləhət: bir blokun bütün sətirlərini eyni qədər sağa çək.
```

<a id="x104"></a>
**X104 — tanınmayan söz (Azərbaycan hərfləri olmadan yazılıb)**

```lik
eger yas > 10:
    yaz "Salam"
```

```
Xəta X104 — test.lik, sətir 1

  1 | eger yas > 10:
    | ^^^^
  «eger» sözünü tanımıram.

  Məsləhət: bəlkə «əgər» demək istəyirdin? Lik-də açar sözlər
  Azərbaycan hərfləri ilə yazılır: ə, ş, ç, ğ, ı, ö, ü.
```

<a id="x105"></a>
**X105 — açar söz şəkilçi ilə yazılıb**

```lik
yazın "Salam"
```

```
Xəta X105 — salam.lik, sətir 1

  1 | yazın "Salam"
    | ^^^^^
  «yazın» sözünü tanımıram.

  Məsləhət: Lik-də açar sözlər şəkilçisiz yazılır. Bəlkə bunu nəzərdə tuturdun:
      yaz "Salam"
```

<a id="x106"></a>
**X106 — mətnin dırnağı bağlanmayıb**

```lik
yaz "Salam, dünya!
```

```
Xəta X106 — salam.lik, sətir 1

  1 | yaz "Salam, dünya!
    |     ^
  Mətn burada başlayır, amma sətrin sonuna qədər bağlanmır.

  Məsləhət: mətnin sonuna da dırnaq qoy:
      yaz "Salam, dünya!"
```

<a id="x107"></a>
**X107 — kəsr ədəddə vergül**

```lik
dəyişən qiymət = 2,50
```

```
Xəta X107 — səbət.lik, sətir 1

  1 | dəyişən qiymət = 2,50
    |                   ^
  Kəsr ədədlər Lik-də vergüllə yox, nöqtə ilə yazılır.

  Məsləhət:
      dəyişən qiymət = 2.50
```

<a id="x108"></a>
**X108 — şərtdə bir bərabərlik işarəsi**

```lik
əgər cavab = 5:
    yaz "Düzdür!"
```

```
Xəta X108 — test.lik, sətir 1

  1 | əgər cavab = 5:
    |            ^
  Bir bərabərlik işarəsi (=) dəyər vermək üçündür.

  Məsləhət: iki dəyəri müqayisə etmək üçün iki işarə yaz (==):
      əgər cavab == 5:
```

<a id="x201"></a>
**X201 — belə dəyişən yoxdur**

```lik
dəyişən yaş = 12
yaz yas
```

```
Xəta X201 — yaş.lik, sətir 2

  2 | yaz yas
    |     ^^^
  «yas» adlı dəyişən yoxdur.

  Məsləhət: bəlkə «yaş» demək istəyirdin? (sətir 1-də yaradılıb)
```

<a id="x202"></a>
**X202 — `dəyişən` sözü unudulub**

```lik
cəm = 0
```

```
Xəta X202 — hesab.lik, sətir 1

  1 | cəm = 0
    | ^^^
  «cəm» adlı dəyişən hələ yaradılmayıb, ona görə dəyərini dəyişmək olmur.

  Məsləhət: yeni dəyişəni «dəyişən» sözü ilə yarat:
      dəyişən cəm = 0
```

<a id="x205"></a>
**X205 — funksiyaya verilən dəyərlərin sayı səhvdir**

```lik
funksiya topla(a, b):
    qaytar a + b

yaz topla(5)
```

```
Xəta X205 — topla.lik, sətir 4

  4 | yaz topla(5)
    |     ^^^^^^^^
  «topla» funksiyası 2 dəyər gözləyir (a, b), sən 1 dəyər verdin.

  Məsləhət: çatmayan dəyəri də yaz, məsələn:  topla(5, 3)
```

<a id="x206"></a>
**X206 — `qaytar` funksiyadan kənarda**

```lik
qaytar 5
```

```
Xəta X206 — test.lik, sətir 1

  1 | qaytar 5
    | ^^^^^^
  «qaytar» yalnız funksiyanın içində yazıla bilər.

  Məsləhət: ekrana yazmaq istəyirsənsə, «yaz» işlət:  yaz 5
```

<a id="x301"></a>
**X301 — mətnlə ədəd toplanır**

```lik
dəyişən yaş = soruş "Neçə yaşın var?"
yaz yaş + 1
```

```
Xəta X301 — yaş.lik, sətir 2

  2 | yaz yaş + 1
    |     ^^^^^^^
  «yaş» mətndir, 1 isə ədəddir. Mətnlə ədədi toplamaq olmaz.

  Məsləhət: «soruş» həmişə mətn qaytarır. Cavabı ədədə çevir:
      dəyişən yaş = ədəd(soruş "Neçə yaşın var?")
```

<a id="x303"></a>
**X303 — dəyişənin tipi dəyişdirilir**

```lik
dəyişən xal = 0
xal = "çox"
```

```
Xəta X303 — oyun.lik, sətir 2

  2 | xal = "çox"
    |       ^^^^^
  «xal» ədəddir (sətir 1), ona mətn yazmaq olmaz.

  Məsləhət: mətn saxlamaq istəyirsənsə, yeni dəyişən yarat:
      dəyişən xal_sözlə = "çox"
```

<a id="x304"></a>
**X304 — şərt məntiqi deyil**

```lik
dəyişən ad = "Aysel"
əgər ad:
    yaz "Salam"
```

```
Xəta X304 — ad.lik, sətir 2

  2 | əgər ad:
    |      ^^
  «əgər»-dən sonra doğru və ya yanlış olan bir şərt lazımdır, «ad» isə mətndir.

  Məsləhət: nəyi yoxlamaq istədiyini yaz, məsələn:
      əgər ad != "":
```

<a id="x401"></a>
**X401 — mətn ədədə çevrilmir** (icra zamanı)

```lik
dəyişən yaş = ədəd(soruş "Neçə yaşın var?")
```

İstifadəçi `on iki` yazır:

```
Xəta X401 — yaş.lik, sətir 1, proqram işləyərkən

  «on iki» ədədə çevrilə bilmir.

  Məsləhət: ədədi rəqəmlərlə yaz: 12
```

<a id="x402"></a>
**X402 — siyahıda belə yer yoxdur** (icra zamanı)

```lik
dəyişən meyvələr = ["alma", "armud", "nar"]
yaz meyvələr[3]
```

```
Xəta X402 — meyvə.lik, sətir 2, proqram işləyərkən

  2 | yaz meyvələr[3]
  Siyahıda 3 element var, onların yerləri: 0 … 2. Sən 3 nömrəli yeri istədin.

  Məsləhət: saymaq 0-dan başlayır. Sonuncu element: siyahı[uzunluq(siyahı) - 1]
```

<a id="x403"></a>
**X403 — lüğətdə belə açar yoxdur** (icra zamanı)

```lik
dəyişən qiymətlər = {"çörək": 0.70, "süd": 1.80}
yaz qiymətlər["pendir"]
```

```
Xəta X403 — səbət.lik, sətir 2, proqram işləyərkən

  2 | yaz qiymətlər["pendir"]
    |              ^^^^^^^^^^
  «qiymətlər» lüğətində «pendir» açarı yoxdur.
  Olan açarlar: «çörək», «süd».

  Məsləhət: oxumazdan əvvəl yoxla:
      əgər "pendir" içində qiymətlər:
```

<a id="x404"></a>
**X404 — sıfıra bölmə** (icra zamanı)

```lik
dəyişən orta = cəm / say
```

```
Xəta X404 — orta.lik, sətir 1, proqram işləyərkən

  1 | dəyişən orta = cəm / say
    |                ^^^^^^^^^
  Sıfıra bölmək olmaz: «say» 0-a bərabərdir.

  Məsləhət: bölməzdən əvvəl yoxla:  əgər say != 0:
```

<a id="x405"></a>
**X405 — dövr dayanmır** (icra zamanı, onlayn redaktorda)

```lik
dəyişən i = 1
nə qədər ki i < 10:
    yaz i
```

```
Xəta X405 — dövr.lik, sətir 2, proqram işləyərkən

  2 | nə qədər ki i < 10:
    | ^^^^^^^^^^^
  Bu dövr 100 000 dəfədən çox fırlandı və dayanmır. Proqramı dayandırdım.

  Məsləhət: dövrün içində «i» dəyişmir, ona görə «i < 10» həmişə doğrudur.
  Bəlkə bunu unutmusan:  i = i + 1
```

---

## 16. JavaScript-ə çevrilmə (kompilyator üçün qeydlər)

Bu bölmə şagird üçün yox, kompilyatoru yazacaq proqramçılar üçündür.
`numuneler/` qovluğundakı hər `.js` faylı bu qaydalarla yazılıb.

- Çıxış **ES modulu**dur. Hər fayl icra kitabxanasını idxal edir: `import * as lik from "lik/icra";`
  `yaz`, `soruş`, hazır funksiyalar və icra zamanı yoxlamaları bu kitabxanadadır.
- Lik adları JavaScript-ə **olduğu kimi** keçir (`yaş`, `gələn_il`): JavaScript Unicode hərfləri qəbul edir.
  Lik adı JavaScript-in ehtiyat sözü ilə üst-üstə düşsə (`new`, `class`, `lik` …), qabağına `_` əlavə olunur: `_new`.
  Lik adları `_` ilə başlaya bilmədiyi üçün toqquşma olmur. Kompilyatorun öz köməkçi adları da `_` ilə başlayır (`_t1`).
- Şərhlər saxlanılır: `# …` → `// …`.
- `dəyişən x = …` → `let x = …;`
- Tipləri yoxlayıcı müəyyən edir. Tip dəqiq bilinəndə **sadə JavaScript** yazılır, bilinmədikdə
  icra kitabxanasının yoxlayan köməkçisi işlənir:
  - `a + b`: hər ikisi ədəd və ya hər ikisi mətndirsə → `a + b`; əks halda → `lik.topla(a, b)`;
  - `- * % < > <= >=`: hər iki tərəf ədəddirsə → sadə operator; əks halda → `lik.çıx`, `lik.vur`, `lik.qalıq`, `lik.müqayisə`;
  - `a / b`: `b` sıfırdan fərqli ədəd literalıdırsa → `a / b`; əks halda → `lik.böl(a, b)` (sıfıra bölməni yoxlayır);
  - `==`, `!=`: ədəd, mətn, məntiqi üçün → `===`, `!==`; siyahı və lüğət üçün → `lik.bərabər(a, b)`;
  - `və`, `və ya`, `deyil` → `&&`, `||`, `!`.
- Siyahı və lüğət elementlərinə müraciət həmişə köməkçi ilə olur (sərhəd və açar yoxlaması):
  `s[i]` → `lik.al(s, i)`, `s[i] = x` → `lik.qoy(s, i, x);`.
- `x içində s` → `lik.içində(x, s)`.
- Mətn içində `{ifadə}` → şablon mətni (`` `…${…}…` ``). İfadə mətndirsə `${x}`, deyilsə `${lik.mətn(x)}`.
- `təkrarla N dəfə:` → `for (let _t1 = 0; _t1 < N; _t1++)`. `N` literal deyilsə: `_n1 = lik.dəfə(N)` (mənfi və kəsr ədədi yoxlayır).
- Mənfi işarəsi: ədəddirsə `-x`, əks halda `lik.mənfi(x)`.
- `hər biri üçün x içində aralıq(a, b):` (`a` və `b` tam ədəd literalıdırsa) → `for (let x = a; x <= b; x++)`.
  Siyahı və mətn üzərində → `for (const x of s)`; lüğət üzərində → `for (const x of Object.keys(s))`;
  tip bilinmirsə → `for (const x of lik.gəz(s))`.
- `nə qədər ki` → `while`, `dayan` → `break`, `növbəti` → `continue`.
- `funksiya` → `function`, `qaytar` → `return`. Funksiya parametrlərinin tipi çağırışlardan çıxarılır.
- Siyahı → JavaScript massivi, lüğət → adi obyekt.
- Onlayn redaktorda hər `nə qədər ki` dövrünə addım sayğacı əlavə olunur (bax: [X405](#x405)); terminalda bu sayğac yoxdur.
  Kompilyator seçimi: `compile(kod, { loopGuard: true })`. Dövrdən əvvəl `let _d1 = 0;`, dövrün içində
  `if (++_d1 > lik.DÖVR_HƏDDİ) lik.dayanmayanDövr(1);` yazılır. `təkrarla` və `hər biri üçün` həmişə bitdiyi üçün sayğacsızdır;
  çox uzun belə dövrü redaktorun «Dayandır» düyməsi dayandırır.

---

## 17. Açıq suallar

Bu suallar hələ qəti həll olunmayıb. Bəzilərinə ilkin qərar verilib (qalın yazılıb), amma müzakirəyə açıqdır.

1. ~~Siyahılar 1-dən, yoxsa 0-dan sayılsın?~~ **Həll olundu (2026-11-30): 0-dan.** Səbəb: JavaScript və əksər dillərlə
   eynidir, şagird sonra başqa dilə keçəndə yenidən öyrəşməli olmur, JS çıxışı da sadə qalır.
2. ~~`soruş` sinxron (`prompt()`) yoxsa asinxron olsun?~~ **Həll olundu (2026-11-30): sinxron qalır.**
   JS çıxışı sadə qalır (`async`/`await` yoxdur). Onlayn redaktor proqramı ayrıca işçidə (Web Worker) işlədir:
   `soruş` cavabı `Atomics.wait` ilə gözləyir, redaktor isə `prompt()` əvəzinə öz cavab qutusunu göstərir.
3. **Azərbaycan hərfləri olmadan yazılış (`eger`, `deyisen`) qəbul olunsunmu?** Çoxlarının klaviaturasında `ə` yoxdur.
   İlkin qərar: **qəbul olunmur, amma xəta mesajı düzgün yazılışı təklif edir** (X104); redaktor isə yazarkən özü düzəldə bilər.
4. **`hər biri üçün x içində s` söz sırası.** Alternativlər: `s içində hər biri üçün x:`, `hər x üçün s içində:`.
   Təbii dildə «s-dəki hər x üçün» deyilir, amma bu şəkilçi tələb edir.
5. **`deyil` sözün əvvəlində gəlir** (`deyil tapıldı`). Azərbaycan dilində «deyil» sonda gəlir. Alternativ: `tapıldı == yanlış` yazmağı öyrətmək, `deyil`-i isə çıxarmaq.
6. **Kəsr ədədlər ekranda necə göstərilsin: `2.5` yoxsa `2,5`?** Kodda nöqtə məcburidir; ekranda Azərbaycan qaydası ilə vergül göstərmək olar, amma kodla çıxış fərqli görünər.
7. **`boş` adı.** «Boş siyahı» ifadəsi ilə qarışa bilər. Alternativ: `heçnə`.
8. **Tiplərin sabit olması** (dəyişən ilk dəyərinin tipini saxlayır, siyahının elementləri eyni tipdədir) yeni başlayan üçün sərt ola bilər. Python-dakı kimi sərbəst tiplər daha az xəta mesajı, amma daha çox gizli səhv deməkdir.
9. **Lüğətdə qarışıq tipli dəyərlər** (`{"ad": "Aysel", "yaş": 12}`) icazəlidirmi? Çox lazımlıdır, amma tip yoxlamasını zəiflədir. Bəlkə ayrıca «qeyd» (`qeyd şagird: ad, yaş`) tipi lazımdır.
10. **Sabitlər** (`sabit PI = 3.14`) lazımdırmı?
11. **«» dırnaqları** da mətn üçün qəbul olunsunmu? Azərbaycan mətnlərində çox işlənir.
12. **Böyük ədədlər.** `21!` JavaScript-in dəqiq saya bildiyi həddi keçir. `BigInt`-ə avtomatik keçid lazımdırmı?
13. **Tam bölmə operatoru** (`7 // 2` → `3`) lazımdırmı, yoxsa `yuvarla(7 / 2)` kifayətdir?
14. **Mənfi ədədin qalığı:** `-7 % 2` JavaScript-də `-1`-dir, riyaziyyatda `1`. Hansını seçək?
15. **Boş blok** üçün xüsusi söz (`heç nə etmə`) lazımdırmı?
16. **Fayl uzantısı `.lik`** başqa geniş yayılmış proqramla toqquşurmu? Yoxlanmalıdır.
17. **Modullar:** bir `.lik` faylından başqasını necə idxal edək? Sonrakı mərhələyə saxlanılır.

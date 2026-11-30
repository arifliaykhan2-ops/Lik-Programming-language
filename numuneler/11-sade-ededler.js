// Bu fayl Lik kompilyatoru ilə yaradılıb: 11-sade-ededler.lik
import * as lik from "lik/icra";

// 2-dən 50-yə qədər sadə ədədləri tapır.
// Sadə ədəd yalnız 1-ə və özünə bölünür.
function sadədir(n) {
  if (n < 2) {
    return false;
  }
  let bölən = 2;
  while (bölən * bölən <= n) {
    if (n % bölən === 0) {
      return false;
    }
    bölən = bölən + 1;
  }
  return true;
}

let tapılanlar = [];
for (let i = 2; i <= 50; i++) {
  if (!sadədir(i)) {
    continue;
  }
  lik.əlavə_et(tapılanlar, i);
}

lik.yaz("Sadə ədədlər:", tapılanlar);
lik.yaz("Cəmi", lik.uzunluq(tapılanlar), "ədəd tapıldı.");

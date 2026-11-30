// Bu fayl Lik kompilyatoru ilə yaradılıb: 03-ulduz-ucbucagi.lik
import * as lik from "lik/icra";

// Ulduzlardan üçbucaq çəkir
let hündürlük = lik.ədəd(lik.soruş("Üçbucağın hündürlüyü neçə olsun?"));
let sətir = "";

for (let _t1 = 0, _n1 = lik.dəfə(hündürlük); _t1 < _n1; _t1++) {
  sətir = sətir + "*";
  lik.yaz(sətir);
}

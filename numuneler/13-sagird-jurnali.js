// Bu fayl Lik kompilyatoru ilə yaradılıb: 13-sagird-jurnali.lik
import * as lik from "lik/icra";

// Sinif jurnalı: orta bal, ən yüksək bal və «5» alanlar
let jurnal = {
  "Aysel": 5,
  "Murad": 4,
  "Leyla": 5,
  "Orxan": 3,
  "Nərmin": 4,
};

// Yeni şagird gəldi
lik.qoy(jurnal, "Kamran", 5);

function orta(ədədlər) {
  let cəm = 0;
  for (const x of ədədlər) {
    cəm = cəm + x;
  }
  return lik.böl(cəm, lik.uzunluq(ədədlər));
}

let ballar = [];
for (const ad of Object.keys(jurnal)) {
  lik.əlavə_et(ballar, lik.al(jurnal, ad));
}

lik.yaz("Şagird sayı:", lik.uzunluq(jurnal));
lik.yaz("Orta bal:", lik.yuvarla(orta(ballar), 2));

let ən_yaxşı = "";
let ən_yüksək = 0;
for (const ad of Object.keys(jurnal)) {
  if (lik.al(jurnal, ad) > ən_yüksək) {
    ən_yüksək = lik.al(jurnal, ad);
    ən_yaxşı = ad;
  }
}
lik.yaz(`Birinci ən yüksək bal: ${ən_yaxşı} (${lik.mətn(ən_yüksək)})`);

lik.yaz("«5» alanlar (əlifba sırası ilə):");
for (const ad of lik.sırala(lik.açarlar(jurnal))) {
  if (lik.al(jurnal, ad) === 5) {
    lik.yaz("-", ad);
  }
}

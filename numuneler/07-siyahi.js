// Bu fayl Lik kompilyatoru ilə yaradılıb: 07-siyahi.lik
import * as lik from "lik/icra";

// Siyahı ilə iş: meyvələr
let meyvələr = ["nar", "üzüm", "alma", "çiyələk"];

lik.yaz("Siyahıda", lik.uzunluq(meyvələr), "meyvə var.");
lik.yaz("Birinci meyvə:", lik.al(meyvələr, 0));

lik.əlavə_et(meyvələr, "heyva");
lik.yaz("Heyva əlavə olundu:", meyvələr);

lik.qoy(meyvələr, 1, "gilas");
lik.yaz("İkinci meyvəni dəyişdik:", meyvələr);

if (lik.içində("nar", meyvələr)) {
  let silinən = lik.sil(meyvələr, 0);
  lik.yaz("Silindi:", silinən);
}

// «sırala» Azərbaycan əlifbasını bilir: ç c-dən sonra gəlir
lik.yaz("Əlifba sırası ilə:");
for (const meyvə of lik.sırala(meyvələr)) {
  lik.yaz("-", meyvə);
}

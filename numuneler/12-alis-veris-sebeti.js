// Bu fayl Lik kompilyatoru ilə yaradılıb: 12-alis-veris-sebeti.lik
import * as lik from "lik/icra";

// Sadə alış-veriş səbəti: qiymətlər lüğətdə, səbət siyahıda
let qiymətlər = {
  "çörək": 0.70,
  "süd": 1.80,
  "pendir": 6.50,
  "alma": 2.20,
};
let səbət = [];

lik.yaz("Mağazada bunlar var:");
for (const məhsul of Object.keys(qiymətlər)) {
  lik.yaz("-", məhsul, lik.al(qiymətlər, məhsul), "AZN");
}

while (true) {
  let seçim = lik.soruş("Nə alırsan? (bitirmək üçün «bitdi» yaz)");
  if (seçim === "bitdi") {
    break;
  }
  if (lik.içində(seçim, qiymətlər)) {
    lik.əlavə_et(səbət, seçim);
    lik.yaz(`${seçim} səbətə əlavə olundu.`);
  } else {
    lik.yaz(`Bizdə «${seçim}» yoxdur.`);
  }
}

let cəm = 0;
lik.yaz("Səbətin:");
for (const məhsul of səbət) {
  lik.yaz("-", məhsul, lik.al(qiymətlər, məhsul), "AZN");
  cəm = cəm + lik.al(qiymətlər, məhsul);
}

if (cəm > 20) {
  cəm = cəm * 0.9;
  lik.yaz("20 AZN-dən çox aldın, 10% endirim!");
}

lik.yaz("Ödəniləcək:", lik.yuvarla(cəm, 2), "AZN");

// Bu fayl Lik kompilyatoru ilə yaradılıb: 10-eded-tapma-oyunu.lik
import * as lik from "lik/icra";

// Kompüter 1-dən 100-ə qədər bir ədəd tutur, sən onu tapırsan
let gizli = lik.təsadüfi(1, 100);
let cəhd = 0;
let təxmin = 0;

lik.yaz("Mən 1-dən 100-ə qədər bir ədəd tutdum. Tap görüm!");

while (təxmin !== gizli) {
  təxmin = lik.ədəd(lik.soruş("Təxminin:"));
  cəhd = cəhd + 1;
  if (təxmin < gizli) {
    lik.yaz("Daha böyükdür!");
  } else if (təxmin > gizli) {
    lik.yaz("Daha kiçikdir!");
  }
}

lik.yaz(`Afərin! ${lik.mətn(cəhd)} cəhddə tapdın.`);

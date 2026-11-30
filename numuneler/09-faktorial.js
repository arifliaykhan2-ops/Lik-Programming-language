// Bu fayl Lik kompilyatoru ilə yaradılıb: 09-faktorial.lik
import * as lik from "lik/icra";

// Faktorial: n! = 1 × 2 × ... × n

// Funksiya özünü çağırır (rekursiya)
function faktorial(n) {
  if (n <= 1) {
    return 1;
  }
  return n * faktorial(n - 1);
}

// Eyni hesab, amma dövrlə
function faktorial_dövrlə(n) {
  let nəticə = 1;
  let i = 1;
  for (let _t1 = 0, _n1 = lik.dəfə(n); _t1 < _n1; _t1++) {
    nəticə = nəticə * i;
    i = i + 1;
  }
  return nəticə;
}

for (let i = 1; i <= 10; i++) {
  lik.yaz(`${lik.mətn(i)}! = ${lik.mətn(faktorial(i))}`);
}

lik.yaz("Dövrlə hesablanan 10! =", faktorial_dövrlə(10));

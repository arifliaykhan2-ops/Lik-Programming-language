// Bu fayl Lik kompilyatoru ilə yaradılıb: 05-kalkulyator.lik
import * as lik from "lik/icra";

// Sadə kalkulyator: iki ədəd və əməl soruşur
let a = lik.ədəd(lik.soruş("Birinci ədəd:"));
let b = lik.ədəd(lik.soruş("İkinci ədəd:"));
let əməl = lik.soruş("Əməl seç (+, -, *, /):");

if (əməl === "+") {
  lik.yaz("Nəticə:", a + b);
} else if (əməl === "-") {
  lik.yaz("Nəticə:", a - b);
} else if (əməl === "*") {
  lik.yaz("Nəticə:", a * b);
} else if (əməl === "/") {
  if (b === 0) {
    lik.yaz("Sıfıra bölmək olmaz!");
  } else {
    lik.yaz("Nəticə:", lik.böl(a, b));
  }
} else {
  lik.yaz(`«${əməl}» əməlini tanımıram.`);
}

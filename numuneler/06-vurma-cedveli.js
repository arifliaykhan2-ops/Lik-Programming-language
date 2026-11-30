// Bu fayl Lik kompilyatoru ilə yaradılıb: 06-vurma-cedveli.lik
import * as lik from "lik/icra";

// Seçilmiş ədədin vurma cədvəli və kiçik cədvəl
let n = lik.ədəd(lik.soruş("Hansı ədədin vurma cədvəli?"));

for (let i = 1; i <= 10; i++) {
  lik.yaz(`${lik.mətn(n)} × ${lik.mətn(i)} = ${lik.mətn(n * i)}`);
}

lik.yaz("");
lik.yaz("1-dən 5-ə qədər cədvəl:");
for (let sətir = 1; sətir <= 5; sətir++) {
  let xanalar = "";
  for (let sütun = 1; sütun <= 5; sütun++) {
    xanalar = xanalar + lik.mətn(sətir * sütun) + "\t";
  }
  lik.yaz(xanalar);
}

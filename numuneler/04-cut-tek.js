// Bu fayl Lik kompilyatoru ilə yaradılıb: 04-cut-tek.lik
import * as lik from "lik/icra";

// Ədədin cüt, yoxsa tək olduğunu tapır
let say = lik.ədəd(lik.soruş("Bir tam ədəd yaz:"));

if (lik.yuvarla(say) !== say) {
  lik.yaz(`${lik.mətn(say)} tam ədəd deyil, ona görə nə cüt, nə də tək sayılır.`);
} else if (say % 2 === 0) {
  lik.yaz(`${lik.mətn(say)} cüt ədəddir.`);
} else {
  lik.yaz(`${lik.mətn(say)} tək ədəddir.`);
}

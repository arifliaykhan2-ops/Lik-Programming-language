// Bu fayl Lik kompilyatoru ilə yaradılıb: 08-saitleri-say.lik
import * as lik from "lik/icra";

// Sözdəki saitləri sayır. Azərbaycan dilində 9 sait var.
let saitlər = "aıoueəiöü";
let söz = lik.kiçik_hərf(lik.soruş("Bir söz yaz:"));
let say = 0;

for (const hərf of söz) {
  if (lik.içində(hərf, saitlər)) {
    say = say + 1;
  }
}

lik.yaz(`«${söz}» sözündə ${lik.mətn(say)} sait var.`);

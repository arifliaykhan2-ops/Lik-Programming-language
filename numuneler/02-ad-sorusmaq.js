// Bu fayl Lik kompilyatoru ilə yaradılıb: 02-ad-sorusmaq.lik
import * as lik from "lik/icra";

// İstifadəçinin adını və yaşını soruşur, sonra onu salamlayır
let ad = lik.soruş("Adın nədir?");
lik.yaz(`Salam, ${ad}! Lik-ə xoş gəldin.`);

// «soruş» həmişə mətn qaytarır, ona görə yaşı ədədə çeviririk
let yaş = lik.ədəd(lik.soruş("Neçə yaşın var?"));
let gələn_il = yaş + 1;
lik.yaz(`Gələn il ${lik.mətn(gələn_il)} yaşın olacaq.`);

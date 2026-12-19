// src/rates.js — single source of truth for all tax/contribution/reference figures.
// Cite sources in page footnotes. Do not hardcode these values anywhere else.

// Neoporezivi iznos zarade po godini isplate (ZPDG čl. 15a st. 2; za nepuno radno vreme
// srazmerno, st. 3). 2027: 37.369 RSD — izmene ZPDG, „Sl. glasnik RS" 80/2026 (usvojeno
// 31.8.2026, primena od 1.1.2027; provereno na Paragrafu 2.10.2026). Strane koje u tekstu
// imenuju godinu („…za 2026.") moraju da čitaju odavde, ne iz getNonTaxable(), koji prati
// datum isplate i od 1.1.2027. vraća 37.369.
export const NEOPOREZIVI_IZNOS = { 2025: 28423, 2026: 34221, 2027: 37369 };

export function getNonTaxable() {
  // 34.221 RSD važi za isplate zarada od 1. JANUARA 2026 — izmene ZPDG, Sl. glasnik RS 109/2025
  // (ISPRAVKA 13.7.2026: ranije pogrešno citirano 115/2025 — to je publikacija usklađenih din.
  // iznosa; lista glasnika ZPDG na Paragrafu potvrđuje: "...19/2025, 109/2025, 115/2025 - usklađeni
  // din. izn. i 6/2026 - usklađeni din. izn."). Od 1. februara 2026. važe samo OSTALI usklađeni
  // neoporezivi iznosi (dnevnice, pomoći, prevoz — Sl. glasnik 6/2026), ne neoporezivi deo zarade.
  const yr = new Date().getFullYear();
  if (yr >= 2027) return NEOPOREZIVI_IZNOS[2027];
  if (yr >= 2026) return NEOPOREZIVI_IZNOS[2026];
  return NEOPOREZIVI_IZNOS[2025];
}

// Najniža / najviša MESEČNA osnovica doprinosa po godini primene (ZDOSO čl. 37 i 42).
// 2026: 51.297 / 732.820. 2027: 57.172 / 816.740 — „Sl. glasnik RS" 123/2026 (11.12.2026),
// važi 1.1–31.12.2027; najviša godišnja osnovica 2027 = 9.800.880 (provereno na Paragrafu).
// Isti princip kao getNonTaxable(): bira se po tekućem datumu (godina primene).
export const OSNOVICE_DOPRINOSA = {
  2026: { min: 51297, max: 732820 },
  2027: { min: 57172, max: 816740 },
};

// Godina čiji se parametri prikazuju/koriste sada (2026 do 31.12, 2027 od 1.1.2027).
export function godinaParametara() {
  return new Date().getFullYear() >= 2027 ? 2027 : 2026;
}

export function getContribBases() {
  return OSNOVICE_DOPRINOSA[godinaParametara()];
}

// Minimalna cena rada za tekuću godinu primene — tekst za strane koje nisu vezane za 2026.
// 2027: nema „prosečnog“ meseca (nijedan mesec nema 174 h), zato samo raspon 160–184 h.
export function minimalacTekst() {
  if (godinaParametara() >= 2027) {
    return { cena: 405, od: "1. januara 2027", raspon: "od 64.800 do 74.520 RSD", rasponProsek: "od 64.800 do 74.520 RSD" };
  }
  return { cena: 371, od: "1. januara 2026", raspon: "od 59.360 do 68.264 RSD", rasponProsek: "od 59.360 do 68.264 RSD, prosečno oko 64.554 RSD" };
}

export const DEFAULT_RATES = {
  taxRate: 10,
  nonTaxable: getNonTaxable(),
  pioPct_emp: 14,
  health_emp: 5.15,
  unemp_emp: 0.75,
  pio_er: 10,
  health_er: 5.15,
  overtimeCoef: 26,
  nightCoef: 26,
  weekendCoef: 26,
  // Rad na dan praznika (neradni dan): min. +110% od osnovice (čl. 108 Zakona o radu) —
  // premija povrh redovne satnice, pa je ukupno 210% (100% + 110%). VERIFIKOVANO 8.7.2026
  // uz Paragraf (tekst čl. 108) i Propisi.net (primer 100%+110%=210%). Ranije je greškom
  // stajalo 26% (kao za prekovremeni/noćni/vikend), što je ispravljeno.
  holidayCoef: 110,
  minBase: getContribBases().min,
  maxBase: getContribBases().max,
  mealDaily: 1490,
  transportMax: 5782,
  minWage: 87207,
};

// Paušal regime — porez 10% + doprinosi on the Tax-Authority-assigned base.
// VERIFIKOVANO 6.7.2026 uz ZDOSO (prečišćen tekst, Paragraf): čl. 44 — PIO 24%,
// zdravstveno 10,3%, nezaposlenost 0,75%; čl. 9 tač. 6 — PREDUZETNICI SU OBVEZNICI
// doprinosa za nezaposlenost. (Ranija verzija je uz odbacivanje zastarelog PIO 25,5%
// pogrešno izbacila i nezaposlenost 0,75% — ispravljeno.) Ukupno sa porezom: 45,05%.
export const PAUSAL_RATES = {
  porez: 10,
  pio: 24, // ZDOSO čl. 44 tač. 1 (od 1.1.2023)
  zdravstveno: 10.3, // ZDOSO čl. 44 tač. 2
  nezaposlenost: 0.75, // ZDOSO čl. 44 tač. 3 + čl. 9 tač. 6
  limitGodisnji: 6000000, // RSD promet limit for paušal status
};

// Ugovor o delu (naknada oporezovana kao "drugi prihod", ne kao zarada).
// VERIFIKOVANO 6.8.2026 uz Poresku upravu / CROSO / Fond PIO — iste stope nose i
// /blog/ugovor-o-delu i vodič na /ugovor-o-delu, sa radnim primerom koji ih potvrđuje:
// bruto 100.000 → normirani troškovi 20.000 → osnovica 80.000 → porez 16.000,
// PIO 19.200, zdravstveno 8.240 → neto 64.800 (osiguran po drugom osnovu) /
// 56.560 (nije osiguran). Nema gornjeg limita dažbina po isplati.
export const UGOVOR_O_DELU_RATES = {
  normiraniTroskovi: 20, // % bruto naknade, umanjuju osnovicu (ZPDG — drugi prihodi)
  porez: 20,             // % na osnovicu
  pio: 24,               // % na osnovicu (ZDOSO čl. 44 tač. 1)
  zdravstveno: 10.3,     // % na osnovicu — SAMO ako izvršilac nije osiguran po drugom osnovu (ZDOSO čl. 44 tač. 2)
};

export const REFERENCE_DATA = {
  // Minimalna zarada 2026 — Odluka o visini minimalne cene rada, "Sl. glasnik RS" br. 78/2025
  // (od 1. januara 2026). Fiksna je SAMO cena radnog časa (371 RSD neto); mesečni iznos
  // varira sa fondom sati (160–184 h), pa se daju i prosek (174 h) i raspon.
  minimalnaZarada2026: {
    cenaRadnogCasaNeto: 371,   // RSD neto po radnom času (fiksno, Sl. glasnik RS 78/2025)
    netoMesecno: 64554,        // prosek za 174 h (reprezentativni mesečni neto)
    brutoMesecno: 87207,       // ~ bruto 1 za prosečni neto 64.554 (174 h)
    netoMin: 59360,            // 160 radnih sati
    netoMax: 68264,            // 184 radna sata
    brutoMin: 79797,           // ~ bruto za 160 h
    brutoMax: 92499,           // ~ bruto za 184 h
    vaziOd: "1. januar 2026",
    izvor: "Sl. glasnik RS 78/2025",
  },
  // Minimalna zarada 2027 — Odluka Vlade RS o visini minimalne cene rada za period
  // januar–decembar 2027, doneta na sednici 20.8.2026. Socijalno-ekonomski savet
  // 18.8.2026. nije postigao saglasnost, pa je odluku donela Vlada (čl. 112 Zakona o radu).
  // VERIFIKOVANO 24.8.2026 uz tri nezavisna izvora koji navode identičan tekst odluke
  // („405 dinara neto po radnom času“): Tanjug 20.8, N1 20.8, Biznis.rs 21.8.
  // Rast 371 → 405 = +9,164% (zvanično zaokruženo na 9,2%).
  // ⚠️ 70.470 RSD NIJE mesečni minimalac — to je 405 × 174 h, a 174 h je samo prosečan
  // mesečni fond; NIJEDAN mesec 2027. nema 174 sata. Stvarni raspon: 64.800 – 74.520 RSD.
  minimalnaZarada2027: {
    cenaRadnogCasaNeto: 405,   // RSD neto po radnom času (fiksno)
    netoMesecno: 70470,        // 405 × 174 h — iznos koji mediji navode kao „oko 600 €“
    netoMin: 64800,            // 160 radnih sati (februar 2027)
    netoMax: 74520,            // 184 radna sata (mart i decembar 2027)
    rastProcenat: 9.2,
    vaziOd: "1. januar 2027",
    izvor: "Odluka Vlade RS od 20.8.2026",
    // Bruto za 2027. računa se uz neoporezivi iznos 2027 (37.369, „Sl. glasnik RS" 80/2026),
    // jer porez prati datum isplate: sve zarade isplaćene od 1.1.2027 (i decembarska 2026.
    // isplaćena u januaru) koriste 37.369. Vrednost se čita iz NEOPOREZIVI_IZNOS[2027].
  },
  // radniDani2027 — „mogući“ fond (pon–pet), isti metod kao radniDani2026: to je fond koji
  // se koristi za obračun minimalca (cena radnog časa × fond sati). Izračunato iz kalendara
  // i provereno 24.8.2026: ukupno 261 radni dan / 2.088 h, prosek tačno 174 h/mes.
  // Praznici za 2027. se OVDE ne navode dok se datumi ne provere uz Zakon o državnim i
  // drugim praznicima (datum Vaskrsa + pravilo pomeranja kada praznik padne u nedelju).
  radniDani2027: [
    { mesec: "Januar", radniDani: 21, radniSati: 168, praznici: "1. i 7. januar (2. januar je subota)", bezPraznika: 19 },
    { mesec: "Februar", radniDani: 20, radniSati: 160, praznici: "15. i 16. februar (Sretenje)", bezPraznika: 18 },
    { mesec: "Mart", radniDani: 23, radniSati: 184, praznici: "—", bezPraznika: 23 },
    { mesec: "April", radniDani: 22, radniSati: 176, praznici: "30. april (Veliki petak)", bezPraznika: 21 },
    { mesec: "Maj", radniDani: 21, radniSati: 168, praznici: "3. maj (Vaskršnji ponedeljak) i 4. maj (preneti dan za Praznik rada)", bezPraznika: 19 },
    { mesec: "Jun", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Jul", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Avgust", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Septembar", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Oktobar", radniDani: 21, radniSati: 168, praznici: "—", bezPraznika: 21 },
    { mesec: "Novembar", radniDani: 22, radniSati: 176, praznici: "11. novembar (Dan primirja)", bezPraznika: 21 },
    { mesec: "Decembar", radniDani: 23, radniSati: 184, praznici: "—", bezPraznika: 23 },
  ],
  // Praznici 2027 koji padaju na radni dan (pon–pet): 8 dana — 1. i 7. januar, 15. i 16. februar,
  // 30. april, 3. i 4. maj, 11. novembar. Izvedeno 20.12.2026 iz Zakona o državnim i drugim
  // praznicima (čl. 1a, 2 i 3a): pravoslavni Vaskrs 2027 je 2. maja (nedelja), pa su Veliki petak
  // 30. aprila i Vaskršnji ponedeljak 3. maja; drugi dan Praznika rada (2. maj) pada u nedelju,
  // a pošto je ponedeljak 3. maj već neradan, prenosi se na utorak 4. maj. 2. januar je subota,
  // 1. maj subota. Podudara se sa pet nezavisnih kalendara (Danas, Odredba, PitajKnjigovođu,
  // WebInfo, 105.rs) — ako Vlada/Ministarstvo objave drugačije, ispraviti ovde.
  // Godišnji porez na dohodak građana — dohodak ostvaren u 2025 (prijava do 15.5.2026).
  // VERIFIKOVANO 13.7.2026 uz Poreski informator PU (april 2026) i Objašnjenje MF od
  // 30.3.2026: prosečna godišnja zarada 2025 (RZS) 1.813.032; cenzus = 3× = 5.439.096;
  // prag za stopu 15% = 6× = 10.878.192; odbici 40%/15% prosečne godišnje zarade
  // (cap 50% dohotka za oporezivanje); umanjenje za mlađe od 40 = 3× = 5.439.096;
  // najviša godišnja osnovica doprinosa 2025 = 7.877.100. Cifre za dohodak iz 2026.
  // objavljuje PU početkom 2027 — ažurirati tada.
  godisnjiPorez2025: {
    prosecnaGodisnjaZarada: 1813032, // RZS, za 2025
    cenzus: 5439096,                 // 3× prosečna godišnja zarada
    prag15: 10878192,                // 6× — preko ovoga stopa 15%
    stopaNiza: 10,
    stopaVisa: 15,
    odbitakObveznik: 725213,         // 40% prosečne godišnje zarade
    odbitakClan: 271955,             // 15% po izdržavanom članu
    umanjenjeMladji40: 5439096,      // dodatno, samo zarada+samostalna+autorski
    maxGodisnjaOsnovicaDoprinosa: 7877100,
    rokPrijave: "15. maj 2026",
    obrazac: "PP GPDG",
    izvor: "Poreska uprava — Poreski informator, april 2026",
  },
  // Prosečna zarada — RZS, septembar 2026 (Saopštenje ZR10 br. 314, objavljeno 25.11.2026).
  // Ažurirano 20.12.2026. Kurs: NBS srednji 16.12.2026 (117,7860).
  // NAPOMENA: `objavljeno` se koristi u statičnom tekstu na /prosecna-zarada (pages.jsx,
  // ProsecnaZaradaPage) — ažurirati zajedno sa mesec/neto/bruto svakog refresh-a.
  prosecnaZarada2026: {
    neto: 119335,
    bruto: 164746,
    medijalnaNeto: 94829,
    beogradNeto: 146797, // Beogradski region, neto
    mesec: "septembar 2026",
    objavljeno: "25. novembra 2026",
    kursEur: 117.79,
    izvor: "RZS",
  },
  // Mesečni niz 2026 (RZS) — tabela na /prosecna-zarada. Svaki refresh: dodati red.
  // medijalna: null = RZS podatak nije preuzet za taj mesec.
  prosecnaZaradaPoMesecima2026: [
    { mesec: "Januar", bruto: 163385, neto: 118429, medijalna: 92671 },
    { mesec: "Februar", bruto: 160067, neto: 116127, medijalna: 91399 },
    { mesec: "Mart", bruto: 167263, neto: 121650, medijalna: null },
    { mesec: "April", bruto: 168008, neto: 121805, medijalna: 94585 },
    { mesec: "Maj", bruto: 163470, neto: 118398, medijalna: 93277 },
    { mesec: "Jun", bruto: 166123, neto: 120401, medijalna: 94281 },
    { mesec: "Jul", bruto: 167402, neto: 121346, medijalna: 95036 },
    { mesec: "Avgust", bruto: 161953, neto: 117282, medijalna: 93325 },
    { mesec: "Septembar", bruto: 164746, neto: 119335, medijalna: 94829 },
  ],
  // Decembar 2025 (RZS, objavljeno februara 2026) — osnovica za jubilarnu nagradu
  // u državnim organima (PKU čl. 46: „poslednji mesec u prethodnoj kalendarskoj godini")
  // i zdravstvu (PKU čl. 105: „decembar prethodne godine"). Važi za jubileje u 2026.
  prosecnaZarada2025Decembar: { bruto: 169921, neto: 124089 },
  // Državni praznici i neradni dani u Srbiji za 2026.
  // VERIFY: Confirm dates against Vlada RS decision on neradni dani before merge.
  praznici2026: [
    { datum: "1–2. januar", naziv: "Nova godina", neradno: true },
    { datum: "7. januar", naziv: "Božić (pravoslavni)", neradno: true },
    { datum: "15–16. februar", naziv: "Dan državnosti (Sretenje) — pošto 15. pada u nedelju, neradan je i utorak 17. februar", neradno: true },
    { datum: "10. april", naziv: "Veliki petak", neradno: true },
    { datum: "12–13. april", naziv: "Vaskrs (Uskrs)", neradno: true },
    { datum: "1–2. maj", naziv: "Praznik rada", neradno: true },
    { datum: "11. novembar", naziv: "Dan primirja", neradno: true },
  ],
  // radniDani2026 — VERIFIKOVANO 6.7.2026: "mogući" dani/sati (pon–pet, bez odbijanja
  // praznika — zvanični fond za obračun minimalca, potvrđen uz Paragraf tabelu minimalne
  // zarade 2026); "bezPraznika" = mogući dani umanjeni za praznike koji padaju na radni dan
  // (Zakon o državnim i drugim praznicima; Sretenje: 15.2. pada u nedelju → neradan i utorak 17.2).
  radniDani2026: [
    { mesec: "Januar", radniDani: 22, radniSati: 176, praznici: "1, 2. i 7. januar", bezPraznika: 19 },
    { mesec: "Februar", radniDani: 20, radniSati: 160, praznici: "16. i 17. februar (Sretenje)", bezPraznika: 18 },
    { mesec: "Mart", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "April", radniDani: 22, radniSati: 176, praznici: "10. i 13. april (Vaskrs)", bezPraznika: 20 },
    { mesec: "Maj", radniDani: 21, radniSati: 168, praznici: "1. maj (2. pada u subotu)", bezPraznika: 20 },
    { mesec: "Jun", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Jul", radniDani: 23, radniSati: 184, praznici: "—", bezPraznika: 23 },
    { mesec: "Avgust", radniDani: 21, radniSati: 168, praznici: "—", bezPraznika: 21 },
    { mesec: "Septembar", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Oktobar", radniDani: 22, radniSati: 176, praznici: "—", bezPraznika: 22 },
    { mesec: "Novembar", radniDani: 21, radniSati: 168, praznici: "11. novembar", bezPraznika: 20 },
    { mesec: "Decembar", radniDani: 23, radniSati: 184, praznici: "—", bezPraznika: 23 },
  ],
  // Usklađeni neoporezivi iznosi (ZPDG čl. 9, 18, 21a) — VERIFIKOVANO 13.7.2026 uz
  // Paragraf "Pregled usklađenih neoporezivih iznosa": objavljeni u Sl. glasniku RS 6/2026,
  // važe 1.2.2026–31.1.2027. IZUZETAK: neoporezivi iznos ZARADE (34.221, čl. 15a) primenjuje
  // se od 1.1.2026 (izmene ZPDG, Sl. glasnik RS 109/2025) — vidi getNonTaxable().
  neoporeziviOstali2026: {
    prevozDolazakOdlazak: 5782,     // naknada dokumentovanih troškova prevoza (čl. 18 t. 1)
    dnevnicaZemlja: 3471,           // dnevnica za službeni put u zemlji (t. 2)
    dnevnicaInostranstvoEur: 90,    // dnevnica za službeni put u inostranstvo (t. 3), u EUR
    prevozSluzbeniPut: 10121,       // naknada prevoza na službenom putovanju (t. 5)
    solidarnaPomoc: 57827,          // bolest/rehabilitacija/invalidnost (t. 7)
    poklonDeci: 14457,              // deci do 15 god, Nova godina i Božić (t. 8)
    jubilarnaNagrada: 28912,        // jubilarna nagrada (t. 9)
    pomocSmrtClanaPorodice: 101194, // pomoć u slučaju smrti člana porodice (t. 9a)
    dzoIPenzijskiFond: 8677,        // premija DZO / dobrovoljni penzijski doprinos (čl. 21a)
    vaziOd: "1. februar 2026",
    vaziDo: "31. januar 2027",
    izvor: "Sl. glasnik RS 6/2026; Paragraf — Pregled usklađenih neoporezivih iznosa",
  },
};

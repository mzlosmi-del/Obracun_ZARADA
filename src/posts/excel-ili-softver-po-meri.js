// Body + FAQ for "excel-ili-softver-po-meri". Split out of posts.js so a reader
// downloads only the article they open — see loadPostBody() in Blog.jsx.
export const body = `
![Excel tabela ili softver po meri — greške u evidenciji koštaju novac](https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&fm=webp&q=70)

> **Provereno i ažurirano: 22. decembar 2026.** Slučajevi su proveravani u saopštenju Public Health England (oktobar 2020), izveštaju radne grupe JPMorgan Chase iz januara 2013. i konačnom obaveštenju britanskog regulatora FCA. Podaci o učestalosti grešaka potiču iz istraživanja prof. Raymonda Panka. Primeri u dinarima su **izmišljeni** i služe samo kao šablon za vaš račun.

**Excel tabela ili softver po meri** — to pitanje mala firma obično postavi tek posle prve skupe greške: porudžbine koja se izgubila, fakture koja nikad nije ispostavljena, cene koja je ostala iz prošle godine. U ovom vodiču računamo koliko takve greške stvarno koštaju, šta o tome kažu istraživanja i poznati slučajevi, kada Excel ostaje sasvim dobar izbor i kada je vreme za alat po meri.

**Ukratko:** Excel ne greši zato što je loš program, već zato što ništa ne proverava. Prihvata svaki unos, ne pamti ko je šta promenio i ne upozorava kada se dve osobe slože oko različitih brojeva. Za jednu osobu i nekoliko desetina redova to je sasvim u redu. Kada istu tabelu koristi više ljudi, a kroz nju prolazi novac (porudžbine, cene, zalihe, fakture), svaka greška je direktan trošak. Račun je jednostavan: **broj grešaka mesečno × prosečna cena jedne greške × 12**.

> **Napomena:** Tekst je informativnog karaktera. Iznosi u primerima su izmišljeni, a istraživanja i slučajevi iz inostranstva ne govore o vašoj tabeli, već pokazuju obrazac. Za konkretnu odluku uporedite sopstvene brojeve.

## Ključne činjenice

- U revizijama 54 tabele koje je analizirao prof. Raymond Panko (revizije iz perioda 1997–2000), **49 tabela (91%) imalo je značajne greške**.
- Panko je 1998. zapisao da tabele, čak i posle pažljive izrade, sadrže greške u **1% ili više ćelija sa formulama**.
- Gubitak JPMorgan Chase u slučaju „London Whale" iznosio je **6,2 milijarde dolara** (2012). Radna grupa banke opisala je model sklon greškama koji je zahtevao ručno kopiranje podataka u tabelu.
- Britanska agencija Public Health England saopštila je 2020. da **15.841 slučaj zaraze** nije uračunat u dnevne izveštaje zbog tehničkog problema; mediji su problem povezali sa Excel tabelom.
- U našem izmišljenom primeru radionice, tri vrste grešaka koštaju **768.000 RSD godišnje**.

## Zašto Excel pravi greške koje niko ne vidi

Excel je odličan za račun, ali nije napravljen da čuva proces u kome učestvuje više ljudi. Greške koje se zbog toga dešavaju maloj firmi poznate su svakome ko je vodio evidenciju u tabeli:

- **Više verzija iste tabele.** „Porudžbine_nova_FINAL2.xlsx" i „Porudžbine_nova_FINAL3.xlsx" postoje istovremeno, a niko ne zna koja je prava.
- **Prepisivanje tuđeg unosa.** Dve osobe otvore istu tabelu, svaka sačuva svoje izmene i ona koja je sačuvala poslednja briše unos one prve.
- **Cena na dva mesta.** Cenovnik je u jednoj tabeli, a ponuda u drugoj. Kada se cena promeni na jednom mestu, drugo mesto ostaje staro.
- **Formula koja se tiho pokvari.** Neko prepiše ćeliju sa formulom konkretnim brojem i svi zbirovi posle toga su pogrešni, a tabela to ne prijavljuje.
- **Nema istorije izmena.** Kada se brojevi ne poklapaju, ne možete da saznate ko je i kada šta promenio.
- **Nema prava pristupa.** Ko god otvori tabelu vidi sve: i cene, i marže, i podatke o kupcima.

Nijedna od ovih grešaka nije nepažnja koja se može „ispraviti dogovorom". To je posledica alata koji prihvata sve što mu se unese.

## Šta kažu istraživanja i poznati slučajevi

**Istraživanja.** Prof. Raymond Panko sa Univerziteta na Havajima proučavao je greške u tabelama više od dve decenije. U revizijama 54 tabele iz perioda 1997–2000, njih 49 (91%) imalo je značajne greške. U radu iz 1998. Panko piše da tabele, čak i posle pažljive izrade, sadrže greške u 1% ili više ćelija sa formulama. Kod tabele sa stotinama formula to znači da je greška praktično očekivana. Ovo su uglavnom poslovne tabele većih organizacija, ne spisak porudžbina male radionice. Zato to čitajte kao obrazac, ne kao pravilo za svaku tabelu.

**JPMorgan Chase, 2012.** Banka je 2012. objavila trgovinske gubitke od 6,2 milijarde dolara. Britanski regulator FCA navodi da su gubici nastali zbog rizične trgovinske strategije, slabog upravljanja tom trgovinom i neadekvatnog odgovora na važne signale. Interni izveštaj banke iz januara 2013. kritikovao je i model za procenu rizika, u kome su se podaci ručno kopirali u tabelu, a u jednoj od tabela greška u računanju je znatno umanjila izmeren rizik. Da budemo precizni: gubitak nije nastao samo zbog tabele. Tabela je bila deo lanca u kome nijedna provera nije zaustavila grešku.

**Public Health England, 2020.** U oktobru 2020. britanska agencija saopštila je da je tehnički problem u prenosu podataka izostavio 15.841 slučaj zaraze koji su se desili između 25. septembra i 2. oktobra. Mediji su problem povezali sa Excel tabelom, jer su podaci premašili maksimalnu veličinu fajla, pa deo slučajeva nije stigao do izveštaja. Praćenje kontakata zaraženih osoba zbog toga je kasnilo. Tabela koja dobro radi dok je mala, ćutke prestane da radi kada preraste svoju ulogu, a niko ne dobije upozorenje.

Obe priče imaju isto jezgro: alat koji je odlično služio na početku, prerastao je posao koji mu je dat, a niko nije primetio kada se to desilo.

## Koliko novca zaista curi: primer u dinarima

Zamislite radionicu nameštaja sa 80 porudžbina mesečno, prosečne vrednosti 45.000 RSD. Evidenciju vode tri osobe u zajedničkoj Excel tabeli. **Brojevi su izmišljeni** — zamenite ih svojima.

| Vrsta greške | Puta mesečno | Cena jedne greške | Mesečno | Godišnje |
|---|---|---|---|---|
| Izgubljena porudžbina (niko je nije preuzeo) | 1 | 45.000 RSD | 45.000 RSD | 540.000 RSD |
| Ponuda po staroj ceni iz zastarele tabele | 6 | 1.500 RSD | 9.000 RSD | 108.000 RSD |
| Hitna nabavka materijala zbog pogrešnog stanja zalihe | 4 | 2.500 RSD | 10.000 RSD | 120.000 RSD |
| **Ukupno** | 11 | | **64.000 RSD** | **768.000 RSD** |

Tri napomene uz ovaj račun:

- Prva stavka je **prihod koji ste mogli da naplatite**, ne čista dobit. Za strožu računicu odbijte svoju maržu, ali pamtite da su vreme i materijal za izgubljenu porudžbinu često već potrošeni.
- Nisu uračunata sati koje vlasnik troši na uparivanje tabela i traženje „ko je ovo uneo". Ako to vredi bar dva sata nedeljno, to je dodatni trošak koji tabela ne pokazuje.
- Ne računa se šteta koju je teže izmeriti: kupac kome je isporuka kasnila i koji se više ne javlja.

## Kako da izračunate svoj gubitak za pet minuta

1. Prođite prošli mesec i izbrojte situacije kada se evidencija nije poklapala sa stvarnošću: izgubljena ili duplirana porudžbina, pogrešna cena, pogrešna količina, faktura ispostavljena kasno ili nikako, materijal koji „treba da bude na stanju", a nije.
2. Za svaku vrstu procenite koliko vas je koštala jedna takva situacija, u dinarima.
3. Pomnožite broj situacija sa cenom i sa 12.

Formula je ista kao u tabeli iznad: **godišnji gubitak = broj grešaka mesečno × cena jedne greške × 12**. Ako je rezultat zanemarljiv, Excel je verovatno sasvim dovoljan. Ako je to cifra od koje vam se steže stomak, imate odgovor.

## Kada Excel ostaje dobar izbor

Softver po meri nije za svakoga. Excel je i dalje pravi izbor kada:

- tabelu vodi **jedna osoba**, bez predaje posla drugima,
- imate **desetak porudžbina mesečno**, ne stotine,
- nema cena i zaliha koje se menjaju i koje se čuvaju na više mesta,
- greška se odmah vidi i košta malo.

Paušalac koji sam vodi svoj KPO i nekoliko klijenata ne treba poseban softver. Dovoljno mu je da prati promet i okvirnu obavezu u [paušal kalkulatoru](/pausal). Računajte da se prelazak ne isplati ranije nego što vam greške počnu da koštaju više od alata.

## Kada je vreme za softver po meri: test od pet pitanja

Odgovorite sa da ili ne:

1. Da li u istoj tabeli radi **više od jedne osobe**?
2. Da li vam se stanje u tabeli bar jednom **nije poklopilo sa stvarnošću** (zaliha, porudžbina, naplata)?
3. Da li ste ikada **isporučili ili fakturisali po staroj ceni**?
4. Da li bi vam teško pošlo za rukom da kažete **ko je poslednji menjao** određeni podatak?
5. Da li morate da **pitate zaposlenog** koliko je porudžbina otvoreno i šta kasni, umesto da to sami vidite?

Dva ili više odgovora „da“ znače da tabela više nije alat nego uzrok kašnjenja. Najčešće je to trenutak koji nastupa kada firma raste, na primer kada pređete [limit za paušalce](/blog/limit-za-pausalce), prođete [PDV prag](/blog/pdv-prag-preduzetnik) ili razmišljate o [prelasku na DOO](/blog/pausal-ili-doo).

## Šta softver po meri zapravo menja

Alat po meri ne sprečava sve greške, jer ljudi i dalje unose podatke. Ali sprečava ono što tabela ne može:

- **Jedna cena na jednom mestu.** Menja se jednom i važi svuda.
- **Provera pri unosu.** Količina ne može da bude tekst, a obavezna polja ne mogu da ostanu prazna.
- **Istovremeni rad.** Dve osobe ne prepisuju jedna drugoj unose.
- **Istorija izmena.** Vidi se ko je šta promenio i kada.
- **Prava pristupa.** Radionica vidi svoje naloge, a cene vidi samo ko treba.
- **Pregled za vlasnika.** Šta je otvoreno, šta kasni i šta nije fakturisano, bez traženja po tabelama.

Najvažnije: dobar alat po meri zadržava logiku koju ste već razradili u tabeli. Ne uči vas novom načinu rada, već pokriva samo ono mesto na kome se posao gubi.

## Kako izgleda prelazak sa Excela

Prelazak ne mora da bude veliki projekat u kome se firma zaustavlja. Razumna šema ide u fazama:

1. **Razgovor i popis.** Prođe se kako posao stvarno teče i gde se gubi: porudžbine, nalozi, fakture, zalihe.
2. **Prvi deo koji radi.** Obično za nekoliko nedelja možete da koristite prvi deo alata, na primer evidenciju porudžbina, dok ostalo ostaje kako jeste.
3. **Širenje po potrebi.** Dodaju se nalozi, zalihe i izveštaji kada se pokaže da su potrebni.

Ako već koristite neki program, najčešće ga ne treba menjati. Dovoljno je pokriti mesto gde se gubi vreme i novac. Kako to izgleda u praksi, vidite na stranici [izrada sajta i softvera po meri](/softver-po-meri), gde možete da zatražite besplatan razgovor i grubu procenu opsega i cene.

## Izvori

- [Public Health England — saopštenje o odloženom izveštavanju o slučajevima COVID-19](https://gov.uk/government/news/phe-statement-on-delayed-reporting-of-covid-19-cases)
- [LBC — Excel spreadsheet blamed for 16,000 missed Covid-19 cases (5. oktobar 2020)](https://lbc.co.uk/news/phe-apologises-after-it-glitch-caused-16-000-covid-19-cases-to-be-missed)
- [FCA — konačno obaveštenje za JPMorgan Chase Bank, N.A. (18. septembar 2013)](https://www.fca.org.uk/publication/final-notices/jpmorgan-chase-bank.pdf)
- [R. Panko — What We Know About Spreadsheet Errors, Journal of End User Computing (1998)](http://doi.org/10.4018/joeuc.1998040102)
- [The Register — pregled Pankovih revizija tabela (maj 2006)](https://www.theregister.com/2006/05/03/buggy_spreadsheet)
- [Computerworld — Audits find errors in 49 out of 54 spreadsheets](https://www.computerworld.com/article/1704893/sidebar-oops.html)
`;

export const faq = [
  { q: "Da li je Excel dovoljan za malu firmu?", a: "Jeste, dok tabelu vodi jedna osoba i dok porudžbina ima malo. Kada istu tabelu koristi više ljudi, a kroz nju prolaze cene, zalihe i fakture, greške počinju da koštaju više nego što bi koštao alat po meri." },
  { q: "Koliko Excel tabela sadrži greške?", a: "U revizijama 54 poslovne tabele koje je analizirao prof. Raymond Panko, 49 (91%) imalo je značajne greške. To su uglavnom tabele većih organizacija, pa je to obrazac, a ne pravilo za svaku tabelu." },
  { q: "Kako da izračunam koliko me koštaju greške u tabeli?", a: "Izbrojte situacije prošlog meseca kada evidencija nije odgovarala stvarnosti, procenite cenu jedne takve situacije i izračunajte: broj grešaka mesečno × cena jedne greške × 12. To je vaš godišnji gubitak." },
  { q: "Kada treba preći sa Excela na softver po meri?", a: "Kada u istoj tabeli radi više ljudi, kada se stanje bar jednom nije poklopilo sa stvarnošću ili kada ste isporučili ili fakturisali po staroj ceni. Dva ili više odgovora „da“ na test od pet pitanja znači da je vreme." },
  { q: "Da li softver po meri sprečava sve greške?", a: "Ne. Ljudi i dalje unose podatke. Ali alat proverava unos, drži cenu na jednom mestu, pamti ko je šta promenio i ne dozvoljava da jedna osoba prepiše tuđi unos." },
  { q: "Moram li da odbacim Excel kada uvedem softver po meri?", a: "Ne. Najčešće se pokriva samo mesto na kome se gubi vreme ili posao, a ostalo ostaje kako jeste. Postojeći program ili tabela mogu da se zadrže i povežu." },
];

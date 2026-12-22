// src/SoftverPoMeri.jsx — the /softver-po-meri landing page.
//
// Redesigned 19.12.2026 (Milos): the page opens with a scroll-driven story in
// which a small company grows one module at a time — customers and items, order,
// delivery and invoice, stock and purchasing, costs, delivery dates — and ends
// with "Šta vas danas najviše koči?", which pre-fills the form.
//   • text, cards and structure  → this file (so they are prerendered)
//   • movement and the drawing   → src/softver-scena.js
//   • styles                     → src/softver.css (own chunk, all under .swp)
//
// This ONE page sells both offers: website building (#sajt) and custom software
// (#prica). The URL stays /softver-po-meri — it is indexed and linked; every
// on-site hint (src/WebsitePromo.jsx, ProCTA, BlogSoftwareCTA) leads here.
// Figures in #sajt come from WEB_STATS in WebsitePromo.jsx — read the accuracy
// rules there before editing. The case study (#prica) states only what the
// client project really delivered: no invented figures, no client quote.
//
// App.jsx drops the sidebar and topbar on this route, so the page brings its own
// header and footer. The footer links are the crawlable way back into the site.
//
// ⚠️ SPLIT OUT OF lead.jsx DELIBERATELY. This route is lazy-loaded, but lead.jsx
// is ALSO statically imported by App.jsx (LeadModalHost, LEAD_PATH) and Blog.jsx
// (BlogSoftwareCTA). Vite therefore cannot move a lazily-imported lead.jsx into
// its own chunk — it warns "dynamically imported but also statically imported"
// and folds the WHOLE landing page into the main bundle, shipping it to every
// visitor of the payroll calculator.
//
// Keep it that way: nothing may statically import this file or softver-scena.js.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigationType } from "react-router-dom";
import { useSeo } from "./seo.jsx";
import { track, trackOnce } from "./track.js";
import { LEAD_PATH, CONTACT_EMAIL, useLeadForm, LeadFormContent } from "./lead.jsx";
import { WEB_STATS, StatsSource } from "./WebsitePromo.jsx";
import { mountScena, CAPS, MARKS, FREE } from "./softver-scena.js";
import "./softver.css";

// ── CONTENT ──────────────────────────────────────────────────────────────────

const FAQ = [
  {
    q: "Šta je softver po meri i čemu služi maloj firmi?",
    a: "Softver po meri je alat napravljen za način na koji vaša firma stvarno radi, a ne obrnuto. Najčešće zamenjuje Excel tabele i beležnice: evidencija porudžbina i radnih naloga, spisak kupaca, zaliha i izveštaj za vlasnika, uz prava pristupa po ulozi.",
  },
  {
    q: "Mogu li da naručim i sajt i poslovni softver kod istog izvođača?",
    a: "Da. Počnete sajtom koji donosi upite, a kasnije se na isti sajt dodaju katalog, poručivanje ili alat po meri. Jedna osoba radi i jedno i drugo, pa nema prepričavanja između agencije i programera.",
  },
  {
    q: "Zašto softver po meri, a ne gotov program ili Excel?",
    a: "Gotov program često traži da se prilagodite njemu, a Excel puca kada ga koristi više ljudi. Alat po meri pokriva samo ono mesto na kom se gubi vreme ili se posao zagubi, a ostalo ostavlja kako jeste.",
  },
  {
    q: "Koliko košta izrada sajta za firmu?",
    a: "Zavisi od obima — predstavljanje firme na nekoliko strana nije isto što i katalog proizvoda ili onlajn poručivanje. Zato posle prvog razgovora dobijate grubu procenu opsega i cene. Taj korak je besplatan i ni na šta vas ne obavezuje.",
  },
  {
    q: "Već imamo sajt, ali je zastareo. Da li mora sve ispočetka?",
    a: "Ne nužno. Prvo pogledam šta postoji. Adresa sajta (domen) i sadržaj koji vredi po pravilu ostaju, a menja se ono što koči: brzina, prikaz na telefonu, preglednost i put do kontakta.",
  },
  {
    q: "Treba li nam sajt ako već imamo stranicu na društvenim mrežama?",
    a: "Stranica na društvenoj mreži je korisna, ali nije vaša — pravila i vidljivost određuje platforma. Sajt je mesto koje vi kontrolišete: ponuda, cene i kontakt stoje onako kako ste ih vi postavili, i nalaze se i preko pretraživača.",
  },
  {
    q: "Koliko košta softver po meri za malu firmu?",
    a: "Zavisi od obima — nije isto pokriti evidenciju porudžbina i napraviti kompletan sistem. Zato posle prvog razgovora dobijate popis zahteva po prioritetu i grubu procenu opsega i cene. Taj korak je besplatan i ni na šta vas ne obavezuje.",
  },
  {
    q: "Koliko traje izrada?",
    a: "Radi se u fazama. Prvi deo koji stvarno možete da koristite obično je gotov za nekoliko nedelja, a ne tek na kraju projekta. Tako se greške vide rano, dok su još jeftine za ispravku.",
  },
  {
    q: "Možemo li da zamenimo Excel tabelu kojom sad vodimo evidenciju?",
    a: "To je najčešći povod za poziv. Excel radi dok ga koristi jedan čovek; problem počinje kada istu tabelu otvara više ljudi, kada je neko slučajno prepiše i kada niko ne zna koja je verzija poslednja. Alat po meri zadržava logiku koju ste već razradili u tabeli, ali dodaje ono što Excel ne može: istovremeni rad više ljudi, prava pristupa i istoriju izmena.",
  },
  {
    q: "Radimo sa radnim nalozima u proizvodnji. Da li i to pokrivate?",
    a: "Da. Evidencija radnih naloga je isti problem kao evidencija porudžbina — nalog uđe, prođe kroz nekoliko ruku i negde se izgubi. Radionica dobija svoju radnu listu, vlasnik pregled šta je otvoreno i šta kasni, a ko vidi cene određujete vi.",
  },
  {
    q: "Šta se dešava posle isporuke — ko održava alat?",
    a: "Ja. Zakon se menja, proces se menja i firma raste, pa alat mora da prati. Dogovaramo se unapred kako izgleda podrška posle isporuke da ne biste ostali sa softverom koji niko ne dira.",
  },
  {
    q: "Već koristimo neki program i Excel. Da li sve moramo da menjamo?",
    a: "Najčešće ne. Ima smisla pokriti samo mesto na kome se gubi vreme ili se posao zagubi, a ostalo ostaviti kako jeste. Postojeći program se u većini slučajeva može zadržati i povezati.",
  },
  {
    q: "Da li radite samo za firme iz Srbije?",
    a: "Ne. Razgovori i rad idu online, tako da lokacija nije prepreka. Radim na srpskom, engleskom i nemačkom.",
  },
  {
    q: "Gde se čuvaju podaci naše firme?",
    a: "U vašem sistemu, na serveru koji vi birate. Podaci koje unesete u ovaj kalkulator na sajtu se nigde ne šalju — obračun se u celosti odvija u vašem pregledaču.",
  },
];

// The last slide. `id` is the fixed label sent to analytics (flow_pick in
// src/track.js), `lots` are the modules that light up in the scene.
const PICKS = [
  { id: "porudzbine", label: "Porudžbine se gube", lots: ["kupci", "firma"], answer: "Počeli bismo od spiska kupaca i jedne liste porudžbina, sa statusom i odgovornom osobom." },
  { id: "fakture", label: "Fakture kasne", lots: ["isporuke", "fakture"], answer: "Počeli bismo od isporuke iz koje faktura nastaje bez ponovnog kucanja." },
  { id: "zalihe", label: "Ne znam šta imam na stanju", lots: ["artikli", "zalihe", "nabavka"], answer: "Počeli bismo od spiska artikala i zaliha, pa dodali predlog nabavke." },
  { id: "zarada", label: "Ne znam koliko zarađujem", lots: ["artikli", "troskovi"], answer: "Počeli bismo od toga koliko vas jedan artikal stvarno košta." },
  { id: "rokovi", label: "Probijamo rokove", lots: ["firma", "zalihe", "rokovi"], answer: "Počeli bismo od porudžbina i zaliha, jer bez njih nijedan rok nije pouzdan." },
  { id: "sajt", label: "Kupci me ne nalaze", lots: ["sajt"], answer: "Počeli bismo od sajta koji predstavlja ponudu i dovodi upite direktno vama." },
];

const ALSO = [
  ["Evidencija radnih naloga", "Od prijema do isporuke. Radionica dobija svoju listu, vi vidite šta kasni."],
  ["Zamena za zajedničku Excel tabelu", "Više ljudi radi istovremeno, uz prava pristupa i istoriju izmena."],
  ["Kalkulatori po vašim pravilima", "Cena, norma, utrošak materijala."],
  ["Izveštaji za vlasnika", "Šta je otvoreno, šta kasni, šta je naplaćeno."],
  ["Alati za knjigovodstvene agencije", "Obračun i evidencija za više klijenata na jednom mestu."],
  ["Automatizacija mesečnih poslova", "Dokumenti, izvoz i podsetnici bez ručnog rada."],
];

const DAYS = ["pon", "uto", "sre", "čet", "pet"];

// One row of a card: label on the left, value on the right. `s` is the data-s
// hook that softver-scena.js uses to fade the row in.
function Row({ label, s, children }) {
  return (
    <div className="swp-r" data-s={s}>
      <span>{label}</span>
      {children}
    </div>
  );
}

// ── THE SCROLL STORY ─────────────────────────────────────────────────────────
// memo: the scene owns the inline styles and numbers in here, so typing in the
// form below must not re-render it.
const Story = memo(function Story({ onPick }) {
  const root = useRef(null);
  const scena = useRef(null);
  const [pick, setPick] = useState(null);

  useEffect(() => {
    scena.current = mountScena(root.current, { onEnd: () => trackOnce("flow_end") });
    return () => scena.current.destroy();
  }, []);

  const choose = (p) => {
    const next = pick?.id === p.id ? null : p;
    setPick(next);
    scena.current?.setHot(next ? next.lots : []);
    if (next) track("flow_pick", next.id);
    onPick(next);
  };

  return (
    <section className="swp-tok" ref={root} aria-label="Kako od haosa nastaje sistem">
      <div className="swp-pin swp-idle" data-s="pin">
        <canvas data-s="canvas" aria-hidden="true" />

        <div className="swp-deck" data-s="deck">
          <div className="swp-beat" data-s="beat">
            <h1>Izrada sajta i softvera po meri za male firme u Srbiji</h1>
            <p>
              Treba vam sajt koji vam donosi upite ili poslovni softver koji zamenjuje svesku i Excel? Pravim oba, i jedno i drugo može da raste sa vašom firmom.
              Porudžbine stižu telefonom, na Viber i mejlom, a evidencija je u svesci i nečijoj glavi. Skrolujte i pogledajte kako od toga, deo po deo, pravim sistem.
            </p>
            <div className="swp-go">
              <a className="swp-btn" href="#kontakt" onClick={() => track("lead_form_open", "hero")}>Zakažite besplatan razgovor</a>
              <a className="swp-skip" href="#uloga">Preskočite animaciju</a>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Koliko kupaca zapravo imamo?”</h2>
            <p>
              Isti kupac je upisan tri puta, ista stolica dva puta. Prvo sređujem osnovu: svaki kupac i svaki
              artikal postoje jednom, sa tačnim podacima. Na tome stoji sve ostalo.
            </p>
            <div className="swp-card swp-two">
              <div>
                <div className="swp-dup" data-s="dup">KAFE LIPA</div>
                <div className="swp-dup" data-s="dup">Lipa (Mića)</div>
                <div className="swp-dup" data-s="dup">Kafe Lipa doo</div>
                <div className="swp-clean" data-s="clean">
                  <b className="swp-big">Kafe Lipa d.o.o.</b>
                  <div className="swp-note">Plaća za 15 dana<br />Dostava pre 10 h</div>
                </div>
              </div>
              <div>
                <div className="swp-dup" data-s="dup">stolica crna</div>
                <div className="swp-dup" data-s="dup">Bistro stol. C</div>
                <div className="swp-clean" data-s="clean">
                  <b className="swp-big">Stolica Bistro</b>
                  <div className="swp-note">Crna, komad<br />8.500 RSD</div>
                </div>
              </div>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Ko je preuzeo ovu porudžbinu?”</h2>
            <p>
              Telefon, Viber i mejl ulaze u istu listu. Svaka porudžbina ima broj, status i odgovornu osobu.
              Kupac i artikal se biraju iz spiska, pa se ništa ne kuca dvaput.
            </p>
            <div className="swp-card">
              <div className="swp-r" data-s="r2"><b className="swp-big">Porudžbina 1042</b><b className="swp-tag">Primljena</b></div>
              <Row s="r2" label="Kupac"><b>Kafe Lipa d.o.o.</b></Row>
              <Row s="r2" label="Stavka"><b>12 × Stolica Bistro</b></Row>
              <Row s="r2" label="Iznos"><b>102.000 RSD</b></Row>
              <Row s="r2" label="Stigla / vodi je"><b>Viber / Jelena</b></Row>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Da li je otišlo i da li je fakturisano?”</h2>
            <p>
              Iz porudžbine nastaje isporuka, a iz isporuke faktura. Vidite dokle je roba stigla, a faktura
              povlači podatke koji su već uneti.
            </p>
            <div className="swp-card">
              <Row label="Porudžbina 1042"><b>12 stolica</b></Row>
              <Row label="Isporuka"><b data-s="isp">Priprema se</b></Row>
              <Row s="r3" label="Faktura, osnovica"><b>102.000 RSD</b></Row>
              <Row s="r3" label="PDV 20%"><b>20.400 RSD</b></Row>
              <Row s="r3" label="Za naplatu"><b className="swp-big">122.400 RSD</b></Row>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Imamo li toga još na stanju?”</h2>
            <p>
              Svaka isporuka skida robu sa zaliha, a svaki prijem je dodaje. Kad stanje padne ispod minimuma koji
              ste odredili, sistem predloži nabavku.
            </p>
            <div className="swp-card">
              <Row label="Stolica Bistro, na stanju"><b className="swp-big"><i data-s="sta">22</i> kom</b></Row>
              <div className="swp-track"><i data-s="stb" /><em /></div>
              <div className="swp-key"><span>Crta je minimum: 15 komada</span></div>
              <Row s="nab" label="Predlog nabavke"><b>20 kom, stiže u četvrtak</b></Row>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Koliko me košta da prodam ovu stolicu?”</h2>
            <p>
              Promenljivi troškovi prate svaku stolicu. Stalni, kao zakup i plate, dele se na sve što prodate.
              Zato odgovor zavisi od količine.
            </p>
            <div className="swp-card">
              <Row label="Prodato mesečno"><b className="swp-big"><i data-s="kol">60</i> kom</b></Row>
              <div className="swp-stack">
                <i data-s="stk" className="swp-c1" /><i data-s="stk" className="swp-c2" /><i data-s="stk" className="swp-c3" /><i data-s="stk" className="swp-c4" />
                <em>cena 8.500</em>
              </div>
              <div className="swp-key">
                <span><i className="swp-c1" />nabavka 4.200</span>
                <span><i className="swp-c2" />dorada 900</span>
                <span><i className="swp-c3" />prevoz 500</span>
                <span><i className="swp-c4" />stalni <b data-s="sti">4.833</b></span>
              </div>
              <div className="swp-r swp-sum">
                <span>Košta <b data-s="uku">10.433</b> RSD</span>
                <b className="swp-big" data-s="rez">Gubitak 1.933 RSD</b>
              </div>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>„Kada mogu da isporučim?”</h2>
            <p>
              Hotel Breza traži 12 stolica. Sistem zna šta je na stanju, šta je obećano drugima i šta stiže, pa
              kupcu kažete rok koji možete da ispunite.
            </p>
            <div className="swp-card">
              <div className="swp-days">
                {DAYS.map((d, i) => (
                  <div key={d}><b data-s="dayn">{FREE[i]}</b><i data-s="day" />{d}</div>
                ))}
              </div>
              <div className="swp-key"><span>Slobodno za prodaju: 10 na stanju, minus 6 obećanih, plus 20 u četvrtak</span></div>
              <div className="swp-r swp-sum"><span>Odgovor kupcu</span><b className="swp-big" data-s="rok">12 stolica u četvrtak</b></div>
            </div>
          </div>

          <div className="swp-beat" data-s="beat">
            <h2>Šta vas danas najviše koči?</h2>
            <p>
              Ne morate sve odjednom. Svaki deo radi i sam, a sledeći se dodaje kad zatreba. Izaberite, pa
              pogledajte odakle bismo počeli.
            </p>
            <div className="swp-chips">
              {PICKS.map((p) => (
                <button key={p.id} type="button" aria-pressed={pick?.id === p.id} onClick={() => choose(p)}>{p.label}</button>
              ))}
            </div>
            <p className="swp-answer" aria-live="polite">{pick?.answer}</p>
            <div className="swp-go">
              <a className="swp-btn" href="#kontakt" onClick={() => track("lead_form_open", "flow")}>Zakažite besplatan razgovor</a>
            </div>
          </div>
        </div>

        <div className="swp-mini">Primer sa izmišljenom firmom, cene bez PDV-a</div>

        <div
          className="swp-rail" data-s="rail" role="slider" tabIndex={0} aria-orientation="vertical"
          aria-label="Pomeranje kroz priču" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-valuetext={CAPS[0]}
        >
          <i className="swp-fill" data-s="fill" />
          {MARKS.map((m) => <u key={m} style={{ top: `${m * 100}%` }} />)}
          <b className="swp-thumb" data-s="thumb">
            <svg viewBox="0 0 12 26" aria-hidden="true"><path d="M2 8l4-5 4 5M2 18l4 5 4-5" /></svg>
            <span data-s="label">Skrolujte</span>
          </b>
        </div>
      </div>
    </section>
  );
});

// ── LANDING PAGE ─────────────────────────────────────────────────────────────

export function SoftverPoMeriPage() {
  const { form, setForm, status, submit } = useLeadForm("page");
  const autoText = useRef("");

  // A visitor who clicks a promo halfway down an article must land on the first
  // slide, not in the middle of the story. Back/forward keeps the old position.
  const navType = useNavigationType();
  useLayoutEffect(() => {
    if (navType === "PUSH" && !window.location.hash) window.scrollTo(0, 0);
  }, [navType]);

  // The chosen problem becomes the first line of the enquiry, unless the visitor
  // has already written something of their own.
  const onPick = useRef((p) => {
    const text = p ? `Najviše nas koči: ${p.label.toLowerCase()}.` : "";
    const prev = autoText.current;
    autoText.current = text;
    setForm((f) => (!f.opis || f.opis === prev ? { ...f, opis: text } : f));
  }).current;

  useSeo({
    title: "Izrada sajta i poslovnog softvera po meri za firme — PlatniListić",
    description: "Izrada sajta za firmu i poslovnog softvera po meri u Srbiji: evidencija porudžbina, radni nalozi, zamena Excela. Prvi razgovor i gruba procena besplatni.",
    path: LEAD_PATH,
    faq: FAQ,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [{
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Početna", "item": "https://www.platnilistic.rs/" },
          { "@type": "ListItem", "position": 2, "name": "Sajtovi i softver po meri", "item": `https://www.platnilistic.rs${LEAD_PATH}` },
        ],
      }, {
      "@type": "Service",
      "name": "Izrada sajtova i softvera po meri za male firme",
      "serviceType": "Izrada veb-sajtova, poslovnih web aplikacija i internih alata",
      "areaServed": { "@type": "Country", "name": "Srbija" },
      "availableLanguage": ["sr", "en", "de"],
      "provider": {
        "@type": "Organization",
        "name": "PlatniListić",
        "url": "https://www.platnilistic.rs",
        "email": CONTACT_EMAIL,
      },
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Usluge",
        "itemListElement": [
          { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Izrada sajta za firmu" } },
          { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Poslovni softver po meri" } },
        ],
      },
      "description": "Izrada modernih veb-sajtova za firme i internih web aplikacija po meri za mala i srednja preduzeća: evidencija porudžbina i radnih naloga, šifarnik kupaca, prava pristupa po ulozi i izveštaji za vlasnika.",
      }],
    },
  });

  return (
    <div className="swp">
      <header className="swp-head">
        <Link className="swp-logo" to="/">PlatniListić</Link>
        <nav aria-label="Na ovoj strani">
          <a href="#uloga">Šta radim za vas</a>
          <a href="#prica">Priča projekta</a>
          <a href="#sajt">Izrada sajta</a>
          <a href="#cena">Cena</a>
          <a href="#pitanja">Pitanja</a>
        </nav>
        <a className="swp-btn" href="#kontakt" onClick={() => track("lead_form_open", "header")}>Razgovor</a>
      </header>

      <Story onPick={onPick} />

      <section className="swp-band" id="uloga">
        <div className="swp-in">
          <h2>Jedna osoba za posao i za softver</h2>
          <div className="swp-duo">
            <div>
              <h3>Prvo razumem kako firma radi</h3>
              <ul>
                <li>Prođem sa vama put od porudžbine do naplate i nađem gde se zaglavi.</li>
                <li>Sredim spisak kupaca i artikala, bez duplih upisa.</li>
                <li>Razdvojim stalne i promenljive troškove, da znate na čemu zarađujete.</li>
                <li>Poređam probleme po tome koliko vas koštaju.</li>
              </ul>
            </div>
            <div>
              <h3>Onda pravim alat koji to prati</h3>
              <ul>
                <li>Program radi u pregledaču, na telefonu i na računaru.</li>
                <li>Svako vidi svoj deo: radionica bez cena, knjigovođa fakture, vlasnik sve.</li>
                <li>Program koji već koristite najčešće ostaje i povezuje se.</li>
                <li>Posle isporuke alat održavam ja.</li>
              </ul>
            </div>
          </div>
          <p className="swp-who">
            Iza mene je više od deset godina rada na velikim poslovnim sistemima (SAP) u automobilskoj,
            farmaceutskoj i telekomunikacionoj industriji. Mala firma ne sme da plati takvu složenost, pa pravim
            najmanji alat koji rešava vaš problem.
          </p>
        </div>
      </section>

      <section className="swp-band swp-pale">
        <div className="swp-in">
          <h2>Kako počinjemo</h2>
          <ol className="swp-steps">
            <li>
              <h3>Razgovor od 30 do 45 minuta</h3>
              <p>Besplatan je. Ispričate mi kako posao teče, bez pripreme i bez obaveze.</p>
            </li>
            <li>
              <h3>Popis zahteva i procena</h3>
              <p>Dobijate šta bi sajt ili alat radio, poređano po prioritetu, uz grubu procenu obima i cene.</p>
            </li>
            <li>
              <h3>Izrada u fazama</h3>
              <p>Prvi upotrebljiv deo obično je gotov za nekoliko nedelja. Koristite ga dok se ostalo radi.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="swp-band swp-prica" id="prica">
        <div className="swp-in swp-story">
          <div>
            <div className="swp-fig">7</div>
            <p>zaposlenih u proizvodnoj firmi iz Srbije, kojoj je rast počeo da smeta</p>
          </div>
          <div>
            <h2>Porudžbina uđe, i niko je ne isprati</h2>
            <p>
              Porudžbine su stizale telefonom, preko Vibera i mejlom. Neko ih je zapisivao u svesku, neko u Excel,
              neko je pamtio. Dok ih je bilo dvadesetak mesečno, to je radilo. Kada je broj porastao, počele su da
              se gube.
            </p>
            <p>
              Nismo počeli od softvera, nego od pitanja: ko primi porudžbinu, šta se dešava posle toga i gde se
              najčešće zaglavi. Posle nekoliko sastanaka imali smo popis problema na dve strane. Iz njega je nastao
              alat:
            </p>
            <ul>
              <li>Jedna lista za sve porudžbine, sa statusom i odgovornom osobom</li>
              <li>Šifarnik kupaca, u koji se podaci unose jednom</li>
              <li>Prava pristupa po ulozi, za knjigovođu, radionicu i vlasnika</li>
              <li>Pregled za vlasnika: šta je otvoreno, šta kasni, šta je isporučeno</li>
            </ul>
            <p>
              Od tada se porudžbine više ne gube. Ime firme ne navodim, jer klijente ne objavljujem bez njihove
              dozvole.
            </p>
          </div>
        </div>
      </section>

      <section className="swp-band">
        <div className="swp-in">
          <h2>Poslovni softver po meri: šta sve mogu da napravim</h2>
          <ul className="swp-also">
            {ALSO.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
          </ul>
          <p className="swp-proof">
            Gotov alat možete da probate odmah: <Link to="/">kalkulator zarade</Link>,{" "}
            <Link to="/stope-doprinosa-2026">pregled stopa doprinosa</Link> i{" "}
            <Link to="/pausal">kalkulator za paušalce</Link> na ovom sajtu su moj rad.
          </p>
        </div>
      </section>

      <section className="swp-band swp-pale" id="sajt">
        <div className="swp-in">
          <h2>Izrada sajta za firmu: vaši kupci su već na internetu</h2>
          <div className="swp-stats">
            {WEB_STATS.map((s) => <div key={s.value}><b>{s.value}</b><span>{s.label}</span></div>)}
          </div>
          <StatsSource />
          <ul className="swp-web">
            <li>Ponuda, cene i kontakt dostupni su i kada ne radite.</li>
            <li>Sajt se brzo učitava i čita se na telefonu.</li>
            <li>Upiti stižu direktno vama, bez posrednika i provizije.</li>
            <li>Uredna struktura, naslovi i opisi, da ga pretraživači razumeju.</li>
            <li>Kasnije se na isti sajt dodaju katalog, poručivanje ili alat po meri.</li>
            <li>Ovaj sajt sam napravio na isti način.</li>
          </ul>
        </div>
      </section>

      <section className="swp-band" id="cena">
        <div className="swp-in">
          <h2>Cena izrade sajta i softvera po meri: od čega zavisi</h2>
          <p>
            Fiksan cenovnik bi bio nepošten, jer sajt od pet strana i sistem za porudžbine nisu isti posao.
            Cena zavisi od nekoliko stvari koje se jasno vide pre početka rada:
          </p>
          <ul className="swp-web">
            <li><b>Sajt:</b> broj strana, da li postoji katalog ili poručivanje, i da li tekstove i slike imate spremne.</li>
            <li><b>Softver:</b> koliko različitih ljudi radi u njemu, koje izveštaje vlasnik želi i da li se povezuje sa programom koji već imate.</li>
            <li><b>Održavanje:</b> kakva podrška vam treba posle isporuke.</li>
          </ul>
          <p>
            Posle prvog razgovora dobijate popis zahteva po prioritetu i grubu procenu opsega i cene, pre bilo kakve obaveze.{" "}
            <a href="#kontakt" onClick={() => track("lead_form_open", "cena")}>Zatražite procenu.</a>
          </p>
        </div>
      </section>

      <section className="swp-band swp-kontakt" id="kontakt" aria-labelledby="swp-form-title">
        <div className="swp-in swp-ask">
          <div>
            <h2 id="swp-form-title">Recite mi šta vam treba: sajt, alat ili oboje</h2>
            <p>
              Ostavite kontakt i kratko napišite čime se firma bavi. Javljam se u roku od 24 sata i dogovaramo
              termin koji vama odgovara.
            </p>
            <p>Ako posle razgovora zaključim da vam to ne treba, reći ću vam.</p>
          </div>
          <div className="swp-formcard">
            <LeadFormContent onSubmit={submit} form={form} setForm={setForm} status={status} />
          </div>
        </div>
      </section>

      <section className="swp-band" id="pitanja">
        <div className="swp-in swp-faq">
          <h2>Česta pitanja</h2>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="swp-foot">
        <b>PlatniListić</b>
        <Link to="/">Kalkulator zarade</Link>
        <Link to="/blog">Blog</Link>
        <Link to="/o-nama">O nama</Link>
        <Link to="/privatnost">Privatnost</Link>
        <Link to="/uslovi">Uslovi</Link>
      </footer>
    </div>
  );
}

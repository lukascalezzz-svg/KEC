import '../styles/legal.css';
import { h } from '../core/dom';
import { SITE } from '../config';
import { store } from '../core/store';
import { shieldIcon, helpIcon, trophyIcon } from '../core/art';
import { openConfirm } from '../core/modals';
import { toast } from '../core/ui';
import { sfx } from '../core/audio';

type Block = string | HTMLElement;
interface Section {
  id: string;
  title: string;
  body: Block[];
}

const p = (html: string) => h('p', { html });
const ul = (...items: string[]) => h('ul', ...items.map((i) => h('li', { html: i })));

function contactLine() {
  if (SITE.contactEmail)
    return p(`Za sva pitanja piši na <a href="mailto:${escapeHtml(encodeURI(SITE.contactEmail))}">${escapeHtml(SITE.contactEmail)}</a>.`);
  return p('Za sva pitanja koristi kontakt naveden na mestu gde je sajt objavljen.');
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const operatorName = () => (SITE.operator ? escapeHtml(SITE.operator) : 'operater sajta KEC');

function doc(host: HTMLElement, o: { kicker: string; title: string; icon: Element; lead: string; summary: string[]; sections: Section[] }) {
  const toc = h(
    'nav.lg-toc',
    { 'aria-label': 'Sadržaj' },
    ...o.sections.map((s, i) => h('a', { href: `#sec-${s.id}`, onclick: (e: Event) => jump(e, s.id) }, `${i + 1}. ${s.title}`)),
  );
  host.append(
    h(
      'article.legal',
      h(
        'header.lg-head',
        h('div.lg-ic', o.icon),
        h('div', h('a.back-link', { href: '#/' }, '← Salon'), h('h1.game-title', o.title), h('p.kicker', o.kicker)),
      ),
      h('p.lg-lead', o.lead),
      h('div.lg-summary', h('b', 'Ukratko'), h('ul', ...o.summary.map((s) => h('li', s)))),
      toc,
      ...o.sections.map((s, i) =>
        h('section.lg-sec', { id: `sec-${s.id}` }, h('h2', h('span.lg-num', String(i + 1).padStart(2, '0')), s.title), ...s.body),
      ),
      h('p.lg-updated.muted.small', `Poslednja izmena: ${SITE.legalUpdated}`),
    ),
  );
}

function jump(e: Event, id: string) {
  // hash je rezervisan za rutiranje, pa skrolujemo ručno
  e.preventDefault();
  document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ------------------------------ Privatnost ------------------------------ */

export function renderPrivacy(host: HTMLElement) {
  const wipe = h(
    'button.btn.lg-danger',
    {
      type: 'button',
      onclick: () =>
        openConfirm({
          title: 'Obrisati sve podatke?',
          text: store.pausedFor
            ? 'Brišu se balans, istorija, rekordi i seed-ovi. Aktivna pauza ostaje do isteka. Ovo ne može da se poništi.'
            : 'Brišu se balans, istorija, rekordi, podešavanja i seed-ovi iz ovog browsera. Ovo ne može da se poništi.',
          confirm: 'Obriši sve',
          danger: true,
          onConfirm: () => {
            store.wipeAll();
            location.reload();
          },
        }),
    },
    'Obriši sve moje podatke',
  );
  doc(host, {
    kicker: 'Pravni dokumenti',
    title: 'Politika privatnosti',
    icon: shieldIcon(),
    lead: 'KEC je napravljen tako da ne mora ništa da zna o tebi. Nema registracije ni naloga, a podaci o igri ne napuštaju tvoj uređaj.',
    summary: [
      'Ne prikupljamo lične podatke i nemamo server koji ih prima.',
      'Nema kolačića za praćenje, analitike, reklama ni piksela trećih strana.',
      'Balans, istorija i podešavanja čuvaju se samo u tvom browseru (localStorage).',
      'Sve možeš da obrišeš jednim klikom, na dnu ove strane.',
    ],
    sections: [
      {
        id: 'rukovalac',
        title: 'Ko je odgovoran',
        body: [
          p(
            `Sajtom upravlja ${operatorName()}. Pošto KEC ne prikuplja podatke o ličnosti, ne postoji baza korisnika koju bi neko mogao da obrađuje, prodaje ili izgubi.`,
          ),
          contactLine(),
        ],
      },
      {
        id: 'podaci',
        title: 'Šta se čuva i gde',
        body: [
          p('Da bi igra radila, browser na tvom uređaju pamti sledeće (lokalno skladište, <code>localStorage</code>):'),
          h(
            'div.lg-table',
            row('kec.state.v1', 'Balans žetona, istorija poslednjih 250 opklada, rekordi, podešavanje zvuka, potvrda punoletstva, vreme dnevne nagrade, podsetnik i pauza.'),
            row('kec.fair.v1', 'Server seed, heš server seed-a, tvoj client seed i nonce. Oni služe za proveru poštenja ishoda.'),
          ),
          p('Ovi podaci se <b>nikada ne šalju</b> nama ni bilo kome drugom. Ne sadrže ime, e-mail, broj telefona ni bilo šta po čemu bi mogao da budeš identifikovan.'),
        ],
      },
      {
        id: 'kolacici',
        title: 'Kolačići',
        body: [
          p(
            'KEC ne koristi kolačiće. Lokalno skladište iz prethodne tačke je neophodno za funkciju koju si sam zatražio (da igra pamti tvoj balans), zato ne tražimo posebnu saglasnost niti prikazujemo baner za kolačiće.',
          ),
        ],
      },
      {
        id: 'hosting',
        title: 'Hosting i tehnički logovi',
        body: [
          p(
            'Sajt je statičan i isporučuje ga hosting provajder. Kao i svaki web server, provajder može kratkotrajno da beleži tehničke podatke o zahtevima (IP adresu, tip browsera, vreme i traženi fajl) radi bezbednosti i isporuke sadržaja. Te logove ne koristimo za praćenje niti za profilisanje.',
          ),
        ],
      },
      {
        id: 'trece-strane',
        title: 'Treće strane',
        body: [
          p(
            'Svi fajlovi, uključujući fontove, ilustracije i zvukove, isporučuju se sa istog domena. Ne učitavamo ništa sa Google Fonts-a, CDN-ova, društvenih mreža ni reklamnih mreža. Politika bezbednosti sadržaja (CSP) tehnički zabranjuje browseru da se poveže sa bilo kojim drugim serverom.',
          ),
        ],
      },
      {
        id: 'prava',
        title: 'Tvoja prava',
        body: [
          p(
            'Prema Zakonu o zaštiti podataka o ličnosti Republike Srbije i Opštoj uredbi EU o zaštiti podataka (GDPR) imaš pravo na pristup, ispravku, brisanje i prenosivost podataka, kao i pravo na prigovor.',
          ),
          p(
            'Pošto se svi podaci nalaze samo na tvom uređaju, ta prava ostvaruješ direktno: istoriju vidiš na strani „Istorija“, a sve brišeš dugmetom ispod ili brisanjem podataka sajta u podešavanjima browsera.',
          ),
          p('Ako smatraš da su ti prava povređena, možeš podneti pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti.'),
        ],
      },
      {
        id: 'maloletni',
        title: 'Maloletna lica',
        body: [p('KEC je namenjen isključivo punoletnim osobama (18+). Pri prvoj poseti tražimo potvrdu punoletstva.')],
      },
      {
        id: 'bezbednost',
        title: 'Bezbednost',
        body: [
          ul(
            'Stroga politika bezbednosti sadržaja (CSP): izvršava se samo kod sa ovog domena, bez <code>eval</code>-a i inline skripti.',
            'HTTPS sa HSTS-om, zabrana ugrađivanja u tuđe stranice (clickjacking) i isključene dozvole za kameru, mikrofon, lokaciju i plaćanja.',
            'Svi podaci iz lokalnog skladišta se proveravaju pre upotrebe. Oštećene ili ručno izmenjene vrednosti se odbacuju.',
          ),
        ],
      },
      {
        id: 'izmene',
        title: 'Izmene politike',
        body: [p('Ako se politika promeni, nova verzija i datum izmene biće objavljeni na ovoj strani.')],
      },
    ],
  });
  host.querySelector('.legal')!.append(h('div.lg-wipe', h('div', h('b', 'Obriši sve podatke'), h('p.muted.small', 'Vraća KEC u početno stanje u ovom browseru.')), wipe));
  return () => {};
}

function row(key: string, text: string) {
  return h('div.lg-row', h('code', key), h('span', text));
}

/* -------------------------------- Uslovi -------------------------------- */

export function renderTerms(host: HTMLElement) {
  doc(host, {
    kicker: 'Pravni dokumenti',
    title: 'Uslovi korišćenja',
    icon: trophyIcon(),
    lead: 'Korišćenjem sajta KEC prihvataš ove uslove. Napisani su jasno i bez sitnih slova.',
    summary: [
      'KEC je zabava za punoletne sa virtuelnim žetonima.',
      'Žetoni nemaju novčanu vrednost i ne mogu se kupiti, prodati ni isplatiti.',
      'Ovo nije priređivanje igara na sreću za pravi novac.',
    ],
    sections: [
      {
        id: 'usluga',
        title: 'Šta je KEC',
        body: [
          p(
            `KEC je besplatna zabavna aplikacija u kojoj ${operatorName()} nudi simulacije kazino igara (blackjack, rulet, video poker, Mines, penali, kuglanje i slot) sa virtuelnim žetonima.`,
          ),
        ],
      },
      {
        id: 'uslovi',
        title: 'Ko sme da koristi',
        body: [p('Sajt smeju da koriste samo osobe koje imaju najmanje 18 godina i kojima je ovakav sadržaj dozvoljen po propisima zemlje u kojoj se nalaze.')],
      },
      {
        id: 'zetoni',
        title: 'Virtuelni žetoni',
        body: [
          ul(
            'Žetoni postoje samo u tvom browseru i <b>nemaju nikakvu novčanu ni tržišnu vrednost</b>.',
            'Ne mogu se kupiti, uplatiti, prodati, preneti drugoj osobi niti zameniti za novac, robu ili usluge.',
            'Svaka ponuda trećih lica da kupe ili prodaju KEC žetone je prevara i nije povezana sa nama.',
            'Balans može da se izgubi brisanjem podataka browsera ili prelaskom na drugi uređaj.',
          ),
        ],
      },
      {
        id: 'nije-kockanje',
        title: 'Nije kockanje na pravi novac',
        body: [
          p(
            'Pošto se ništa ne uplaćuje i ništa ne isplaćuje, KEC nije priređivanje igara na sreću u smislu propisa o igrama na sreću. Uspeh u KEC-u ne znači uspeh u pravim igrama na sreću.',
          ),
        ],
      },
      {
        id: 'posteno',
        title: 'Poštenje i isplate',
        body: [
          p(
            'Ishodi se određuju kriptografski (HMAC-SHA256) i mogu se proveriti preko panela „Provably fair“. Objavljeni RTP je teorijski prosek na veoma velikom broju igara, a kratkoročni rezultati mogu značajno da odstupaju.',
          ),
        ],
      },
      {
        id: 'zabrane',
        title: 'Zabranjeno ponašanje',
        body: [
          ul(
            'Ometanje rada sajta, pokušaji neovlašćenog pristupa i automatizovani napadi.',
            'Predstavljanje KEC-a kao igre na pravi novac ili prodaja žetona.',
            'Kopiranje dizajna, maskote i koda radi objavljivanja kao tuđeg proizvoda.',
          ),
        ],
      },
      {
        id: 'svojina',
        title: 'Intelektualna svojina',
        body: [
          p(
            'Dizajn, maskota Keca, ilustracije, zvukovi i tekstovi pripadaju operateru sajta. Fontovi Exo 2 i Manrope koriste se pod licencom SIL Open Font License.',
          ),
        ],
      },
      {
        id: 'odgovornost',
        title: 'Ograničenje odgovornosti',
        body: [
          p(
            'Sajt se pruža „kakav jeste“. Trudimo se da radi bez greške, ali ne garantujemo neprekidan rad. U meri u kojoj zakon dozvoljava, ne odgovaramo za gubitak virtuelnih žetona ili istorije.',
          ),
        ],
      },
      {
        id: 'pravo',
        title: 'Merodavno pravo i izmene',
        body: [
          p('Na ove uslove primenjuje se pravo Republike Srbije. Uslovi se mogu menjati, a nova verzija važi od objavljivanja na ovoj strani.'),
          contactLine(),
        ],
      },
    ],
  });
  return () => {};
}

/* --------------------------- Odgovorno igranje -------------------------- */

export function renderResponsible(host: HTMLElement) {
  doc(host, {
    kicker: 'Igraj pametno',
    title: 'Odgovorno igranje',
    icon: helpIcon(),
    lead: 'KEC je napravljen za zabavu. Ako igra prestane da bude zabavna, pravo je vreme za pauzu, i ovde su alati za to.',
    summary: [
      'Postavi podsetnik koji te obaveštava koliko dugo igraš.',
      'Uzmi pauzu od 24 sata, 7 ili 30 dana. Igre ostaju zaključane do isteka.',
      'Ako igra utiče na tvoj život, potraži pomoć. To nije sramota.',
    ],
    sections: [
      {
        id: 'alati',
        title: 'Tvoji alati',
        body: [controls()],
      },
      {
        id: 'znaci',
        title: 'Znaci upozorenja',
        body: [
          p('Iskreno odgovori sebi na ova pitanja:'),
          ul(
            'Igraš duže nego što si planirao?',
            'Pokušavaš da „vratiš“ izgubljeno?',
            'Zanemaruješ obaveze, san ili ljude oko sebe zbog igre?',
            'Osećaš nemir ili razdražljivost kad ne igraš?',
            'Kriješ od drugih koliko igraš?',
          ),
          p('Ako je odgovor na bar jedno pitanje „da“, napravi pauzu i razgovaraj sa nekim kome veruješ.'),
        ],
      },
      {
        id: 'saveti',
        title: 'Saveti',
        body: [
          ul(
            'Unapred odredi koliko dugo igraš i drži se toga.',
            'Ne igraj kad si umoran, pod stresom ili pod uticajem alkohola.',
            'Rezultat svake runde je nezavisan. „Sreća koja kreće“ ne postoji.',
            'Kuća uvek ima matematičku prednost. RTP ispod 100% znači da se na duže staze gubi.',
          ),
        ],
      },
      {
        id: 'pomoc',
        title: 'Gde potražiti pomoć',
        body: [
          p(
            'Problematično kockanje je priznat zdravstveni problem i leči se. Prvi korak može biti razgovor sa izabranim lekarom, koji te može uputiti psihijatru ili psihologu.',
          ),
          ul(
            'Anonimni kockari (Gamblers Anonymous): grupe podrške u mnogim zemljama, <a href="https://www.gamblersanonymous.org" target="_blank" rel="noopener noreferrer">gamblersanonymous.org</a>',
            'GamCare: saveti i informacije na engleskom, <a href="https://www.gamcare.org.uk" target="_blank" rel="noopener noreferrer">gamcare.org.uk</a>',
          ),
        ],
      },
    ],
  });
  return () => {};
}

function controls() {
  const box = h('div.lg-controls');
  const render = () => {
    const paused = store.pausedFor;
    const seg = h(
      'div.seg',
      ...[
        [0, 'Isključen'],
        [15, '15 min'],
        [30, '30 min'],
        [60, '60 min'],
      ].map(([v, label]) =>
        h(
          'button',
          {
            type: 'button',
            class: store.realityMins === v ? 'on' : '',
            onclick: () => {
              store.realityMins = v as number;
              sfx.click();
              toast(v ? `Podsetnik na svakih ${v} minuta.` : 'Podsetnik je isključen.');
              render();
            },
          },
          label as string,
        ),
      ),
    );
    const pauseBtn = (label: string, ms: number) =>
      h(
        'button.btn',
        {
          type: 'button',
          onclick: () =>
            openConfirm({
              title: `Pauza: ${label}?`,
              text: 'Sve igre će biti zaključane do isteka pauze. Pauza se ne može skratiti ni poništiti.',
              confirm: 'Zaključaj igre',
              danger: true,
              onConfirm: () => {
                store.pause(ms);
                toast('Pauza je aktivna. Vidimo se kasnije.', 'win');
                render();
              },
            }),
        },
        label,
      );
    box.replaceChildren(
      h('div.lg-ctrl', h('div', h('b', 'Podsetnik na vreme'), h('p.muted.small', 'Tokom igre se pojavljuje prozor sa vremenom igranja i rezultatom sesije.')), seg),
      h(
        'div.lg-ctrl',
        h(
          'div',
          h('b', 'Pauza (samoisključenje)'),
          h('p.muted.small', paused ? `Pauza je aktivna još ${fmtDuration(paused)}.` : 'Zaključaj sve igre na određeno vreme. Pauza se ne može skratiti.'),
        ),
        h('div.lg-pause', pauseBtn('24 sata', 864e5), pauseBtn('7 dana', 7 * 864e5), pauseBtn('30 dana', 30 * 864e5)),
      ),
    );
  };
  render();
  return box;
}

export function fmtDuration(ms: number) {
  const m = Math.ceil(ms / 60000);
  if (m < 60) return `${m} min`;
  const hrs = Math.floor(m / 60);
  if (hrs < 48) return `${hrs} h ${m % 60} min`;
  return `${Math.ceil(hrs / 24)} dana`;
}

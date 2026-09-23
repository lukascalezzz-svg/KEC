# Bezbednost

## Model pretnji

KEC je **statičan sajt bez servera, baze i naloga**. Ne postoji korisnička baza koja bi mogla da procuri,
nema lozinki, plaćanja ni ličnih podataka. Napadaču ostaju tri realne mete:

| Pretnja | Zaštita |
| --- | --- |
| Ubacivanje tuđeg koda (XSS) | Stroga CSP (`script-src 'self'`, bez `eval`-a i inline skripti). Nijedan podatak iz lokalnog skladišta ili unosa ne ide u HTML, sve se ispisuje kao tekst. |
| Ugrađivanje sajta u tuđu stranicu (clickjacking) | `frame-ancestors 'none'` i `X-Frame-Options: DENY` |
| Presretanje saobraćaja | HTTPS uz HSTS (2 godine, `preload`) i `upgrade-insecure-requests` |
| Učitavanje sa tuđih servera | Svi fajlovi, uključujući fontove, dolaze sa istog domena; CSP blokira sve ostalo (`connect-src 'self'`) |
| Zloupotreba API-ja browsera | `Permissions-Policy` isključuje kameru, mikrofon, lokaciju, plaćanja, USB i senzore |
| Pokvareno ili ručno izmenjeno lokalno stanje | `src/logic/sanitize.ts` proverava svaki podatak pri učitavanju; nevalidno se odbacuje (pokriveno testovima) |
| Ranjive zavisnosti | Runtime zavisnosti su samo fontovi. CI pokreće `npm audit` pri svakom push-u |

Zaglavlja su definisana u `vercel.json` (Vercel) i `public/_headers` (Netlify, Cloudflare Pages).
CSP je dodatno ugrađena kao `<meta>` u `index.html` pri buildu, pa važi i na hostingu koji ne podržava zaglavlja (npr. GitHub Pages).

## Šta je van dometa demo verzije

Balans i server seed se nalaze u browseru igrača. Igrač koji otvori developer alate može da promeni
**svoj sopstveni** balans. To ne utiče ni na koga drugog, jer žetoni nemaju vrednost i nigde se ne šalju.

Za verziju sa pravim novcem ili rang listom potreban je server koji je jedini izvor istine:
- balans i opklade se vode isključivo na serveru
- server seed se nikada ne šalje klijentu pre rotacije
- nalozi, zaštita od ponovljenih zahteva, rate limiting
- licenca Uprave za igre na sreću i KYC

## Prijava ranjivosti

Ranjivost prijavi privatno, na kontakt naveden u Politici privatnosti na sajtu, a ne javnim issue-om.

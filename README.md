# KEC — Game salon

Online game salon sa sedam igara, jednim balansom i ishodima koje igrač može sam da proveri.
**Demo sa virtuelnim žetonima**: nema uplata, isplata ni pravog novca.

| Igra | Tip | RTP |
| --- | --- | --- |
| Blackjack | sto, beskonačan špil, S17, BJ 3:2, split i dupliranje | 99,4% |
| Evropski rulet | jedna nula, pun sto (uspravan na telefonu) | 97,3% |
| Video poker | Jacks or Better 9/6 | 99,5% |
| Mines | 5×5, 1–24 mina, isplata u bilo kom trenutku | 99% |
| Penali | do 5 šuteva, lestvica ×1,45 → ×7,36 | 97% |
| Kuglanje | jedan frejm, tri stila bacanja sa javnim šansama | 97% |
| Zlatni kec | slot, 5 rolni, 10 linija, džoker | 95,8% |

Uz igre: dnevna nagrada, lični rekordi, istorija opklada sa nonce-om i hešom, provera punoletstva,
podsetnik na vreme igranja, samoisključenje (24 h / 7 / 30 dana), politika privatnosti, uslovi korišćenja
i strana o odgovornom igranju.

## Objavljivanje (checklist)

1. **Postavi promenljive okruženja** u podešavanjima hostinga (vidi `.env.example`):
   - `VITE_SITE_URL`: pun URL sajta, zbog slike za deljenje na mrežama i `sitemap.xml`
   - `VITE_OPERATOR_NAME` i `VITE_CONTACT_EMAIL`: ko upravlja sajtom i kontakt, prikazuju se u politici privatnosti i uslovima
2. **Poveži repozitorijum** sa Vercel-om ili Netlify-om. Build komanda je `npm run build`, izlaz je `dist/`.
   Bezbednosna zaglavlja su već podešena (`vercel.json`, `public/_headers`).
3. Posle objavljivanja proveri zaglavlja na [securityheaders.com](https://securityheaders.com); očekivana ocena je A+.

## Razvoj

```bash
npm install
npm run dev       # razvojni server
npm test          # 21 test: pravila igara, isplate, RTP, kriptografija, validacija podataka
npm run build     # typecheck + produkcioni build u dist/
npm run rtp       # izveštaj o RTP-u svih igara
npm run assets    # ponovo generiše og.png i ikone (potreban Chromium: CHROME_PATH=...)
```

CI (GitHub Actions) pri svakom push-u pokreće typecheck, testove, build i `npm audit`.

## Provably fair

Svaki ishod je `HMAC-SHA256(serverSeed, "clientSeed:nonce:runda")`, pretvoren u brojeve iz `[0, 1)`.
Heš server seed-a je vidljiv pre opklade. Rotacijom se seed otkriva, a alat za proveru
(štit u zaglavlju) ponovo izračunava iste brojeve. Test u `tests/fair.test.ts` potvrđuje da se
rezultat poklapa sa nezavisnom HMAC implementacijom u Node-u.

## Bezbednost i privatnost

Sajt ne prikuplja lične podatke i nema server. Sve se čuva u browseru igrača i proverava se pri učitavanju.
Stroga CSP, HSTS i zaštita od ugrađivanja; detalji i model pretnji su u [SECURITY.md](SECURITY.md).

## Struktura

```
src/
  logic/     čista pravila igara i provera podataka — bez DOM-a, pokriveno testovima
  core/      balans, provably fair, zvuk (WebAudio), UI komponente, SVG ilustracije, modali
  games/     prikaz i animacije svake igre
  pages/     lobi, istorija, pravne strane
  styles/    dizajn sistem + CSS po igri (učitava se tek kad se igra otvori)
tests/       node:test testovi
scripts/     RTP izveštaj i generator slika
```

Bez framework-a: TypeScript, Vite, SVG i Canvas. Ilustracije i maskota Keca su originalni SVG,
zvukovi se sintetišu u WebAudio. Fontovi Exo 2 i Manrope (SIL OFL) se isporučuju sa istog domena.

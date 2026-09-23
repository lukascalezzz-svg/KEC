# KEC — Game salon

Online kazino sa sedam igara, jednim balansom i ishodima koje igrač može sam da proveri.
**Demo sa virtuelnim žetonima**: nema uplata, isplata ni pravog novca.

| Igra | Tip | RTP |
| --- | --- | --- |
| Blackjack | sto, beskonačan špil, S17, BJ 3:2, split i dupliranje | 99,4% |
| Evropski rulet | jedna nula, pun sto sa unutrašnjim i spoljnim opkladama | 97,3% |
| Video poker | Jacks or Better 9/6 | 99,5% |
| Mines | 5×5, 1–24 mina, isplata u bilo kom trenutku | 99% |
| Penali | do 5 šuteva, lestvica ×1,45 → ×7,36 | 97% |
| Kuglanje | jedan frejm, tri stila bacanja sa javnim šansama | 97% |
| Zlatni kec | slot, 5 rolni, 10 linija, džoker | 95,8% |

## Pokretanje

```bash
npm install
npm run dev       # razvojni server
npm run build     # typecheck + produkcioni build u dist/
npm test          # proračun RTP-a (slot se računa tačno, nabrajanjem svih kombinacija)
```

`dist/` je statički sajt i može da se postavi bilo gde (Vercel, Netlify, GitHub Pages).

## Provably fair

Svaki ishod je `HMAC-SHA256(serverSeed, "clientSeed:nonce:runda")`, pretvoren u brojeve iz `[0, 1)`.
Heš server seed-a je vidljiv pre opklade. Rotacijom se seed otkriva, a alat za proveru
(štit u zaglavlju) ponovo izračunava iste brojeve. U demo verziji seed živi u browseru;
u produkciji bi bio na serveru.

## Struktura

```
src/
  core/      balans (store), provably fair, zvuk (WebAudio), UI komponente, SVG ilustracije
  games/     po jedan modul za svaku igru + čista logika slota (slotsLogic.ts)
  pages/     lobi i istorija opklada
  styles/    dizajn sistem + CSS po igri (učitava se tek kad se igra otvori)
scripts/rtp.ts   provera isplatnih tabela
```

Bez framework-a: TypeScript, Vite, SVG i Canvas. Ilustracije i maskota su originalni SVG,
zvukovi se sintetišu u WebAudio. Nema eksternih slika ni audio fajlova.

## Odgovorno igranje

18+. Žetoni nemaju novčanu vrednost. Kada balans padne ispod 100, može da se dopuni.
Nedovršene runde se pošteno završavaju i kad igrač napusti igru.

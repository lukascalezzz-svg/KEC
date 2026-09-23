/**
 * Podaci o operateru sajta. Popunjavaju se pri buildu preko okruženja
 * (npr. u podešavanjima projekta na Vercelu/Netlify-u), bez menjanja koda:
 *
 *   VITE_SITE_URL=https://kec.example        → apsolutni linkovi za deljenje i sitemap
 *   VITE_OPERATOR_NAME="Ime i prezime / firma"
 *   VITE_CONTACT_EMAIL=kontakt@domen.rs      → kontakt u politici privatnosti i uslovima
 */
export const SITE = {
  name: 'KEC',
  url: (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, ''),
  operator: import.meta.env.VITE_OPERATOR_NAME ?? '',
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL ?? '',
  /** Datum poslednje izmene pravnih dokumenata. */
  legalUpdated: '23. septembar 2026.',
};

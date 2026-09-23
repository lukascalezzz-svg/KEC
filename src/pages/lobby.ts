import { h, svg } from '../core/dom';
import { gameIcon, mascot, giftIcon, trophyIcon, helpIcon, shieldIcon } from '../core/art';
import { store, DAILY_AMOUNT } from '../core/store';
import { money, timeAgo, whole } from '../core/format';
import { GAMES, gameById } from '../games/registry';
import { openDaily, openHowTo, openRecords, countdown } from '../core/modals';
import { sfx } from '../core/audio';

const TAG: Record<string, [string, string]> = {
  blackjack: ['TOP RTP', 'cool'],
  rulet: ['HOT', 'hot'],
  poker: ['×800', 'gold'],
  mines: ['HOT', 'hot'],
  penali: ['NOVO', 'new'],
  kuglanje: ['NOVO', 'new'],
  slotovi: ['JACKPOT', 'gold'],
};

const flame = () =>
  svg(`<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 1c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.8 1-3 2-3.5-.2 1.5.4 2.5 1.3 2.8C7 6 6.8 3.5 8 1z" fill="currentColor"/></svg>`);

export function renderLobby(host: HTMLElement) {
  /* ------------------------------- Banner ------------------------------- */
  const withClass = (el: SVGSVGElement, cls: string) => (el.classList.add(cls), el);
  const slides = [
    {
      cls: 'b-jackpot',
      kicker: 'Automat · 10 linija',
      title: 'Zlatni kec',
      text: 'Pet rolni i deset linija. Kec pik zamenjuje sve i plaća do ×1.000 po liniji.',
      cta: 'Zavrti odmah',
      href: '#/slotovi',
      art: () => mascot('mascot banner-art'),
    },
    {
      cls: 'b-daily',
      kicker: 'Svakih 24 sata',
      title: `+${whole(DAILY_AMOUNT)} žetona`,
      text: 'Dnevna nagrada te čeka. Jedan klik i žetoni su na balansu.',
      cta: 'Preuzmi nagradu',
      action: openDaily,
      art: () => withClass(giftIcon(), 'banner-art'),
    },
    {
      cls: 'b-fair',
      kicker: 'Provably fair',
      title: 'Proveri svaki ishod',
      text: 'Heš seed-a vidiš pre opklade. Svaku kartu, broj i minu možeš sam da izračunaš.',
      cta: 'Kako radi',
      action: () => document.dispatchEvent(new CustomEvent('kec:fair')),
      art: () => withClass(shieldIcon(), 'banner-art'),
    },
  ];
  let current = 0;
  const track = h(
    'div.banner-track',
    ...slides.map((s, i) =>
      h(
        'article.banner.' + s.cls,
        { 'aria-roledescription': 'slajd', 'aria-label': `${i + 1} od ${slides.length}` },
        h(
          'div.banner-copy',
          h('p.kicker', s.kicker),
          h('h2', s.title),
          h('p', s.text),
          s.href
            ? h('a.btn.btn-primary', { href: s.href }, s.cta)
            : h('button.btn.btn-primary', { type: 'button', onclick: s.action }, s.cta),
        ),
        h('div.banner-art-wrap', s.art()),
        h('i.banner-orb.o1'),
        h('i.banner-orb.o2'),
      ),
    ),
  );
  const dots = h(
    'div.banner-dots',
    ...slides.map((_, i) => h('button', { type: 'button', 'aria-label': `Slajd ${i + 1}`, onclick: () => go(i, true) })),
  );
  function go(i: number, user = false) {
    current = (i + slides.length) % slides.length;
    track.style.transform = `translateX(${-current * 100}%)`;
    track.querySelectorAll('.banner').forEach((b, k) => b.classList.toggle('on', k === current));
    dots.querySelectorAll('button').forEach((d, k) => d.classList.toggle('on', k === current));
    if (user) {
      sfx.click();
      restart();
    }
  }
  let auto = 0;
  const restart = () => {
    clearInterval(auto);
    auto = window.setInterval(() => go(current + 1), 6000);
  };
  // prevlačenje prstom
  let sx = 0;
  track.addEventListener('pointerdown', (e) => (sx = e.clientX));
  track.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1), true);
  });
  const banner = h('section.banner-wrap', h('div.banner-viewport', track), dots);
  go(0);
  restart();

  /* -------------------------------- Games -------------------------------- */
  const games = h(
    'section.lobby-sec',
    h('header.sec-head', h('span.sec-ic', padIcon()), h('h2', 'Igraj'), h('span.muted', `${GAMES.length} igara · jedan balans`)),
    h(
      'div.gtiles',
      ...GAMES.map((g, i) => {
        const [tag, tone] = TAG[g.id];
        return h(
          'a.gtile.g-' + g.id,
          { href: `#/${g.id}`, style: `--i:${i}` },
          h('div.gtile-art', gameIcon(g.id)),
          h(
            'div.gtile-body',
            h('h3', g.name),
            h('p', g.line),
            h('div.gtile-meta', h('span.tag.' + tone, tone === 'hot' ? flame() : null, tag), h('span.rtp', 'RTP ' + g.rtp)),
          ),
        );
      }),
    ),
  );

  /* ------------------------------ Action tiles ----------------------------- */
  const dailySub = h('span');
  const actions = h(
    'section.atiles',
    h('button.atile.a-rec', { type: 'button', onclick: openRecords }, trophyIcon(), h('b', 'Rekordi'), h('span', 'Tvoji najveći dobici')),
    h('button.atile.a-daily', { type: 'button', onclick: openDaily }, h('i.dot', { 'aria-hidden': 'true' }), giftIcon(), h('b', 'Dnevna nagrada'), dailySub),
    h('button.atile.a-help', { type: 'button', onclick: openHowTo }, helpIcon(), h('b', 'Kako se igra'), h('span', 'Pravila za 30 sekundi')),
  );
  const tickDaily = () => {
    const left = store.dailyIn;
    dailySub.textContent = left > 0 ? `Za ${countdown(left)}` : `Preuzmi +${whole(DAILY_AMOUNT)}`;
    actions.querySelector('.a-daily')!.classList.toggle('ready', left === 0);
  };
  tickDaily();
  const dailyTimer = window.setInterval(tickDaily, 1000);

  /* -------------------------------- Session -------------------------------- */
  const session = h('section.lobby-sec');
  const renderSession = () => {
    const t = store.totals;
    const profit = store.balance - 10000;
    const recent = store.history.slice(0, 5);
    session.replaceChildren(
      h('header.sec-head', h('span.sec-ic', statIcon()), h('h2', 'Tvoja sesija'), h('a.sec-link', { href: '#/istorija' }, 'Istorija →')),
      h(
        'div.session-grid',
        h(
          'dl.session-stats',
          h('div', h('dt', 'Balans'), h('dd.grad-text', money(store.balance))),
          h('div', h('dt', 'Rezultat'), h('dd', { class: profit >= 0 ? 'pos' : 'neg' }, (profit >= 0 ? '+' : '') + money(profit))),
          h('div', h('dt', 'Opklade'), h('dd', whole(t.bets))),
          h('div', h('dt', 'Najveći dobitak'), h('dd', money(t.best))),
        ),
        recent.length
          ? h(
              'ul.recent',
              ...recent.map((r) => {
                const net = r.payout - r.bet;
                return h(
                  'li',
                  h('span.recent-ic', gameIcon(r.game)),
                  h('span.recent-main', h('b', gameById(r.game)?.name ?? r.game), h('span.muted.small', r.note)),
                  h(
                    'span.recent-side',
                    h('b', { class: net > 0 ? 'pos' : net < 0 ? 'neg' : '' }, (net > 0 ? '+' : '') + money(net)),
                    h('span.muted.small', timeAgo(r.time)),
                  ),
                );
              }),
            )
          : h(
              'div.recent-empty',
              mascot('mascot mini'),
              h('div', h('p', 'Još nema opklada'), h('p.muted.small', 'Izaberi igru gore. Svaka runda se ovde beleži sa svojim nonce-om.')),
            ),
      ),
    );
  };
  renderSession();
  const unsub = store.subscribe(() => {
    renderSession();
    tickDaily();
  });

  // 3D nagib koji prati kursor, samo na uređajima sa mišem
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fine) {
    host.addEventListener('pointermove', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('.gtile, .atile');
      if (!t) return;
      const r = t.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      t.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
      t.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
      t.style.setProperty('--gx', `${x * 100}%`);
      t.style.setProperty('--gy', `${y * 100}%`);
    });
    host.addEventListener('pointerout', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('.gtile, .atile');
      if (t && !t.contains(e.relatedTarget as Node)) {
        t.style.removeProperty('--rx');
        t.style.removeProperty('--ry');
      }
    });
  }

  host.append(banner, games, actions, session);
  return () => {
    clearInterval(auto);
    clearInterval(dailyTimer);
    unsub();
  };
}

const padIcon = () =>
  svg(`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 4a2.6 2.6 0 0 1-4.6 1.1L15 16H9l-1.5 2.1a2.6 2.6 0 0 1-4.6-1.1l-.8-4A5 5 0 0 1 7 7z" fill="currentColor"/><path d="M8 10v4M6 12h4" stroke="#0f0b29" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="11" r="1.2" fill="#0f0b29"/><circle cx="18" cy="13.4" r="1.2" fill="#0f0b29"/></svg>`);
const statIcon = () =>
  svg(`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="12" width="4" height="9" rx="1.5" fill="currentColor"/><rect x="10" y="7" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="17" y="3" width="4" height="18" rx="1.5" fill="currentColor"/></svg>`);

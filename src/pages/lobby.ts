import { h } from '../core/dom';
import { cardEl } from '../core/cards';
import { gameArt } from '../core/art';
import { store } from '../core/store';
import { money, timeAgo, whole } from '../core/format';
import { GAMES, gameById } from '../games/registry';

export function renderLobby(host: HTMLElement) {
  // Rojal fleš u piku, a kec na vrhu — logo je ruka
  const fan = h(
    'div.hero-fan',
    { 'aria-hidden': 'true' },
    ...[10, 11, 12, 13, 1].map((r, i) => {
      const c = cardEl({ r, s: 0 });
      c.style.setProperty('--i', String(i - 2));
      c.style.setProperty('--a', String(Math.abs(i - 2)));
      return c;
    }),
  );

  const hero = h(
    'section.hero',
    h(
      'div.hero-copy',
      h('p.kicker', 'Kazino salon · demo sa virtuelnim žetonima'),
      h('h1.hero-title', 'Kec ', h('em.gold-text', 'u rukavu.')),
      h(
        'p.hero-lead',
        'Sedam igara, jedan balans. Svaki ishod nastaje iz heša koji vidiš pre opklade, pa svaku kartu, broj i minu možeš kasnije sam da proveriš.',
      ),
      h(
        'div.hero-cta',
        h('a.btn.btn-gold.btn-lg', { href: '#/blackjack' }, 'Sedi za blackjack sto'),
        h('button.btn.btn-lg', { type: 'button', onclick: () => document.dispatchEvent(new CustomEvent('kec:fair')) }, 'Kako se proverava'),
      ),
      h(
        'dl.hero-facts',
        h('div', h('dt', 'Početni balans'), h('dd', whole(10000))),
        h('div', h('dt', 'Najviši RTP'), h('dd', '99,5%')),
        h('div', h('dt', 'Najveći množilac'), h('dd', '×800')),
      ),
    ),
    fan,
  );

  const groups = (['Stolovi', 'KEC Originali', 'Automat'] as const).map((group) => {
    const games = GAMES.filter((g) => g.group === group);
    const blurb = {
      Stolovi: 'Klasike sa pravim pravilima. Bez skrivenih izmena.',
      'KEC Originali': 'Brze igre sa množiocem. Ti odlučuješ kad staješ.',
      Automat: 'Jedan automat, urađen kako treba.',
    }[group];
    return h(
      'section.lobby-group',
      h('header.group-head', h('h2', group), h('span.group-rule'), h('p.muted', blurb)),
      h(
        'div.tiles.tiles-' + games.length,
        ...games.map((g) =>
          h(
            'a.tile.tile-' + g.id,
            { href: `#/${g.id}` },
            h('div.tile-art', gameArt(g.id)),
            h(
              'div.tile-body',
              h('div.tile-top', h('h3', g.name), h('span.tile-rtp', 'RTP ' + g.rtp)),
              h('p', g.line),
              h('span.tile-cta', 'Igraj', h('span', '→')),
            ),
          ),
        ),
      ),
    );
  });

  const session = h('section.session');
  const renderSession = () => {
    const t = store.totals;
    const profit = store.balance - 10000;
    const recent = store.history.slice(0, 6);
    session.replaceChildren(
      h('header.group-head', h('h2', 'Tvoja sesija'), h('span.group-rule'), h('a.muted', { href: '#/istorija' }, 'Cela istorija →')),
      h(
        'div.session-grid',
        h(
          'dl.session-stats',
          h('div', h('dt', 'Balans'), h('dd.gold-text', money(store.balance))),
          h('div', h('dt', 'Rezultat'), h('dd', { class: profit >= 0 ? 'pos' : 'neg' }, (profit >= 0 ? '+' : '') + money(profit))),
          h('div', h('dt', 'Opklada'), h('dd', whole(t.bets))),
          h('div', h('dt', 'Najveći dobitak'), h('dd', money(t.best))),
        ),
        recent.length
          ? h(
              'ul.recent',
              ...recent.map((r) => {
                const net = r.payout - r.bet;
                return h(
                  'li',
                  h('span.recent-game', gameById(r.game)?.name ?? r.game),
                  h('span.muted.recent-note', r.note),
                  h('span.muted.small', timeAgo(r.time)),
                  h('b', { class: net > 0 ? 'pos' : net < 0 ? 'neg' : '' }, (net > 0 ? '+' : '') + money(net)),
                );
              }),
            )
          : h('div.recent-empty', h('p', 'Još nema opklada.'), h('p.muted.small', 'Prva ruka se računa od nonce-a 0. Zapamti heš pre nego što kreneš.')),
      ),
    );
  };
  renderSession();
  const unsub = store.subscribe(renderSession);

  const how = h(
    'section.how',
    h('header.group-head', h('h2', 'Kako znaš da nije namešteno'), h('span.group-rule')),
    h(
      'ol.how-steps',
      h('li', h('b', 'Heš unapred'), h('p.muted', 'Pre prve opklade dobijaš SHA-256 heš tajnog server seed-a. Seed se posle toga više ne može promeniti bez da se heš ne poklopi.')),
      h('li', h('b', 'Tvoj seed, tvoj brojač'), h('p.muted', 'Client seed biraš ti, a nonce raste sa svakom opkladom. Karta, broj ili mina = HMAC-SHA256(server, "client:nonce").')),
      h('li', h('b', 'Otkrij i proveri'), h('p.muted', 'Rotiraj seed i stari se otkriva. Ubaci ga u alat za proveru i dobićeš iste brojeve koje je igra koristila.')),
    ),
  );

  host.append(hero, ...groups, session, how);
  return () => void unsub();
}

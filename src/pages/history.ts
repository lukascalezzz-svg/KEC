import { h } from '../core/dom';
import { store } from '../core/store';
import { money, whole } from '../core/format';
import { gameById } from '../games/registry';
import { toast } from '../core/ui';
import { openConfirm } from '../core/modals';
import { clockIcon, gameIcon, mascot } from '../core/art';

export function renderHistory(host: HTMLElement) {
  const render = () => {
    const rows = store.history;
    const t = store.totals;
    const rtp = t.wagered > 0 ? (t.won / t.wagered) * 100 : 0;
    host.replaceChildren(
      h(
        'header.game-head',
        h('div.game-id', h('div.game-ic.hist-ic', clockIcon()), h('div', h('a.back-link', { href: '#/' }, '← Salon'), h('h1.game-title', 'Istorija'), h('p.kicker', 'Knjiga opklada'))),
        h(
          'button.btn.btn-sm',
          {
            type: 'button',
            onclick: () =>
              openConfirm({
                title: 'Počni novu sesiju?',
                text: 'Balans se vraća na 10.000 žetona, a istorija i rekordi se brišu. Ovo ne može da se poništi.',
                confirm: 'Nova sesija',
                onConfirm: () => {
                  store.reset();
                  toast('Nova sesija. Balans je 10.000 žetona.', 'win');
                },
              }),
          },
          'Nova sesija',
        ),
      ),
      h(
        'dl.session-stats.wide',
        h('div', h('dt', 'Ukupno uloženo'), h('dd', money(t.wagered))),
        h('div', h('dt', 'Ukupno isplaćeno'), h('dd', money(t.won))),
        h('div', h('dt', 'Tvoj stvarni RTP'), h('dd.grad-text', t.wagered ? rtp.toFixed(1).replace('.', ',') + '%' : '—')),
        h('div', h('dt', 'Broj opklada'), h('dd', whole(t.bets))),
      ),
      rows.length
        ? h(
            'div.table-wrap',
            h(
              'table.ledger',
              h(
                'thead',
                h('tr', h('th', 'Igra'), h('th', 'Ishod'), h('th.num', 'Ulog'), h('th.num', 'Množilac'), h('th.num', 'Rezultat'), h('th', 'Nonce · client seed'), h('th', 'Vreme')),
              ),
              h(
                'tbody',
                ...rows.map((r) => {
                  const net = r.payout - r.bet;
                  return h(
                    'tr',
                    h('td', h('span.ledger-game', gameIcon(r.game), h('b', gameById(r.game)?.name ?? r.game))),
                    h('td.muted', r.note),
                    h('td.num', money(r.bet)),
                    h('td.num', r.bet ? '×' + (r.payout / r.bet).toFixed(2).replace('.', ',') : '—'),
                    h('td.num', h('b', { class: net > 0 ? 'pos' : net < 0 ? 'neg' : '' }, (net > 0 ? '+' : '') + money(net))),
                    h('td', h('code.small', `${r.nonce} · ${r.clientSeed}`), h('div.small.muted', { title: r.serverSeedHash }, 'heš ' + r.serverSeedHash.slice(0, 12) + '…')),
                    h('td.muted.small', new Date(r.time).toLocaleString('sr-Latn-RS', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })),
                  );
                }),
              ),
            ),
          )
        : h(
            'div.empty-ledger',
            mascot('mascot mini'),
            h('p', 'Knjiga je prazna'),
            h('p.muted.small', 'Svaka odigrana runda se ovde beleži sa nonce-om i hešom, pa je možeš kasnije proveriti.'),
            h('a.btn.btn-primary', { href: '#/' }, 'Izaberi igru'),
          ),
    );
  };
  render();
  const unsub = store.subscribe(render);
  return () => void unsub();
}

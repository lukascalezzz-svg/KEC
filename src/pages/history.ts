import { h } from '../core/dom';
import { store } from '../core/store';
import { money, whole } from '../core/format';
import { gameById } from '../games/registry';
import { toast } from '../core/ui';

export function renderHistory(host: HTMLElement) {
  const render = () => {
    const rows = store.history;
    const t = store.totals;
    const rtp = t.wagered > 0 ? (t.won / t.wagered) * 100 : 0;
    host.replaceChildren(
      h(
        'header.game-head',
        h('div', h('p.kicker', 'Knjiga opklada'), h('h1.game-title', 'Istorija')),
        h(
          'button.btn.btn-sm',
          {
            type: 'button',
            onclick: () => {
              if (confirm('Vratiti balans na 10.000 i obrisati istoriju?')) {
                store.reset();
                toast('Nova sesija. Balans je 10.000 žetona.');
              }
            },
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
                    h('td', h('b', gameById(r.game)?.name ?? r.game)),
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
        : h('div.empty-ledger', h('p', 'Knjiga je prazna.'), h('a.btn.btn-primary', { href: '#/' }, 'Nazad u salon')),
    );
  };
  render();
  const unsub = store.subscribe(render);
  return () => void unsub();
}

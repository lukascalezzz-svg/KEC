import { h } from './dom';
import { store, DAILY_AMOUNT } from './store';
import { money, whole } from './format';
import { toast, sparkle } from './ui';
import { sfx } from './audio';
import { giftIcon, trophyIcon, helpIcon, gameIcon } from './art';
import { GAMES } from '../games/registry';

export function openModal(opts: { kicker: string; title: string; icon?: Element; body: (close: () => void) => Node[] }) {
  const close = () => {
    back.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  const modal = h(
    'div.modal',
    { role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title },
    h(
      'div.modal-head',
      h('div.modal-title', opts.icon ? h('div.modal-ic', opts.icon) : null, h('div', h('p.kicker', opts.kicker), h('h2', opts.title))),
      h('button.icon-btn', { type: 'button', 'aria-label': 'Zatvori', onclick: close }, '✕'),
    ),
    h('div.modal-body', ...opts.body(close)),
  );
  const back = h('div.modal-back', { onclick: (e: Event) => e.target === back && close() }, modal);
  document.body.append(back);
  document.addEventListener('keydown', onKey);
  return { modal, close };
}

const hms = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return [hh, mm, ss].map((n) => String(n).padStart(2, '0')).join(':');
};
export const countdown = hms;

export function openDaily() {
  let timer = 0;
  const { modal, close } = openModal({
    kicker: 'Svakih 24 sata',
    title: 'Dnevna nagrada',
    icon: giftIcon(),
    body: (closeFn) => {
      const amount = h('div.daily-amount', h('span.grad-text', '+' + whole(DAILY_AMOUNT)), h('small', 'žetona'));
      const btn = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button' });
      const note = h('p.muted.small', { style: 'text-align:center' });
      const render = () => {
        const left = store.dailyIn;
        btn.disabled = left > 0;
        btn.textContent = left > 0 ? `Sledeća za ${hms(left)}` : 'Preuzmi nagradu';
        note.textContent = left > 0 ? 'Nagrada je već preuzeta danas. Vrati se sutra.' : 'Žetoni stižu odmah na tvoj balans.';
      };
      btn.addEventListener('click', () => {
        if (store.claimDaily()) {
          sfx.win(true);
          sparkle(modal, 40);
          toast(`+${whole(DAILY_AMOUNT)} žetona na balansu!`, 'win');
          render();
          setTimeout(closeFn, 1400);
        }
      });
      render();
      timer = window.setInterval(render, 1000);
      return [amount, btn, note];
    },
  });
  const obs = new MutationObserver(() => {
    if (!modal.isConnected) {
      clearInterval(timer);
      obs.disconnect();
    }
  });
  obs.observe(document.body, { childList: true });
  return close;
}

export function openRecords() {
  openModal({
    kicker: 'Samo tvoji rezultati',
    title: 'Rekordi',
    icon: trophyIcon(),
    body: () => {
      const rows = GAMES.map((g) => {
        const r = store.records[g.id];
        return h(
          'div.rec-row',
          h('div.rec-ic', gameIcon(g.id)),
          h('div.rec-name', h('b', g.name), h('span.muted.small', r ? `${whole(r.plays)} ${r.plays === 1 ? 'runda' : 'rundi'}` : 'još nije igrano')),
          h('div.rec-val', h('b', r && r.bestWin > 0 ? '+' + money(r.bestWin) : '—'), h('span.muted.small', r && r.bestMult ? '×' + r.bestMult.toFixed(2).replace('.', ',') : '')),
        );
      });
      return [h('div.rec-list', ...rows), h('p.muted.small', 'Rekordi se čuvaju u ovom browseru. Najveći dobitak je neto: isplata minus ulog.')];
    },
  });
}

export function openHowTo() {
  const tips: Record<string, string> = {
    blackjack: 'Priđi 21 bliže od dilera. Blackjack plaća 3 na 2.',
    rulet: 'Postavi žetone na brojeve ili boje, pa zavrti. Broj plaća ×36.',
    poker: 'Zadrži dobre karte, zameni ostale. Par žandara ili jače vraća ulog.',
    mines: 'Otvaraj polja i izbegavaj mine. Uzmi dobitak kad hoćeš.',
    penali: 'Šutiraj u ugao. Svaki gol množi ulog, odbrana nosi sve.',
    kuglanje: 'Izaberi stil i baci. Strajk nosi najviše.',
    slotovi: 'Tri ista simbola sleva na liniji. Kec pik je džoker.',
  };
  openModal({
    kicker: 'Za 30 sekundi',
    title: 'Kako se igra',
    icon: helpIcon(),
    body: (close) => [
      h(
        'div.rec-list',
        ...GAMES.map((g) =>
          h(
            'a.rec-row.link',
            { href: `#/${g.id}`, onclick: close },
            h('div.rec-ic', gameIcon(g.id)),
            h('div.rec-name', h('b', g.name), h('span.muted.small', tips[g.id])),
            h('span.rec-go', '→'),
          ),
        ),
      ),
      h(
        'p.muted.small',
        'Svi žetoni su virtuelni. Svaki ishod možeš da proveriš u „Provably fair“ panelu (štit u zaglavlju).',
      ),
    ],
  });
}

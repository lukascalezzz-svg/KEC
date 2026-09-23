import { h } from './dom';
import { fair, floatsFor, sha256 } from './fair';
import { toast } from './ui';

export async function openFairModal() {
  const info = await fair.info();
  const close = () => {
    back.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();

  const clientIn = h('input.text-in', { value: info.clientSeed, maxlength: 64, 'aria-label': 'Client seed' });

  const prev = info.previous
    ? h(
        'div.fair-row',
        h('label.field-label', h('span', 'Prethodni server seed (otkriven)'), h('span.muted.small', `nonce 0–${info.previous.lastNonce}`)),
        h('div.mono', info.previous.serverSeed),
        h('p.small.muted', 'SHA-256 ovog seed-a mora biti isti kao heš koji si video pre opklada: ', h('span.mono', { style: 'display:inline;padding:1px 5px' }, info.previous.serverSeedHash.slice(0, 16) + '…')),
      )
    : null;

  // Alat za proveru
  const vSeed = h('input.text-in', { placeholder: 'server seed', value: info.previous?.serverSeed ?? '' });
  const vClient = h('input.text-in', { placeholder: 'client seed', value: info.previous?.clientSeed ?? info.clientSeed });
  const vNonce = h('input.text-in', { placeholder: 'nonce', value: '0', inputmode: 'numeric' });
  const vOut = h('div.mono', '—');
  const verify = async () => {
    const seed = vSeed.value.trim();
    if (!seed) return void (vOut.textContent = 'Unesi server seed.');
    const hash = await sha256(seed);
    const fl = await floatsFor(seed, vClient.value.trim(), parseInt(vNonce.value, 10) || 0, 6);
    vOut.textContent = `SHA-256: ${hash}\nprvih 6 brojeva: ${fl.map((f) => f.toFixed(6)).join(', ')}`;
    vOut.style.whiteSpace = 'pre-wrap';
  };

  const modal = h(
    'div.modal',
    { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fair-title' },
    h(
      'div.modal-head',
      h('div', h('p.kicker', 'Provably fair'), h('h2#fair-title', 'Proveri svaki ishod')),
      h('button.icon-btn', { type: 'button', 'aria-label': 'Zatvori', onclick: close }, '✕'),
    ),
    h(
      'div.modal-body',
      h(
        'p.muted',
        'Svaki ishod nastaje kao HMAC-SHA256(server seed, "client seed:nonce:runda"). Heš server seed-a vidiš pre igre. Kad rotiraš seed, stari se otkriva i možeš sam da izračunaš svaku kartu, broj i minu.',
      ),
      h(
        'div.fair-grid',
        h('div.fair-row', h('label.field-label', h('span', 'Heš aktivnog server seed-a'), h('span.muted.small', `sledeći nonce: ${info.nonce}`)), h('div.mono', info.serverSeedHash)),
        h(
          'div.fair-row',
          h('label.field-label', h('span', 'Tvoj client seed')),
          h(
            'div.inline',
            clientIn,
            h(
              'button.btn.btn-sm',
              {
                type: 'button',
                onclick: async () => {
                  await fair.setClientSeed(clientIn.value);
                  toast('Client seed sačuvan, server seed je rotiran.');
                  close();
                  void openFairModal();
                },
              },
              'Sačuvaj',
            ),
          ),
        ),
        h(
          'button.btn.btn-primary',
          {
            type: 'button',
            onclick: async () => {
              await fair.rotate();
              toast('Server seed otkriven i zamenjen novim.');
              close();
              void openFairModal();
            },
          },
          'Rotiraj i otkrij server seed',
        ),
        prev,
      ),
      h('hr', { style: 'border:0;height:1px;background:var(--line);margin:4px 0' }),
      h(
        'div.fair-grid',
        h('p.kicker', 'Alat za proveru'),
        h('div.fair-row', vSeed, h('div.inline', vClient, vNonce)),
        h('button.btn', { type: 'button', onclick: verify }, 'Izračunaj'),
        vOut,
      ),
      h('p.small.muted', 'Napomena: u ovoj demo verziji server seed se čuva u tvom browseru. U produkciji bi bio isključivo na serveru.'),
    ),
  );
  const back = h('div.modal-back', { onclick: (e: Event) => e.target === back && close() }, modal);
  document.body.append(back);
  document.addEventListener('keydown', onKey);
  clientIn.focus();
}

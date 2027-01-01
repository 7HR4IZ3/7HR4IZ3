'use strict';

const QUIET_ZONE = 4; // modules of white around the code, as the QR standard asks

const STATUS = {
  starting: ['Preparing a code…', ''],
  scan: ['Scan with your phone’s camera', 'Keep the phone nearby, with Bluetooth and internet on.'],
  connecting: ['Phone found, connecting…', ''],
  connected: ['Continue on your phone', 'Confirm with your fingerprint, face or PIN.'],
  failed: ['That didn’t work', ''],
};

const $ = (id) => document.getElementById(id);

function drawQr({ size, modules }) {
  let path = '';
  for (let i = 0; i < modules.length; i++) {
    if (modules[i] === '1') path += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`;
  }
  const full = size + 2 * QUIET_ZONE;
  $('qr').setAttribute('viewBox', `${-QUIET_ZONE} ${-QUIET_ZONE} ${full} ${full}`);
  $('qr').firstElementChild.setAttribute('d', path);
}

const port = browser.runtime.connect({ name: 'dialog' });

port.onMessage.addListener((view) => {
  const creating = view.type === 'create';
  document.title = `Passkey for ${view.host}`;
  $('title').textContent = creating ? 'Save a passkey on your phone for' : 'Sign in with your phone to';
  $('site').textContent = view.host;
  $('embedder').hidden = !view.embedder;
  $('embedder').textContent = `embedded in ${view.embedder}`;
  $('account').hidden = !view.account;
  $('account').textContent = view.account ?? '';

  document.body.dataset.state = view.state;
  if (view.qr) drawQr(view.qr);
  const [headline, detail] = STATUS[view.state];
  $('headline').textContent = headline;
  $('detail').textContent = view.message ?? detail;
});

port.onDisconnect.addListener(() => window.close());

for (const action of ['retry', 'cancel', 'native']) {
  $(action).addEventListener('click', () => port.postMessage({ action }));
}
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') port.postMessage({ action: 'cancel' });
});

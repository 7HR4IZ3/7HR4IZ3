// Runs next to the page, out of its reach. Passes messages between page.js and
// background.js, and vouches for facts that the page could lie about.
'use strict';

const REQUEST = 'passkey-qr:request';
const RESPONSE = 'passkey-qr:response';

const ports = new Map();

function respond(message) {
  window.dispatchEvent(new CustomEvent(RESPONSE, { detail: JSON.stringify(message) }));
}

function sharesOriginWithAncestors() {
  try {
    for (let w = window; w !== w.parent; w = w.parent) {
      if (w.parent.location.origin !== window.location.origin) return false;
    }
    return true;
  } catch {
    return false; // reading another origin's location throws
  }
}

window.addEventListener(REQUEST, (event) => {
  let message;
  try {
    message = JSON.parse(event.detail);
  } catch {
    return;
  }
  const { id, type, publicKey } = message;

  if (type === 'cancel') {
    ports.get(id)?.disconnect();
    ports.delete(id);
    return;
  }
  if (typeof id !== 'string') return;
  if (type === 'available') {
    respond({ id, type: 'accepted' });
    browser.runtime.sendMessage('available')
      .catch(() => false) // the extension was updated or removed
      .then((value) => respond({ id, type: 'available', value }));
    return;
  }
  if ((type !== 'get' && type !== 'create') || ports.has(id)) return;
  if (document.visibilityState !== 'visible') return;
  // Part of another site's page, like a sign-in box. The user must have clicked or
  // typed in it, so that an ad cannot open the window by itself.
  const embedded = !sharesOriginWithAncestors();
  if (embedded && !navigator.userActivation.hasBeenActive) return;

  let port;
  try {
    port = browser.runtime.connect({ name: 'request' });
  } catch {
    return; // the extension was updated or removed
  }
  ports.set(id, port);
  port.onMessage.addListener((answer) => {
    ports.delete(id);
    port.disconnect();
    respond({ ...answer, id });
  });
  port.onDisconnect.addListener(() => {
    if (ports.delete(id)) respond({ id, type: 'native' });
  });
  respond({ id, type: 'accepted' });
  port.postMessage({ type, publicKey, embedded });
});

// background.js asks the page at the top for the address that embeds a frame.
browser.runtime.onMessage.addListener((message) =>
  (message === 'origin' && window === window.top ? Promise.resolve(window.origin) : undefined));

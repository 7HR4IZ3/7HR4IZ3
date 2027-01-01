// Owns the passkey request in progress: starts the native helper, shows the
// dialog, and returns the outcome to the page that asked.
'use strict';

const HELPER = 'passkey_qr';

let current = null;

class Request {
  constructor(port, type, publicKey, topOrigin) {
    this.port = port;
    this.message = { type, origin: port.sender.origin, topOrigin, publicKey };
    this.helper = null;
    this.windowId = null;
    this.dialog = null;
    this.done = false;
    this.view = {
      type,
      host: new URL(port.sender.origin).host,
      embedder: topOrigin && new URL(topOrigin).host,
      account: type === 'create' ? publicKey?.user?.name : undefined,
      state: 'starting',
    };
    port.onDisconnect.addListener(() => this.finish()); // aborted, or the page went away
  }

  start() {
    this.stopHelper();
    this.show({ state: 'starting', qr: undefined, message: undefined });

    const helper = browser.runtime.connectNative(HELPER);
    this.helper = helper;
    let answered = false;
    helper.onMessage.addListener((message) => {
      if (this.helper !== helper) return;
      answered = true;
      this.onHelperMessage(message);
    });
    helper.onDisconnect.addListener(() => {
      if (this.helper !== helper) return;
      this.helper = null;
      if (this.done) return;
      if (answered) {
        this.fail('The passkey helper stopped unexpectedly.');
      } else {
        // Not installed: behave as if the extension were not there.
        console.warn('Passkey QR helper is unavailable:', helper.error?.message);
        this.finish({ type: 'native' });
      }
    });
    helper.postMessage(this.message);
  }

  onHelperMessage(message) {
    switch (message.type) {
      case 'qr':
        this.show({ state: 'scan', qr: { size: message.size, modules: message.modules } });
        this.openDialog();
        break;
      case 'status':
        this.show({ state: message.state, qr: undefined });
        break;
      case 'result':
        this.finish({ type: 'result', credential: message.credential });
        break;
      case 'error':
        this.finish({ type: 'error', name: message.name, message: message.message });
        break;
      case 'failed':
        this.fail(message.message);
        this.openDialog();
        break;
    }
  }

  fail(message) {
    this.stopHelper();
    this.show({ state: 'failed', message, qr: undefined });
  }

  show(change) {
    Object.assign(this.view, change);
    this.dialog?.postMessage(this.view);
  }

  async openDialog() {
    if (this.windowId !== null) return;
    this.windowId = browser.windows.WINDOW_ID_NONE; // being opened
    const { id } = await browser.windows.create({
      url: 'dialog.html', type: 'popup', width: 400, height: 680,
    });
    this.windowId = id;
    if (this.done) this.closeDialog();
  }

  closeDialog() {
    if (this.windowId === null || this.windowId === browser.windows.WINDOW_ID_NONE) return;
    browser.windows.remove(this.windowId).catch(() => {}); // already closed
    this.windowId = null;
  }

  attachDialog(port) {
    this.dialog = port;
    port.onMessage.addListener(({ action }) => {
      if (action === 'retry') this.start();
      else if (action === 'native') this.finish({ type: 'native' });
      else if (action === 'cancel') this.cancel();
    });
    port.onDisconnect.addListener(() => {
      this.dialog = null;
      this.cancel(); // the window was closed
    });
    port.postMessage(this.view);
  }

  cancel() {
    this.finish({
      type: 'error', name: 'NotAllowedError', message: 'The passkey request was cancelled.',
    });
  }

  stopHelper() {
    const { helper } = this;
    this.helper = null;
    helper?.disconnect();
  }

  // Ends the request. Without an answer, the page is already gone.
  finish(answer) {
    if (this.done) return;
    this.done = true;
    if (current === this) current = null;
    this.stopHelper();
    this.closeDialog();
    if (answer?.type === 'native' && this.port.sender.tab) {
      browser.windows.update(this.port.sender.tab.windowId, { focused: true });
    }
    if (answer) this.port.postMessage(answer);
  }
}

// Panels and Zen's start page are not tabs, so fall back to the document.
const requester = ({ tab, documentId }) => tab?.id ?? documentId;

function onRequest(port) {
  let gone = false;
  port.onDisconnect.addListener(() => { gone = true; });

  port.onMessage.addListener(async ({ type, publicKey, embedded }) => {
    // Set by the browser. Sandboxed pages have the origin "null".
    if (!/^(https:\/\/|http:\/\/localhost(:|$))/.test(port.sender.origin ?? '')) {
      port.postMessage({ type: 'native' });
      return;
    }
    let topOrigin;
    if (embedded) {
      topOrigin = await browser.tabs.sendMessage(port.sender.tab?.id, 'origin', { frameId: 0 })
        .catch(() => undefined);
      if (gone) return;
      if (!topOrigin) {
        port.postMessage({ type: 'native' });
        return;
      }
    }
    const replaces = current && requester(current.port.sender) === requester(port.sender)
      && !(embedded && current.port.sender.frameId !== port.sender.frameId);
    if (current && !replaces) {
      port.postMessage({
        type: 'error', name: 'NotAllowedError', message: 'Another passkey request is in progress.',
      });
      return;
    }
    current?.cancel(); // a newer request from the same place wins
    current = new Request(port, type, publicKey, topOrigin);
    current.start();
  });
}

// Whether the helper is installed and the computer has Bluetooth.
let available = false;
browser.runtime.onMessage.addListener(async (message) => {
  if (message !== 'available') return undefined;
  if (!available) {
    const answer = await browser.runtime.sendNativeMessage(HELPER, { type: 'ping' }).catch(() => null);
    available = answer?.type === 'pong' && answer.bluetooth !== 'missing';
  }
  return available;
});

browser.runtime.onConnect.addListener((port) => {
  if (port.name === 'request') {
    onRequest(port);
  } else if (port.name === 'dialog') {
    const isDialog = port.sender.url === browser.runtime.getURL('dialog.html');
    if (isDialog && current && !current.dialog) current.attachDialog(port);
    else port.disconnect();
  }
});

// Runs inside the page. Replaces navigator.credentials.get() and create() for
// passkey requests and hands them to bridge.js. Anything the extension cannot
// or should not handle goes to the browser's own implementation.
(() => {
  'use strict';
  if (!window.PublicKeyCredential || !window.CredentialsContainer) return;

  const REQUEST = 'passkey-qr:request';
  const RESPONSE = 'passkey-qr:response';

  const proto = CredentialsContainer.prototype;
  const nativeGet = proto.get;
  const nativeCreate = proto.create;
  const nativeCapabilities = PublicKeyCredential.getClientCapabilities;
  const nativePlatformCheck = PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;

  // ------------------------------------------------------------- encoding

  const isBuffer = (value) =>
    ArrayBuffer.isView(value) || Object.prototype.toString.call(value) === '[object ArrayBuffer]';

  function toBase64url(source) {
    const bytes = ArrayBuffer.isView(source)
      ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
      : new Uint8Array(source);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64url(text) {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0)).buffer;
  }

  // ------------------------------------------------------------- options

  // These copy a site's options the way the browser reads them (Web IDL), with
  // binary values as base64url text. Members that are unknown, and unknown values
  // of known settings, are left out: a site may use them for other browsers.
  const object = (members) => (source) => {
    const copy = {};
    for (const [name, convert] of Object.entries(members)) {
      const value = source[name];
      if (value === undefined || value === null) continue;
      const converted = convert(value);
      if (converted !== undefined) copy[name] = converted;
    }
    return copy;
  };
  const list = (convert) => (values) => [...values].map((value) => convert(value));
  const record = (convert) => (values) =>
    Object.fromEntries(Object.entries(values).map(([key, value]) => [key, convert(value)]));
  const oneOf = (...known) => (value) => (known.includes(`${value}`) ? `${value}` : undefined);
  const text = (value) => `${value}`;
  const integer = (value) => value | 0;
  const buffer = (value) => {
    if (!isBuffer(value)) throw new TypeError('Expected an ArrayBuffer or a view of one.');
    return toBase64url(value);
  };

  const userId = (value) => {
    if (value.byteLength > 64) throw new TypeError('The user id is longer than 64 bytes.');
    return buffer(value);
  };

  const descriptors = list(object({ type: text, id: buffer, transports: list(text) }));
  const usable = ({ type }) => type === undefined || type === 'public-key';
  const verification = oneOf('required', 'preferred', 'discouraged');
  const prfValues = object({ first: buffer, second: buffer });

  // Time limits are left out, because many are too short for reaching for a phone.
  // The helper has its own.
  const readOptions = {
    get: object({
      challenge: buffer,
      rpId: text,
      allowCredentials(values) {
        const all = descriptors(values);
        const known = all.filter(usable);
        // An empty list would mean "any passkey".
        if (all.length && !known.length) throw new DOMException('No usable credentials.', 'NotAllowedError');
        return known;
      },
      userVerification: verification,
      extensions: object({
        appid: text,
        getCredBlob: Boolean,
        largeBlob: object({ read: Boolean, write: buffer }),
        prf: object({ eval: prfValues, evalByCredential: record(prfValues) }),
      }),
    }),

    create: object({
      challenge: buffer,
      rp: object({ id: text, name: text }),
      user: object({ id: userId, name: text, displayName: text }),
      pubKeyCredParams(values) {
        const all = list(object({ type: text, alg: integer }))(values);
        if (!all.length) return [-7, -257].map((alg) => ({ type: 'public-key', alg }));
        const known = all.filter(usable);
        if (!known.length) throw new DOMException('No usable key types.', 'NotSupportedError');
        return known;
      },
      excludeCredentials: (values) => descriptors(values).filter(usable),
      authenticatorSelection: object({
        authenticatorAttachment: oneOf('platform', 'cross-platform'),
        residentKey: oneOf('required', 'preferred', 'discouraged'),
        requireResidentKey: Boolean,
        userVerification: verification,
      }),
      attestation: oneOf('none', 'indirect', 'direct', 'enterprise'),
      attestationFormats: list(text),
      extensions: object({
        appidExclude: text,
        credBlob: buffer,
        credProps: Boolean,
        hmacCreateSecret: Boolean,
        largeBlob: object({ support: text }),
        minPinLength: Boolean,
        prf: object({ eval: prfValues }),
      }),
    }),
  };

  // ------------------------------------------------------------- response

  // Writable, because some sites (GitHub) replace toJSON() on the result.
  function define(target, values) {
    for (const [name, value] of Object.entries(values)) {
      Object.defineProperty(target, name, {
        value, enumerable: typeof value !== 'function', configurable: true, writable: true,
      });
    }
    return target;
  }

  const bufferOrNull = (text) => (text === undefined ? null : fromBase64url(text));

  function extensionResults(json) {
    const results = structuredClone(json);
    const values = results.prf?.results;
    if (values) {
      values.first = fromBase64url(values.first);
      if (values.second !== undefined) values.second = fromBase64url(values.second);
    }
    if (results.largeBlob?.blob !== undefined) {
      results.largeBlob.blob = fromBase64url(results.largeBlob.blob);
    }
    return results;
  }

  // Builds the object a page expects from the helper's JSON.
  function toCredential(json) {
    const r = json.response;
    const common = { clientDataJSON: fromBase64url(r.clientDataJSON) };
    const response = r.attestationObject !== undefined
      ? define(Object.create(AuthenticatorAttestationResponse.prototype), {
          ...common,
          attestationObject: fromBase64url(r.attestationObject),
          getAuthenticatorData: () => fromBase64url(r.authenticatorData),
          getPublicKey: () => bufferOrNull(r.publicKey),
          getPublicKeyAlgorithm: () => r.publicKeyAlgorithm,
          getTransports: () => [...r.transports],
        })
      : define(Object.create(AuthenticatorAssertionResponse.prototype), {
          ...common,
          authenticatorData: fromBase64url(r.authenticatorData),
          signature: fromBase64url(r.signature),
          userHandle: bufferOrNull(r.userHandle),
        });
    return define(Object.create(PublicKeyCredential.prototype), {
      id: json.id,
      type: json.type,
      rawId: fromBase64url(json.rawId),
      response,
      authenticatorAttachment: json.authenticatorAttachment ?? null,
      getClientExtensionResults: () => extensionResults(json.clientExtensionResults),
      toJSON: () => structuredClone(json),
    });
  }

  function toError({ name, message }) {
    return name === 'TypeError' ? new TypeError(message) : new DOMException(message, name);
  }

  // -------------------------------------------------------------- request

  const post = (message) =>
    window.dispatchEvent(new CustomEvent(REQUEST, { detail: JSON.stringify(message) }));

  function requestFromPhone(type, options, useNative) {
    const { signal } = options;
    if (signal?.aborted) return Promise.reject(signal.reason);

    let publicKey;
    try {
      publicKey = readOptions[type](options.publicKey);
    } catch (error) {
      return Promise.reject(error);
    }

    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      let accepted = false;

      const finish = () => {
        window.removeEventListener(RESPONSE, onResponse);
        signal?.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        finish();
        post({ id, type: 'cancel' });
        reject(signal.reason);
      };
      const onResponse = (event) => {
        const message = JSON.parse(event.detail);
        if (message.id !== id) return;
        if (message.type === 'accepted') {
          accepted = true;
          return;
        }
        finish();
        if (message.type === 'result') resolve(toCredential(message.credential));
        else if (message.type === 'error') reject(toError(message));
        else regainFocus().then(useNative).then(resolve, reject);
      };

      window.addEventListener(RESPONSE, onResponse);
      signal?.addEventListener('abort', onAbort);
      post({ id, type, publicKey });

      // Events are delivered synchronously, so by now bridge.js has answered,
      // unless the extension was removed while this page stayed open.
      if (!accepted) {
        finish();
        useNative().then(resolve, reject);
      }
    });
  }

  // The browser refuses requests from a window without focus, which this one
  // may still lack if the dialog has only just closed.
  async function regainFocus() {
    const focused = () => {
      try {
        return window.top.document.hasFocus();
      } catch {
        return document.hasFocus(); // inside a page of another site
      }
    };
    for (let waited = 0; waited < 3000 && !focused(); waited += 50) {
      await new Promise((resolve) => { setTimeout(resolve, 50); });
    }
  }

  // Whether the site only accepts security keys, which the browser handles.
  function needsSecurityKey({ hints, allowCredentials }) {
    try {
      if (hints?.length) return [...hints].every((hint) => hint === 'security-key');
      const has = (transports, ...wanted) => wanted.some((name) => [...transports ?? []].includes(name));
      return Boolean(allowCredentials?.length) && [...allowCredentials].every(({ transports }) =>
        has(transports, 'usb', 'nfc', 'ble', 'smart-card') && !has(transports, 'hybrid', 'internal', 'cable'));
    } catch {
      return false; // malformed, which is reported when the options are read
    }
  }

  // Other kinds of "mediation" must not open a window. "conditional" requests, for
  // example, wait in the background to suggest passkeys in form fields.
  const wanted = (options) =>
    Boolean(options?.publicKey)
    && ['optional', 'required'].includes(options.mediation ?? 'optional')
    && !needsSecurityKey(options.publicKey);

  function wrap(type, native) {
    // Method syntax keeps the function non-constructible, like the original.
    const wrapped = {
      [type](options) {
        const useNative = () => native.apply(this, arguments);
        return wanted(options) ? requestFromPhone(type, options, useNative) : useNative();
      },
    }[type];
    Object.defineProperty(proto, type, {
      value: wrapped, enumerable: true, configurable: true, writable: true,
    });
  }
  wrap('get', nativeGet);
  wrap('create', nativeCreate);

  // ------------------------------------------------------------ detection

  // Whether the helper is installed. Asked once per page.
  let phone;
  const phoneAvailable = () => phone ??= new Promise((resolve) => {
    const id = crypto.randomUUID();
    let accepted = false;
    const onResponse = (event) => {
      const message = JSON.parse(event.detail);
      if (message.id !== id) return;
      if (message.type === 'accepted') {
        accepted = true;
        return;
      }
      window.removeEventListener(RESPONSE, onResponse);
      resolve(message.value);
    };
    window.addEventListener(RESPONSE, onResponse);
    post({ id, type: 'available' });
    if (!accepted) resolve(false);
  });

  // Many sites hide passkeys without a built-in authenticator, even though a phone
  // would do. So the phone counts as one.
  PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable =
    async function isUserVerifyingPlatformAuthenticatorAvailable() {
      return await phoneAvailable() || nativePlatformCheck.call(PublicKeyCredential);
    };

  if (typeof nativeCapabilities === 'function') {
    PublicKeyCredential.getClientCapabilities = async function getClientCapabilities() {
      const capabilities = await nativeCapabilities.call(PublicKeyCredential);
      if (!await phoneAvailable()) return capabilities;
      return {
        ...capabilities,
        hybridTransport: true,
        passkeyPlatformAuthenticator: true,
        userVerifyingPlatformAuthenticator: true,
      };
    };
  }
})();

# 13 — BOM, storage and device APIs (camera, mic, location, clipboard…)

**DOM** = the document. **BOM** (Browser Object Model) = everything else the browser
exposes through `window`: location, history, navigator, storage, timers, network,
devices. There's no single "BOM spec" — it's a name for these host APIs.

## 1. The `window` toolbox

| Object / API | Common uses |
|---|---|
| `window` | Global object (`globalThis` in browsers), `innerWidth`, `scrollTo`, `devicePixelRatio`, `matchMedia` |
| `location` | `href`, `pathname`, `search`, `hash`, `assign(url)`, `replace(url)` (no history entry), `reload()` |
| `history` | `pushState`, `replaceState`, `back`, `forward`, `popstate` event — basis of SPA routing |
| `navigator` | `language`, `onLine`, `clipboard`, `geolocation`, `mediaDevices`, `permissions`, `serviceWorker`, `storage`, `share` |
| `screen` | Physical screen size/orientation |
| `performance` | `now()`, `mark()`, `measure()`, resource and navigation timing |
| `crypto` | `randomUUID()`, `getRandomValues()`, `subtle` (hashing, encryption) |
| Timers | `setTimeout`, `setInterval`, `requestAnimationFrame`, `requestIdleCallback` |
| Network | `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon` |
| Dialogs | `alert`, `confirm`, `prompt` — block the main thread; prefer `<dialog>` |
| Windows | `open()` (popup blockers need a user gesture), `postMessage`, `opener` |

```js
// Responsive logic in JS that stays in sync with CSS media queries
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
applyTheme(darkQuery.matches);
darkQuery.addEventListener('change', e => applyTheme(e.matches));

// Send analytics reliably when the page is being hidden/closed
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') navigator.sendBeacon('/analytics', JSON.stringify(events));
});

// Online/offline
window.addEventListener('offline', () => showBanner('You are offline'));
```

Avoid user-agent sniffing (`navigator.userAgent`); use **feature detection**.

## 2. Storage options

| | Cookies | `localStorage` | `sessionStorage` | IndexedDB | Cache API |
|---|---|---|---|---|---|
| Capacity | ~4 KB per cookie | ~5 MB per origin (varies) | ~5 MB | Large (quota-based, can be GBs) | Large (quota-based) |
| Sent to server | **Automatically with every request** | No | No | No | No |
| API | String header | Sync, strings only | Sync, strings only | Async, structured data, indexes, transactions | Async, Request→Response pairs |
| Lifetime | Expiry/session | Until cleared | **Per tab**; survives reload; cleared when the tab closes | Until cleared | Until cleared |
| Scope | Domain/path | Origin | Origin **+ tab** | Origin | Origin |
| Workers | No | No | No | Yes | Yes (service workers) |
| Use for | Session ID (`HttpOnly`) | Preferences, theme, small non-sensitive cache | Wizard/form progress in one tab | Offline data, large datasets, drafts | Offline assets, API response cache |

```js
// Small typed wrapper — storage can throw (quota, disabled) and only stores strings
const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {          // QuotaExceededError or storage disabled
      return false;
    }
  },
};

// Sync state across tabs: fires in OTHER same-origin tabs, not the one that wrote
window.addEventListener('storage', e => {
  if (e.key === 'cart') renderCart(JSON.parse(e.newValue ?? '[]'));
});
```

Notes:

- `sessionStorage`: each tab has its own copy; duplicating a tab copies it.
- `localStorage` is synchronous — large reads/writes block the main thread.
- Anything readable by JS is readable by an XSS payload. Don't put long-lived auth
  tokens in `localStorage` if you can use `HttpOnly` cookies instead.
- Check quota: `await navigator.storage.estimate()`; request durability with
  `navigator.storage.persist()`.

## 3. The permission model for powerful features

```mermaid
flowchart TD
  A[User clicks 'Use camera'] --> B{Feature exists?}
  B -- no --> F[Fallback UI]
  B -- yes --> C{Secure context?<br/>HTTPS or localhost}
  C -- no --> F
  C -- yes --> D[Call API inside the click handler]
  D --> E{Browser permission prompt}
  E -- granted --> G[Use the device]
  E -- denied / dismissed --> H[Explain how to enable + fallback]
```

Rules that apply to most device APIs:

1. **Secure context** (`https:` or `localhost`) — `window.isSecureContext`.
2. **User activation** — many APIs only work during a user gesture (click/keypress):
   popups, fullscreen, EyeDropper, Bluetooth device picker, clipboard in some browsers.
3. **Ask in context** — request when the user clicks "Scan QR", not on page load.
   Unprompted requests on load get denied (and browsers may quiet them).
4. **Handle denial** — permissions can be denied, revoked later or blocked by policy.
5. **Iframes** need delegation: `<iframe allow="camera; microphone; geolocation">`;
   servers can restrict with the `Permissions-Policy` header.

```js
// Check state without prompting (supported names vary by browser)
async function permissionState(name) {
  try {
    const status = await navigator.permissions.query({ name });
    return status.state;               // 'granted' | 'denied' | 'prompt'
  } catch {
    return 'unknown';
  }
}
```

## 4. Camera and microphone

```js
async function startCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera not supported');
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 1280 } },   // 'environment' = back camera
    audio: false,
  });
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;            // required for inline playback on iOS
  await video.play();
  return () => stream.getTracks().forEach(track => track.stop()); // releases device, light off
}

scanButton.addEventListener('click', async () => {
  try {
    stopCamera = await startCamera(videoEl);
  } catch (err) {
    if (err.name === 'NotAllowedError') showMessage('Camera permission was denied.');
    else if (err.name === 'NotFoundError') showMessage('No camera found.');
    else if (err.name === 'NotReadableError') showMessage('Camera is in use by another app.');
    else throw err;
  }
});

// Take a photo from the live video
function capturePhoto(video) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}
```

### Record audio

```js
async function recordAudio(ms) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = e => chunks.push(e.data);
  const stopped = new Promise(resolve => (recorder.onstop = resolve));
  recorder.start();
  setTimeout(() => recorder.stop(), ms);
  await stopped;
  stream.getTracks().forEach(t => t.stop());
  return new Blob(chunks, { type: recorder.mimeType });
}
```

Related: `navigator.mediaDevices.enumerateDevices()` (labels only after permission),
`getDisplayMedia()` for screen sharing, WebRTC (`RTCPeerConnection`) for video calls.

## 5. Geolocation

```js
function getPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Geolocation not supported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,   // true = GPS, slower and more battery
      timeout: 10_000,
      maximumAge: 60_000,          // accept a cached position up to 1 minute old
      ...options,
    });
  });
}

try {
  const { coords } = await getPosition();
  showStoresNear(coords.latitude, coords.longitude, coords.accuracy);
} catch (err) {
  // err.code: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
  askForPincode();
}

const watchId = navigator.geolocation.watchPosition(onPosition, onError); // live tracking
navigator.geolocation.clearWatch(watchId);
```

## 6. Clipboard

```js
// Write text (works from a user gesture in all major browsers)
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(couponCode);
    toast('Copied!');
  } catch {
    toast('Copy failed — select the text and press Ctrl+C');
  }
});

// Read text — permission and/or a browser paste prompt may appear
const text = await navigator.clipboard.readText();

// Write an image (PNG is the widely supported type)
const blob = await (await fetch('/qr.png')).blob();
await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);

// Intercept user paste (no permission needed — the user initiated it)
editor.addEventListener('paste', e => {
  const pasted = e.clipboardData.getData('text/plain');
  const files = [...e.clipboardData.files];     // pasted screenshots
});
```

## 7. Color picker (EyeDropper) and `<input type="color">`

```js
async function pickScreenColor() {
  if (!('EyeDropper' in window)) return null;    // Chromium-only today
  try {
    const { sRGBHex } = await new EyeDropper().open(); // must be triggered by a user gesture
    return sRGBHex;                                    // e.g. "#1a73e8"
  } catch {
    return null;                                       // user pressed Esc (AbortError)
  }
}
```

Fallback that works everywhere: `<input type="color" value="#1a73e8">` opens the OS
color picker (often with its own eyedropper).

## 8. Web Bluetooth (and other hardware APIs)

```js
async function connectHeartRateMonitor(onBpm) {
  if (!navigator.bluetooth) throw new Error('Web Bluetooth not supported');
  // Must run inside a click handler; shows the browser's device chooser
  const device = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
  const server = await device.gatt.connect();
  const service = await server.getPrimaryService('heart_rate');
  const characteristic = await service.getCharacteristic('heart_rate_measurement');
  await characteristic.startNotifications();
  characteristic.addEventListener('characteristicvaluechanged', e => {
    const data = e.target.value;                      // DataView
    const is16Bit = data.getUint8(0) & 0x1;
    onBpm(is16Bit ? data.getUint16(1, true) : data.getUint8(1));
  });
  return () => device.gatt.disconnect();
}
```

| Hardware API | Support (feature-detect anyway) | Example |
|---|---|---|
| Web Bluetooth | Chromium desktop/Android | Fitness devices, printers |
| WebUSB, Web Serial, WebHID | Chromium | Microcontrollers, POS hardware, game controllers |
| Gamepad API | All major browsers | Controllers |
| Web NFC | Chrome on Android | Tags |

## 9. Other useful APIs

| API | Snippet | Notes |
|---|---|---|
| Notifications | `await Notification.requestPermission(); new Notification('Shipped', { body })` | Background push needs a service worker + Push API |
| Web Share | `if (navigator.canShare?.({ url })) await navigator.share({ title, url })` | Native share sheet; mostly mobile/some desktop; fall back to copy link |
| Fullscreen | `await el.requestFullscreen(); document.exitFullscreen()` | User gesture |
| Screen Wake Lock | `const lock = await navigator.wakeLock.request('screen')` | Recipes, boarding passes; released when tab hidden |
| Vibration | `navigator.vibrate([100, 50, 100])` | Not on iOS Safari |
| Page Visibility | `document.visibilityState`, `visibilitychange` | Pause video/polling in background |
| Files | `input.files[0].text()`, `URL.createObjectURL(blob)` (revoke later) | File System Access pickers are Chromium-only |
| Drag and drop | `dragstart`, `dragover` (`preventDefault`), `drop` → `e.dataTransfer.files` | |
| Web Crypto | `crypto.subtle.digest('SHA-256', bytes)` | Never roll your own crypto |
| Intl | `Intl.DateTimeFormat`, `NumberFormat`, `RelativeTimeFormat`, `PluralRules` | Locale-aware formatting |

## 10. Talking between windows, tabs and workers

| Need | API |
|---|---|
| Same-origin tabs broadcast | `BroadcastChannel` |
| React to `localStorage` changes in other tabs | `storage` event |
| Parent ↔ iframe / popup (any origin) | `window.postMessage` — **always check `event.origin`** |
| Page ↔ worker | `worker.postMessage` / `onmessage` |
| Shared connection across tabs | `SharedWorker` |

```js
// Log out every open tab at once
const auth = new BroadcastChannel('auth');
auth.postMessage({ type: 'logout' });
auth.onmessage = e => { if (e.data.type === 'logout') redirectToLogin(); };

// Cross-origin iframe messaging, done safely
window.addEventListener('message', event => {
  if (event.origin !== 'https://payments.example.com') return;   // reject unknown senders
  if (event.data?.type === 'payment-complete') confirmOrder(event.data.orderId);
});
paymentFrame.contentWindow.postMessage({ type: 'init', amount }, 'https://payments.example.com');
```

## 11. Interview checks

1. DOM vs BOM — give five BOM objects.
2. Compare cookies, localStorage, sessionStorage, IndexedDB. Where would you store a session token, a theme, a draft?
3. How does `sessionStorage` behave across tabs, reloads and tab duplication?
4. How do you sync state across tabs?
5. What conditions must be met before a site can access the camera?
6. Write camera start/stop code with error handling. How do you turn the camera light off?
7. How do you get the user's location and handle denial?
8. How do you copy text to the clipboard, and why might reading fail?
9. How would you build a color picker that works in every browser?
10. Why must `postMessage` handlers check `event.origin`?

Previous: [12 — DOM, events and vanilla components](12-dom-events-and-vanilla-components.md) · Next: [14 — From vanilla JS to React](14-from-vanilla-to-react.md)

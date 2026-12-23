// main.cjs — Dustwake as a desktop program. The game is the same files the web page
// runs, served from inside the package over its own scheme: no server, no network.
//   --windowed        start in a window (it starts full screen)
//   --low             start on the lowest picture setting
const { app, BrowserWindow, Menu, net, protocol, session } = require('electron');
const { join, resolve, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');

const ROOT = resolve(__dirname, 'game'), HOME = 'dustwake://game/dustwake/index.html';
const windowed = process.argv.includes('--windowed'), low = process.argv.includes('--low'), test = process.argv.includes('--test');
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', glb: 'model/gltf-binary', woff2: 'font/woff2', png: 'image/png' };

// the one inline script is the import map: allow exactly that text and nothing else inline
const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(join(ROOT, 'dustwake', 'index.html'), 'utf8'));
const hash = map ? ` 'sha256-${createHash('sha256').update(map[1]).digest('base64')}'` : '';
const CSP = `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'${hash}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'`;

protocol.registerSchemesAsPrivileged([{ scheme: 'dustwake', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit();

let win;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(async () => {
  protocol.handle('dustwake', async (req) => {
    const url = new URL(req.url);
    if (url.host !== 'game' || req.method !== 'GET') return new Response(null, { status: 404 });
    try {
      const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(ROOT + sep)) return new Response(null, { status: 404 });
      const res = await net.fetch(pathToFileURL(file).href), headers = new Headers(res.headers), type = TYPES[file.split('.').pop()];
      if (type) headers.set('Content-Type', type);
      headers.set('Content-Security-Policy', CSP);
      return new Response(res.body, { status: res.status, headers });
    } catch { return new Response(null, { status: 404 }); }
  });
  const ok = new Set(['pointerLock', 'fullscreen', 'screen-wake-lock']);
  session.defaultSession.setPermissionRequestHandler((_c, permission, done) => done(ok.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_c, permission) => ok.has(permission));
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_r, done) => done({ cancel: true }));
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    title: 'Dustwake', width: 1280, height: 720, minWidth: 640, minHeight: 360, backgroundColor: '#160b06', fullscreen: !windowed && !test,
    icon: join(__dirname, 'icon.png'), show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, webviewTag: false, backgroundThrottling: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-frame-navigate', (event) => { if (!String(event.url).startsWith('dustwake://game/')) event.preventDefault(); });
  win.on('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat) return;
    if (key.key === 'F11' || (key.alt && key.key === 'Enter')) { event.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
  });
  await win.loadURL(HOME + (low ? '?quality=low' : test ? '?quality=low&debug' : ''));
}).catch((error) => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());

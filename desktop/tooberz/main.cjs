const {app, BrowserWindow, Menu, net, protocol, session} = require('electron');
const {join, resolve, sep} = require('node:path');
const {pathToFileURL} = require('node:url');
const ROOT = resolve(__dirname, 'game');
const HOME = 'tooberz://game/index.html';
const compatible = process.argv.includes('--compatible-3d');

protocol.registerSchemesAsPrivileged([{
  scheme: 'tooberz',
  privileges: {standard: true, secure: true, supportFetchAPI: true}
}]);

let screen;
app.whenReady().then(async () => {
  protocol.handle('tooberz', async req => {
    const url = new URL(req.url);
    if (url.host !== 'game' || req.method !== 'GET') return new Response(null, {status: 404});
    try {
      const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(ROOT + sep)) return new Response(null, {status: 404});
      const resource = await net.fetch(pathToFileURL(file).href);
      const headers = new Headers(resource.headers);
      if (file.endsWith('.mjs') || file.endsWith('.js')) headers.set('Content-Type', 'text/javascript');
      if (file.endsWith('.html')) headers.set('Content-Type', 'text/html');
      headers.set('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'");
      return new Response(resource.body, {status: resource.status, headers});
    } catch {
      return new Response(null, {status: 404});
    }
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.webRequest.onBeforeRequest({urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*']}, (_request, callback) => callback({cancel: true}));
  Menu.setApplicationMenu(null);
  screen = new BrowserWindow({
    title: 'TOOBERZ • Last Call Float Club',
    width: 1366, height: 768, minWidth: 800, minHeight: 450, backgroundColor: '#182331',
    icon: join(__dirname, 'icon.png'), show: false,
    webPreferences: {sandbox: true, contextIsolation: true, nodeIntegration: false,
      webSecurity: true, allowRunningInsecureContent: false, webviewTag: false}
  });
  screen.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  screen.webContents.on('will-frame-navigate', (event, details) => {
    const target = event.url ?? details?.url ?? details ?? '';
    if (typeof target !== 'string' || !target.startsWith('tooberz://game/')) event.preventDefault();
  });
  screen.on('ready-to-show', () => screen.show());
  screen.webContents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat) return;
    if (key.key === 'F11' || (key.alt && key.key === 'Enter')) {
      event.preventDefault(); screen.setFullScreen(!screen.isFullScreen());
    }
  });
  await screen.loadURL(HOME + (compatible ? '?graphics=compatible' : ''));
}).catch(error => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());

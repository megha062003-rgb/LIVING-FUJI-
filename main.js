const { app, BrowserWindow, Tray, Menu, screen, nativeImage } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';
const helper = f => path.join(__dirname, 'helpers', f).replace('app.asar', 'app.asar.unpacked');
let win, tray, watcher, onDesktop = false, paused = false, sound = true, last = { x: -1, y: -1 };

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();

const run = js => { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(js, true).catch(() => {}); };

function attachWindows() {
  const handle = win.getNativeWindowHandle().readUInt32LE(0);
  const { size, scaleFactor } = screen.getPrimaryDisplay();
  execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', helper('attach.ps1'),
    String(handle), String(Math.round(size.width * scaleFactor)), String(Math.round(size.height * scaleFactor))],
    { windowsHide: true }, err => { if (err) console.error(err); });
}

// A small helper prints 1 when the cursor is over the bare desktop, 0 when another window is there
function watchDesktop() {
  watcher = isWin
    ? spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', helper('watch.ps1')], { windowsHide: true })
    : spawn('osascript', ['-l', 'JavaScript', helper('watch.js')]);
  watcher.stdout.on('data', d => { const l = d.toString().trim().split(/\s+/).pop(); onDesktop = l === '1'; });
}

function createWindow() {
  const b = screen.getPrimaryDisplay().bounds;
  win = new BrowserWindow({
    ...b, frame: false, show: false, skipTaskbar: true, resizable: false, movable: false, focusable: false,
    enableLargerThanScreen: true, ...(isWin ? {} : { type: 'desktop' }),
    webPreferences: { backgroundThrottling: false }
  });
  win.loadFile('scene.html');
  win.webContents.once('did-finish-load', () => {
    win.showInactive();
    if (isWin) attachWindows(); else { win.setBounds(b); win.setVisibleOnAllWorkspaces(true); }
    win.webContents.insertCSS('#hint{display:none!important}*{cursor:default}');
    run('unlock()');
  });
}

function followMouse() {
  setInterval(() => {
    if (paused || !onDesktop) return;
    const p = screen.getCursorScreenPoint(), b = screen.getPrimaryDisplay().bounds;
    const x = p.x - b.x, y = p.y - b.y;
    if ((x === last.x && y === last.y) || x < 0 || y < 0 || x > b.width || y > b.height) return;
    last = { x, y };
    run(`dispatchEvent(new PointerEvent('pointermove',{clientX:${x},clientY:${y}}))`);
  }, 30);
}

function menu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Flute sound', type: 'checkbox', checked: sound, click: i => { sound = i.checked; win.webContents.setAudioMuted(!sound); } },
    { label: 'Pause mouse effects', type: 'checkbox', checked: paused, click: i => { paused = i.checked; } },
    { label: 'Start at login', type: 'checkbox', checked: app.getLoginItemSettings(loginOptions()).openAtLogin,
      click: i => app.setLoginItemSettings({ openAtLogin: i.checked, ...loginOptions() }) },
    { type: 'separator' },
    { label: 'Quit Living Fuji', click: () => app.quit() }
  ]));
}
// the portable .exe unpacks to a temporary folder, so register the original file
const loginOptions = () => (process.env.PORTABLE_EXECUTABLE_FILE ? { path: process.env.PORTABLE_EXECUTABLE_FILE } : {});

app.whenReady().then(() => {
  if (app.dock) app.dock.hide();
  createWindow();
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 18, height: 18 }));
  tray.setToolTip('Living Fuji');
  menu();
  watchDesktop();
  followMouse();
  screen.on('display-metrics-changed', () => { win.setBounds(screen.getPrimaryDisplay().bounds); if (isWin) attachWindows(); });
});
app.on('will-quit', () => watcher && watcher.kill());

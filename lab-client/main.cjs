/**
 * SSR Lab: covers the screen until someone logs in, then shows a small timer.
 * All hours are counted by the website. This app only locks, warns and restarts.
 */
const { app, BrowserWindow, ipcMain, screen, session } = require('electron');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { readConfig, isLabPage, powerCommand, windowBounds } = require('./rules.cjs');

/** --practice shows what would happen but never restarts the computer or blocks closing. */
const practice = process.argv.includes('--practice');

function loadConfig() {
  // A file beside the user data wins, so the address can change without a new installer.
  const own = path.join(app.getPath('userData'), 'config.json');
  return readConfig(JSON.parse(fs.readFileSync(fs.existsSync(own) ? own : path.join(__dirname, 'config.json'), 'utf8')));
}

if (!app.requestSingleInstanceLock()) app.exit(0);

let main = null;
let covers = [];
let mayClose = practice;
let layout = 'full';

function coverOtherScreens() {
  covers.forEach((window) => window.destroy());
  covers = [];
  if (layout !== 'full') return;
  const first = screen.getPrimaryDisplay().id;
  for (const display of screen.getAllDisplays().filter((item) => item.id !== first)) {
    const cover = new BrowserWindow({ ...display.bounds, frame: false, skipTaskbar: true, focusable: false, backgroundColor: '#0F273B' });
    cover.setAlwaysOnTop(true, 'screen-saver');
    covers.push(cover);
  }
}

function applyLayout(next) {
  if (!['full', 'bar', 'alert'].includes(next) || !main) return;
  layout = next;
  const full = next === 'full';
  if (full) {
    main.setBounds(screen.getPrimaryDisplay().bounds);
    main.setKiosk(true);
  } else {
    main.setKiosk(false);
    main.setFullScreen(false);
    main.setBounds(windowBounds(next, screen.getPrimaryDisplay().workArea));
  }
  main.setAlwaysOnTop(true, 'screen-saver');
  if (next !== 'bar') {
    main.show();
    main.focus();
  }
  coverOtherScreens();
}

function finish(config, reason) {
  const action = reason === 'time-over' ? config.whenTimeIsOver : config.whenSomeoneLogsOut;
  if (action === 'lock') return;
  const [command, args] = powerCommand(action, process.platform);
  if (practice) {
    console.log(`Practice: would run "${command} ${args.join(' ')}"`);
    return;
  }
  execFile(command, args, (error) => {
    // The lock screen is already covering everything, so a refused restart still leaves the computer locked.
    if (error) console.error('The computer could not restart:', error.message);
  });
}

app.whenReady().then(() => {
  const config = loadConfig();
  // The lab page needs no camera, microphone, location or pop-ups.
  session.defaultSession.setPermissionRequestHandler((_page, _permission, answer) => answer(false));

  main = new BrowserWindow({
    ...screen.getPrimaryDisplay().bounds,
    frame: false,
    kiosk: true,
    movable: true,
    resizable: false,
    minimizable: false,
    skipTaskbar: true,
    backgroundColor: '#0F273B',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: practice,
      backgroundThrottling: false,
    },
  });
  main.removeMenu();
  main.setAlwaysOnTop(true, 'screen-saver');
  main.on('close', (event) => {
    if (!mayClose) event.preventDefault();
  });
  // If another program takes the front while the screen is locked, come back in front.
  main.on('blur', () => {
    if (layout === 'full' && !practice) setTimeout(() => layout === 'full' && main?.focus(), 200);
  });

  const page = main.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-navigate', (event, url) => {
    if (!isLabPage(url, config.origin)) event.preventDefault();
  });
  page.on('render-process-gone', () => void open());

  let retry = null;
  const open = async () => {
    clearTimeout(retry);
    try {
      await page.loadURL(config.labUrl);
    } catch {
      applyLayout('full');
      await page.loadFile(path.join(__dirname, 'offline.html')).catch(() => undefined);
      retry = setTimeout(open, 10_000);
    }
  };
  void open();

  /** Orders are accepted only from our own lab page. */
  const listen = (name, run) =>
    ipcMain.on(`ssr-lab:${name}`, (event, value) => {
      if (event.sender === page && isLabPage(event.senderFrame?.url ?? '', config.origin)) run(value);
    });
  listen('layout', applyLayout);
  listen('finish', (reason) => finish(config, reason));
  listen('exit', () => {
    mayClose = true;
    app.quit();
  });

  screen.on('display-added', coverOtherScreens);
  screen.on('display-removed', coverOtherScreens);
});

app.on('window-all-closed', () => app.quit());

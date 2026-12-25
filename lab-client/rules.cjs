/** Small decisions of the lock app, kept apart so they can be tested without opening a window. */

const ACTIONS = ['restart', 'shutdown', 'lock'];

function readConfig(raw) {
  const site = new URL(raw.siteUrl);
  const local = ['localhost', '127.0.0.1'].includes(site.hostname);
  if (site.protocol !== 'https:' && !local) throw new Error('siteUrl must start with https://');
  const pick = (value) => {
    if (!ACTIONS.includes(value)) throw new Error(`Use one of these: ${ACTIONS.join(', ')}. Found: ${value}`);
    return value;
  };
  return {
    origin: site.origin,
    labUrl: `${site.origin}/lab`,
    whenTimeIsOver: pick(raw.whenTimeIsOver ?? 'restart'),
    whenSomeoneLogsOut: pick(raw.whenSomeoneLogsOut ?? 'restart'),
  };
}

/** The lock window may only ever show the lab page of our own site. */
function isLabPage(url, origin) {
  try {
    const page = new URL(url);
    return page.origin === origin && page.pathname === '/lab';
  } catch {
    return false;
  }
}

/** The command that restarts or shuts down this computer. */
function powerCommand(action, platform) {
  if (platform === 'win32') return ['shutdown', [action === 'restart' ? '/r' : '/s', '/f', '/t', '0']];
  return ['systemctl', [action === 'restart' ? 'reboot' : 'poweroff', '-i']];
}

/** Where the window sits for each layout, inside the usable part of the screen. */
function windowBounds(layout, area) {
  if (layout === 'bar') return { width: 380, height: 120, x: area.x + area.width - 396, y: area.y + 16 };
  const width = 480;
  const height = 320;
  return {
    width,
    height,
    x: Math.round(area.x + (area.width - width) / 2),
    y: Math.round(area.y + (area.height - height) / 2),
  };
}

module.exports = { readConfig, isLabPage, powerCommand, windowBounds };

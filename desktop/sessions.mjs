import { permitted } from '../lib/adapter.mjs';

export function createSessions({ session, BrowserWindow, notify }) {
  const sessions = new Map(), windows = new Set(), accounts = new Map(), latestRules = new Map(), removers = [];
  function get(rule) {
    latestRules.set(rule.id,rule);
    if (sessions.has(rule.id)) return sessions.get(rule.id);
    const value = session.fromPartition('persist:' + rule.id);
    value.setPermissionRequestHandler((_c,_p,callback) => callback(false));
    value.setPermissionCheckHandler(() => false);
    const refresh = (_event,cookie) => {
      const latest = latestRules.get(rule.id);
      if (!latest?.loginCookie || cookie?.name !== latest.loginCookie) return;
      void status(latest).then(async state => {
        if (state === '已检测到登录凭据') await value.cookies.flushStore();
        notify({ id:rule.id,state });
      }).catch(() => {});
    };
    value.cookies.on('changed', refresh);
    removers.push(() => value.cookies.removeListener('changed', refresh));
    sessions.set(rule.id,value);
    return value;
  }
  async function status(rule) {
    if (rule.loginCookie) {
      const cookies = await get(rule).cookies.get({ name:rule.loginCookie,url:rule.loginStatusUrl || rule.loginUrl || rule.url });
      return cookies.some(c => c.value) ? '已检测到登录凭据' : '未检测到登录凭据';
    }
    return accounts.get(rule.id) || '待原站确认';
  }
  function create(rule, show = true) {
    const win = new BrowserWindow({ width: 1120, height: 820, show, title: rule.name, autoHideMenuBar: true,
      webPreferences: { session: get(rule), sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true } });
    windows.add(win);
    const wc = win.webContents;
    const guard = (event, legacy) => {
      if (event.isMainFrame !== false && !permitted(rule, event.url ?? legacy)) event.preventDefault();
    };
    wc.on('will-navigate',guard);
    wc.on('will-redirect',guard);
    wc.setWindowOpenHandler(({url}) => {
      if (permitted(rule,url)) setImmediate(() => { if (!win.isDestroyed()) void win.loadURL(url).catch(() => {}); });
      return { action:'deny' };
    });
    const confirmNavigation = () => {
      if (!permitted(rule, wc.getURL())) return;
      if (rule.loginSuccessPath && new URL(wc.getURL()).pathname === rule.loginSuccessPath && !accounts.has(rule.id)) {
        accounts.set(rule.id, '本次登录已确认');
        notify({ id:rule.id, state:'本次登录已确认' });
      }
    };
    wc.on('did-finish-load', confirmNavigation);
    wc.on('did-navigate-in-page', confirmNavigation);
    win.once('closed', () => windows.delete(win));
    return win;
  }
  async function open(rule,url,beforeLoad) {
    if (!permitted(rule,url)) throw new Error('目标地址与来源分区不符。');
    const win = create(rule);
    try { await beforeLoad?.(win); await win.loadURL(url); return win; }
    catch (e) { if (!win.isDestroyed()) win.destroy(); throw e; }
  }
  return { get, create, open, status, async login(rule) {
    const win = await open(rule,rule.loginUrl || rule.url);
    notify({ id:rule.id,state:await status(rule) });
    return win;
  }, flush:rule=>get(rule).cookies.flushStore(), openWindowCount:() => windows.size, async close() {
    removers.splice(0).forEach(remove => remove());
    for (const win of windows) if (!win.isDestroyed()) win.destroy();
    await Promise.allSettled([...sessions.values()].map(s => s.cookies.flushStore()));
    windows.clear(); sessions.clear(); accounts.clear(); latestRules.clear();
  } };
}

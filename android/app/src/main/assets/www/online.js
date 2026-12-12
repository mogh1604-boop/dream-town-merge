const SESSION_KEY = 'ghazamaza-online-session-v1';

function onlineConfig() {
  const config = globalThis.window?.GHAZAMAZA_ONLINE_CONFIG || globalThis.GHAZAMAZA_ONLINE_CONFIG || {};
  const url = String(config.supabaseUrl || '').trim().replace(/\/+$/, '');
  const anonKey = String(config.supabaseAnonKey || '').trim();
  if (!/^https:\/\//i.test(url) || !anonKey || /YOUR_|REPLACE_ME|example\.com/i.test(url + anonKey)) return null;
  return { url, anonKey, captchaTokenProvider: config.captchaTokenProvider, captchaToken: config.captchaToken };
}

export function isOnlineConfigured() { return Boolean(onlineConfig()); }
export function cleanPlayerHandle(value) { return String(value || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16); }
export function isValidPlayerHandle(value) { return /^[a-z0-9_]{3,16}$/.test(String(value || '').trim().toLowerCase()); }

function readSession() {
  try { return JSON.parse(globalThis.localStorage?.getItem(SESSION_KEY) || 'null'); }
  catch { return null; }
}
function writeSession(session) {
  try { globalThis.localStorage?.setItem(SESSION_KEY, JSON.stringify(session)); }
  catch { /* Local identity can still play offline if browser storage is unavailable. */ }
}
async function requestJson(url, options = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 12_000) : null;
  try {
    const response = await fetch(url, { ...options, signal: controller?.signal, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || data.message || `درخواست آنلاین ناموفق بود (${response.status})`);
      error.status = response.status;
      error.code = data.code || data.error_code || 'online-request-failed';
      error.details = data;
      throw error;
    }
    return data;
  } finally { if (timer) clearTimeout(timer); }
}

async function getSession() {
  const config = onlineConfig();
  if (!config) throw Object.assign(new Error('سرویس آنلاین هنوز تنظیم نشده است.'), { code: 'not-configured' });
  let session = readSession();
  if (session?.access_token && Number(session.expires_at || 0) > Date.now() + 60_000) return { config, session };

  if (session?.refresh_token) {
    try {
      const refreshed = await requestJson(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST', headers: { apikey: config.anonKey }, body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
      session = { access_token: refreshed.access_token, refresh_token: refreshed.refresh_token, user_id: refreshed.user?.id, expires_at: Date.now() + Number(refreshed.expires_in || 3600) * 1000 };
      writeSession(session);
      return { config, session };
    } catch { session = null; }
  }

  const captchaToken = typeof config.captchaTokenProvider === 'function'
    ? await config.captchaTokenProvider()
    : String(config.captchaToken || '');
  const created = await requestJson(`${config.url}/auth/v1/signup`, {
    method: 'POST', headers: { apikey: config.anonKey },
    body: JSON.stringify({
      data: { app: 'ghazamaza', account_type: 'anonymous_game_player' },
      gotrue_meta_security: captchaToken ? { captcha_token: captchaToken } : {},
    }),
  });
  if (!created.access_token || !created.user?.id) throw Object.assign(new Error('ساخت نشست امن بازیکن ناموفق بود.'), { code: 'anonymous-auth-failed' });
  session = { access_token: created.access_token, refresh_token: created.refresh_token, user_id: created.user.id, expires_at: Date.now() + Number(created.expires_in || 3600) * 1000 };
  writeSession(session);
  return { config, session };
}

async function invoke(action, payload = {}) {
  const { config, session } = await getSession();
  return requestJson(`${config.url}/functions/v1/ghazamaza-api`, {
    method: 'POST',
    headers: { apikey: config.anonKey, Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ action, ...payload }),
  });
}

export async function checkPlayerHandle(handle) {
  if (!isValidPlayerHandle(handle)) return { available: false, code: 'invalid-handle', suggestions: [] };
  const normalized = cleanPlayerHandle(handle);
  return invoke('check-handle', { handle: normalized });
}

export async function claimPlayerHandle({ handle, displayName, stats }) {
  if (!isValidPlayerHandle(handle)) throw Object.assign(new Error('شناسه باید ۳ تا ۱۶ حرف انگلیسی کوچک، عدد یا زیرخط داشته باشد.'), { code: 'invalid-handle' });
  const normalized = cleanPlayerHandle(handle);
  return invoke('claim-handle', { handle: normalized, displayName: String(displayName || '').slice(0, 18), baseline: safeStats(stats) });
}

export async function changePlayerHandle(handle) {
  if (!isValidPlayerHandle(handle)) throw Object.assign(new Error('شناسه باید ۳ تا ۱۶ حرف انگلیسی کوچک، عدد یا زیرخط داشته باشد.'), { code: 'invalid-handle' });
  const normalized = cleanPlayerHandle(handle);
  return invoke('change-handle', { handle: normalized });
}

function safeStats(stats = {}) {
  return {
    level: Math.max(1, Math.min(999, Math.floor(Number(stats.level) || 1))),
    ordersDone: Math.max(0, Math.min(2_000_000_000, Math.floor(Number(stats.ordersDone) || 0))),
    merges: Math.max(0, Math.min(2_000_000_000, Math.floor(Number(stats.merges) || 0))),
    totalCoinsEarned: Math.max(0, Math.min(2_000_000_000_000, Math.floor(Number(stats.totalCoinsEarned) || 0))),
  };
}

export async function syncPlayerProgress({ displayName, stats }) {
  return invoke('sync-progress', { displayName: String(displayName || '').slice(0, 18), stats: safeStats(stats) });
}

export async function loadLeaderboard(period = 'daily') {
  const safePeriod = ['daily', 'weekly', 'monthly'].includes(period) ? period : 'daily';
  return invoke('leaderboard', { period: safePeriod });
}

export async function acknowledgeLeaderboardRewards(rewardIds = []) {
  const safeIds = [...new Set((Array.isArray(rewardIds) ? rewardIds : []).filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id))))].slice(0, 20);
  if (!safeIds.length) return { ok: true, acknowledged: 0 };
  return invoke('ack-leaderboard-rewards', { rewardIds: safeIds });
}

export async function deleteOnlinePlayerAccount() {
  const result = await invoke('delete-account');
  try { globalThis.localStorage?.removeItem(SESSION_KEY); } catch { /* Continue local play if session storage is locked. */ }
  return result;
}

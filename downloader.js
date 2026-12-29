const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const core = require('./core');
const catalog = require('./volume-catalog');

const AUDIO_RE = /\.(flac|wav|mp3|m4a|ogg|aac|opus)$/i;
const STATE_FILE = '.netmd-download-state.json';

const PRESETS = {
  gentle: {
    id: 'gentle',
    label: 'Gentle (safest)',
    description: 'Slow request pacing, 18–32s cooldown between tracks, 2 MB/s cap.',
    sleepRequests: 3,
    minCooldown: 18,
    maxCooldown: 32,
    limitRate: '2M',
    retries: 2,
    fragmentRetries: 2,
    socketTimeout: 25
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    description: 'Moderate pacing, 8–16s cooldown between tracks, 4 MB/s cap.',
    sleepRequests: 1.5,
    minCooldown: 8,
    maxCooldown: 16,
    limitRate: '4M',
    retries: 2,
    fragmentRetries: 2,
    socketTimeout: 25
  },
  steady: {
    id: 'steady',
    label: 'Faster',
    description: 'Light pacing, 3–6s cooldown between tracks, uncapped bandwidth.',
    sleepRequests: 0.75,
    minCooldown: 3,
    maxCooldown: 6,
    limitRate: '',
    retries: 2,
    fragmentRetries: 2,
    socketTimeout: 25
  }
};

const FORMATS = ['flac', 'm4a', 'mp3', 'opus'];
const BROWSERS = ['none', 'firefox', 'chrome', 'edge', 'brave', 'file'];
const RATE_LIMITS = ['', '1M', '2M', '4M', '8M'];

function findYtDlp() {
  const localTools = path.join(core.ROOT, '.tools', 'yt-dlp');
  if (fs.existsSync(localTools)) {
    for (const name of ['yt-dlp.exe', 'yt-dlp']) {
      const candidate = path.join(localTools, name);
      try { if (fs.statSync(candidate).isFile()) return candidate; } catch (_) {}
    }
  }
  return core.findOnPath('yt-dlp.exe') || core.findOnPath('yt-dlp');
}

function safeFolder(relative) {
  if (typeof relative !== 'string') throw Error('Enter a target folder name inside Music.');
  const trimmed = relative.trim().replace(/^[/\\]+|[/\\]+$/g, '');
  if (!trimmed) throw Error('Enter a target folder name inside Music.');
  if (path.isAbsolute(trimmed)) throw Error('Choose a folder name inside the Music directory, not a full path.');
  const parts = trimmed.split(/[\\/]+/).filter(Boolean);
  if (!parts.length) throw Error('Enter a valid folder name.');
  for (const part of parts) {
    if (part === '.' || part === '..') throw Error('Folder path cannot leave the Music directory.');
    if (part.startsWith('.')) throw Error('Hidden folders cannot be used as download targets.');
    if (part.toLowerCase() === 'netmd studio' || part.toLowerCase() === '.tools') {
      throw Error('Choose a music folder instead of an app folder.');
    }
    if (/[<>:"|?*\x00-\x1f]/.test(part) || /[ .]$/.test(part)) {
      throw Error('Folder name contains invalid Windows characters.');
    }
  }
  const normalized = parts.join(path.sep);
  const absPath = path.resolve(core.ROOT, normalized);
  if (!absPath.startsWith(core.ROOT + path.sep)) {
    throw Error('Target folder must stay inside the Music directory.');
  }
  return { folder: parts.join('/'), absPath };
}

function safeCookiesFile(relative) {
  if (typeof relative !== 'string' || !relative.trim()) {
    throw Error('Enter the relative path to a cookies.txt file inside Music.');
  }
  const cleaned = relative.trim();
  if (path.isAbsolute(cleaned)) {
    throw Error('Place cookies.txt inside the Music folder and enter its relative path.');
  }
  const absPath = path.resolve(core.ROOT, cleaned);
  if (!absPath.startsWith(core.ROOT + path.sep) || absPath.startsWith(__dirname + path.sep)) {
    throw Error('cookies.txt must be located inside the Music folder.');
  }
  if (!/\.txt$/i.test(absPath)) throw Error('Cookies file must be a .txt file.');
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    throw Error(`Cookies file not found: ${cleaned}`);
  }
  return absPath;
}

function extractVideoId(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\.|^m\.|^music\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? { extractor: 'youtube', id } : null;
    }
    if (host === 'youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) return { extractor: 'youtube', id: v };
      const match = u.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{6,20})/);
      if (match) return { extractor: 'youtube', id: match[1] };
    }
  } catch (_) {}
  return null;
}

const UNWANTED_RE = /\b(cover|karaoke|reaction|live|instrumental|8-?bit|slowed|sped\s*up|nightcore|tutorial|lesson|bass\s*tab|guitar\s*tab|drum\s*cover|piano\s*cover|1\s*hour|10\s*hour|full\s*album|mixtape|playlist|compilation)\b/i;

function scoreSearchEntry(entry, query) {
  if (!entry || !entry.id) return -1e9;
  const title = String(entry.title || '');
  const channel = String(entry.channel || entry.uploader || '');
  const titleLow = title.toLowerCase();
  const channelLow = channel.toLowerCase();
  const cleanQuery = String(query || '').replace(/\b(official|audio|video|lyric|lyrics)\b/gi, ' ').trim().toLowerCase();
  const tokens = cleanQuery.split(/[^a-z0-9]+/i).filter(t => t.length >= 2);
  let score = 0;

  // Prefer official artist Topic channels and artist-owned channels
  if (/\s-\s*topic$/i.test(channel)) score += 60;
  else if (/vevo$/i.test(channel)) score += 50;
  else if (/official/i.test(channel)) score += 30;

  // Strong bonus when the artist words appear in the channel name itself
  const leadTokens = tokens.slice(0, 2);
  const titleTokens = tokens.slice(2);
  if (leadTokens.length && leadTokens.every(t => channelLow.includes(t))) score += 45;
  else if (leadTokens.some(t => channelLow.includes(t))) score += 20;

  // Require matching song-title tokens so an unrelated track on the artist's channel cannot win
  let titleHits = 0;
  for (const t of titleTokens) {
    if (titleLow.includes(t)) { score += 35; titleHits++; }
  }
  if (titleTokens.length && titleHits === 0) score -= 120;
  for (const t of leadTokens) {
    if (titleLow.includes(t)) score += 8;
  }

  // Prefer studio audio cues
  if (/official\s*audio|album\s*version|remaster/i.test(title)) score += 20;

  // Penalize covers/live/full-albums unless explicitly requested in the query
  const match = title.match(UNWANTED_RE);
  if (match && !cleanQuery.includes(match[1].toLowerCase())) score -= 55;

  // Prefer single-track durations (45s–11m)
  const dur = Number(entry.duration);
  if (Number.isFinite(dur) && dur > 0) {
    if (dur >= 60 && dur <= 660) score += 15;
    else if (dur < 45 || dur > 900) score -= 45;
  }
  return score;
}

function pickBestSearchEntry(entries, query) {
  if (!Array.isArray(entries) || !entries.length) return null;
  let best = null;
  let bestScore = -1e9;
  for (const entry of entries) {
    if (!entry || !entry.id || String(entry.url || '').includes('/channel/')) continue;
    const s = scoreSearchEntry(entry, query);
    if (s > bestScore) {
      bestScore = s;
      best = entry;
    }
  }
  return best;
}

function resolveSearchTarget(query, ytDlpPath, opts) {
  return new Promise(resolve => {
    const args = ['--flat-playlist', '-J', '--no-warnings', '--socket-timeout', String(opts.socketTimeout || 25)];
    if (opts.cookieSource === 'file' && opts.cookiesFile) {
      try { args.push('--cookies', safeCookiesFile(opts.cookiesFile)); } catch (_) {}
    } else if (opts.cookieSource !== 'none' && opts.cookieSource !== 'file') {
      const spec = opts.cookieProfile ? `${opts.cookieSource}:${opts.cookieProfile}` : opts.cookieSource;
      args.push('--cookies-from-browser', spec);
    }
    args.push(`ytsearch6:${query}`);
    const p = spawn(ytDlpPath, args, { windowsHide: true, shell: false });
    let out = '', err = '';
    const timer = setTimeout(() => { try { p.kill(); } catch (_) {} resolve({ url: `ytsearch1:${query}`, channel: '', title: '', stderr: err }); }, 25000);
    p.stdout.on('data', d => out += d);
    p.stderr.on('data', d => err = (err + d).slice(-6000));
    p.on('error', e => { clearTimeout(timer); resolve({ url: `ytsearch1:${query}`, channel: '', title: '', stderr: e.message }); });
    p.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) return resolve({ url: `ytsearch1:${query}`, channel: '', title: '', stderr: err });
      try {
        const json = JSON.parse(out);
        const best = pickBestSearchEntry(json.entries || [], query);
        if (best && best.id) {
          return resolve({
            url: `https://www.youtube.com/watch?v=${best.id}`,
            videoId: best.id,
            channel: best.channel || best.uploader || '',
            title: best.title || '',
            stderr: ''
          });
        }
      } catch (_) {}
      resolve({ url: `ytsearch1:${query}`, channel: '', title: '', stderr: err });
    });
  });
}

function normalizeTarget(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (/^ytsearch\d*:/i.test(s)) {
    const query = s.replace(/^ytsearch\d*:/i, '').trim();
    if (!query) return null;
    return { target: `ytsearch1:${query}`, isSearch: true, searchQuery: query };
  }
  let u;
  try {
    u = new URL(s);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
  } catch (_) {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, '').toLowerCase();
  if (host === 'youtube.com' && u.pathname.replace(/\/+$/, '') === '/results') {
    const q = (u.searchParams.get('search_query') || '').trim();
    if (q) return { target: `ytsearch1:${q}`, isSearch: true, searchQuery: q };
  }
  return { target: u.href, isSearch: false, searchQuery: '' };
}

function parseUrls(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const urls = [];
  const invalid = [];
  const seen = new Set();
  let pendingLabel = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) { pendingLabel = ''; continue; }
    if (line.startsWith('#')) {
      const comment = line.replace(/^#+\s*/, '').trim();
      if (comment && !/direct video links|archive|one link per line/i.test(comment)) {
        pendingLabel = comment.replace(/^\d{1,3}\s*[-–—]\s*/, '').trim();
      }
      continue;
    }
    const norm = normalizeTarget(line);
    if (!norm) {
      invalid.push({ line: i + 1, value: line });
      pendingLabel = '';
      continue;
    }
    const vid = norm.isSearch ? null : extractVideoId(norm.target);
    const dedupeKey = vid
      ? `${vid.extractor}:${vid.id}`
      : (norm.isSearch ? `ytsearch:${norm.searchQuery.toLowerCase()}` : norm.target);
    const label = pendingLabel;
    pendingLabel = '';
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    urls.push({
      url: norm.target,
      videoId: vid ? vid.id : null,
      extractor: vid ? vid.extractor : null,
      isSearch: norm.isSearch,
      searchQuery: norm.searchQuery,
      label
    });
  }
  return { urls, invalid };
}

function readArchiveIds(archiveAbs) {
  const set = new Set();
  if (!fs.existsSync(archiveAbs)) return set;
  try {
    const text = fs.readFileSync(archiveAbs, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2) set.add(`${parts[0].toLowerCase()}:${parts[1]}`);
    }
  } catch (_) {}
  return set;
}

function validateOptions(raw = {}) {
  const presetId = PRESETS[raw.preset] ? raw.preset : 'gentle';
  const preset = PRESETS[presetId];
  const format = FORMATS.includes(raw.format) ? raw.format : 'flac';
  const cookieSource = BROWSERS.includes(raw.cookieSource) ? raw.cookieSource : 'firefox';
  const cookieProfile = typeof raw.cookieProfile === 'string'
    ? raw.cookieProfile.trim().replace(/[^A-Za-z0-9._ -]/g, '').slice(0, 64)
    : '';
  const cookiesFile = typeof raw.cookiesFile === 'string' ? raw.cookiesFile.trim() : '';
  const sleepRequests = clampNumber(raw.sleepRequests, 0, 15, preset.sleepRequests);
  const minCooldown = Math.round(clampNumber(raw.minCooldown, 0, 180, preset.minCooldown));
  const maxCooldown = Math.round(clampNumber(raw.maxCooldown, minCooldown, 240, Math.max(minCooldown, preset.maxCooldown)));
  const limitRate = raw.limitRate !== undefined && RATE_LIMITS.includes(raw.limitRate) ? raw.limitRate : preset.limitRate;
  const embedMetadata = raw.embedMetadata !== false;
  const embedThumbnail = raw.embedThumbnail !== false;
  const useArchive = raw.useArchive !== false;
  const keepNumbering = raw.keepNumbering !== false;
  const pauseOnBotCheck = raw.pauseOnBotCheck !== false;
  const concurrency = Math.min(3, Math.max(1, Math.round(Number(raw.concurrency) || 1)));
  return {
    preset: presetId,
    format,
    cookieSource,
    cookieProfile,
    cookiesFile,
    sleepRequests,
    minCooldown,
    maxCooldown,
    limitRate,
    concurrency,
    retries: preset.retries,
    fragmentRetries: preset.fragmentRetries,
    socketTimeout: preset.socketTimeout,
    embedMetadata,
    embedThumbnail,
    useArchive,
    keepNumbering,
    pauseOnBotCheck
  };
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function padNumber(n, total) {
  const width = Math.max(2, String(Math.max(1, total)).length);
  return String(n).padStart(width, '0');
}

function buildArgs({ url, index, total, folderAbs, archiveAbs, opts, ffmpegDir }) {
  const norm = normalizeTarget(url);
  const resolvedUrl = norm ? norm.target : url;
  const isSearch = !!(norm && norm.isSearch);
  const args = [];
  if (opts.cookieSource === 'file' && opts.cookiesFile) {
    args.push('--cookies', safeCookiesFile(opts.cookiesFile));
  } else if (opts.cookieSource !== 'none' && opts.cookieSource !== 'file') {
    const spec = opts.cookieProfile ? `${opts.cookieSource}:${opts.cookieProfile}` : opts.cookieSource;
    args.push('--cookies-from-browser', spec);
  }
  if (ffmpegDir) args.push('--ffmpeg-location', ffmpegDir);
  args.push('-f', 'bestaudio');
  args.push('-x', '--audio-format', opts.format);
  if (opts.embedMetadata) args.push('--embed-metadata');
  if (opts.embedThumbnail) args.push('--embed-thumbnail', '--convert-thumbnails', 'jpg');
  if (!isSearch) args.push('--no-playlist');
  args.push('--no-overwrites', '--no-color', '--newline', '--progress');
  args.push('--socket-timeout', String(opts.socketTimeout));
  args.push('--retries', String(opts.retries));
  args.push('--fragment-retries', String(opts.fragmentRetries));
  args.push('--retry-sleep', 'http:exp=2:30');
  if (opts.sleepRequests > 0) args.push('--sleep-requests', String(opts.sleepRequests));
  if (opts.limitRate) args.push('--limit-rate', opts.limitRate);
  if (opts.useArchive) args.push('--download-archive', archiveAbs);
  args.push('-P', folderAbs);
  const template = opts.keepNumbering
    ? `${padNumber(index, total)} - %(title).120B.%(ext)s`
    : '%(title).120B.%(ext)s';
  args.push('-o', template);
  args.push(resolvedUrl);
  return args;
}

function quotePs(arg) {
  if (/^[A-Za-z0-9._:/\\-]+$/.test(arg)) return arg;
  return `"${String(arg).replace(/"/g, '`"')}"`;
}

function toRelativeDisplay(p) {
  if (!p) return null;
  const resolved = path.resolve(p);
  if (resolved.startsWith(core.ROOT + path.sep)) {
    return path.relative(core.ROOT, resolved).replace(/\\/g, '/');
  }
  return path.basename(resolved);
}

function formatCommandPreview({ folder, opts, urlsCount = 0 }) {
  const { folder: relFolder } = safeFolder(folder);
  const relDir = relFolder.replace(/\\/g, '/');
  const lines = ['yt-dlp'];
  if (opts.cookieSource === 'file' && opts.cookiesFile) {
    lines.push(`  --cookies ${quotePs(opts.cookiesFile.replace(/\\/g, '/'))}`);
  } else if (opts.cookieSource !== 'none' && opts.cookieSource !== 'file') {
    const spec = opts.cookieProfile ? `${opts.cookieSource}:${opts.cookieProfile}` : opts.cookieSource;
    lines.push(`  --cookies-from-browser ${spec}`);
  }
  lines.push(`  -a ${quotePs(`${relDir}/urls.txt`)}`);
  lines.push('  -f bestaudio');
  lines.push(`  -x --audio-format ${opts.format}`);
  if (opts.embedMetadata) lines.push('  --embed-metadata');
  if (opts.embedThumbnail) lines.push('  --embed-thumbnail --convert-thumbnails jpg');
  lines.push('  --no-playlist --no-overwrites');
  lines.push(`  --sleep-requests ${opts.sleepRequests}`);
  lines.push(`  --sleep-interval ${opts.minCooldown} --max-sleep-interval ${opts.maxCooldown}`);
  lines.push(`  --retries ${opts.retries} --fragment-retries ${opts.fragmentRetries} --retry-sleep http:exp=2:30 --socket-timeout ${opts.socketTimeout}`);
  if (opts.limitRate) lines.push(`  --limit-rate ${opts.limitRate}`);
  if (opts.useArchive) lines.push(`  --download-archive ${quotePs(`${relDir}/downloaded.txt`)}`);
  lines.push(`  -P ${quotePs(relDir)}`);
  lines.push(`  -o ${quotePs(opts.keepNumbering ? '%(autonumber)02d - %(title).120B.%(ext)s' : '%(title).120B.%(ext)s')}`);
  const header = urlsCount
    ? `# NetMD Studio runs these one track at a time (${urlsCount} queued) with stable numbering and auto-pause on 429/auth blocks.\n`
    : '# NetMD Studio runs tracks one at a time with stable numbering and auto-pause on 429/auth blocks.\n';
  return header + lines.join(' `\n');
}

function classifyError(text) {
  const s = String(text || '');
  if (/HTTP Error 429|Too Many Requests|temporarily blocked|rate.?limit/i.test(s)) {
    return {
      kind: 'rate_limit',
      pause: true,
      summary: 'YouTube rate-limited this connection (HTTP 429). Queue paused so it can cool down safely.'
    };
  }
  if (/Sign in to confirm you.?re not a bot|confirm your age|cookies are no longer valid/i.test(s)) {
    return {
      kind: 'auth_or_bot',
      pause: true,
      summary: 'YouTube requested sign-in / verification. Queue paused — refresh browser cookies or wait before resuming.'
    };
  }
  if (/could not copy .*cookie|database is locked|permission denied.*cookie|could not find .*cookies|failed to decrypt.*cookie|DPAPI/i.test(s)) {
    return {
      kind: 'cookie_error',
      pause: true,
      summary: 'Could not read browser cookies. Close the browser (e.g. Firefox) or switch to a cookies.txt file or None.'
    };
  }
  if (/Video unavailable|Private video|has been removed|copyright claim|not available in your country|Premieres in|is offline/i.test(s)) {
    return {
      kind: 'unavailable',
      pause: false,
      summary: 'Track is unavailable or private on YouTube.'
    };
  }
  if (/Connection reset|timed out|Unable to download webpage|getaddrinfo failed|Name or service not known|SSLError|IncompleteRead|RemoteDisconnected|HTTP Error 5\d\d/i.test(s)) {
    return {
      kind: 'network',
      pause: false,
      summary: 'Temporary connection issue while contacting YouTube.'
    };
  }
  return {
    kind: 'error',
    pause: false,
    summary: s.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(-1)[0] || 'Download failed.'
  };
}

function atomicWrite(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.tmp';
  fs.writeFileSync(temp, content, 'utf8');
  fs.renameSync(temp, file);
}

function listFolders() {
  const byName = new Map();
  for (const e of fs.readdirSync(core.ROOT, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'NetMD Studio') continue;
    const abs = path.join(core.ROOT, e.name);
    let audioCount = 0;
    let hasUrls = false;
    let archiveCount = 0;
    try {
      for (const f of fs.readdirSync(abs, { withFileTypes: true })) {
        if (f.isFile() && AUDIO_RE.test(f.name)) audioCount++;
        if (f.isFile() && f.name.toLowerCase() === 'urls.txt') hasUrls = true;
        if (f.isFile() && f.name.toLowerCase() === 'downloaded.txt') {
          archiveCount = readArchiveIds(path.join(abs, f.name)).size;
        }
      }
    } catch (_) {}
    byName.set(e.name.toLowerCase(), {
      folder: e.name,
      exists: true,
      audioCount,
      hasUrls,
      archiveCount,
      source: 'disk'
    });
  }
  try {
    for (const v of catalog.load()) {
      const k = v.title.toLowerCase();
      if (!byName.has(k)) {
        byName.set(k, {
          folder: v.title,
          exists: false,
          audioCount: 0,
          hasUrls: false,
          archiveCount: 0,
          source: v.kind
        });
      }
    }
  } catch (_) {}
  return [...byName.values()].sort((a, b) => a.folder.localeCompare(b.folder));
}

function loadFolder(relative) {
  const { folder, absPath } = safeFolder(relative);
  const exists = fs.existsSync(absPath);
  const urlsPath = path.join(absPath, 'urls.txt');
  const archivePath = path.join(absPath, 'downloaded.txt');
  const statePath = path.join(absPath, STATE_FILE);
  const rawUrls = exists && fs.existsSync(urlsPath) ? fs.readFileSync(urlsPath, 'utf8') : '';
  const archiveIds = exists ? readArchiveIds(archivePath) : new Set();
  const audioFiles = exists
    ? fs.readdirSync(absPath).filter(f => AUDIO_RE.test(f)).sort()
    : [];
  let saved = null;
  if (exists && fs.existsSync(statePath)) {
    try { saved = JSON.parse(fs.readFileSync(statePath, 'utf8')); } catch (_) {}
  }
  const { urls, invalid } = parseUrls(rawUrls);
  return {
    folder,
    exists,
    rawUrls,
    urlsCount: urls.length,
    invalidCount: invalid.length,
    archivedMatchCount: urls.filter(u => u.videoId && archiveIds.has(`${u.extractor}:${u.videoId}`)).length,
    archiveCount: archiveIds.size,
    audioCount: audioFiles.length,
    savedOptions: saved?.options || null,
    savedItems: Array.isArray(saved?.items) ? saved.items : []
  };
}

function createDownloader() {
  const activeChildren = new Set();
  const activeTimers = new Set();
  let pauseRequested = false;
  let stopRequested = false;
  let cachedVersion = null;
  let versionChecked = false;
  let consecutiveNetworkErrors = 0;
  let activeCount = 0;
  let coolingCount = 0;
  let pausedForBlock = false;

  let state = {
    status: 'idle', // idle | running | cooldown | paused | done | error
    message: 'Paste URLs or pick a playlist folder to begin.',
    folder: '',
    options: validateOptions({}),
    items: [],
    currentIndex: -1,
    percent: 0,
    speed: '',
    eta: '',
    cooldownRemaining: 0,
    pauseReason: null,
    pauseRequested: false,
    events: [],
    updatedAt: new Date().toISOString()
  };

  function logEvent(kind, message) {
    state.events.push({ time: new Date().toISOString(), kind, message });
    if (state.events.length > 200) state.events = state.events.slice(-200);
    state.updatedAt = new Date().toISOString();
  }

  function persistState() {
    if (!state.folder) return;
    try {
      const { absPath } = safeFolder(state.folder);
      atomicWrite(path.join(absPath, STATE_FILE), JSON.stringify({
        folder: state.folder,
        options: state.options,
        items: state.items,
        updatedAt: new Date().toISOString()
      }, null, 2) + '\n');
    } catch (_) {}
  }

  function clearCooldown() {
    for (const t of activeTimers) { clearTimeout(t); clearInterval(t); }
    activeTimers.clear();
    coolingCount = 0;
    state.cooldownRemaining = 0;
  }

  function isActive() {
    return state.status === 'running' || state.status === 'cooldown';
  }

  function getState() {
    return {
      ...state,
      busy: isActive(),
      summary: {
        total: state.items.length,
        done: state.items.filter(i => i.status === 'done' || i.status === 'archived').length,
        queued: state.items.filter(i => i.status === 'queued').length,
        failed: state.items.filter(i => i.status === 'failed' || i.status === 'unavailable').length
      }
    };
  }

  function getEnv() {
    const ytDlpPath = findYtDlp();
    if (ytDlpPath && !versionChecked) {
      versionChecked = true;
      const p = spawn(ytDlpPath, ['--version'], { windowsHide: true });
      let out = '';
      p.stdout.on('data', d => out += d);
      p.on('close', code => { if (code === 0) cachedVersion = out.trim(); });
      p.on('error', () => {});
    }
    return {
      ytDlp: { available: !!ytDlpPath, path: toRelativeDisplay(ytDlpPath), version: cachedVersion },
      ffmpeg: { available: !!core.ffmpeg, path: toRelativeDisplay(core.ffmpeg) },
      folders: listFolders(),
      presets: Object.values(PRESETS),
      state: getState()
    };
  }

  function saveUrls(folderInput, rawUrls) {
    const { folder, absPath } = safeFolder(folderInput);
    const { urls, invalid } = parseUrls(rawUrls);
    if (invalid.length && !urls.length) {
      throw Error(`No valid http(s) URLs found (${invalid.length} invalid line(s)).`);
    }
    fs.mkdirSync(absPath, { recursive: true });
    atomicWrite(path.join(absPath, 'urls.txt'), String(rawUrls || '').replace(/\r?\n/g, '\r\n').trimEnd() + (String(rawUrls || '').trim() ? '\r\n' : ''));
    return { ...loadFolder(folder), invalid };
  }

  function waitCooldown(seconds, nextIndex) {
    return new Promise(resolve => {
      if (seconds <= 0 || stopRequested || pauseRequested) return resolve();
      coolingCount++;
      if (activeCount === 0) state.status = 'cooldown';
      const end = Date.now() + seconds * 1000;
      const updateMsg = () => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (left > state.cooldownRemaining || coolingCount === 1) state.cooldownRemaining = left;
        if (activeCount === 0 && left > 0) {
          state.message = `Cooling down ${left}s before track ${padNumber(nextIndex + 1, state.items.length)} to avoid YouTube rate limits…`;
        }
      };
      updateMsg();
      logEvent('cooldown', `Waiting ${seconds}s before track ${padNumber(nextIndex + 1, state.items.length)}.`);
      const tick = setInterval(updateMsg, 500);
      activeTimers.add(tick);
      const timer = setTimeout(() => {
        clearInterval(tick);
        activeTimers.delete(tick);
        activeTimers.delete(timer);
        coolingCount = Math.max(0, coolingCount - 1);
        if (coolingCount === 0) state.cooldownRemaining = 0;
        resolve();
      }, seconds * 1000);
      activeTimers.add(timer);
    });
  }

  function sleepMs(ms) {
    return new Promise(resolve => {
      if (ms <= 0 || stopRequested || pauseRequested) return resolve();
      const t = setTimeout(() => { activeTimers.delete(t); resolve(); }, ms);
      activeTimers.add(t);
    });
  }

  function runSingleTrack(idx, ytDlpPath, folderAbs, archiveAbs, opts) {
    const item = state.items[idx];
    const ffmpegDir = core.ffmpeg ? path.dirname(core.ffmpeg) : null;
    return new Promise(async resolve => {
      activeCount++;
      state.status = 'running';
      state.currentIndex = idx;
      item.status = 'downloading';
      item.error = '';
      item.percent = 0;

      // Resolve search URLs / ytsearch1 queries to a single official artist / Topic video first
      let targetUrl = item.url;
      const norm = normalizeTarget(item.url);
      if (norm && norm.isSearch) {
        item.stage = 'Finding official artist audio…';
        state.message = `Finding official track for ${padNumber(idx + 1, state.items.length)}/${state.items.length}: ${norm.searchQuery}`;
        const match = await resolveSearchTarget(norm.searchQuery, ytDlpPath, opts);
        if (stopRequested) {
          activeCount = Math.max(0, activeCount - 1);
          return resolve({ code: -1, archived: false, outputFile: '', stderr: 'Stopped' });
        }
        if (match.stderr) {
          const classified = classifyError(match.stderr);
          if (classified.pause) {
            activeCount = Math.max(0, activeCount - 1);
            return resolve({ code: 1, archived: false, outputFile: '', stderr: match.stderr });
          }
        }
        targetUrl = match.url;
        if (match.videoId) item.videoId = match.videoId;
        if (match.title) item.title = match.title;
        if (match.channel) logEvent('info', `Track ${padNumber(idx + 1, state.items.length)} matched: "${match.title}" (${match.channel})`);
      }

      const args = buildArgs({
        url: targetUrl,
        index: idx + 1,
        total: state.items.length,
        folderAbs,
        archiveAbs,
        opts,
        ffmpegDir
      });
      item.stage = 'Fetching metadata…';
      state.message = activeCount > 1
        ? `Downloading ${activeCount} tracks in parallel…`
        : `Downloading ${padNumber(idx + 1, state.items.length)}/${state.items.length}: ${item.title || item.url}`;
      logEvent('start', `Track ${padNumber(idx + 1, state.items.length)}: ${targetUrl}`);

      let stderr = '';
      let stdoutBuf = '';
      let archived = false;
      let outputFile = '';
      const child = spawn(ytDlpPath, args, { windowsHide: true, shell: false });
      activeChildren.add(child);

      const handleLine = rawLine => {
        const line = rawLine.trim();
        if (!line) return;
        const pct = line.match(/\[download\]\s+([\d.]+)%(?:\s+of\s+~?[\d.]+\S+)?(?:\s+at\s+(\S+))?(?:\s+ETA\s+(\S+))?/);
        if (pct) {
          item.percent = Number(pct[1]);
          const spd = pct[2] && pct[2] !== 'Unknown' ? pct[2] : '';
          const eta = pct[3] && pct[3] !== 'Unknown' ? pct[3] : '';
          item.stage = `${item.percent.toFixed(0)}%${spd ? ' · ' + spd : ''}${eta ? ' · ETA ' + eta : ''}`;
          if (activeCount === 1) {
            state.percent = item.percent;
            state.speed = spd;
            state.eta = eta;
            state.message = `Track ${padNumber(idx + 1, state.items.length)}/${state.items.length} · ${item.stage}`;
          } else {
            const activeItems = state.items.filter(x => x.status === 'downloading');
            state.percent = activeItems.reduce((s, x) => s + (x.percent || 0), 0) / Math.max(1, activeItems.length);
            state.speed = '';
            state.eta = '';
            state.message = `Downloading ${activeItems.length} tracks in parallel…`;
          }
          return;
        }
        if (/has already been recorded in the archive/i.test(line)) {
          archived = true;
          item.stage = 'Already archived';
          return;
        }
        if (/has already been downloaded/i.test(line)) {
          archived = true;
          item.stage = 'Already on disk';
          return;
        }
        const destMatch = line.match(/\[(?:ExtractAudio|download)\]\s+Destination:\s+(.+)/);
        if (destMatch) {
          outputFile = path.basename(destMatch[1]);
          const baseTitle = outputFile.replace(/\.[^.]+$/, '').replace(/^\d+\s*-\s*/, '');
          if (baseTitle) item.title = baseTitle;
          if (/\[ExtractAudio\]/.test(line)) {
            item.stage = `Converting to ${opts.format.toUpperCase()}…`;
            item.percent = 99;
            if (activeCount === 1) {
              state.percent = 99;
              state.message = `Converting track ${padNumber(idx + 1, state.items.length)} to ${opts.format.toUpperCase()}…`;
            }
          }
          return;
        }
        if (/\[Metadata\]|\[EmbedThumbnail\]|\[ThumbnailsConvertor\]/.test(line)) {
          item.stage = 'Embedding metadata & art…';
          item.percent = 100;
          if (activeCount === 1) {
            state.percent = 100;
            state.message = `Tagging track ${padNumber(idx + 1, state.items.length)}…`;
          }
          return;
        }
        if (/^\[download\] Downloading item|^ERROR:/i.test(line)) {
          logEvent('info', line.slice(0, 220));
        }
      };

      child.stdout.on('data', d => {
        stdoutBuf += String(d);
        const lines = stdoutBuf.split(/\r?\n/);
        stdoutBuf = lines.pop() || '';
        for (const l of lines) handleLine(l);
      });
      child.stderr.on('data', d => {
        const text = String(d);
        stderr = (stderr + text).slice(-12000);
        for (const l of text.split(/\r?\n/)) {
          if (/WARNING:|ERROR:/i.test(l)) logEvent('warn', l.trim().slice(0, 240));
        }
      });
      child.on('error', err => {
        activeChildren.delete(child);
        activeCount = Math.max(0, activeCount - 1);
        resolve({ code: -1, archived, outputFile, stderr: err.message });
      });
      child.on('close', code => {
        if (stdoutBuf) handleLine(stdoutBuf);
        activeChildren.delete(child);
        activeCount = Math.max(0, activeCount - 1);
        resolve({ code, archived, outputFile, stderr });
      });
    });
  }

  async function processQueue(ytDlpPath, folderAbs, archiveAbs, opts) {
    pauseRequested = false;
    stopRequested = false;
    pausedForBlock = false;
    consecutiveNetworkErrors = 0;
    state.pauseReason = null;
    state.pauseRequested = false;

    const concurrency = Math.min(3, Math.max(1, opts.concurrency || 1));
    let cursor = 0;

    function claimNext() {
      while (cursor < state.items.length) {
        const idx = cursor++;
        if (state.items[idx].status === 'queued') return idx;
      }
      return -1;
    }

    async function worker(workerId) {
      // Stagger parallel workers so they do not burst YouTube at the same instant
      if (workerId > 0) await sleepMs(workerId * 2500);
      while (!stopRequested && !pauseRequested) {
        const i = claimNext();
        if (i < 0) break;
        const item = state.items[i];
        const result = await runSingleTrack(i, ytDlpPath, folderAbs, archiveAbs, opts);
        if (stopRequested) {
          item.status = 'queued';
          item.stage = 'Stopped';
          break;
        }

        if (result.code === 0) {
          consecutiveNetworkErrors = 0;
          item.status = result.archived ? 'archived' : 'done';
          item.file = result.outputFile || item.file || '';
          item.stage = result.archived ? 'Skipped (archive)' : 'Saved';
          item.error = '';
          item.percent = 100;
          logEvent('done', `Track ${padNumber(i + 1, state.items.length)}: ${result.archived ? 'Already archived' : 'Saved'}${item.title ? ' — ' + item.title : ''}`);
          persistState();
        } else {
          const classified = classifyError(result.stderr);
          item.status = classified.kind === 'unavailable' ? 'unavailable' : 'failed';
          item.stage = classified.kind === 'unavailable' ? 'Unavailable' : 'Paused/Error';
          item.error = classified.summary;
          logEvent('error', `Track ${padNumber(i + 1, state.items.length)}: ${classified.summary}`);
          persistState();

          if (classified.kind === 'network') consecutiveNetworkErrors++;
          else consecutiveNetworkErrors = 0;

          if ((opts.pauseOnBotCheck && classified.pause) || consecutiveNetworkErrors >= 2) {
            pauseRequested = true;
            pausedForBlock = true;
            state.pauseReason = classified.pause ? classified.summary : 'Two consecutive network errors occurred. Queue paused to avoid hammering YouTube.';
            item.status = 'queued'; // keep ready to retry on resume
            persistState();
            break;
          }
        }

        if (pauseRequested || stopRequested) break;
        const hasMore = state.items.some((it, idx) => idx >= cursor && it.status === 'queued');
        if (hasMore && !result.archived) {
          const span = Math.max(0, opts.maxCooldown - opts.minCooldown);
          const delay = opts.minCooldown + Math.round(Math.random() * span);
          await waitCooldown(delay, cursor);
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, (_, id) => worker(id)));
    clearCooldown();

    state.currentIndex = -1;
    state.pauseRequested = false;
    state.speed = '';
    state.eta = '';
    if (pausedForBlock && state.pauseReason) {
      state.status = 'paused';
      state.message = state.pauseReason;
      logEvent('info', 'Queue auto-paused: ' + state.pauseReason);
    } else if (stopRequested) {
      state.status = 'paused';
      state.pauseReason = 'Stopped by user. Resume any time — finished tracks are kept in downloaded.txt.';
      state.message = state.pauseReason;
      logEvent('info', 'Queue stopped by user.');
    } else if (pauseRequested) {
      state.status = 'paused';
      state.pauseReason = 'Paused after active track(s). Click Resume to continue safely.';
      state.message = state.pauseReason;
      logEvent('info', 'Queue paused after active track(s).');
    } else {
      const done = state.items.filter(i => i.status === 'done' || i.status === 'archived').length;
      const failed = state.items.filter(i => i.status === 'failed' || i.status === 'unavailable').length;
      state.status = 'done';
      state.message = `Finished: ${done} ready${failed ? `, ${failed} skipped/failed` : ''}. New tracks appear in Record automatically.`;
      logEvent('done', state.message);
    }
    persistState();
  }

  function start(payload = {}) {
    if (isActive()) throw Error('A download queue is already running. Pause or stop it first.');
    const ytDlpPath = findYtDlp();
    if (!ytDlpPath) throw Error('yt-dlp.exe was not found on PATH or in Music\\.tools\\yt-dlp.');
    const { folder, absPath } = safeFolder(payload.folder || state.folder);
    const opts = validateOptions(payload.options || state.options);
    if (opts.cookieSource === 'file') safeCookiesFile(opts.cookiesFile);

    let items;
    if (typeof payload.rawUrls === 'string') {
      const { urls } = parseUrls(payload.rawUrls);
      if (!urls.length) throw Error('Add at least one valid http(s) URL before starting.');
      fs.mkdirSync(absPath, { recursive: true });
      atomicWrite(path.join(absPath, 'urls.txt'), payload.rawUrls.replace(/\r?\n/g, '\r\n').trimEnd() + '\r\n');
      const archiveIds = opts.useArchive ? readArchiveIds(path.join(absPath, 'downloaded.txt')) : new Set();
      const prevByUrl = new Map(state.folder === folder ? state.items.map(it => [it.url, it]) : []);
      items = urls.map((u, idx) => {
        const archived = !!(u.videoId && archiveIds.has(`${u.extractor}:${u.videoId}`));
        const prev = prevByUrl.get(u.url);
        if (archived) {
          return { index: idx + 1, url: u.url, videoId: u.videoId, title: prev?.title || u.searchQuery || u.label || '', status: 'archived', stage: 'In downloaded.txt', error: '', file: prev?.file || '' };
        }
        if (prev && (prev.status === 'done' || (payload.retryFailed !== true && (prev.status === 'unavailable' || prev.status === 'failed')))) {
          return { ...prev, index: idx + 1, title: prev.title || u.label || '' };
        }
        return { index: idx + 1, url: u.url, videoId: u.videoId, title: prev?.title || u.searchQuery || u.label || '', status: 'queued', stage: 'Waiting', error: '', file: '' };
      });
    } else if (state.folder === folder && state.items.length) {
      items = state.items.map((it, idx) => {
        if (payload.retryFailed && (it.status === 'failed' || it.status === 'unavailable')) {
          return { ...it, index: idx + 1, status: 'queued', stage: 'Waiting', error: '' };
        }
        return { ...it, index: idx + 1 };
      });
    } else {
      const info = loadFolder(folder);
      const { urls } = parseUrls(info.rawUrls);
      if (!urls.length) throw Error('No URLs found in urls.txt. Paste links first.');
      const archiveIds = opts.useArchive ? readArchiveIds(path.join(absPath, 'downloaded.txt')) : new Set();
      items = urls.map((u, idx) => ({
        index: idx + 1,
        url: u.url,
        videoId: u.videoId,
        title: u.searchQuery || u.label || '',
        status: u.videoId && archiveIds.has(`${u.extractor}:${u.videoId}`) ? 'archived' : 'queued',
        stage: u.videoId && archiveIds.has(`${u.extractor}:${u.videoId}`) ? 'In downloaded.txt' : 'Waiting',
        error: '',
        file: ''
      }));
    }

    if (!items.some(i => i.status === 'queued')) {
      state = {
        ...state,
        status: 'done',
        folder,
        options: opts,
        items,
        currentIndex: -1,
        message: 'Every URL in this list is already recorded in downloaded.txt.'
      };
      persistState();
      return getState();
    }

    state = {
      ...state,
      status: 'running',
      folder,
      options: opts,
      items,
      currentIndex: -1,
      percent: 0,
      speed: '',
      eta: '',
      cooldownRemaining: 0,
      pauseReason: null,
      pauseRequested: false,
      message: `Starting safe queue for ${folder}…`
    };
    persistState();
    logEvent('info', `Started queue for "${folder}" (${items.filter(i => i.status === 'queued').length} queued, ${opts.preset} pacing).`);
    const archiveAbs = path.join(absPath, 'downloaded.txt');
    processQueue(ytDlpPath, absPath, archiveAbs, opts).catch(err => {
      state.status = 'error';
      state.message = err.message;
      logEvent('error', err.message);
    });
    return getState();
  }

  function pause() {
    if (!isActive()) return getState();
    pauseRequested = true;
    state.pauseRequested = true;
    if (state.status === 'cooldown') {
      clearCooldown();
      state.status = 'paused';
      state.pauseReason = 'Paused during cooldown. Click Resume whenever you are ready.';
      state.message = state.pauseReason;
      state.pauseRequested = false;
      logEvent('info', 'Paused during cooldown.');
      persistState();
    } else {
      state.message = 'Pausing after the current track finishes…';
      logEvent('info', 'Pause requested — waiting for active track to finish.');
    }
    return getState();
  }

  function stop() {
    stopRequested = true;
    pauseRequested = true;
    clearCooldown();
    if (activeChildren.size > 0) {
      for (const child of activeChildren) {
        try { child.kill(); } catch (_) {}
      }
    } else if (state.status !== 'idle') {
      state.status = 'paused';
      state.pauseReason = 'Stopped by user.';
      state.message = state.pauseReason;
      persistState();
    }
    return getState();
  }

  function retryFailed() {
    if (isActive()) throw Error('Wait or pause the active queue first.');
    if (!state.folder || !state.items.length) throw Error('No previous queue to retry.');
    return start({ folder: state.folder, options: state.options, retryFailed: true });
  }

  return { getEnv, getState, listFolders, loadFolder, saveUrls, start, pause, stop, retryFailed };
}

module.exports = {
  PRESETS,
  FORMATS,
  BROWSERS,
  RATE_LIMITS,
  findYtDlp,
  safeFolder,
  safeCookiesFile,
  extractVideoId,
  normalizeTarget,
  scoreSearchEntry,
  pickBestSearchEntry,
  parseUrls,
  readArchiveIds,
  validateOptions,
  buildArgs,
  formatCommandPreview,
  classifyError,
  listFolders,
  loadFolder,
  createDownloader
};

const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const core = require('./core');
const catalog = require('./volume-catalog');

const ARTWORK_DIR = path.join(__dirname, 'artwork');
const LOCAL_COVER_CACHE = path.join(__dirname, 'cache', 'covers');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ART_HOSTS = [
  'mzstatic.com',
  'coverartarchive.org',
  'archive.org'
];

function isAllowedArtHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  return ALLOWED_ART_HOSTS.some(domain => h === domain || h.endsWith('.' + domain));
}

function validateArtUrl(rawUrl) {
  let u;
  try { u = new URL(String(rawUrl || '')); } catch (_) { throw Error('Invalid artwork URL'); }
  if (u.protocol !== 'https:') throw Error('Artwork URL must use HTTPS');
  if (!isAllowedArtHost(u.hostname)) throw Error('Artwork host is not allowlisted');
  return u;
}

function safeId(raw) {
  const s = String(raw || '').trim();
  if (!s || !/^[A-Za-z0-9_-]{1,64}$/.test(s)) throw Error('Invalid volume ID');
  return s;
}

function httpsGet(url, { timeout = 9000, maxBytes = 2 * 1024 * 1024, redirects = 4, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      timeout,
      headers: {
        'User-Agent': 'NetMD-Studio/0.2 (+https://github.com/DAKSHSEMWAL/netmd-studio)',
        ...headers
      }
    }, res => {
      const status = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location && redirects > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).href;
        try {
          const parsed = new URL(nextUrl);
          if (parsed.protocol !== 'https:') return reject(Error('Redirected to non-HTTPS URL'));
        } catch (_) {
          return reject(Error('Invalid redirect URL'));
        }
        return resolve(httpsGet(nextUrl, { timeout, maxBytes, redirects: redirects - 1, headers }));
      }
      if (status < 200 || status >= 300) {
        res.resume();
        return reject(Error(`HTTP ${status}`));
      }
      const chunks = [];
      let total = 0;
      res.on('data', chunk => {
        total += chunk.length;
        if (total > maxBytes) {
          req.destroy();
          reject(Error('Response exceeded size limit'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => resolve({
        buffer: Buffer.concat(chunks),
        contentType: String(res.headers['content-type'] || '')
      }));
    });
    req.on('timeout', () => { req.destroy(); reject(Error('Metadata request timed out')); });
    req.on('error', reject);
  });
}

function detectImageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return '.jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return '.png';
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return '.webp';
  return null;
}

function upgradeItunesArt(url) {
  if (!url) return '';
  return String(url).replace(/\/\d+x\d+bb(\.\w+)$/, '/600x600bb$1');
}

async function searchItunes(term, limit = 6, country = '') {
  const cleanTerm = String(term || '').trim();
  if (!cleanTerm) return [];
  const q = encodeURIComponent(cleanTerm);
  const cc = country ? `&country=${encodeURIComponent(country)}` : '';
  const url = `https://itunes.apple.com/search?term=${q}&media=music&entity=album&limit=${Math.min(10, Math.max(1, limit))}${cc}`;
  const { buffer } = await httpsGet(url, { timeout: 8000, maxBytes: 1024 * 1024 });
  const data = JSON.parse(buffer.toString('utf8'));
  const albums = (data.results || []).map(r => ({
    source: country === 'JP' ? 'iTunes JP' : 'iTunes',
    title: r.collectionName || '',
    album: r.collectionName || '',
    artist: r.artistName || '',
    year: r.releaseDate ? String(r.releaseDate).slice(0, 4) : '',
    genre: r.primaryGenreName || '',
    artworkUrl: upgradeItunesArt(r.artworkUrl100)
  })).filter(r => r.artworkUrl);

  if (albums.length >= 3) return albums;
  const songUrl = `https://itunes.apple.com/search?term=${q}&media=music&entity=song&limit=${Math.min(10, Math.max(1, limit))}${cc}`;
  const songRes = await httpsGet(songUrl, { timeout: 8000, maxBytes: 1024 * 1024 });
  const songData = JSON.parse(songRes.buffer.toString('utf8'));
  const seen = new Set(albums.map(a => a.artworkUrl));
  for (const r of songData.results || []) {
    const art = upgradeItunesArt(r.artworkUrl100);
    if (!art || seen.has(art)) continue;
    seen.add(art);
    albums.push({
      source: country === 'JP' ? 'iTunes JP' : 'iTunes',
      title: r.trackName || r.collectionName || '',
      album: r.collectionName || '',
      artist: r.artistName || '',
      year: r.releaseDate ? String(r.releaseDate).slice(0, 4) : '',
      genre: r.primaryGenreName || '',
      artworkUrl: art
    });
  }
  return albums.slice(0, limit);
}

async function searchMusicBrainz(term, limit = 4) {
  const cleanTerm = String(term || '').trim();
  if (!cleanTerm) return [];
  const q = encodeURIComponent(cleanTerm);
  const url = `https://musicbrainz.org/ws/2/release/?query=${q}&fmt=json&limit=${Math.min(6, Math.max(1, limit))}`;
  const { buffer } = await httpsGet(url, { timeout: 9000, maxBytes: 1024 * 1024 });
  const data = JSON.parse(buffer.toString('utf8'));
  return (data.releases || []).filter(r => r.id).map(r => ({
    source: 'Cover Art Archive',
    title: r.title || '',
    album: r.title || '',
    artist: (r['artist-credit'] || []).map(a => a.name).filter(Boolean).join(', '),
    year: r.date ? String(r.date).slice(0, 4) : '',
    genre: '',
    artworkUrl: `https://coverartarchive.org/release/${encodeURIComponent(r.id)}/front-500`
  }));
}

async function searchMetadata({ query, artist, title, album } = {}) {
  const term = String(query || [artist, album || title].filter(Boolean).join(' ')).trim();
  if (!term || term.length > 160) throw Error('Enter a search query (1–160 characters).');
  let results = [];
  let warnings = [];
  try {
    results = await searchItunes(term, 6);
  } catch (e) {
    warnings.push(`iTunes unavailable: ${e.message}`);
  }
  if (!results.length) {
    try {
      results = await searchItunes(term, 6, 'JP');
    } catch (e) {
      warnings.push(`iTunes JP unavailable: ${e.message}`);
    }
  }
  if (!results.length) {
    try {
      results = await searchMusicBrainz(term, 4);
    } catch (e) {
      warnings.push(`MusicBrainz unavailable: ${e.message}`);
    }
  }
  return { query: term, results, warnings };
}

function getArtworkPath(volumeId) {
  const id = safeId(volumeId);
  for (const ext of ['.jpg', '.png', '.webp']) {
    const p = path.join(ARTWORK_DIR, id + ext);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function saveVolumeCoverMeta(volumeId, meta = {}) {
  const rows = catalog.load();
  const idx = rows.findIndex(v => String(v.id) === String(volumeId));
  if (idx < 0) throw Error('Volume not found in catalog.');
  rows[idx] = {
    ...rows[idx],
    coverFile: meta.coverFile || rows[idx].coverFile || undefined,
    coverSource: meta.source || rows[idx].coverSource || undefined,
    coverAlbum: meta.album || rows[idx].coverAlbum || undefined,
    coverArtist: meta.artist || rows[idx].coverArtist || undefined,
    coverYear: meta.year || rows[idx].coverYear || undefined
  };
  const temp = catalog.FILE + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(rows, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, catalog.FILE);
  return rows;
}

async function applyRemoteCover({ volumeId, artworkUrl, source, album, artist, year }) {
  const id = safeId(volumeId);
  const parsed = validateArtUrl(artworkUrl);
  const { buffer } = await httpsGet(parsed.href, { timeout: 12000, maxBytes: MAX_IMAGE_BYTES });
  const ext = detectImageExt(buffer);
  if (!ext) throw Error('Downloaded file is not a valid JPG, PNG, or WebP image.');
  fs.mkdirSync(ARTWORK_DIR, { recursive: true });
  for (const oldExt of ['.jpg', '.png', '.webp']) {
    const oldPath = path.join(ARTWORK_DIR, id + oldExt);
    if (oldExt !== ext && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  const fileName = id + ext;
  const target = path.join(ARTWORK_DIR, fileName);
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, target);
  const rows = saveVolumeCoverMeta(id, { coverFile: fileName, source, album, artist, year });
  return { ok: true, coverFile: fileName, catalog: rows };
}

async function extractLocalCover(relative) {
  const file = core.safeAudio(relative);
  const stat = fs.statSync(file);
  const key = crypto.createHash('sha256').update(`${file}|${stat.mtimeMs}|${stat.size}`).digest('hex').slice(0, 24);
  fs.mkdirSync(LOCAL_COVER_CACHE, { recursive: true });
  const out = path.join(LOCAL_COVER_CACHE, key + '.jpg');
  if (fs.existsSync(out)) return out;
  if (!core.ffmpeg) throw Error('FFmpeg is required to extract embedded cover art.');
  const tmp = out + '.tmp.jpg';
  try {
    await core.run(core.ffmpeg, [
      '-v', 'error', '-y', '-i', file,
      '-map', '0:v:0', '-frames:v', '1',
      '-vf', 'scale=600:-2', '-q:v', '3',
      tmp
    ], 15000);
    if (!fs.existsSync(tmp) || fs.statSync(tmp).size < 128) throw Error('No embedded cover art');
    fs.renameSync(tmp, out);
    return out;
  } catch (e) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    throw Error('No embedded album art found in this file.');
  }
}

async function applyLocalCover({ volumeId, file }) {
  const id = safeId(volumeId);
  const coverPath = await extractLocalCover(file);
  fs.mkdirSync(ARTWORK_DIR, { recursive: true });
  for (const oldExt of ['.jpg', '.png', '.webp']) {
    const oldPath = path.join(ARTWORK_DIR, id + oldExt);
    if (oldExt !== '.jpg' && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  const fileName = id + '.jpg';
  const target = path.join(ARTWORK_DIR, fileName);
  fs.copyFileSync(coverPath, target);
  const rows = saveVolumeCoverMeta(id, { coverFile: fileName, source: 'Embedded track art' });
  return { ok: true, coverFile: fileName, catalog: rows };
}

module.exports = {
  ARTWORK_DIR,
  LOCAL_COVER_CACHE,
  isAllowedArtHost,
  validateArtUrl,
  safeId,
  detectImageExt,
  upgradeItunesArt,
  searchMetadata,
  getArtworkPath,
  applyRemoteCover,
  extractLocalCover,
  applyLocalCover
};

const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const http = require('http');
const { spawn } = require('child_process');
const dl = require('./downloader');

function req(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const r = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: opts.method || 'GET',
      headers: opts.headers || {}
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve({
        status: res.statusCode,
        text: async () => data,
        json: async () => JSON.parse(data)
      }));
    });
    r.on('error', reject);
    if (opts.body) r.write(opts.body);
    r.end();
  });
}

async function main() {
  // 1. Folder validation
  assert.equal(dl.safeFolder('05 - Yokohama Nights').folder, '05 - Yokohama Nights');
  assert.throws(() => dl.safeFolder('../outside'));
  assert.throws(() => dl.safeFolder('C:\\Windows'));
  assert.throws(() => dl.safeFolder('NetMD Studio'));
  assert.throws(() => dl.safeFolder('.tools'));
  assert.throws(() => dl.safeFolder('bad<name>'));
  assert.throws(() => dl.safeFolder(''));

  // 2. URL parsing, deduplication & video ID extraction
  const parsed = dl.parseUrls([
    '# My playlist — direct video links',
    '# 01 - Never Gonna Give You Up — Rick Astley (3:33)',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://music.youtube.com/watch?v=abcdefghijk&list=PL123',
    'javascript:alert(1)',
    'not-a-url'
  ].join('\n'));
  assert.equal(parsed.urls.length, 2);
  assert.equal(parsed.urls[0].videoId, 'dQw4w9WgXcQ');
  assert.equal(parsed.urls[0].label, 'Never Gonna Give You Up — Rick Astley (3:33)');
  assert.equal(parsed.urls[1].videoId, 'abcdefghijk');
  assert.equal(parsed.invalid.length, 2);

  // 2b. YouTube search URL -> ytsearch1: conversion & dedupe
  const searchParsed = dl.parseUrls([
    'https://www.youtube.com/results?search_query=EPO+Down+Town+official+audio',
    'https://music.youtube.com/results?search_query=epo+down+town+official+audio',
    'ytsearch1:Anri Lady Sunshine'
  ].join('\n'));
  assert.equal(searchParsed.urls.length, 2);
  assert.equal(searchParsed.urls[0].url, 'ytsearch1:EPO Down Town official audio');
  assert.equal(searchParsed.urls[0].isSearch, true);
  assert.equal(searchParsed.urls[0].searchQuery, 'EPO Down Town official audio');
  assert.equal(searchParsed.urls[1].url, 'ytsearch1:Anri Lady Sunshine');

  // 2c. Prefer official artist / Topic channel over covers or random uploads
  const picked = dl.pickBestSearchEntry([
    { id: 'cover1', title: 'EPO - Down Town (Piano Cover)', channel: 'Random Covers', duration: 240 },
    { id: 'album1', title: 'EPO Full Album 1980', channel: 'Vinyl Archive', duration: 2400 },
    { id: 'topic1', title: 'Down Town', channel: 'EPO - Topic', duration: 252 },
    { id: 'lyric1', title: 'EPO Down Town Lyric Video', channel: 'Fan Channel', duration: 250 }
  ], 'EPO Down Town official audio');
  assert.equal(picked.id, 'topic1');

  // 3. Archive parsing
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'netmd-dl-test-'));
  try {
    const archivePath = path.join(tmp, 'downloaded.txt');
    fs.writeFileSync(archivePath, '# archive\nyoutube dQw4w9WgXcQ\nyoutube xyz12345678\n');
    const ids = dl.readArchiveIds(archivePath);
    assert.equal(ids.has('youtube:dQw4w9WgXcQ'), true);
    assert.equal(ids.has('youtube:missing0000'), false);

    // 4. Safe yt-dlp argument construction & concurrency validation
    const opts = dl.validateOptions({ preset: 'gentle', cookieSource: 'firefox', format: 'flac' });
    assert.equal(opts.concurrency, 1);
    assert.equal(dl.validateOptions({ concurrency: 2 }).concurrency, 2);
    assert.equal(dl.validateOptions({ concurrency: 9 }).concurrency, 3);
    const args = dl.buildArgs({
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      index: 3,
      total: 30,
      folderAbs: tmp,
      archiveAbs: archivePath,
      opts,
      ffmpegDir: null
    });
    assert.ok(args.includes('--cookies-from-browser'));
    assert.ok(args.includes('firefox'));
    assert.ok(args.includes('--no-playlist'));
    assert.ok(args.includes('--no-overwrites'));
    assert.ok(args.includes('--sleep-requests'));
    assert.ok(args.includes('--retry-sleep'));
    assert.ok(args.includes('http:exp=2:30'));
    assert.ok(args.includes('--limit-rate'));
    assert.ok(args.includes('2M'));
    assert.ok(args.includes('--download-archive'));
    assert.ok(args.includes('03 - %(title).120B.%(ext)s'));
    assert.ok(!args.includes('--ignore-errors'));

    // 4b. buildArgs converts search-results URL to ytsearch1 without --no-playlist
    const searchArgs = dl.buildArgs({
      url: 'https://www.youtube.com/results?search_query=EPO+Down+Town+official+audio',
      index: 1,
      total: 30,
      folderAbs: tmp,
      archiveAbs: archivePath,
      opts,
      ffmpegDir: null
    });
    assert.ok(searchArgs.includes('ytsearch1:EPO Down Town official audio'));
    assert.ok(!searchArgs.includes('--no-playlist'));

    // 5. Command preview uses portable relative paths (never leaks absolute user dirs)
    const preview = dl.formatCommandPreview({ folder: '05 - Yokohama Nights', opts, urlsCount: 30 });
    assert.match(preview, /--sleep-interval 18 --max-sleep-interval 32/);
    assert.match(preview, /--sleep-requests 3/);
    assert.match(preview, /-a "05 - Yokohama Nights\/urls\.txt"/);
    assert.match(preview, /-P "05 - Yokohama Nights"/);
    assert.ok(!/[A-Za-z]:\\/.test(preview), 'preview must not contain absolute Windows paths');

    // 6. Error classification
    assert.equal(dl.classifyError('ERROR: HTTP Error 429: Too Many Requests').kind, 'rate_limit');
    assert.equal(dl.classifyError('ERROR: HTTP Error 429: Too Many Requests').pause, true);
    assert.equal(dl.classifyError("Sign in to confirm you're not a bot").kind, 'auth_or_bot');
    assert.equal(dl.classifyError("Sign in to confirm you're not a bot").pause, true);
    assert.equal(dl.classifyError('Could not copy Chrome cookie database: database is locked').kind, 'cookie_error');
    assert.equal(dl.classifyError('Could not copy Chrome cookie database: database is locked').pause, true);
    assert.equal(dl.classifyError('ERROR: Video unavailable').kind, 'unavailable');
    assert.equal(dl.classifyError('ERROR: Video unavailable').pause, false);
    assert.equal(dl.classifyError('Connection reset by peer').kind, 'network');

    // 7. Complete rendered UI script parses cleanly
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8')
      .replace('__QUEUE_SYNC__', fs.readFileSync(path.join(__dirname, 'queue-sync.js'), 'utf8'))
      .replace('__VOLUME_CATALOG__', fs.readFileSync(path.join(__dirname, 'catalog-ui.js'), 'utf8'))
      .replace('__DOWNLOAD_UI__', fs.readFileSync(path.join(__dirname, 'download-ui.js'), 'utf8'));
    new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);

    // 8. Live server integration checks on isolated port
    const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
      windowsHide: true,
      env: { ...process.env, NETMD_PORT: '17894' }
    });
    try {
      await new Promise((resolve, reject) => {
        child.stdout.once('data', resolve);
        child.once('error', reject);
        child.once('exit', c => reject(Error('Server exited ' + c)));
      });
      const base = 'http://127.0.0.1:17894';
      const page = await (await req(base)).text();
      const token = page.match(/const token='([^']+)'/)[1];
      assert.ok(page.includes('Save urls.txt'));
      assert.ok(page.includes('capacityFill'));

      // Unauthenticated blocked
      assert.equal((await req(base + '/api/download/env')).status, 403);
      assert.equal((await req(base + '/api/download/state')).status, 403);

      const headers = { 'X-App-Token': token, 'Content-Type': 'application/json' };
      const state = await (await req(base + '/api/state', { headers })).json();
      assert.equal(state.downloadBusy, false);
      assert.equal(state.downloadStatus, 'idle');

      const env = await (await req(base + '/api/download/env', { headers })).json();
      assert.equal(Array.isArray(env.presets), true);
      assert.equal(env.presets.length, 3);
      assert.ok(env.folders.some(f => f.folder === '05 - Yokohama Nights'));

      // Cross-origin blocked
      const cross = await req(base + '/api/download/preview', {
        method: 'POST',
        headers: { ...headers, Origin: 'https://evil.example' },
        body: JSON.stringify({ folder: '05 - Yokohama Nights' })
      });
      assert.equal(cross.status, 403);

      // Traversal blocked
      const badFolder = await req(base + '/api/download/folder', {
        method: 'POST',
        headers,
        body: JSON.stringify({ folder: '../secret' })
      });
      assert.equal(badFolder.status, 400);

      // Preview endpoint works
      const prevRes = await req(base + '/api/download/preview', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          folder: '05 - Yokohama Nights',
          options: { preset: 'gentle', cookieSource: 'firefox' },
          rawUrls: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
        })
      });
      assert.equal(prevRes.status, 200);
      const prevJson = await prevRes.json();
      assert.match(prevJson.command, /--sleep-interval 18/);
      assert.equal(prevJson.urlsCount, 1);

      console.log('PASS: folder safety, URL dedupe/archive, safe yt-dlp args, error classification, UI script parse, and live server download endpoints. No downloads executed.');
    } finally {
      child.kill();
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });

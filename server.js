const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = Number(process.env.PORT) || 3030;
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function findExistingPath(candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

const LOCAL_APP_DATA = process.env.LOCALAPPDATA || '';
const PROGRAM_FILES = process.env['ProgramFiles'] || 'C:\\Program Files';
const PROGRAM_FILES_X86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

const APP_CATALOG = {
  chrome: {
    name: 'Google Chrome',
    candidates: [
      path.join(PROGRAM_FILES, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(PROGRAM_FILES_X86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(LOCAL_APP_DATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ],
    fallbackCmd: 'chrome',
  },
  edge: {
    name: 'Microsoft Edge',
    candidates: [
      path.join(PROGRAM_FILES_X86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(PROGRAM_FILES, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ],
    fallbackCmd: 'msedge',
  },
  vscode: {
    name: 'VS Code',
    candidates: [
      path.join(LOCAL_APP_DATA, 'Programs', 'Microsoft VS Code', 'Code.exe'),
      path.join(PROGRAM_FILES, 'Microsoft VS Code', 'Code.exe'),
    ],
    fallbackCmd: 'code',
  },
  terminal: {
    name: 'Windows Terminal',
    candidates: [
      path.join(LOCAL_APP_DATA, 'Microsoft', 'WindowsApps', 'wt.exe'),
    ],
    fallbackCmd: 'wt',
  },
  explorer: {
    name: 'File Explorer',
    candidates: ['C:\\Windows\\explorer.exe'],
    fallbackCmd: 'explorer',
  },
  notepad: {
    name: 'Notepad',
    candidates: ['C:\\Windows\\System32\\notepad.exe'],
    fallbackCmd: 'notepad',
  },
  calc: {
    name: 'Calculator',
    candidates: ['C:\\Windows\\System32\\calc.exe'],
    fallbackCmd: 'calc',
  },
  spotify: {
    name: 'Spotify',
    candidates: [
      path.join(process.env.APPDATA || '', 'Spotify', 'Spotify.exe'),
      path.join(LOCAL_APP_DATA, 'Microsoft', 'WindowsApps', 'Spotify.exe'),
    ],
    fallbackCmd: 'spotify:',
  },
};

function launchDetached(exe, args = []) {
  // On Windows, `cmd /c start ""` invokes ShellExecute so GUI apps (like Chrome)
  // open a visible foreground window reliably even when spawned from a background daemon.
  const child = spawn('cmd.exe', ['/c', 'start', '', exe, ...args], {
    detached: true,
    stdio: 'ignore',
    shell: false,
    windowsHide: true,
  });
  child.unref();
}

function isValidHttpUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function handleLaunch(body) {
  const { appId, url, customPath } = body || {};

  // 1. Custom validated .exe path configured by user
  if (customPath && typeof customPath === 'string') {
    const clean = customPath.trim().replace(/^"(.*)"$/, '$1');
    if (!clean.toLowerCase().endsWith('.exe') || !fs.existsSync(clean)) {
      return { ok: false, error: 'Executable not found at the specified .exe path.' };
    }
    launchDetached(clean, url && isValidHttpUrl(url) ? [url] : []);
    return { ok: true, launched: path.basename(clean) };
  }

  // 2. Curated Windows app ID
  const spec = APP_CATALOG[appId];
  if (!spec) {
    if (url && isValidHttpUrl(url)) {
      const chromePath = findExistingPath(APP_CATALOG.chrome.candidates);
      if (chromePath) {
        launchDetached(chromePath, ['--new-window', url]);
      } else {
        launchDetached(url, []);
      }
      return { ok: true, launched: url };
    }
    return { ok: false, error: 'Unknown application identifier.' };
  }

  const exePath = findExistingPath(spec.candidates);
  const validUrl = url && isValidHttpUrl(url) ? url : null;
  let args = validUrl ? [validUrl] : [];

  // Guarantee Chrome opens a fresh visible window even if background Chrome is running
  if (appId === 'chrome' || appId === 'edge') {
    args = ['--new-window', validUrl || 'chrome://newtab'];
  }

  if (exePath) {
    launchDetached(exePath, args);
    return { ok: true, launched: spec.name, path: exePath };
  }

  launchDetached(spec.fallbackCmd, args);
  return { ok: true, launched: spec.name, fallback: true };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 32768) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(reqUrl.pathname);

  if (pathname === '/api/apps' && req.method === 'GET') {
    const apps = Object.entries(APP_CATALOG).map(([id, spec]) => ({
      id,
      name: spec.name,
      detected: Boolean(findExistingPath(spec.candidates)),
    }));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ apps }));
    return;
  }

  if (pathname === '/api/launch' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = handleLaunch(body);
      res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT_DIR, safePath);

  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Cosmic Terminal running at http://127.0.0.1:${PORT}`);
});
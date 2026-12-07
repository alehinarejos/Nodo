const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeTheme,
  shell
} = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const AdmZip = require('adm-zip');

nativeTheme.themeSource = 'dark';

let mainWindow = null;

function getDataFilePath(filename) {
  const dir = app.getPath('userData');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, filename);
}

function readJsonSafe(filename) {
  try {
    const filePath = getDataFilePath(filename);
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function writeJsonSafe(filename, data) {
  try {
    const filePath = getDataFilePath(filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

function base64UrlEncode(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function getOtaDirectory() {
  return path.join(app.getPath('userData'), 'ota-current');
}

function getActiveOtaMeta() {
  try {
    const otaDir = getOtaDirectory();
    const metaPath = path.join(otaDir, 'ota-meta.json');
    const indexPath = path.join(otaDir, 'index.html');
    if (!fs.existsSync(metaPath) || !fs.existsSync(indexPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    // If user installed a newer native .dmg/.exe than the OTA snapshot, discard old OTA
    if (compareSemver(meta.version, app.getVersion()) <= 0) {
      fs.rmSync(otaDir, { recursive: true, force: true });
      return null;
    }
    return { ...meta, indexPath };
  } catch {
    return null;
  }
}

function loadAppSurface(win) {
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
    return;
  }

  const builtinIndex = path.join(__dirname, '..', 'dist', 'index.html');
  const activeOta = getActiveOtaMeta();

  if (activeOta) {
    win.loadFile(activeOta.indexPath).catch(() => {
      // Automatic crash-safe rollback to factory bundle
      try {
        fs.rmSync(getOtaDirectory(), { recursive: true, force: true });
      } catch {}
      win.loadFile(builtinIndex);
    });
  } else {
    win.loadFile(builtinIndex);
  }
}

function createMainWindow() {
  const isMac = process.platform === 'darwin';
  const isWin = process.platform === 'win32';

  mainWindow = new BrowserWindow({
    width: 1420,
    height: 920,
    minWidth: 920,
    minHeight: 640,
    backgroundColor: '#000000',
    show: false,
    title: 'ALIFE OS',
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 16, y: 16 }
        }
      : {}),
    ...(isWin
      ? {
          titleBarStyle: 'hidden',
          titleBarOverlay: {
            color: '#000000',
            symbolColor: '#f5f5f7',
            height: 36
          }
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  loadAppSurface(mainWindow);
}

function setupApplicationMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: 'Acerca de ALIFE OS' },
              { type: 'separator' },
              { role: 'hide', label: 'Ocultar ALIFE OS' },
              { role: 'hideOthers', label: 'Ocultar otros' },
              { role: 'unhide', label: 'Mostrar todo' },
              { type: 'separator' },
              { role: 'quit', label: 'Salir de ALIFE OS' }
            ]
          }
        ]
      : []),
    {
      label: 'Edición',
      submenu: [
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'selectAll', label: 'Seleccionar todo' }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
        { type: 'separator' },
        { role: 'zoomIn', label: 'Acercar' },
        { role: 'zoomOut', label: 'Alejar' },
        { role: 'resetZoom', label: 'Tamaño real' }
      ]
    },
    {
      label: 'Ventana',
      submenu: [
        { role: 'minimize', label: 'Minimizar' },
        { role: 'close', label: 'Cerrar ventana' }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// IPC: Native Disk Storage
ipcMain.handle('alife:read-state', () => {
  return readJsonSafe('alife-state-v1.json');
});

ipcMain.handle('alife:write-state', (_event, stateObj) => {
  return writeJsonSafe('alife-state-v1.json', stateObj);
});

ipcMain.handle('alife:open-external', (_event, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    shell.openExternal(url);
  }
  return true;
});

// IPC: Native OTA Updater (Mac & Windows)
ipcMain.handle('alife:ota-info', () => {
  const activeOta = getActiveOtaMeta();
  return {
    nativeVersion: app.getVersion(),
    otaVersion: activeOta?.version || null
  };
});

ipcMain.handle(
  'alife:ota-install',
  async (_event, { downloadUrl, version, githubToken }) => {
    const headers = {
      'User-Agent': 'ALIFE-OS-Updater'
    };
    if (githubToken && githubToken.trim()) {
      headers.Authorization = `Bearer ${githubToken.trim()}`;
      headers.Accept = 'application/octet-stream';
    }

    const resp = await fetch(downloadUrl, { headers, redirect: 'follow' });
    if (!resp.ok) {
      throw new Error(`No se pudo descargar el paquete OTA (${resp.status})`);
    }

    const arrayBuffer = await resp.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const stagingDir = path.join(app.getPath('userData'), 'ota-staging');
    fs.rmSync(stagingDir, { recursive: true, force: true });
    fs.mkdirSync(stagingDir, { recursive: true });

    const zip = new AdmZip(buffer);
    zip.extractAllTo(stagingDir, true);

    // Handle zip with either root index.html or single top-level folder
    let extractedRoot = stagingDir;
    if (!fs.existsSync(path.join(extractedRoot, 'index.html'))) {
      const entries = fs.readdirSync(stagingDir);
      if (
        entries.length === 1 &&
        fs.existsSync(path.join(stagingDir, entries[0], 'index.html'))
      ) {
        extractedRoot = path.join(stagingDir, entries[0]);
      } else {
        fs.rmSync(stagingDir, { recursive: true, force: true });
        throw new Error('El paquete OTA no contiene un index.html válido.');
      }
    }

    fs.writeFileSync(
      path.join(extractedRoot, 'ota-meta.json'),
      JSON.stringify({ version, installedAt: Date.now() }, null, 2),
      'utf-8'
    );

    const otaDir = getOtaDirectory();
    fs.rmSync(otaDir, { recursive: true, force: true });
    fs.renameSync(extractedRoot, otaDir);
    fs.rmSync(stagingDir, { recursive: true, force: true });

    if (mainWindow) {
      loadAppSurface(mainWindow);
    }

    return { ok: true, version };
  }
);

ipcMain.handle('alife:ota-reset', () => {
  fs.rmSync(getOtaDirectory(), { recursive: true, force: true });
  if (mainWindow) {
    loadAppSurface(mainWindow);
  }
  return { ok: true };
});

// IPC: Native Desktop Google OAuth 2.0 (Loopback + PKCE + Persistent Refresh Token)
const OAUTH_TOKENS_FILE = 'alife-google-oauth.json';

ipcMain.handle(
  'alife:google-get-cached-token',
  async (_event, { clientId, clientSecret }) => {
    const saved = readJsonSafe(OAUTH_TOKENS_FILE);
    if (!saved || saved.clientId !== clientId) return null;

    if (
      saved.accessToken &&
      saved.expiresAt &&
      Date.now() < saved.expiresAt - 60_000
    ) {
      return { accessToken: saved.accessToken };
    }

    if (saved.refreshToken) {
      const body = new URLSearchParams({
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: saved.refreshToken
      });
      if (clientSecret && clientSecret.trim()) {
        body.set('client_secret', clientSecret.trim());
      }

      const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });

      if (resp.ok) {
        const tokenData = await resp.json();
        const updated = {
          ...saved,
          accessToken: tokenData.access_token,
          expiresAt: Date.now() + (tokenData.expires_in || 3500) * 1000
        };
        writeJsonSafe(OAUTH_TOKENS_FILE, updated);
        return { accessToken: updated.accessToken };
      }
    }

    return null;
  }
);

ipcMain.handle('alife:google-logout', () => {
  try {
    const p = getDataFilePath(OAUTH_TOKENS_FILE);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  } catch {}
  return true;
});

ipcMain.handle(
  'alife:google-login',
  async (_event, { clientId, clientSecret, scopes }) => {
    const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
    const codeChallenge = base64UrlEncode(
      crypto.createHash('sha256').update(codeVerifier).digest()
    );
    const stateToken = base64UrlEncode(crypto.randomBytes(16));

    return new Promise((resolve, reject) => {
      const server = http.createServer(async (req, res) => {
        try {
          const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
          const code = reqUrl.searchParams.get('code');
          const err = reqUrl.searchParams.get('error');
          const returnedState = reqUrl.searchParams.get('state');

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>ALIFE OS</title></head>
<body style="background:#000;color:#fff;font-family:-apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
  <div style="background:#14141a;border:1px solid rgba(255,255,255,0.12);border-radius:22px;padding:32px 40px;text-align:center;max-width:420px">
    <div style="font-size:36px;margin-bottom:10px">${err ? '⚠️' : '✓'}</div>
    <h2 style="margin:0 0 8px;font-size:18px">${
      err ? 'No se pudo completar el acceso' : 'ALIFE OS conectado con Google'
    }</h2>
    <p style="margin:0;color:#a1a1aa;font-size:13px">Ya puedes cerrar esta pestaña y volver a la aplicación nativa ALIFE OS.</p>
  </div>
</body>
</html>`);

          server.close();

          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }

          if (err) {
            reject(new Error(`Google OAuth cancelado: ${err}`));
            return;
          }
          if (!code || returnedState !== stateToken) {
            reject(new Error('Respuesta OAuth inválida'));
            return;
          }

          const tokenParams = new URLSearchParams({
            code,
            client_id: clientId,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
            code_verifier: codeVerifier
          });
          if (clientSecret && clientSecret.trim()) {
            tokenParams.set('client_secret', clientSecret.trim());
          }

          const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: tokenParams.toString()
          });

          const tokenJson = await tokenResp.json();
          if (!tokenResp.ok || !tokenJson.access_token) {
            reject(
              new Error(
                tokenJson.error_description ||
                  tokenJson.error ||
                  'Error canjeando código OAuth (si usas un cliente tipo Escritorio de Google Cloud, pega también el Client Secret).'
              )
            );
            return;
          }

          const prevSaved = readJsonSafe(OAUTH_TOKENS_FILE);
          const toStore = {
            clientId,
            accessToken: tokenJson.access_token,
            refreshToken: tokenJson.refresh_token || prevSaved?.refreshToken,
            expiresAt: Date.now() + (tokenJson.expires_in || 3500) * 1000
          };
          writeJsonSafe(OAUTH_TOKENS_FILE, toStore);

          resolve({ accessToken: toStore.accessToken });
        } catch (e) {
          server.close();
          reject(e);
        }
      });

      let redirectUri = '';
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        redirectUri = `http://127.0.0.1:${port}`;

        const authParams = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: scopes,
          access_type: 'offline',
          prompt: 'consent',
          state: stateToken,
          code_challenge: codeChallenge,
          code_challenge_method: 'S256'
        });

        shell.openExternal(
          `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`
        );
      });

      setTimeout(() => {
        if (server.listening) {
          server.close();
          reject(
            new Error('Tiempo de espera agotado para iniciar sesión en Google.')
          );
        }
      }, 180_000);
    });
  }
);

app.whenReady().then(() => {
  setupApplicationMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

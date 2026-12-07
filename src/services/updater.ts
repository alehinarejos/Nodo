import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

declare const __APP_VERSION__: string;

export const CURRENT_BUNDLE_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

export const DEFAULT_GITHUB_REPO = 'alehinarejos/Nodo';

const UPDATER_CONFIG_KEY = 'nodo_updater_config_v1';

export interface UpdaterConfig {
  /** e.g. "alehinarejos/Nodo" */
  githubRepo: string;
  /** Optional GitHub Personal Access Token (only needed if repo is private) */
  githubToken?: string;
  autoCheckOnStartup: boolean;
  lastCheckedAt?: number;
}

export interface ReleaseUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseTitle: string;
  releaseNotes: string;
  publishedAt?: string;
  htmlUrl: string;
  /** Direct or GitHub API download URL for nodo-ota-bundle.zip */
  otaZipUrl?: string;
  /** Direct download URL for native .dmg (Mac) or .exe (Windows) if present */
  nativeInstallerUrl?: string;
  nativeInstallerName?: string;
}

export function loadUpdaterConfig(): UpdaterConfig {
  const envRepo =
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_GITHUB_REPO || DEFAULT_GITHUB_REPO;
  try {
    const raw = localStorage.getItem(UPDATER_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UpdaterConfig>;
      const savedRepo = (parsed.githubRepo || '').trim();
      const effectiveRepo =
        !savedRepo || savedRepo.toLowerCase() === 'alehinarejos/alife'
          ? envRepo
          : savedRepo;
      return {
        githubRepo: effectiveRepo,
        githubToken: parsed.githubToken ?? '',
        autoCheckOnStartup: parsed.autoCheckOnStartup ?? true,
        lastCheckedAt: parsed.lastCheckedAt
      };
    }
  } catch {}
  return {
    githubRepo: envRepo,
    githubToken: '',
    autoCheckOnStartup: true
  };
}

export function saveUpdaterConfig(cfg: UpdaterConfig) {
  try {
    localStorage.setItem(UPDATER_CONFIG_KEY, JSON.stringify(cfg));
  } catch {}
}

export function compareVersions(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split('-')[0].split('.').map(Number);
  const cleanB = b.replace(/^v/i, '').split('-')[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const na = cleanA[i] || 0;
    const nb = cleanB[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

/**
 * Must be called once on startup so Capacitor iOS confirms the OTA bundle booted cleanly
 * and doesn't auto-rollback after 10s.
 */
export async function notifyNativeUpdaterReady() {
  if (Capacitor.isNativePlatform()) {
    try {
      await CapacitorUpdater.notifyAppReady();
    } catch {
      // ignore on web
    }
  }
}

interface GitHubReleaseAsset {
  name: string;
  url: string;
  browser_download_url: string;
}

interface GitHubReleaseResponse {
  tag_name: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url: string;
  assets?: GitHubReleaseAsset[];
}

export async function checkForGitHubUpdate(
  cfg: UpdaterConfig
): Promise<ReleaseUpdateInfo> {
  const repo = cfg.githubRepo
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/$/, '');

  if (!repo || !repo.includes('/')) {
    throw new Error(
      'Introduce tu repositorio de GitHub en formato usuario/repositorio (ej: alehinarejos/Nodo).'
    );
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json'
  };
  const hasToken = Boolean(cfg.githubToken && cfg.githubToken.trim());
  if (hasToken) {
    headers.Authorization = `Bearer ${cfg.githubToken!.trim()}`;
  }

  const res = await fetch(
    `https://api.github.com/repos/${repo}/releases/latest`,
    { headers }
  );

  if (res.status === 404) {
    throw new Error(
      `No se encontró ningún Release publicado en ${repo} (o el repositorio es privado y falta el GitHub Token).`
    );
  }

  if (!res.ok) {
    throw new Error(`Error consultando GitHub Releases (${res.status}).`);
  }

  const release = (await res.json()) as GitHubReleaseResponse;
  const latestVersion = (release.tag_name || '0.0.0').replace(/^v/i, '');
  const hasUpdate = compareVersions(latestVersion, CURRENT_BUNDLE_VERSION) > 0;

  const assets = release.assets || [];
  const otaAsset = assets.find(
    (a) =>
      a.name === 'nodo-ota-bundle.zip' || a.name === 'alife-ota-bundle.zip'
  );

  const isMac =
    window.alifeNative?.platform === 'darwin' ||
    navigator.userAgent.includes('Mac');
  const isWin =
    window.alifeNative?.platform === 'win32' ||
    navigator.userAgent.includes('Windows');

  const installerAsset = assets.find((a) => {
    const lower = a.name.toLowerCase();
    if (isMac) return lower.endsWith('.dmg');
    if (isWin) return lower.endsWith('.exe');
    return false;
  });

  // For private repos with token, GitHub API asset URL (`a.url`) with Accept: application/octet-stream works smoothly
  const pickAssetUrl = (asset?: GitHubReleaseAsset) =>
    !asset ? undefined : hasToken ? asset.url : asset.browser_download_url;

  return {
    hasUpdate,
    currentVersion: CURRENT_BUNDLE_VERSION,
    latestVersion,
    releaseTitle: release.name || `Nodo v${latestVersion}`,
    releaseNotes: release.body || '',
    publishedAt: release.published_at,
    htmlUrl: release.html_url,
    otaZipUrl: pickAssetUrl(otaAsset),
    nativeInstallerUrl: installerAsset?.browser_download_url,
    nativeInstallerName: installerAsset?.name
  };
}

/**
 * Applies an instant Over-The-Air (OTA) update on Electron (Mac & Windows) or Capacitor (iPhone iOS)
 */
export async function applyOtaUpdate(
  update: ReleaseUpdateInfo,
  cfg: UpdaterConfig
): Promise<void> {
  if (!update.otaZipUrl) {
    throw new Error(
      'Este Release no incluye nodo-ota-bundle.zip. Puedes descargar el instalador completo.'
    );
  }

  // 1. Native Desktop (Electron on Mac & Windows)
  if (window.alifeNative?.isElectron && window.alifeNative.otaInstall) {
    await window.alifeNative.otaInstall({
      downloadUrl: update.otaZipUrl,
      version: update.latestVersion,
      githubToken: cfg.githubToken
    });
    return;
  }

  // 2. Native iPhone (Capacitor iOS)
  if (Capacitor.isNativePlatform()) {
    if (cfg.githubToken && cfg.githubToken.trim()) {
      throw new Error(
        'En iOS el paquete OTA se descarga directamente por URL HTTPS; usa un repositorio público para OTA en iPhone (tu código no contiene tus datos personales).'
      );
    }
    const bundle = await CapacitorUpdater.download({
      url: update.otaZipUrl,
      version: update.latestVersion
    });
    await CapacitorUpdater.set(bundle);
    return;
  }

  // 3. Browser dev preview fallback
  window.location.reload();
}

export async function resetToFactoryBundle(): Promise<void> {
  if (window.alifeNative?.isElectron && window.alifeNative.otaReset) {
    await window.alifeNative.otaReset();
    return;
  }
  if (Capacitor.isNativePlatform()) {
    await CapacitorUpdater.reset();
  }
}

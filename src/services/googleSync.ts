import { App as CapApp } from '@capacitor/app';
import { Browser as CapBrowser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { CATEGORIES } from '../data/defaultTemplate';
import {
  CategoryId,
  GoogleSyncConfig,
  ItemStatus,
  PersistedAppState,
  ScheduleItem
} from '../types';
import {
  addDays,
  buildDateTimeISO,
  getDayIndexFromDate,
  parseWeekKey
} from '../utils/date';

export interface AlifeElectronBridge {
  isElectron: boolean;
  platform: string;
  readState: () => Promise<PersistedAppState | null>;
  writeState: (state: PersistedAppState) => Promise<boolean>;
  openExternal?: (url: string) => Promise<boolean>;
  otaInfo?: () => Promise<{ nativeVersion: string; otaVersion: string | null }>;
  otaInstall?: (params: {
    downloadUrl: string;
    version: string;
    githubToken?: string;
  }) => Promise<{ ok: boolean; version: string }>;
  otaReset?: () => Promise<{ ok: boolean }>;
  googleGetCachedToken: (params: {
    clientId: string;
    clientSecret?: string;
  }) => Promise<{ accessToken: string } | null>;
  googleLogin: (params: {
    clientId: string;
    clientSecret?: string;
    scopes: string;
  }) => Promise<{ accessToken: string }>;
  googleLogout: () => Promise<boolean>;
}

declare global {
  interface Window {
    alifeNative?: AlifeElectronBridge;
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (override?: { prompt?: string }) => void };
        };
      };
    };
  }
}

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/userinfo.email'
].join(' ');

const TOKEN_STORAGE_KEY = 'alife_google_token_v1';
const DRIVE_STATE_FILENAME = 'alife-os-state-v1.json';

interface CachedToken {
  accessToken: string;
  refreshToken?: string;
  clientId?: string;
  expiresAt: number;
}

function getLocalCachedToken(): CachedToken | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedToken;
  } catch {
    return null;
  }
}

function setLocalCachedToken(data: CachedToken) {
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(data));
}

export async function clearCachedGoogleToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  if (window.alifeNative?.isElectron) {
    await window.alifeNative.googleLogout();
  }
}

export function hasValidCachedToken(): boolean {
  const cached = getLocalCachedToken();
  return Boolean(cached && (Date.now() < cached.expiresAt - 60_000 || cached.refreshToken));
}

function base64UrlFromBytes(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generatePkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const rand = new Uint8Array(32);
  crypto.getRandomValues(rand);
  const verifier = base64UrlFromBytes(rand);
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  const challenge = base64UrlFromBytes(new Uint8Array(hashBuffer));
  return { verifier, challenge };
}

/**
 * Native iOS Google OAuth 2.0 PKCE via Custom URL Scheme:
 * Redirect URI format required by Google iOS OAuth Clients:
 * com.googleusercontent.apps.<PREFIX>:/oauth2redirect
 */
async function requestIosNativeGoogleToken(
  iosClientId: string,
  forceConsent = false
): Promise<string> {
  const cleanId = iosClientId.trim();
  const prefix = cleanId.replace(/\.apps\.googleusercontent\.com$/, '');
  const redirectUri = `com.googleusercontent.apps.${prefix}:/oauth2redirect`;

  if (!forceConsent) {
    const cached = getLocalCachedToken();
    if (cached && cached.clientId === cleanId) {
      if (Date.now() < cached.expiresAt - 60_000) {
        return cached.accessToken;
      }
      if (cached.refreshToken) {
        const refreshBody = new URLSearchParams({
          client_id: cleanId,
          grant_type: 'refresh_token',
          refresh_token: cached.refreshToken
        });
        const resp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: refreshBody.toString()
        });
        if (resp.ok) {
          const json = await resp.json();
          const next: CachedToken = {
            accessToken: json.access_token,
            refreshToken: cached.refreshToken,
            clientId: cleanId,
            expiresAt: Date.now() + (json.expires_in || 3500) * 1000
          };
          setLocalCachedToken(next);
          return next.accessToken;
        }
      }
    }
  }

  const { verifier, challenge } = await generatePkcePair();

  return new Promise<string>(async (resolve, reject) => {
    const sub = await CapApp.addListener('appUrlOpen', async ({ url }) => {
      if (!url.startsWith(`com.googleusercontent.apps.${prefix}:`)) return;
      await sub.remove();
      try {
        await CapBrowser.close();
      } catch {
        // ignore if already closed
      }

      try {
        const parsed = new URL(url);
        const code = parsed.searchParams.get('code');
        const err = parsed.searchParams.get('error');
        if (err || !code) {
          reject(new Error(err || 'Autenticación iOS cancelada'));
          return;
        }

        const body = new URLSearchParams({
          code,
          client_id: cleanId,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code_verifier: verifier
        });

        const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
        const tokenJson = await tokenResp.json();
        if (!tokenResp.ok || !tokenJson.access_token) {
          reject(
            new Error(
              tokenJson.error_description || tokenJson.error || 'Error OAuth iOS'
            )
          );
          return;
        }

        const stored: CachedToken = {
          accessToken: tokenJson.access_token,
          refreshToken: tokenJson.refresh_token,
          clientId: cleanId,
          expiresAt: Date.now() + (tokenJson.expires_in || 3500) * 1000
        };
        setLocalCachedToken(stored);
        resolve(stored.accessToken);
      } catch (e) {
        reject(e);
      }
    });

    const authParams = new URLSearchParams({
      client_id: cleanId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: GOOGLE_SCOPES,
      code_challenge: challenge,
      code_challenge_method: 'S256'
    });

    await CapBrowser.open({
      url: `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`
    });
  });
}

export async function requestGoogleAccessToken(
  config: GoogleSyncConfig,
  forceConsent = false
): Promise<string> {
  // 1. Native Desktop App (Electron on Mac & Windows)
  if (window.alifeNative?.isElectron) {
    const clientId = config.clientId.trim();
    if (!clientId) {
      throw new Error('Introduce tu Google Client ID de Escritorio en Ajustes.');
    }
    if (!forceConsent) {
      const cached = await window.alifeNative.googleGetCachedToken({
        clientId,
        clientSecret: config.clientSecret
      });
      if (cached?.accessToken) return cached.accessToken;
    }

    const fresh = await window.alifeNative.googleLogin({
      clientId,
      clientSecret: config.clientSecret,
      scopes: GOOGLE_SCOPES
    });
    return fresh.accessToken;
  }

  // 2. Native iPhone App (Capacitor iOS)
  if (Capacitor.isNativePlatform()) {
    const iosId = (config.iosClientId || config.clientId).trim();
    if (!iosId) {
      throw new Error('Introduce tu Google Client ID para iOS en Ajustes.');
    }
    return requestIosNativeGoogleToken(iosId, forceConsent);
  }

  // 3. Browser / Local Dev Fallback (GIS)
  const clientId = config.clientId.trim();
  if (!clientId) {
    throw new Error('Falta el Google OAuth Client ID en Ajustes.');
  }

  if (!forceConsent) {
    const cached = getLocalCachedToken();
    if (cached && Date.now() < cached.expiresAt - 60_000) {
      return cached.accessToken;
    }
  }

  if (!window.google?.accounts?.oauth2) {
    throw new Error('No se pudo inicializar Google OAuth.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'Autenticación cancelada')
          );
          return;
        }
        setLocalCachedToken({
          accessToken: resp.access_token,
          clientId,
          expiresAt: Date.now() + (resp.expires_in || 3500) * 1000
        });
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Ventana de Google cerrada'));
      }
    });

    tokenClient.requestAccessToken({
      prompt: forceConsent ? 'consent' : ''
    });
  });
}

async function googleFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {})
    }
  });

  if (res.status === 401) {
    await clearCachedGoogleToken();
    throw new Error('Sesión de Google caducada. Pulsa de nuevo para reconectar.');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error Google API (${res.status}): ${errText.slice(0, 180)}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchGoogleUserEmail(
  accessToken: string
): Promise<string | undefined> {
  try {
    const info = await googleFetch<{ email?: string }>(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      accessToken
    );
    return info.email;
  } catch {
    return undefined;
  }
}

function formatGoogleEventSummary(item: ScheduleItem): string {
  const clean = item.title.replace(/^(✓|⏭)\s*/, '');
  if (item.status === 'done') return `✓ ${clean}`;
  if (item.status === 'skipped') return `⏭ ${clean}`;
  return clean;
}

function buildGoogleEventPayload(
  monday: Date,
  weekKey: string,
  item: ScheduleItem
) {
  const catMeta = CATEGORIES[item.category] || CATEGORIES.tasks;
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

  return {
    summary: formatGoogleEventSummary(item),
    description: [
      item.subtitle ? item.subtitle : '',
      `Categoría: ${catMeta.label}`,
      `Estado: ${
        item.status === 'done'
          ? 'Hecho ✓'
          : item.status === 'skipped'
          ? 'Saltado'
          : 'Pendiente'
      }`,
      'Gestionado con ALIFE OS'
    ]
      .filter(Boolean)
      .join('\n'),
    colorId: catMeta.googleColorId,
    start: {
      dateTime: buildDateTimeISO(monday, item.dayIndex, item.startTime),
      timeZone
    },
    end: {
      dateTime: buildDateTimeISO(monday, item.dayIndex, item.endTime),
      timeZone
    },
    extendedProperties: {
      private: {
        alifeSource: 'alife-os',
        alifeId: item.id,
        category: item.category,
        status: item.status,
        subtitle: item.subtitle || '',
        isReminderOnly: item.isReminderOnly ? '1' : '0',
        weekKey,
        updatedAt: String(item.updatedAt)
      }
    }
  };
}

interface RawGoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

function extractHHMM(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

export async function syncWeekWithGoogleCalendar(params: {
  accessToken: string;
  config: GoogleSyncConfig;
  weekKey: string;
  localItems: ScheduleItem[];
  deletedGoogleIds: string[];
}): Promise<{
  syncedItems: ScheduleItem[];
  pushedCount: number;
  importedCount: number;
}> {
  const { accessToken, config, weekKey, localItems, deletedGoogleIds } = params;
  const calendarId = encodeURIComponent(config.calendarId || 'primary');
  const monday = parseWeekKey(weekKey);
  const nextMonday = addDays(monday, 7);

  for (const gId of deletedGoogleIds) {
    try {
      await googleFetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodeURIComponent(
          gId
        )}`,
        accessToken,
        { method: 'DELETE' }
      );
    } catch {
      // Ignore already-deleted events
    }
  }

  const query = new URLSearchParams({
    timeMin: monday.toISOString(),
    timeMax: nextMonday.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250'
  });

  const listResp = await googleFetch<{ items?: RawGoogleEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?${query.toString()}`,
    accessToken
  );

  const remoteEvents = (listResp.items || []).filter(
    (ev) => ev.status !== 'cancelled'
  );
  const remoteAlifeByAlifeId = new Map<string, RawGoogleEvent>();
  const remoteAlifeByGoogleId = new Map<string, RawGoogleEvent>();
  const externalRemoteEvents: RawGoogleEvent[] = [];

  for (const ev of remoteEvents) {
    const priv = ev.extendedProperties?.private;
    if (priv?.alifeSource === 'alife-os') {
      if (priv.alifeId) remoteAlifeByAlifeId.set(priv.alifeId, ev);
      remoteAlifeByGoogleId.set(ev.id, ev);
    } else if (ev.start?.dateTime && ev.end?.dateTime) {
      externalRemoteEvents.push(ev);
    }
  }

  const localNative = localItems.filter((i) => !i.isExternalGoogleEvent);
  const localExternalByGoogleId = new Map<string, ScheduleItem>();
  for (const ext of localItems.filter(
    (i) => i.isExternalGoogleEvent && i.googleEventId
  )) {
    localExternalByGoogleId.set(ext.googleEventId!, ext);
  }

  const resultNative: ScheduleItem[] = [];
  const handledAlifeIds = new Set<string>();
  let pushedCount = 0;

  for (const item of localNative) {
    handledAlifeIds.add(item.id);
    const matchingRemote =
      (item.googleEventId && remoteAlifeByGoogleId.get(item.googleEventId)) ||
      remoteAlifeByAlifeId.get(item.id);

    if (matchingRemote) {
      const priv = matchingRemote.extendedProperties?.private || {};
      const remoteUpdatedAt = Number(priv.updatedAt || 0);

      if (
        remoteUpdatedAt > item.updatedAt &&
        matchingRemote.start?.dateTime &&
        matchingRemote.end?.dateTime
      ) {
        const startDate = new Date(matchingRemote.start.dateTime);
        const cleanTitle = (matchingRemote.summary || item.title).replace(
          /^(✓|⏭)\s*/,
          ''
        );
        resultNative.push({
          ...item,
          title: cleanTitle,
          subtitle: priv.subtitle ?? item.subtitle,
          category: (priv.category as CategoryId) || item.category,
          status: (priv.status as ItemStatus) || item.status,
          dayIndex: getDayIndexFromDate(startDate),
          startTime: extractHHMM(matchingRemote.start.dateTime),
          endTime: extractHHMM(matchingRemote.end.dateTime),
          googleEventId: matchingRemote.id,
          updatedAt: remoteUpdatedAt
        });
        continue;
      }

      const payload = buildGoogleEventPayload(monday, weekKey, item);
      const updated = await googleFetch<RawGoogleEvent>(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodeURIComponent(
          matchingRemote.id
        )}`,
        accessToken,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );
      pushedCount++;
      resultNative.push({
        ...item,
        googleEventId: updated.id
      });
    } else {
      const payload = buildGoogleEventPayload(monday, weekKey, item);
      const created = await googleFetch<RawGoogleEvent>(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
        accessToken,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );
      pushedCount++;
      resultNative.push({
        ...item,
        googleEventId: created.id
      });
    }
  }

  for (const [alifeId, remoteEv] of remoteAlifeByAlifeId.entries()) {
    if (handledAlifeIds.has(alifeId)) continue;
    if (deletedGoogleIds.includes(remoteEv.id)) continue;
    if (!remoteEv.start?.dateTime || !remoteEv.end?.dateTime) continue;

    const priv = remoteEv.extendedProperties?.private || {};
    const startDate = new Date(remoteEv.start.dateTime);
    const cleanTitle = (remoteEv.summary || 'Bloque').replace(/^(✓|⏭)\s*/, '');

    resultNative.push({
      id: alifeId,
      title: cleanTitle,
      subtitle: priv.subtitle || undefined,
      category: (priv.category as CategoryId) || 'tasks',
      status: (priv.status as ItemStatus) || 'pending',
      dayIndex: getDayIndexFromDate(startDate),
      startTime: extractHHMM(remoteEv.start.dateTime),
      endTime: extractHHMM(remoteEv.end.dateTime),
      isReminderOnly: priv.isReminderOnly === '1',
      googleEventId: remoteEv.id,
      updatedAt: Number(priv.updatedAt || Date.now())
    });
  }

  const importedExternals: ScheduleItem[] = [];
  for (const extEv of externalRemoteEvents) {
    if (!extEv.start?.dateTime || !extEv.end?.dateTime) continue;
    const startDate = new Date(extEv.start.dateTime);
    const dayIndex = getDayIndexFromDate(startDate);
    if (startDate < monday || startDate >= nextMonday) continue;

    const prevLocal = localExternalByGoogleId.get(extEv.id);
    importedExternals.push({
      id: prevLocal?.id || `gcal-ext-${extEv.id}`,
      title: extEv.summary || '(Evento sin título)',
      subtitle: 'Google Calendar',
      category: 'gcal',
      dayIndex,
      startTime: extractHHMM(extEv.start.dateTime),
      endTime: extractHHMM(extEv.end.dateTime),
      status: prevLocal?.status || 'pending',
      googleEventId: extEv.id,
      isExternalGoogleEvent: true,
      updatedAt: prevLocal?.updatedAt || Date.now()
    });
  }

  return {
    syncedItems: [...resultNative, ...importedExternals],
    pushedCount,
    importedCount: importedExternals.length
  };
}

export async function syncStateWithGoogleDriveAppData(
  accessToken: string,
  localState: PersistedAppState
): Promise<PersistedAppState> {
  const searchParams = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${DRIVE_STATE_FILENAME}' and trashed = false`,
    fields: 'files(id, name, modifiedTime)'
  });

  const list = await googleFetch<{ files?: Array<{ id: string; name: string }> }>(
    `https://www.googleapis.com/drive/v3/files?${searchParams.toString()}`,
    accessToken
  );

  const existingFile = list.files?.[0];
  let mergedState: PersistedAppState = { ...localState };

  if (existingFile) {
    try {
      const remoteState = await googleFetch<PersistedAppState>(
        `https://www.googleapis.com/drive/v3/files/${existingFile.id}?alt=media`,
        accessToken
      );

      if (remoteState && remoteState.weeks) {
        const mergedWeeks: Record<string, ScheduleItem[]> = {
          ...remoteState.weeks
        };

        for (const [weekKey, localList] of Object.entries(localState.weeks)) {
          const remoteList = remoteState.weeks[weekKey];
          if (!remoteList) {
            mergedWeeks[weekKey] = localList;
          } else {
            const byId = new Map<string, ScheduleItem>();
            for (const rItem of remoteList) byId.set(rItem.id, rItem);
            for (const lItem of localList) {
              const prev = byId.get(lItem.id);
              if (!prev || lItem.updatedAt >= prev.updatedAt) {
                byId.set(lItem.id, lItem);
              }
            }
            mergedWeeks[weekKey] = Array.from(byId.values());
          }
        }

        const useRemoteTemplate =
          (remoteState.updatedAt || 0) > (localState.updatedAt || 0) &&
          Array.isArray(remoteState.template) &&
          remoteState.template.length > 0;

        mergedState = {
          version: 1,
          updatedAt: Math.max(
            localState.updatedAt || 0,
            remoteState.updatedAt || 0,
            Date.now()
          ),
          weeks: mergedWeeks,
          template: useRemoteTemplate ? remoteState.template : localState.template,
          pendingDeletedGoogleEventIds: localState.pendingDeletedGoogleEventIds
        };
      }
    } catch {
      // overwrite cleanly
    }

    await googleFetch(
      `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=media`,
      accessToken,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mergedState)
      }
    );
  } else {
    const metadata = {
      name: DRIVE_STATE_FILENAME,
      parents: ['appDataFolder']
    };
    const boundary = 'alife_os_boundary_9842';
    const body =
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      `\r\n--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(mergedState) +
      `\r\n--${boundary}--`;

    await googleFetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      accessToken,
      {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body
      }
    );
  }

  return mergedState;
}

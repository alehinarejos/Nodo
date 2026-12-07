import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  X
} from 'lucide-react';
import {
  applyOtaUpdate,
  checkForGitHubUpdate,
  CURRENT_BUNDLE_VERSION,
  ReleaseUpdateInfo,
  resetToFactoryBundle,
  UpdaterConfig
} from '../services/updater';
import { GoogleSyncConfig } from '../types';
import { formatShortTimestamp } from '../utils/date';

interface GoogleSettingsModalProps {
  isOpen: boolean;
  initialTab?: 'google' | 'updates';
  config: GoogleSyncConfig;
  isSyncing: boolean;
  syncError: string | null;
  updaterConfig: UpdaterConfig;
  detectedUpdate: ReleaseUpdateInfo | null;
  onUpdateConfigChange: (next: UpdaterConfig) => void;
  onDetectedUpdateChange: (info: ReleaseUpdateInfo | null) => void;
  onClose: () => void;
  onSaveConfig: (patch: Partial<GoogleSyncConfig>) => void;
  onConnectAndSync: (
    patch?: Partial<GoogleSyncConfig>,
    forceConsent?: boolean
  ) => Promise<boolean>;
  onDisconnect: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const GoogleSettingsModal: React.FC<GoogleSettingsModalProps> = ({
  isOpen,
  initialTab = 'google',
  config,
  isSyncing,
  syncError,
  updaterConfig,
  detectedUpdate,
  onUpdateConfigChange,
  onDetectedUpdateChange,
  onClose,
  onSaveConfig,
  onConnectAndSync,
  onDisconnect,
  onExportBackup,
  onImportBackup
}) => {
  const [activeTab, setActiveTab] = useState<'google' | 'updates'>(initialTab);

  // Google Calendar state
  const [clientId, setClientId] = useState(config.clientId);
  const [clientSecret, setClientSecret] = useState(config.clientSecret || '');
  const [iosClientId, setIosClientId] = useState(config.iosClientId || '');
  const [calendarId, setCalendarId] = useState(config.calendarId || 'primary');
  const [importErr, setImportErr] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Updater state
  const [githubRepo, setGithubRepo] = useState(updaterConfig.githubRepo);
  const [githubToken, setGithubToken] = useState(
    updaterConfig.githubToken || ''
  );
  const [autoCheck, setAutoCheck] = useState(
    updaterConfig.autoCheckOnStartup
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingOta, setInstallingOta] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);
  const [updateErr, setUpdateErr] = useState<string | null>(null);
  const [otaActiveVersion, setOtaActiveVersion] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setClientId(config.clientId);
      setClientSecret(config.clientSecret || '');
      setIosClientId(config.iosClientId || '');
      setCalendarId(config.calendarId || 'primary');
      setGithubRepo(updaterConfig.githubRepo);
      setGithubToken(updaterConfig.githubToken || '');
      setAutoCheck(updaterConfig.autoCheckOnStartup);
      setUpdateErr(null);
      setUpdateStatusMsg(null);

      if (window.alifeNative?.otaInfo) {
        window.alifeNative
          .otaInfo()
          .then((info) => setOtaActiveVersion(info.otaVersion))
          .catch(() => {});
      }
    }
  }, [isOpen, initialTab, config, updaterConfig]);

  if (!isOpen) return null;

  const isIosNative = Capacitor.isNativePlatform();

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const patch: Partial<GoogleSyncConfig> = {
      clientId: clientId.trim(),
      clientSecret: clientSecret.trim(),
      iosClientId: iosClientId.trim(),
      calendarId: calendarId.trim() || 'primary'
    };
    onSaveConfig(patch);
    const ok = await onConnectAndSync(patch, !config.connectedEmail);
    if (ok) onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportErr(null);
        onImportBackup(String(reader.result || ''));
        onClose();
      } catch (err) {
        setImportErr(
          err instanceof Error ? err.message : 'Error al importar JSON'
        );
      }
    };
    reader.readAsText(file);
  };

  const handleCheckUpdates = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const nextCfg: UpdaterConfig = {
      githubRepo: githubRepo.trim(),
      githubToken: githubToken.trim(),
      autoCheckOnStartup: autoCheck,
      lastCheckedAt: Date.now()
    };
    onUpdateConfigChange(nextCfg);

    setCheckingUpdate(true);
    setUpdateErr(null);
    setUpdateStatusMsg(null);

    try {
      const info = await checkForGitHubUpdate(nextCfg);
      onDetectedUpdateChange(info.hasUpdate ? info : null);
      if (!info.hasUpdate) {
        setUpdateStatusMsg(
          `Estás en la última versión disponible (v${CURRENT_BUNDLE_VERSION}).`
        );
      }
    } catch (err) {
      setUpdateErr(
        err instanceof Error ? err.message : 'Error buscando actualizaciones'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallOta = async () => {
    if (!detectedUpdate) return;
    setInstallingOta(true);
    setUpdateErr(null);
    try {
      const nextCfg: UpdaterConfig = {
        githubRepo: githubRepo.trim(),
        githubToken: githubToken.trim(),
        autoCheckOnStartup: autoCheck,
        lastCheckedAt: Date.now()
      };
      await applyOtaUpdate(detectedUpdate, nextCfg);
    } catch (err) {
      setUpdateErr(
        err instanceof Error ? err.message : 'Error instalando actualización OTA'
      );
      setInstallingOta(false);
    }
  };

  const handleOpenExternalUrl = (url: string) => {
    if (window.alifeNative?.openExternal) {
      window.alifeNative.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-md sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="apple-card max-h-[90vh] w-full max-w-lg overflow-y-auto border border-white/15 bg-[#14141a] p-5 shadow-2xl"
      >
        {/* Top Header + Segmented Apple Tabs */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/50 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('google')}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'google'
                  ? 'bg-white text-black shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Google Calendar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('updates')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'updates'
                  ? 'bg-white text-black shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>Actualizaciones</span>
              {detectedUpdate?.hasUpdate && (
                <span className="h-2 w-2 rounded-full bg-sky-400" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* TAB 1: GOOGLE CALENDAR & BACKUP */}
        {activeTab === 'google' && (
          <>
            {config.connectedEmail && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
                <div className="text-xs">
                  <div className="font-semibold text-emerald-300">
                    Conectado como {config.connectedEmail}
                  </div>
                  {config.lastSyncedAt && (
                    <div className="text-emerald-200/70">
                      Última sincronización:{' '}
                      {formatShortTimestamp(config.lastSyncedAt)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="flex items-center gap-1 rounded-xl bg-black/40 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Desconectar</span>
                </button>
              </div>
            )}

            {syncError && (
              <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {syncError}
              </div>
            )}

            <form onSubmit={handleConnect} className="mt-4 space-y-3">
              {!isIosNative ? (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Client ID de Escritorio (Mac & Windows)
                    </label>
                    <input
                      type="text"
                      required
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                      className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-rose-400/50 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Client Secret de Escritorio (si Google Cloud lo muestra)
                    </label>
                    <input
                      type="password"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      placeholder="GOCSPX-..."
                      className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-rose-400/50 focus:outline-none font-mono"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Client ID de iOS (Bundle ID: com.alehinarejos.nodo)
                  </label>
                  <input
                    type="text"
                    required
                    value={iosClientId}
                    onChange={(e) => setIosClientId(e.target.value)}
                    placeholder="1234567890-iosclient.apps.googleusercontent.com"
                    className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-rose-400/50 focus:outline-none font-mono"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  ID de Calendario (por defecto: primary)
                </label>
                <input
                  type="text"
                  value={calendarId}
                  onChange={(e) => setCalendarId(e.target.value)}
                  placeholder="primary"
                  className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-zinc-200 focus:border-white/30 focus:outline-none font-mono"
                />
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-black/40 p-3.5 text-xs text-zinc-300 space-y-2">
                <div className="font-semibold text-white">
                  Credenciales OAuth para App Nativa:
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-[11px] text-zinc-400 leading-relaxed">
                  <li>
                    En <span className="text-zinc-200">Google Cloud Console</span>, activa{' '}
                    <span className="text-zinc-200 font-medium">Google Calendar API</span> y{' '}
                    <span className="text-zinc-200 font-medium">Google Drive API</span>.
                  </li>
                  <li>
                    Añade tu correo Gmail en{' '}
                    <span className="text-zinc-200">Pantalla de consentimiento OAuth → Usuarios de prueba</span>.
                  </li>
                  <li>
                    Para <span className="text-zinc-200 font-semibold">Mac/Windows</span>: crea un cliente tipo{' '}
                    <span className="text-zinc-200">Aplicación de escritorio</span>. Para{' '}
                    <span className="text-zinc-200 font-semibold">iPhone</span>: tipo{' '}
                    <span className="text-zinc-200">iOS</span> con Bundle ID{' '}
                    <code className="rounded bg-white/10 px-1 text-emerald-300">com.alehinarejos.nodo</code>.
                  </li>
                </ol>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onSaveConfig({
                      clientId: clientId.trim(),
                      clientSecret: clientSecret.trim(),
                      iosClientId: iosClientId.trim(),
                      calendarId: calendarId.trim() || 'primary'
                    });
                    onClose();
                  }}
                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/15 cursor-pointer"
                >
                  Guardar
                </button>

                <button
                  type="submit"
                  disabled={isSyncing}
                  className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-60 cursor-pointer"
                  style={{
                    background:
                      'linear-gradient(135deg, #ff3b6b 0%, #e11d48 100%)'
                  }}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {isSyncing ? 'Sincronizando...' : 'Conectar y Sincronizar'}
                  </span>
                </button>
              </div>
            </form>

            {/* Local Backup Export / Import */}
            <div className="mt-5 border-t border-white/[0.08] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-400">
                  Respaldo manual JSON
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Exportar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Importar</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>
              {importErr && (
                <p className="mt-2 text-xs text-rose-400">{importErr}</p>
              )}
            </div>
          </>
        )}

        {/* TAB 2: AUTO-UPDATES & OTA (Mac, Windows & iPhone) */}
        {activeTab === 'updates' && (
          <div className="mt-4 space-y-4">
            {/* Current Version Card */}
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-black/50 px-4 py-3">
              <div>
                <div className="text-xs font-semibold text-zinc-400">
                  Versión instalada en este dispositivo
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-lg font-extrabold text-white tabular-nums">
                    v{CURRENT_BUNDLE_VERSION}
                  </span>
                  {otaActiveVersion && (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      OTA activa
                    </span>
                  )}
                </div>
              </div>

              {otaActiveVersion && (
                <button
                  type="button"
                  onClick={() => resetToFactoryBundle()}
                  title="Volver a la versión base compilada en el ejecutable"
                  className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restaurar base</span>
                </button>
              )}
            </div>

            {/* Available Update Banner */}
            {detectedUpdate?.hasUpdate && (
              <div className="rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-sky-200">
                      <Sparkles className="h-4 w-4 text-sky-300" />
                      <span>
                        Nueva versión v{detectedUpdate.latestVersion} disponible
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-sky-100/80">
                      {detectedUpdate.releaseTitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenExternalUrl(detectedUpdate.htmlUrl)}
                    className="flex items-center gap-1 text-[11px] font-medium text-sky-300 hover:underline cursor-pointer"
                  >
                    <span>Notas</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>

                {detectedUpdate.releaseNotes && (
                  <p className="max-h-24 overflow-y-auto rounded-xl bg-black/40 p-2.5 text-[11px] text-zinc-300 whitespace-pre-line">
                    {detectedUpdate.releaseNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {detectedUpdate.otaZipUrl && (
                    <button
                      type="button"
                      disabled={installingOta}
                      onClick={handleInstallOta}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-bold text-black shadow transition hover:bg-sky-300 active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      <ArrowUpCircle
                        className={`h-4 w-4 ${
                          installingOta ? 'animate-bounce' : ''
                        }`}
                      />
                      <span>
                        {installingOta
                          ? 'Descargando e instalando...'
                          : `Actualizar ahora (OTA · 2 seg)`}
                      </span>
                    </button>
                  )}

                  {detectedUpdate.nativeInstallerUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenExternalUrl(detectedUpdate.nativeInstallerUrl!)
                      }
                      className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-black/60 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Instalador completo</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {updateStatusMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{updateStatusMsg}</span>
              </div>
            )}

            {updateErr && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {updateErr}
              </div>
            )}

            {/* GitHub Repo Configuration Form */}
            <form onSubmit={handleCheckUpdates} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Repositorio de GitHub (usuario/repositorio)
                </label>
                <input
                  type="text"
                  required
                  value={githubRepo}
                  onChange={(e) => setGithubRepo(e.target.value)}
                  placeholder="alehinarejos/Nodo"
                  className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-sky-400/50 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  GitHub Token (opcional · solo si el repo es privado en Mac/PC)
                </label>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_... (déjalo vacío si el repo es público)"
                  className="w-full rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-sky-400/50 focus:outline-none font-mono"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoCheck}
                  onChange={(e) => setAutoCheck(e.target.checked)}
                  className="h-4 w-4 accent-sky-400"
                />
                <span className="text-xs text-zinc-300">
                  Buscar nuevas versiones automáticamente al abrir Nodo
                </span>
              </label>

              <div className="rounded-2xl border border-white/[0.07] bg-black/40 p-3.5 text-[11px] text-zinc-400 space-y-1.5 leading-relaxed">
                <div className="font-semibold text-zinc-200">
                  Cómo publicar una actualización para tus 3 dispositivos:
                </div>
                <p>
                  Cuando modifiques algo en el proyecto, ejecuta un solo comando en la terminal:
                </p>
                <code className="block rounded-lg bg-zinc-900 px-2.5 py-1.5 font-mono text-emerald-300">
                  npm run ship 1.0.1
                </code>
                <p>
                  Esto actualiza la versión, crea el tag y GitHub Actions publica automáticamente el paquete OTA (para Mac, Windows e iPhone) junto con los instaladores `.dmg` y `.exe`.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateConfigChange({
                      githubRepo: githubRepo.trim(),
                      githubToken: githubToken.trim(),
                      autoCheckOnStartup: autoCheck,
                      lastCheckedAt: updaterConfig.lastCheckedAt
                    });
                    onClose();
                  }}
                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/15 cursor-pointer"
                >
                  Guardar
                </button>

                <button
                  type="submit"
                  disabled={checkingUpdate}
                  className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-black shadow transition hover:bg-zinc-200 active:scale-95 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      checkingUpdate ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {checkingUpdate
                      ? 'Comprobando...'
                      : 'Buscar actualizaciones'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

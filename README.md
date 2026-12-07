# ALIFE OS — Aplicación Nativa Multi-Dispositivo (Mac, Windows & iPhone)

Aplicación nativa con estética oscura estilo **Apple Widgets** para organizar tu semana como desarrollador: **Entrenos, Lectura, Entretenimiento, Recordatorios de tareas (`✓ Hecho` / `Saltado`) y Agenda conectada con Google Calendar**.

---

## 1. Mac (`.app` y `.dmg` nativo)

- **Ejecutar en modo desarrollo nativo**:
  ```bash
  npm run build && npm run electron:start
  ```
- **Generar `ALIFE OS.app` e instalador `.dmg`**:
  ```bash
  npm run build:mac
  ```
  Encontrarás el ejecutable nativo en `release/mac-arm64/ALIFE OS.app` (puedes arrastrarlo directamente a `/Applications`) y el instalador en `release/ALIFE OS-1.0.0-arm64.dmg`.

## 2. PC Windows (`.exe` instalador y portable)

Tienes dos formas de obtener tu `.exe` nativo:
- **Directamente en tu PC Windows**: clona la carpeta y ejecuta:
  ```bash
  npm install
  npm run build:win
  ```
  Generará `release/ALIFE OS Setup 1.0.0.exe` (instalador con acceso directo en Menú Inicio y Barra de tareas) y el `.exe` portable.
- **Automático desde GitHub Actions**: sube el repositorio a GitHub y lanza el workflow incluido en `.github/workflows/build-desktop.yml` para descargar el `.exe` compilado sin tocar la terminal en Windows.

## 3. iPhone (App nativa iOS con Xcode)

El proyecto nativo de iOS ya está creado en `ios/App`:
```bash
npm run ios:sync
npm run ios:open
```
En **Xcode**:
1. Ve a **Signing & Capabilities** y selecciona tu Apple ID (Team).
2. Conecta tu iPhone por cable o Wi-Fi y pulsa **Run (▶)** para instalar **ALIFE OS** como app nativa en tu iPhone.

## 4. Cómo publicar y recibir actualizaciones (Mac, Windows e iPhone)

La app integra un **sistema híbrido de actualizaciones (OTA + Instaladores nativos)** conectado a GitHub Releases:

1. Sube este proyecto a un repositorio tuyo en GitHub (ej. `tu-usuario/alife`).
2. Abre **ALIFE OS → ⚙️ Ajustes → pestaña «Actualizaciones»** y escribe `tu-usuario/alife` (si el repo es privado, puedes pegar un GitHub Token en Mac/Windows).
3. Cada vez que hagas cambios y quieras enviar una actualización a tus 3 dispositivos, ejecuta:
   ```bash
   npm run ship patch
   # o una versión concreta:
   npm run ship 1.0.1
   ```
4. GitHub Actions generará y publicará automáticamente:
   - **`alife-ota-bundle.zip`** (~30 seg): al abrir **ALIFE OS** en **Mac, PC Windows o iPhone**, aparece el botón **«Actualizar a v1.0.1»** que descarga y aplica los cambios en **2 segundos** sin pasar por Xcode ni reinstalar nada.
   - **Instaladores completos `.dmg` (Mac) y `.exe` (Windows)**: adjuntos en el mismo Release por si en algún momento cambias permisos nativos o quieres instalarla en un equipo nuevo.

## 5. Sincronización entre Mac, Windows e iPhone (vía Google)

Sin bases de datos externas:
1. En **Google Cloud Console**, activa **Google Calendar API** y **Google Drive API**.
2. Crea un cliente OAuth tipo **Aplicación de escritorio** (para Mac y Windows) y pega el *Client ID* + *Client Secret* en ⚙️ Ajustes de la app (guarda un `refresh_token` en disco para no volver a pedir login).
3. Para iPhone, crea un cliente OAuth tipo **iOS** con Bundle ID `com.alife.os`.

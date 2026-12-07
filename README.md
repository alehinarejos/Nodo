# Nodo — Planificación Semanal para Desarrolladores (Mac, Windows & iPhone)

Aplicación nativa con estética oscura estilo **Apple Widgets** para organizar tu semana como desarrollador: **Entrenos, Lectura, Entretenimiento, Recordatorios de tareas (`✓ Hecho` / `Saltado`) y Agenda conectada con Google Calendar**.

Repositorio oficial de actualizaciones: **https://github.com/alehinarejos/Nodo**

---

## 1. Mac (`Nodo.app` y `.dmg` nativo)

- **Ejecutar en modo desarrollo nativo**:
  ```bash
  npm run build && npm run electron:start
  ```
- **Generar `Nodo.app` e instalador `.dmg`**:
  ```bash
  npm run build:mac
  ```
  Genera el ejecutable nativo en `release/mac-arm64/Nodo.app` (arrástralo a `/Applications`) y el instalador `release/Nodo-1.0.0-arm64.dmg`.

## 2. PC Windows (`.exe` instalador y portable)

- **Desde GitHub Actions (recomendado)**: al subir este código a `https://github.com/alehinarejos/Nodo` y publicar una versión (`npm run ship 1.0.1`), GitHub compila automáticamente `Nodo Setup.exe` y lo adjunta en **Releases**.
- **En local en Windows**:
  ```bash
  npm install
  npm run build:win
  ```

## 3. iPhone (App nativa iOS con Xcode)

El proyecto nativo de iOS (`com.alehinarejos.nodo`) está en `ios/App`:
```bash
npm run ios:sync
npm run ios:open
```
En **Xcode**, selecciona tu equipo en **Signing & Capabilities**, conecta tu iPhone y pulsa **Run (▶)** para instalar **Nodo** como app nativa.

## 4. Actualizaciones Automáticas (OTA + Releases)

**Nodo** ya viene preconfigurado apuntando a **`alehinarejos/Nodo`**.
Cada vez que quieras sacar una mejora para tu Mac, PC Windows e iPhone a la vez:

```bash
npm run ship patch
# o versión específica:
npm run ship 1.0.1
```

- En ~30 segundos GitHub Actions publica `nodo-ota-bundle.zip` en **GitHub Releases** y tus 3 dispositivos mostrarán el botón **`Actualizar a v1.0.1`** (se instala en 2 segundos sin pasar por Xcode ni reinstalar nada).
- A continuación, el mismo Release recibe automáticamente los instaladores completos `.dmg` (Mac) y `.exe` (Windows).

## 5. Sincronización con Google Calendar & Multi-Dispositivo

1. En **Google Cloud Console**, activa **Google Calendar API** y **Google Drive API**.
2. Crea un cliente OAuth tipo **Aplicación de escritorio** (para Mac y Windows) y pega el *Client ID* + *Client Secret* en ⚙️ Ajustes de Nodo.
3. Para iPhone, crea un cliente OAuth tipo **iOS** con Bundle ID `com.alehinarejos.nodo`.

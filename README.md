<div align="center">

# N· Nodo

**Aplicación nativa para organizar tu semana como desarrollador**  
*Entrenos · Lectura · Entretenimiento · Recordatorios de tareas · Google Calendar*

[![Descargar para macOS (Apple Silicon)](https://img.shields.io/badge/Descargar_macOS-Apple_Silicon_(.dmg)-FF3B6B?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-macOS-arm64.dmg)
[![Descargar para Windows (.exe)](https://img.shields.io/badge/Descargar_Windows-Instalador_(.exe)-38BDF8?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-Windows-Setup.exe)
[![Ver todas las versiones](https://img.shields.io/badge/GitHub-Releases-18181F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/alehinarejos/Nodo/releases)

</div>

---

## ¿Qué es Nodo?

**Nodo** es una aplicación nativa multiplataforma (**Mac, PC Windows e iPhone**) con estética oscura inspirada en los **widgets de Apple** (fondo negro OLED, tarjetas redondeadas y tipografía numérica de gran tamaño) diseñada específicamente para planificar y ejecutar tu semana como desarrollador sin fricción.

Todos tus datos se guardan **localmente en disco** al instante y se sincronizan entre tus dispositivos usando **únicamente tu propia cuenta de Google** (*Google Calendar API + Google Drive AppData*), sin servidores intermedios ni cuentas en bases de datos de terceros.

---

## Descarga e instalación por dispositivo

### 1. macOS (`.dmg` nativo)

1. Descarga **[Nodo-macOS-arm64.dmg](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-macOS-arm64.dmg)** (para Mac con chip M1/M2/M3/M4) o **[Nodo-macOS-x64.dmg](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-macOS-x64.dmg)** (para Mac Intel) desde la sección **[Releases](https://github.com/alehinarejos/Nodo/releases/latest)**.
2. Abre el archivo `.dmg` y arrastra **`Nodo.app`** a tu carpeta **`Aplicaciones` (`/Applications`)**.
3. **Primer inicio en macOS**: al no pasar por la Mac App Store, si macOS muestra un aviso de seguridad de Gatekeeper:
   - Haz **clic derecho → Abrir** sobre `Nodo.app` en Aplicaciones, o ejecuta una sola vez en Terminal:
     ```bash
     xattr -cr /Applications/Nodo.app
     ```

### 2. PC Windows (`.exe` instalador o portable)

1. Ve a **[Releases](https://github.com/alehinarejos/Nodo/releases/latest)** y elige:
   - **[Nodo-Windows-Setup.exe](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-Windows-Setup.exe)**: instala **Nodo** en el sistema y crea accesos directos en el Escritorio y el Menú Inicio para anclarlo a la barra de tareas.
   - **[Nodo-Windows-Portable.exe](https://github.com/alehinarejos/Nodo/releases/latest/download/Nodo-Windows-Portable.exe)**: ejecutable directo sin instalación.
2. Si Windows SmartScreen muestra *«Windows protegió su PC»*, pulsa **Más información → Ejecutar de todas formas**.

### 3. iPhone (App nativa iOS vía Xcode)

Apple requiere firmar localmente las aplicaciones iOS que no pasan por la App Store. Puedes instalar **Nodo** gratis en tu iPhone desde tu Mac con tu Apple ID:

1. Clona este repositorio en tu Mac e instala dependencias:
   ```bash
   git clone https://github.com/alehinarejos/Nodo.git
   cd Nodo
   npm install
   npm run ios:sync
   ```
2. Abre el proyecto nativo en **Xcode**:
   ```bash
   npm run ios:open
   ```
3. En Xcode, selecciona el proyecto **`App` → pestaña `Signing & Capabilities`** y elige tu **Team (Apple ID)** con el Bundle Identifier `com.alehinarejos.nodo`.
4. Conecta tu iPhone por cable (o Wi-Fi) y pulsa **Run (▶)**.
   - *Nota*: una vez instalada en el iPhone, las siguientes mejoras de interfaz y funciones te llegarán **por aire (OTA)** desde GitHub sin necesidad de volver a conectar el iPhone a Xcode.

---

## Cómo funciona Nodo

### 1. Widgets superiores estilo Apple
Cinco tarjetas de resumen semanal en la parte superior con contadores grandes e indicador diario **`L M M J V S D`**:
- 🟠 **Entrenos**: número de sesiones semanales programadas y progreso (`hechos / total`).
- 🟣 **Lectura**: sesiones o noches de lectura técnica o ficción en la semana.
- 🟡 **Entretenimiento**: horas semanales dedicadas a ocio (gaming, series, planes sociales) para desconectar sin culpa.
- 🟢 **Tareas**: recordatorios puntuales, revisiones de PRs, deploys o recados personales.
- 🔴 **Choques**: detector automático de solapamientos horarios entre tus bloques y las reuniones importadas de tu agenda (`0 · semana limpia` cuando no hay conflictos).

> **Tip**: haz clic en cualquiera de los 5 widgets para **filtrar** tanto la lista de hoy como la cuadrícula semanal por esa categoría (o ver únicamente los bloques en conflicto).

### 2. Panel «Hoy» y botones `✓ Hecho` / `Saltado`
- Muestra todos los bloques y recordatorios del día actual junto con un **anillo de progreso** (`X/Y hechos`).
- Puedes cambiar rápidamente de día con las píldoras **`L M X J V S D`** para revisar o marcar bloques de cualquier día de la semana.
- Cada elemento tiene dos botones directos:
  - **`✓ Hecho`**: marca la tarea o sesión como completada (se ilumina en verde Apple, suma al anillo diario y añade `✓` al sincronizar con Google Calendar).
  - **`Saltado`**: marca el bloque como omitido (se atenúa, deja de contar como choque horario y añade `⏭` en Google Calendar).
- ** Botón `+ Recordatorio rápido`**: abre una fila instantánea para anotar cualquier tarea o recordatorio del día en 2 segundos (con opción de que aparezca solo en la lista *Hoy* sin ocupar hueco en las horas del calendario).

### 3. Barra «Añadir» en un clic
- Selecciona una categoría (**Entreno, Lectura, Entretenimiento, Recordatorio / Tarea, Deep Work Dev o Reunión**) y elige el día y la hora destino (también puedes hacer clic directamente en cualquier hueco vacío del calendario para fijar ese día y hora).
- Pulsa cualquiera de las variantes preconfiguradas (*Fuerza Superior, Running, Movilidad, Lectura noche, Libro técnico, Gaming, Revisar PRs, Deep Work...*) para insertarla al instante, o pulsa **`+ Personalizado`** para crear un bloque a medida.

### 4. Agenda semanal y sistema de Plantilla Base
- Cuadrícula horaria de **`07:00` a `24:00`** de lunes a domingo con aguja roja en tiempo real en el día de hoy (y selector **7 Días / 1 Día** adaptado a pantallas móviles en iPhone).
- Haz **clic** en cualquier bloque para editar título, notas, horario, categoría o eliminarlo; haz **doble clic** en cualquier celda vacía para crear un bloque nuevo en esa hora.
- **Barra flotante inferior de cristal**:
  - **`Semana`**: vista normal de tu semana activa (navegable por número de semana ISO `< 50 · 7 — 13 DIC >`). Cada semana nueva que abras se inicializa automáticamente con tu plantilla base.
  - **`Plantilla`**: edita tu «semana ideal» de desarrollador sin afectar a semanas pasadas.
  - **`Guardar plantilla`**: convierte la organización de la semana que estás viendo en tu nueva plantilla base reutilizable.
  - **`Recargar plantilla`**: reaplica tu plantilla base sobre la semana actual conservando intactos los eventos externos importados de Google Calendar.

---

## Conexión con Google Calendar y sincronización entre dispositivos

Para que lo que marques como **`✓ Hecho`** o **`Saltado`** y tu plantilla se sincronicen entre tu **Mac**, tu **PC Windows** y tu **iPhone**:

1. Entra en [Google Cloud Console](https://console.cloud.google.com/) y crea un proyecto gratuito.
2. En **APIs y servicios → Biblioteca**, activa:
   - **Google Calendar API** (sincroniza eventos y reuniones de tu agenda).
   - **Google Drive API** (guarda tu plantilla y estado en la carpeta privada oculta `appDataFolder` de tu cuenta sin ensuciar tu Drive).
3. En **Pantalla de consentimiento de OAuth**, añade tu dirección Gmail en **Usuarios de prueba (Test users)**.
4. En **Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - Para **Mac y Windows**: elige tipo **Aplicación de escritorio** y copia el `Client ID` y el `Client Secret`.
   - Para **iPhone**: elige tipo **iOS** e introduce el Bundle ID `com.alehinarejos.nodo`.
5. Abre **Nodo → ⚙️ Ajustes → Google Calendar**, pega tus credenciales y pulsa **Conectar y Sincronizar**.
   - La app guarda un `refresh_token` en disco para mantener tu sesión abierta permanentemente.
   - Cada vez que pulses el botón rosa **`Actualizar en Google`** arriba a la derecha:
     1. Importa tus reuniones y eventos reales de Google Calendar a la semana activa.
     2. Crea o actualiza tus bloques de Nodo en Google Calendar con su color por categoría y estado (`✓` / `⏭`).
     3. Sincroniza tu plantilla base y semanas entre Mac, Windows e iPhone.

---

## Actualizaciones automáticas (OTA + GitHub Releases)

**Nodo** viene conectado de serie al repositorio **`alehinarejos/Nodo`**:

- **Cómo recibir actualizaciones**: al abrir **Nodo** en Mac, Windows o iPhone, la app comprueba automáticamente si existe una versión nueva en GitHub Releases. Si la hay, aparece en la barra superior el botón **`Actualizar a vX.Y.Z`** que descarga el paquete OTA (`nodo-ota-bundle.zip`) y actualiza la app en **2 segundos** sin perder datos ni reinstalar el ejecutable.
- **Cómo publicar una nueva versión (desarrollo)**:
  ```bash
  # Sube versión patch (ej. 1.0.0 -> 1.0.1), crea commit + tag y lanza GitHub Actions:
  npm run ship patch

  # O especifica el número exacto:
  npm run ship 1.1.0
  ```
  Al empujar el tag `v*`, GitHub Actions (`.github/workflows/build-desktop.yml`) compila y publica automáticamente en **[GitHub Releases](https://github.com/alehinarejos/Nodo/releases)**:
  1. `nodo-ota-bundle.zip` (actualización instantánea OTA para Mac, Windows e iPhone).
  2. `Nodo-macOS-arm64.dmg` y `Nodo-macOS-x64.dmg` (instaladores para Mac).
  3. `Nodo-Windows-Setup.exe` y `Nodo-Windows-Portable.exe` (ejecutables para Windows).

---

## Desarrollo local y scripts disponibles

Requisitos: **Node.js 20+** y `npm`.

```bash
# Instalar dependencias
npm install

# Abrir interfaz en servidor Vite local (http://localhost:5173)
npm run dev

# Compilar bundle y abrir ventana nativa de Electron en local
npm run build && npm run electron:start

# Compilar instalador nativo .dmg / .app en macOS
npm run build:mac

# Compilar instalador nativo .exe en Windows
npm run build:win

# Generar paquete de actualización OTA en release/nodo-ota-bundle.zip
npm run build:ota

# Sincronizar cambios con el proyecto Xcode de iOS
npm run ios:sync
```

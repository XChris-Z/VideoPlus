# Reglas Permanentes del Proyecto — Video V2 Plus (`VideoPlus`)

Estas directivas son obligatorias en toda sesión (incluso tras reinicio de caché o cambio de contexto):

1. **Repositorio y sincronización inicial**
   - El remoto oficial es `https://github.com/XChris-Z/VideoPlus`.
   - Antes de iniciar cambios tras un reinicio de sesión, verificar `git remote -v` y ejecutar `git fetch --all --tags` para conocer el historial y el último tag publicado.

2. **Subida automática tras cada cambio**
   - Al finalizar cualquier prompt y validar que `npm run build` (frontend) y `cargo check` (`src-tauri/`) pasan sin errores, ejecutar siempre:
     - `git add -A`
     - `git commit -m "<tipo>: <descripción clara>"`
     - `git push origin <rama-actual>`
   - Reportar siempre el hash del commit subido.

3. **Adelantamiento continuo de versiones (SemVer)**
   - Partir desde `v2.0.0` en adelante. Nunca reutilizar una versión igual o menor al último tag publicado en GitHub:
     - **Reparaciones / bugfixes (`PATCH`):** `2.0.1`, `2.0.2`, `2.0.3`...
     - **Cambios significativos / nuevas funciones (`MINOR`):** `2.1.0`, `2.2.0`...
     - **Rediseño total / cambio mayor (`MAJOR`):** `3.0.0`...
   - Cada cambio de versión debe aplicarse de forma sincronizada en los tres archivos a la vez:
     - `package.json`
     - `src-tauri/Cargo.toml`
     - `src-tauri/tauri.conf.json`
     - (y `src/version.ts` en el frontend)

4. **Control de lanzamientos (Tags y GitHub Actions)**
   - Los commits normales se suben a la rama en cada prompt para respaldar el avance.
   - El tag `vX.Y.Z` para disparar GitHub Actions (`.github/workflows/release.yml`) se crea y sube únicamente cuando se solicite explícitamente lanzar una nueva versión/compilación.

5. **Estándares del proyecto**
   - Identidad oficial: **Video V2 Plus** (`productName`: `"VideoPlus"`, binario: `video-plus`, `identifier`: `com.xchrisz.videov2plus`).
   - Arquitectura modular con archivos separados (`src/components/`, `src/utils/`, `src/types.ts`, `src/index.css`).
   - Tema oscuro con colores sólidos puros y variables CSS centralizadas (prohibido usar degradados CSS o sombras neón excesivas).
   - Mantener intacta la `pubkey` del updater en `src-tauri/tauri.conf.json`.

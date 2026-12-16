---
trigger: always_on
---

# Reglas Permanentes de Video V2 Plus (`XChris-Z/VideoPlus`)

1. **Repositorio y sincronización**: El remoto oficial es `https://github.com/XChris-Z/VideoPlus`. Antes de empezar cambios tras un reinicio de sesión, ejecutar `git fetch --all --tags` para conocer el historial y último tag real.
2. **Subida automática tras cada cambio**: Al finalizar cualquier prompt y validar que `npm run build` y `cargo check` pasan sin errores, ejecutar siempre `git add -A`, `git commit -m "<tipo>: <descripción clara>"` y `git push origin <rama-actual>`, reportando el hash del commit.
3. **Adelantamiento continuo de versiones (SemVer)**: Partir desde `v2.0.0` en adelante (`2.0.1`, `2.0.2` para reparaciones; `2.1.0` para cambios significativos; `3.0.0` para rediseño total). Nunca reutilizar una versión igual o menor al último tag publicado. Sincronizar siempre la versión en `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` y `src/version.ts`.
4. **Control de lanzamientos**: Los commits normales se suben en cada prompt; el tag `vX.Y.Z` (`git tag -a vX.Y.Z -m "..."` y `git push origin vX.Y.Z`) se crea y sube únicamente cuando se solicite lanzar una nueva versión/compilación.
5. **Estándares del proyecto**: Mantener **Video V2 Plus** (`VideoPlus`), `identifier` `com.xchrisz.videov2plus`, arquitectura modular con archivos separados y tema oscuro con colores sólidos puros (sin degradados CSS).

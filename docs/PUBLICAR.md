# Publicar Ragnarok Fit en Cloudflare

## Una sola vez
1. Crear la cuenta de Cloudflare a nombre del dueño (Agustín), con su correo, y activar la verificación en dos pasos.
2. Usar el plan **gratuito** de Workers. No pide tarjeta.
3. Crear la base D1 llamada `ragnarok-fit` y copiar su identificador en `wrangler.jsonc` (`database_id`).
4. Crear el Worker `ragnarok-fit` conectado al repositorio de GitHub:
   - Comando de compilación: `npm run build`
   - Comando de publicación: `npm run deploy`
5. En el Worker, agregar el secreto `SETUP_CODE`: un código largo (12 caracteres o más) que solo conozca el dueño.
6. Conectar el dominio al Worker.
7. Entrar a `https://SU-DOMINIO/instalar` y crear la cuenta del dueño. Se puede repetir con otro correo para agregar otro dueño.

## Mantención
- Único pago: la renovación anual del dominio (dejar renovación automática).
- Respaldo: panel del dueño → Mi cuenta → Descargar respaldo (una vez al mes).
- D1 permite volver atrás la base hasta 7 días en el plan gratuito (Time Travel).
- Si un dueño olvida su contraseña: entrar a `/instalar` con el código de instalación y su mismo correo.
- Un dueño puede desactivar la cuenta de otro en Preparadores (no la propia).
- Cambios en la base: agregar un archivo nuevo en `migrations/`; se aplica solo al publicar.

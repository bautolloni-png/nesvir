# Nesvir — Spec de PoC para Claude Code

> Este archivo está pensado para vivir como `CLAUDE.md` en la raíz del repo. Claude Code lo lee automáticamente al arrancar una sesión en esa carpeta, así que actúa como memoria persistente del proyecto sin que tengas que repetir contexto en cada prompt.

## 1. Qué es Nesvir (una línea)

Un lugar donde una empresa documenta "cómo hacemos las cosas" — sin módulos, sin configuración, sin curva de aprendizaje.

## 2. Filosofía de diseño (no negociable — Claude Code debe respetarla en cada decisión)

- Sin módulos predefinidos (nada de "RRHH", "Finanzas", etc. hardcodeado)
- Menos opciones > más opciones
- Cero configuración inicial
- Usable en <5 minutos sin tutorial ni onboarding guiado
- La IA es un complemento opcional, nunca un requisito para que el producto funcione
- Si una feature necesita explicación, está mal diseñada — volver atrás, no agregar un tooltip

## 3. Alcance de este PoC (lo mínimo que hay que construir)

- [ ] Login simple (un solo tipo de usuario, sin roles todavía)
- [ ] Un espacio de trabajo por cuenta (podés hardcodear 1 organización para el PoC; no resolver multi-tenant real)
- [ ] CRUD de "Proceso": nombre, descripción, objetivo, responsable, pasos (checklist ordenable), adjuntos (archivo/enlace/video/plantilla), observaciones
- [ ] Listado de procesos con buscador simple por texto
- [ ] Vista de detalle con checklist tildable
- [ ] Estado vacío con un único CTA: "Crear tu primer proceso"

## 4. Explícitamente fuera de alcance (no construir, no sugerir, no agregar "ya que estamos")

- Multi-tenant real, billing, planes
- Roles y permisos granulares
- Ingesta automática de documentos/audio/video
- Integraciones externas (Slack, Drive, etc.)
- Versionado, auditoría, analytics, notificaciones
- Cualquier "módulo" o categoría predefinida

Si en algún momento una sesión de Claude Code propone algo de esta lista "porque es fácil agregarlo ahora", la respuesta es no.

## 5. Modelo de datos mínimo

```
Organization (id, name)
User (id, org_id, name, email)
Process (id, org_id, name, description, objective, owner, position)
Step (id, process_id, text, is_done, position)
Attachment (id, process_id, type[file|link|video|template], url, name)
```

Sin tablas de configuración, sin campos "custom fields" genéricos todavía — eso es sobre-ingeniería para un PoC.

## 6. Flujos a validar con usuarios reales (esto es lo que el PoC tiene que probar, no el código en sí)

1. Alguien nuevo entra, sin instrucciones, y crea su primer proceso en menos de 2 minutos.
2. Otra persona busca "cómo hacemos el cierre mensual" y lo encuentra en menos de 10 segundos.
3. Alguien marca pasos como completados sin preguntar cómo se hace.

**Criterio de éxito:** 3–5 personas ajenas al equipo completan estos 3 flujos sin ayuda ni explicación previa.

## 7. Stack sugerido

Next.js (App Router) + Supabase (Postgres + Auth + Storage) + Tailwind + shadcn/ui.

Por qué: mínima fricción para armar CRUD + auth rápido, Claude Code lo maneja bien, y permite deploy inmediato (Netlify o Vercel) para compartir un link real con usuarios de prueba — no un prototipo local.

## 8. Cómo trabajar esto con Claude Code (para vos, no para la IA)

1. Instalá Claude Code (instalador nativo o `npm install -g @anthropic-ai/claude-code`) y logueate con tu cuenta — ver `code.claude.com/docs/en/quickstart` para el paso a paso exacto según tu SO.
2. Creá la carpeta del repo y poné este archivo como `CLAUDE.md` en la raíz.
3. Corré `claude` en esa carpeta para arrancar una sesión.
4. Andá pidiendo en pasos chicos, no todo junto:
   - "Scaffoldeá el proyecto con el stack de CLAUDE.md, sin lógica de negocio todavía"
   - "Implementá el modelo de datos en Supabase según la sección 5"
   - "Implementá crear y listar procesos (sección 3)"
   - "Implementá la vista de detalle con checklist tildable"
   - "Implementá el buscador simple"
5. Revisá cada paso antes de pedir el siguiente (`git diff`, correr local). No acumules 5 features sin revisar — es donde Claude Code (o cualquier agente) más se desvía.
6. Deploy temprano (Netlify/Vercel) para poder mandar el link a los 3–5 usuarios de prueba de la sección 6, no esperar a "terminarlo".

## 9. Qué NO es este documento

No es un PRD completo de producto ni reemplaza la conversación de negocio — es el brief técnico mínimo para que una sesión de Claude Code no tenga que adivinar el alcance.

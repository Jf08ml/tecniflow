# TecniFlow — web

Next.js (App Router, Cache Components) + Tailwind CSS v4 + shadcn/ui + Supabase (Auth, Postgres, Storage) + Drizzle ORM.

## Puesta en marcha

```bash
npm install
# 1. Completa .env.local (ver .env.example)
npm run db:migrate          # crea tablas, RLS y el bucket de fotos
npm run db:seed             # categorías + productos y servicios de ejemplo
npm run admin:crear -- tu@correo.com "Tu nombre"   # primer Superadmin
npm run dev                 # http://localhost:3000  ·  panel: /admin
```

`npm run db:seed -- --sin-ejemplos` carga solo las categorías.

## Configuración de Supabase (una sola vez)

En el panel de tu proyecto:

1. **Authentication → Sign In / Providers → Email**: deja activo Email. Desactiva **“Allow new users to sign up”**: las cuentas solo se crean por invitación.
2. **Authentication → URL Configuration**:
   - *Site URL*: la URL del sitio (`http://localhost:3000` en desarrollo).
   - *Redirect URLs*: agrega `http://localhost:3000/**` y la URL de producción con `/**`.
3. **Authentication → Emails → SMTP Settings**: configura un SMTP propio **antes** de las plantillas. Supabase no deja editarlas sin él, y las plantillas por defecto no traen el código de 6 dígitos ni los enlaces que usa el panel. Estos correos solo les llegan al equipo (código de acceso, invitación, recuperación), así que alcanza con un plan gratuito:
   - **Gmail** (sin dominio propio): host `smtp.gmail.com`, puerto `465`, usuario = tu Gmail, contraseña = una *contraseña de aplicación* (requiere verificación en dos pasos). Remitente: el mismo Gmail.
   - **Brevo** (300 correos/día gratis): host `smtp-relay.brevo.com`, puerto `587`, usuario y clave SMTP de *Brevo → SMTP & API*. Remitente: un correo verificado en Brevo.
   - Con dominio propio: Resend, Amazon SES u otro.
4. **Authentication → Emails → Templates** (puedes traducir el texto; lo importante son las variables):
   - **Magic Link** (es el correo del código de 6 dígitos):
     ```html
     <h2>Tu código para entrar a TecniFlow Admin</h2>
     <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
     <p>Vence en unos minutos. Si no fuiste tú, ignora este correo.</p>
     ```
   - **Invite user**:
     ```html
     <h2>Te invitaron al panel de TecniFlow</h2>
     <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/admin/nueva-clave">Crear mi contraseña</a></p>
     ```
   - **Reset Password**:
     ```html
     <h2>Recupera tu acceso a TecniFlow</h2>
     <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/nueva-clave">Crear una contraseña nueva</a></p>
     ```
5. En **Authentication → Emails**, revisa que la longitud del código (OTP) sea 6.

## Cómo funciona el acceso al panel

- **Inicio de sesión en dos pasos**: correo + contraseña → código de 6 dígitos por correo. La contraseña se comprueba sin abrir sesión. El código abre la sesión solo si el primer paso se hizo en el mismo navegador (cookie firmada `tf_pw`, 10 minutos). Al terminar queda la cookie `tf_2fa`, atada al usuario. Sin ella, `/admin` no abre aunque exista una sesión de Supabase.
- **Permisos revisados dos veces**: `src/proxy.ts` exige sesión completa en `/admin/*`, y cada página y cada Server Action revisa rol y área (`authorize()` en `src/lib/auth/session.ts`).
- **RLS**: todas las tablas tienen Row Level Security activado y ninguna política. La API pública de Supabase (llave publishable) no puede leer ni escribir nada. El sitio usa Drizzle desde el servidor.
- **Roles**: Superadmin (todo, incluye *Usuarios y roles* e historial) y Admin (solo sus áreas: Tienda tecnológica, Tienda de ropa, Servicios).
- **Historial**: cada cambio de stock, producto, servicio o usuario se guarda en `audit_log`.
- **Web pública**: las páginas se prerenderizan y se actualizan al guardar en el panel (`updateTag("productos" | "servicios")`).

## Estructura

```
src/
  proxy.ts                    # sesión de Supabase + protección de /admin
  app/
    (tech)/  (moda)/          # web pública (temas tech y moda)
    admin/login, nueva-clave  # acceso
    admin/(panel)/            # inventario, servicios, usuarios
    auth/confirm/route.ts     # enlaces de invitación y recuperación
  actions/                    # Server Actions (auth, inventario, servicios, usuarios, formularios)
  db/schema.ts                # esquema Drizzle (fuente de las migraciones en drizzle/)
  db/queries.ts               # lecturas públicas cacheadas
  db/admin-queries.ts         # lecturas del panel
  lib/auth/                   # sesión, permisos, cookies firmadas
scripts/                      # seed y creación del primer Superadmin
```

## Reparaciones (Fase 3)

- `/tecnologia/agendar` guarda la solicitud en `repair_orders`, con su primer evento en `order_events`, y le muestra al cliente su código (`TF-0001`…).
- `/tecnologia/seguimiento` y `/tecnologia/seguimiento/[codigo]`: el cliente ve el estado y el historial. Los códigos son consecutivos, así que esa página no muestra nombre, teléfono ni la falla, y no se indexa.
- `/admin/ordenes` (área *Servicios*): lista por estado, avance con un clic, WhatsApp del cliente, notas internas e historial. Cada cambio queda en `order_events` y en `audit_log`.

Cambiar el esquema: edita `src/db/schema.ts`, corre `npm run db:generate` y luego `npm run db:migrate`.

## Pendiente

- **Datos del negocio** en `src/lib/site.ts` (ciudad, dirección, horario, teléfono, días de garantía y cambios). Mientras estén entre corchetes no se publican en el JSON-LD.
- **Logo** en SVG/PNG transparente, favicon e imagen Open Graph.
- **Avisos de órdenes nuevas**: hoy el equipo las ve en *Órdenes* (con contador en el menú); falta avisar por correo o WhatsApp al llegar una.
- **Fase 4**: detalle de producto, carrito y checkout.
- *Importar CSV* del diseño de Inventario: no incluido todavía.

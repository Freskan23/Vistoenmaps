# Destacados de pago

Contratación online de una ficha destacada. La cobra PANOJITO LLC (EIN 98-1827093, 1001 S Main St Ste 600, Kalispell, MT 59901, USA) con Stripe Checkout, en euros, con tarjeta y Bizum. Hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) siguen vigentes la Tarifa Fundador (50 €/año por 1 ficha destacada regional, mediante enlace de pago de Stripe desde /oferta-fundador) y el Pack Agencias (199 €/año por 5 fichas). Desde el 1 de enero de 2027 los Destacados se cobran por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España; el checkout anual de /api/destacados/checkout queda cerrado. Desde esa fecha, /oferta-fundador y /destacados enlazan a un enlace de pago de Stripe por cada ámbito, con suscripción semanal recurrente (cuenta PANOJITO LLC); /contacto queda como opción secundaria para solicitarlo. No se activa Stripe Tax y no se añade IVA: PANOJITO LLC es una entidad estadounidense no establecida en la UE y no repercute el IVA español. El cliente empresario cumple sus propias obligaciones, incluida la inversión del sujeto pasivo si le aplica.

La Tarifa Fundador y el Pack Agencias son pagos únicos, duran un año y no se renuevan solos. Los Destacados semanales se renuevan automáticamente cada semana mediante Stripe. Una vez activado, el destacado no tiene devolución.

## Exclusividad

Desde el 1 de enero de 2027: Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España. La Tarifa Fundador y el Pack Agencias terminan el 31 de diciembre de 2026 a las 23:59 (hora de Madrid); desde el 1 de enero de 2027 ya no se ofrecen.

Para los planes anteriores, la base de datos impide dos contrataciones vivas (reservada, pagada o activa) en el mismo hueco:

- Un regional es único por categoría y comunidad.
- Un nacional es único por categoría.
- Si hay un nacional vigente en una categoría, no se vende ningún regional de esa categoría.
- Si hay un regional vigente, no se vende el nacional de esa categoría.

Los destacados escritos a mano en el JSON siguen igual. Uno pagado se pinta en el navegador al leer `/api/destacados/activos`, sin un despliegue manual. El HTML estático lo recoge en el siguiente build.

## Webhook

Registrar en Stripe el endpoint `https://vistoenmaps.com/api/destacados/webhook` (entra en la función única `/api/destacado`) con estos eventos:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded` (Bizum puede confirmarse unos minutos después)
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

## Variables

Si faltan `STRIPE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY`, la página dice «Próximamente» y no cobra. Si falta `STRIPE_WEBHOOK_SECRET`, el webhook responde 503.

| Variable | Uso |
| --- | --- |
| `STRIPE_SECRET_KEY` | Crear el Checkout. Aún no está en Vercel. |
| `STRIPE_WEBHOOK_SECRET` | Verificar la firma. Aún no está en Vercel. |
| `SUPABASE_SERVICE_ROLE_KEY` | Leer y escribir las tablas, que no tienen acceso anónimo. Aún no está en Vercel. |
| `DESTACADOS_EMAIL_ACTIVO` | Solo si vale `true` se escriben correos al cliente y al admin. Apagado por defecto. |
| `CRON_SECRET` | El cron diario (`/api/destacados/cron`, 07:00 UTC) lo exige. Caduca reservas y, si el correo está activo, avisa 30 y 7 días antes. |
| `RESEND_API_KEY` | Envío, ya presente. Remitente `Visto en Maps <hola@vistoenmaps.com>`. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Comprobar la sesión del admin y del dueño. Ya presentes. |

No pongas estas claves en el repositorio.

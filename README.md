# Tienda de Productos Digitales — Guía de Configuración

Esta guía te lleva desde cero hasta una tienda funcional desplegada en Vercel con pagos reales a través de Stripe y entrega del producto por email.

---

## Prerrequisitos

Antes de empezar, crea una cuenta en cada uno de estos servicios:

- **Stripe** — [stripe.com](https://stripe.com) — para procesar pagos (tarjeta de crédito/débito)
- **Resend** — [resend.com](https://resend.com) — para enviar emails transaccionales al comprador
- **Vercel** — [vercel.com](https://vercel.com) — para desplegar la aplicación
- **GitHub** — para conectar el repositorio a Vercel (opcional pero recomendado)
- **Node.js 18+** instalado en tu máquina local
- **Vercel CLI** instalado: `npm i -g vercel`

---

## Paso 1: Configurar Stripe

### 1.1 Crear el producto y precio

1. Entra a [dashboard.stripe.com](https://dashboard.stripe.com) y asegúrate de estar en **modo test** (interruptor arriba a la derecha).
2. Ve a **Catálogo de productos** → **Añadir producto**.
3. Rellena los campos:
   - Nombre: `Pack de 50 Prompts de IA para Productividad`
   - Descripción: breve descripción del producto
   - Imagen: sube una imagen de portada del producto
4. En la sección de precios, crea un precio:
   - Tipo: **One time** (pago único)
   - Importe: el precio que quieras cobrar (ej. 9,99 €)
   - Moneda: EUR (o la que uses)
5. Haz clic en **Guardar producto**.
6. Copia el **Price ID** (formato `price_...`) — lo necesitarás más adelante.

### 1.2 Obtener las claves de API

1. Ve a **Developers** → **API Keys**.
2. Copia la **Secret key** (empieza por `sk_test_...` en modo test).

### 1.3 Crear el webhook

1. Ve a **Developers** → **Webhooks** → **Add endpoint**.
2. URL del endpoint: `https://TU-DOMINIO.vercel.app/api/webhook`
   - Si aún no tienes el dominio, crea el webhook después del deploy y actualiza la URL.
3. En **Select events**, elige:
   - `checkout.session.completed`
4. Haz clic en **Add endpoint**.
5. Copia el **Signing secret** del webhook (formato `whsec_...`).

---

## Paso 2: Configurar Resend

### 2.1 Crear la cuenta y obtener la API Key

1. Regístrate en [resend.com](https://resend.com).
2. Ve a **API Keys** → **Create API Key**.
3. Dale un nombre descriptivo (ej. `ingresos-pasivos-prod`) y copia la clave (formato `re_...`).

### 2.2 Verificar el dominio de envío (producción)

Para enviar emails desde tu propio dominio (ej. `hola@tu-dominio.com`):

1. Ve a **Domains** → **Add Domain**.
2. Ingresa tu dominio y sigue las instrucciones para añadir los registros DNS en tu proveedor.
3. Espera la verificación (suele tardar unos minutos).

**Modo sandbox (para pruebas):** Sin verificar dominio, Resend solo permite enviar a tu propio email registrado. Perfecto para probar el flujo completo antes de ir a producción.

---

## Paso 3: Subir el producto a Google Drive

1. Exporta el pack de prompts como **PDF** (desde Notion, Word, Google Docs, o cualquier editor).
2. Sube el PDF a Google Drive.
3. Haz clic derecho sobre el archivo → **Compartir** → **Cualquier persona con el enlace puede ver**.
4. Copia el enlace. Tendrá el formato:
   ```
   https://drive.google.com/file/d/FILE_ID/view?usp=sharing
   ```
5. Convierte el enlace a URL de descarga directa:
   ```
   https://drive.google.com/uc?export=download&id=FILE_ID
   ```
   Reemplaza `FILE_ID` con el ID que aparece en tu enlace original.
6. Guarda esta URL — la necesitarás como `PRODUCT_DOWNLOAD_URL`.

**Alternativas:** Dropbox (activa el enlace directo cambiando `?dl=0` por `?dl=1`), AWS S3 con objeto público, o cualquier CDN.

---

## Paso 4: Configurar las variables de entorno

1. Copia el archivo de ejemplo:
   ```bash
   cp .env.example .env
   ```
2. Abre `.env` y rellena cada variable con los valores reales que obtuviste en los pasos anteriores:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   PRICE_ID=price_...
   YOUR_DOMAIN=http://localhost:3000
   RESEND_API_KEY=re_...
   PRODUCT_DOWNLOAD_URL=https://drive.google.com/uc?export=download&id=...
   ```

---

## Paso 5: Deploy en Vercel

### 5.1 Instalar dependencias y desplegar

```bash
# Instalar dependencias
npm install

# Login en Vercel (si no lo has hecho antes)
vercel login

# Deploy (primera vez — te hará preguntas de configuración)
vercel
```

Vercel te asignará un dominio como `ingresos-pasivos-store.vercel.app`.

### 5.2 Añadir las variables de entorno en Vercel

**Opción A — Desde la CLI:**
```bash
vercel env add STRIPE_SECRET_KEY
vercel env add STRIPE_WEBHOOK_SECRET
vercel env add PRICE_ID
vercel env add YOUR_DOMAIN
vercel env add RESEND_API_KEY
vercel env add PRODUCT_DOWNLOAD_URL
```

**Opción B — Desde el dashboard de Vercel:**
1. Ve a tu proyecto en [vercel.com/dashboard](https://vercel.com/dashboard).
2. **Settings** → **Environment Variables**.
3. Añade cada variable con su valor. Marca los entornos: **Production**, **Preview**, **Development** según corresponda.

### 5.3 Deploy a producción

```bash
vercel --prod
```

Una vez completado, actualiza `YOUR_DOMAIN` con la URL real de producción y vuelve a hacer deploy.

### 5.4 Actualizar la URL del webhook en Stripe

1. Vuelve a **Stripe** → **Developers** → **Webhooks**.
2. Edita el webhook que creaste y actualiza la URL con tu dominio de Vercel:
   ```
   https://TU-PROYECTO.vercel.app/api/webhook
   ```

---

## Paso 6: Probar el flujo completo

Stripe proporciona tarjetas de test para simular pagos sin dinero real.

### Tarjetas de prueba

| Escenario | Número de tarjeta | Fecha | CVV |
|-----------|-------------------|-------|-----|
| Pago exitoso | `4242 4242 4242 4242` | cualquiera futura | cualquiera |
| Pago rechazado | `4000 0000 0000 0002` | cualquiera futura | cualquiera |
| Requiere autenticación 3DS | `4000 0025 0000 3155` | cualquiera futura | cualquiera |

### Pasos para probar

1. Abre tu tienda en el navegador.
2. Haz clic en el botón de compra.
3. Completa el checkout con la tarjeta de test.
4. Verifica que:
   - [ ] Stripe registra el pago en el Dashboard (modo test)
   - [ ] Recibes el email con el enlace de descarga
   - [ ] El enlace de descarga funciona y descarga el PDF
   - [ ] En Stripe → Developers → Webhooks puedes ver el evento `checkout.session.completed` como exitoso

### Depurar webhooks localmente

Para probar webhooks sin deploy, usa el CLI de Stripe:
```bash
# Instalar Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Redirigir eventos al servidor local
stripe listen --forward-to localhost:3000/api/webhook
```

---

## Paso 7: Activar el modo live (producción real)

Cuando hayas verificado que todo funciona en modo test:

1. **En Stripe:**
   - Ve al Dashboard y activa el **modo live** (interruptor arriba a la derecha).
   - Copia las claves de **live** (`sk_live_...`) — son diferentes a las de test.
   - Crea un nuevo webhook en modo live con la misma URL de producción.
   - Copia el nuevo signing secret del webhook de live.

2. **Actualiza las variables en Vercel** con los valores de producción:
   - `STRIPE_SECRET_KEY` → tu clave live (`sk_live_...`)
   - `STRIPE_WEBHOOK_SECRET` → el signing secret del webhook de live

3. **Redeploy a producción:**
   ```bash
   vercel --prod
   ```

4. **Haz una compra real de prueba** con tu propia tarjeta por el importe más pequeño posible para confirmar el flujo end-to-end.

---

## Estructura del proyecto

```
/
├── api/                    # Serverless functions de Vercel
│   ├── checkout.js         # Crea sesión de Stripe Checkout
│   └── webhook.js          # Recibe eventos de Stripe y envía el email
├── public/                 # Archivos estáticos
│   └── index.html          # Landing page de la tienda
├── private/                # Archivos no accesibles desde la web
│   └── prompts-pack.md     # Contenido del producto
├── .env.example            # Variables de entorno requeridas
├── .env                    # Variables de entorno locales (NO subir a git)
├── package.json            # Dependencias del proyecto
├── vercel.json             # Configuración de rutas de Vercel
└── README.md               # Esta guía
```

---

## Problemas comunes

**El webhook devuelve error 400:**
Verifica que `STRIPE_WEBHOOK_SECRET` sea el signing secret del webhook correcto (test o live según el entorno). No confundas la secret key de API con el webhook secret.

**El email no llega:**
Revisa en el dashboard de Resend que el evento aparece como entregado. En modo sandbox, Resend solo envía al email de tu cuenta. Verifica que `RESEND_API_KEY` sea correcta.

**El enlace de descarga no funciona:**
Confirma que el archivo en Google Drive esté compartido como "Cualquier persona con el enlace" y que la URL use el formato de descarga directa (`uc?export=download&id=...`).

**El checkout no se abre:**
Verifica que `PRICE_ID` corresponda a un precio activo en Stripe y que coincida el entorno (test/live).

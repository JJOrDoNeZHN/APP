# Mis hábitos – proyecto iOS (Capacitor)

## Opción A: sin Mac (GitHub Actions) → IPA sin firmar
1. Crea un repositorio en GitHub y sube TODO el contenido de esta carpeta (incluida `.github`).
2. En GitHub: pestaña Actions → "Construir IPA" → Run workflow.
3. Al terminar (unos 10 min), descarga `MisHabitos-ipa` desde "Artifacts" (viene en un zip con `MisHabitos.ipa`).
4. Instálalo en el iPhone con Sideloadly o AltStore usando tu Apple ID
   (cuenta gratuita: la app caduca a los 7 días y hay que reinstalarla; cuenta de desarrollador de pago: 1 año).

## Opción B: con Mac
    npm install
    npx cap add ios
    npx capacitor-assets generate --ios
    npx cap sync ios
    npx cap open ios      # Xcode: elige tu equipo en Signing & Capabilities y pulsa Run

## Cambiar la app
Edita `www/index.html`, vuelve a subir y ejecuta el workflow (o `npx cap sync ios`).
Para otro icono, reemplaza los PNG de `assets/` (1024×1024).

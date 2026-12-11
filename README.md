# Quarande

Aplicacion Expo que muestra `https://quarande.es` mediante una WebView nativa.

## Requisitos

- Node.js 24 o una version LTS compatible con Expo SDK 58.
- Una cuenta de Expo para compilaciones con EAS.

## Instalacion

```bash
npm install
npm run doctor
npm run typecheck
npm run lint
```

## Desarrollo

```bash
npm start
```

Para abrir la aplicacion con Expo Go:

```bash
npm run android
npm run ios
```

## Compilaciones EAS

Inicia sesion y crea la compilacion en los servidores de Expo:

```bash
npx eas-cli login
npx eas-cli build --profile development --platform android
npx eas-cli build --profile preview --platform android
npx eas-cli build --profile production --platform android
```

Para iPhone, simulador y App Store:

```bash
npx eas-cli build --profile development --platform ios
npx eas-cli build --profile simulator --platform ios
npx eas-cli build --profile production --platform ios
npx eas-cli submit --platform ios --profile production
```

Las compilaciones iOS se ejecutan en los servidores macOS de EAS. Para probar
una build interna en un iPhone fisico, el dispositivo debe estar registrado en
el perfil de aprovisionamiento de Apple.

El perfil `apk` de `eas.json` permite generar un APK instalable directamente:

```bash
npx eas-cli build --profile apk --platform android
```

La configuracion de la aplicacion vive en `app.json`. Este proyecto usa el
flujo administrado de Expo: no se guardan carpetas `android/` o `ios/` y EAS
genera el proyecto nativo durante cada compilacion.

## Enlaces verificados

La app acepta enlaces como `https://quarande.es/despido-improcedente/` y abre
esa misma ruta dentro de la WebView. Para que Android e iOS confien en el
dominio, hay que publicar los archivos de `web-association/.well-known/` en:

```text
https://quarande.es/.well-known/apple-app-site-association
https://quarande.es/.well-known/assetlinks.json
```

El archivo de Apple ya contiene el App ID
`V9QQ9P48RM.es.quarande.app`. Debe servirse sin extension, sin redireccion y
con `Content-Type: application/json`.

Para Android, copia `assetlinks.json.example` como `assetlinks.json` y cambia
los marcadores por las huellas SHA-256 reales:

- Google Play Console > Configuracion > Integridad de la aplicacion > Firma de
  aplicaciones: certificado usado por instalaciones desde Play Store.
- Credenciales EAS del keystore Android: certificado usado por APK internos
  firmados directamente por EAS.

Se pueden conservar ambas huellas en el array. No publiques el archivo de
ejemplo con los marcadores sin reemplazar.

Despues de publicar y desplegar una nueva build EAS, verifica Android con:

```text
https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://quarande.es&relation=delegate_permission/common.handle_all_urls
```

Apple y Android solo activan estos enlaces en una build nativa instalada; no
se pueden verificar completamente desde Expo Go.

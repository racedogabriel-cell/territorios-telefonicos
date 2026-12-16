# Territorios telefónicos

PWA para gestionar bloques de 10 números telefónicos.

## Etapa 3 — Aplicación conectada

La interfaz usa los números reales de la hoja. El acceso pide un PIN que se configura en Google Sheets, no en el código. El teléfono guarda un token de autorización, no el PIN ni los teléfonos.

Para activarlo hay que volver a ejecutar `inicializarSistema`, escribir `PINAcceso` y **publicar una implementación nueva** de la Web App. El detalle está en [apps-script/README.md](apps-script/README.md).

## Tecnologías

- React + Vite + TypeScript
- CSS propio (mobile-first)
- PWA instalable (`vite-plugin-pwa`)

## Publicación

La aplicación pública está en:

https://racedogabriel-cell.github.io/territorios-telefonicos/

Un push a `main` ejecuta las pruebas, compila y publica `dist` con GitHub Actions. La base de Vite es `/territorios-telefonicos/`.

## Cómo ejecutar

```bash
npm install
npm run dev
```

En local queda en `http://localhost:5173/territorios-telefonicos/`.

Build de producción:

```bash
npm run build
npm run preview
```

## Estructura

```
src/
  components/
  pages/
  services/
  hooks/
  types/
  styles/
  utils/
```

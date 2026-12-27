# Cloudflare Workers para desarrolladores web

Plataforma de formación técnica desarrollada y publicada por **[WebGae](https://webgae.com/)** sobre **Astro** y **Starlight**, configurada en modo estático (**SSG**) para desplegarse directamente en **GitHub Pages** sin necesidad de backend, base de datos ni servidor propio.

> Este curso de Cloudflare Workers ha sido desarrollado por [WebGae](https://webgae.com/), un proyecto dedicado al desarrollo web moderno, las nuevas tecnologías y la creación de soluciones digitales profesionales.

Contiene **11 módulos progresivos**, **112 lecciones técnicas** y **7 proyectos completos** en español sobre Cloudflare Workers, Wrangler (`wrangler.jsonc`), TypeScript, APIs REST, KV, D1, Durable Objects, R2, seguridad, gestión profesional de cuentas de clientes, integración con Astro y despliegue en producción.

> **Nota sobre los ejemplos de Cloudflare Workers:** la plataforma educativa se sirve como sitio 100 % estático desde GitHub Pages. Los ejemplos y proyectos prácticos de Workers se desarrollan en local con Wrangler (`npx wrangler dev`) y se despliegan en Cloudflare (`npx wrangler deploy`), de forma independiente al alojamiento del curso.

## Arquitectura del proyecto

```text
.
├── .github/workflows/deploy.yml  # Workflow de GitHub Actions para GitHub Pages
├── astro.config.mjs              # Astro SSG (output: 'static'), site, base y Starlight
├── public/
│   ├── .nojekyll                 # Evita el procesado Jekyll en GitHub Pages
│   └── favicon.svg               # Icono del curso
├── src/
│   ├── components/
│   │   ├── ArchitectureDiagram.astro   # Diagramas SVG reutilizables
│   │   ├── CourseIndex.astro           # Índice dinámico de módulos y lecciones
│   │   └── starlight/
│   │       ├── Head.astro              # Fuentes, canonical, Open Graph y JSON-LD (WebGae)
│   │       ├── PageTitle.astro         # Breadcrumbs y metadatos de lección
│   │       ├── Search.astro            # Buscador estático (Ctrl K) vía search-index.json
│   │       └── Footer.astro            # Paginación, enlaces y atribución a WebGae
│   ├── content/
│   │   └── docs/
│   │       ├── index.mdx               # Portada del curso
│   │       ├── temario.mdx             # Temario completo autogenerado
│   │       ├── sobre-el-curso.md       # Página de información y autoría (WebGae)
│   │       └── modulos/                # 10 carpetas (01-introduccion ... 10-despliegue-produccion)
│   ├── content.config.ts         # Esquema Zod extendido para metadatos del curso
│   ├── lib/
│   │   └── url.ts                # Utilidades para prefijar rutas con `base` (/curso-Cloudflare)
│   ├── pages/
│   │   ├── search-index.json.ts  # Índice JSON estático para el buscador
│   │   ├── sitemap.xml.ts        # Sitemap XML estático con `site` + `base`
│   │   └── robots.txt.ts         # robots.txt estático con la ruta al sitemap
│   └── styles/
│       └── custom.css            # Sistema visual claro/oscuro para documentación técnica
└── tsconfig.json
```

## Desarrollo y compilación local

```bash
# Instalar dependencias
npm install

# Desarrollo local en http://localhost:3000/curso-Cloudflare/
npm run dev

# Generar el sitio estático en ./dist
npm run build

# Previsualizar el build estático generado
npm run preview
```

## Publicación en GitHub Pages mediante GitHub Actions

El proyecto está configurado para publicarse en `https://ximosa.github.io/curso-Cloudflare/` mediante el workflow `.github/workflows/deploy.yml`.

### Configuración en `astro.config.mjs`

```js
export default defineConfig({
	site: process.env.SITE_URL || 'https://ximosa.github.io',
	base: '/curso-Cloudflare',
	output: 'static',
});
```

Si haces un fork o cambias el nombre del repositorio, actualiza `site` y `base` con tu usuario y repositorio (y ajusta también las rutas fijas de `src/content/docs/index.mdx` y `src/content/docs/sobre-el-curso.md`). Si usas un dominio propio en la raíz, configura `site: 'https://tu-dominio.com'` y elimina `base` (o déjalo en `'/'`).

### Pasos para desplegar en GitHub Pages

1. Sube los cambios a la rama `main` de tu repositorio en GitHub:

```bash
git add .
git commit -m "Configurar despliegue estático en GitHub Pages y marca WebGae"
git push origin main
```

2. En GitHub, abre tu repositorio y ve a **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Ve a la pestaña **Actions** y verifica que el workflow **Deploy to GitHub Pages** se ejecuta correctamente:
   - Instala las dependencias con `npm ci` (si existe `package-lock.json`) o `npm install` (Node.js 24).
   - Ejecuta `actions/configure-pages@v6` y `npm run build`.
   - Sube la carpeta `./dist` como artefacto y la publica con `actions/deploy-pages@v5`.
5. Al finalizar, el curso estará disponible en:
   `https://ximosa.github.io/curso-Cloudflare/`

También puedes lanzar el despliegue manualmente desde **Actions → Deploy to GitHub Pages → Run workflow** (`workflow_dispatch`).

### Variable de entorno opcional

- `SITE_URL`: permite sobrescribir el origen canónico en tiempo de compilación para `<link rel="canonical">`, Open Graph, `sitemap.xml` y `robots.txt` (por defecto `https://ximosa.github.io`).

## Cómo añadir nuevos módulos y lecciones

1. **Crear el archivo Markdown o MDX** dentro de `src/content/docs/modulos/<nn-modulo>/<slug>.md` (o `.mdx` si necesitas importar componentes como `ArchitectureDiagram`).
2. **Definir el frontmatter** siguiendo el esquema de `src/content.config.ts` (pon entre comillas los valores que contengan `: `):

```yaml
---
title: Título descriptivo de la lección
description: "Resumen SEO único de 120–160 caracteres."
module: Nombre del módulo
moduleNumber: 11
moduleSlug: 11-nuevo-modulo
order: 1
level: Intermedio # Inicial | Intermedio | Avanzado
duration: 12 min
kind: leccion # leccion | proyecto | indice
---
```

3. **Registrar la ruta en `astro.config.mjs`** dentro de `integrations[0] -> starlight({ sidebar: [...] })` para que aparezca en el menú lateral y en la paginación anterior/siguiente.
4. El **temario completo** (`/curso-Cloudflare/temario/`), el **buscador** (`/curso-Cloudflare/search-index.json`), los **breadcrumbs**, el **JSON-LD** y el **sitemap** (`/curso-Cloudflare/sitemap.xml`) se regeneran automáticamente en cada compilación estática.

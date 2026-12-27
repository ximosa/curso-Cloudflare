// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: process.env.SITE_URL || 'https://ximosa.github.io',
	base: '/curso-Cloudflare',
	output: 'static',
	server: {
		host: '0.0.0.0',
		port: 3000,
	},
	vite: {
		server: {
			allowedHosts: true,
		},
		plugins: [
			{
				name: 'dev-base-redirect',
				enforce: 'post',
				configureServer(server) {
					return () => {
						server.middlewares.stack.unshift({
							route: '',
							handle: (req, res, next) => {
								const rawUrl = req.url || '/';
								const pathname = rawUrl.split('?')[0];
								const isInternalOrBase =
									pathname.startsWith('/@') ||
									pathname.startsWith('/__') ||
									pathname.startsWith('/node_modules/') ||
									pathname.startsWith('/src/') ||
									pathname.startsWith('/curso-Cloudflare');

								if (isInternalOrBase || req.method !== 'GET') {
									return next();
								}

								if (pathname === '/') {
									res.statusCode = 302;
									res.setHeader('Location', '/curso-Cloudflare/');
									res.end();
									return;
								}

								const accept = req.headers.accept || '';
								if (accept.includes('text/html') && !pathname.includes('.')) {
									res.statusCode = 302;
									res.setHeader('Location', '/curso-Cloudflare/404/');
									res.end();
									return;
								}

								next();
							},
						});
					};
				},
			},
		],
	},
	integrations: [
		starlight({
			title: 'Cloudflare Workers',
			description:
				'Curso técnico en español desarrollado por WebGae para aprender a crear APIs, backends, aplicaciones web con Astro y servicios serverless con Cloudflare Workers.',
			favicon: '/favicon.svg',
			defaultLocale: 'root',
			locales: {
				root: {
					label: 'Español',
					lang: 'es',
				},
			},
			pagefind: false,
			credits: false,
			customCss: ['./src/styles/custom.css'],
			expressiveCode: {
				themes: ['github-dark-default', 'github-light-default'],
				styleOverrides: {
					borderRadius: '0.5rem',
					codeFontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
					codeFontSize: '0.845rem',
				},
			},
			components: {
				Head: './src/components/starlight/Head.astro',
				PageTitle: './src/components/starlight/PageTitle.astro',
				Search: './src/components/starlight/Search.astro',
				Footer: './src/components/starlight/Footer.astro',
			},
			social: [
				{
					icon: 'external',
					label: 'WebGae',
					href: 'https://webgae.com/',
				},
				{
					icon: 'github',
					label: 'Repositorio en GitHub',
					href: 'https://github.com/ximosa/curso-Cloudflare',
				},
			],
			sidebar: [
				{
					label: 'Inicio del curso',
					items: [
						{ label: 'Portada', slug: 'index' },
						{ label: 'Temario completo', slug: 'temario' },
						{ label: 'Sobre el curso y WebGae', slug: 'sobre-el-curso' },
					],
				},
				{
					label: '01. Introducción a Workers',
					collapsed: false,
					items: [
						{ label: 'Qué es Cloudflare Workers', slug: 'modulos/01-introduccion/que-es-cloudflare-workers' },
						{ label: 'Serverless y edge computing', slug: 'modulos/01-introduccion/serverless-y-edge-computing' },
						{ label: 'Servidor, función y Worker', slug: 'modulos/01-introduccion/servidor-funcion-y-worker' },
						{ label: 'Casos de uso reales', slug: 'modulos/01-introduccion/casos-de-uso-reales' },
						{ label: 'Aplicaciones sin servidor', slug: 'modulos/01-introduccion/aplicaciones-sin-servidor' },
						{ label: 'Ventajas, límites y costes', slug: 'modulos/01-introduccion/ventajas-limites-y-costes' },
						{ label: 'Arquitectura general', slug: 'modulos/01-introduccion/arquitectura-general' },
					],
				},
				{
					label: '02. Configuración del entorno',
					collapsed: true,
					items: [
						{ label: 'Cuenta y preparación', slug: 'modulos/02-configuracion-entorno/crear-cuenta-cloudflare' },
						{ label: 'Node.js y proyecto', slug: 'modulos/02-configuracion-entorno/instalar-nodejs-proyecto' },
						{ label: 'Instalar Wrangler', slug: 'modulos/02-configuracion-entorno/instalar-wrangler' },
						{ label: 'Qué es Wrangler', slug: 'modulos/02-configuracion-entorno/que-es-wrangler' },
						{ label: 'Primer Worker', slug: 'modulos/02-configuracion-entorno/crear-primer-worker' },
						{ label: 'Configurar wrangler.jsonc', slug: 'modulos/02-configuracion-entorno/configuracion-wrangler-jsonc' },
						{ label: 'Desarrollo local', slug: 'modulos/02-configuracion-entorno/desarrollo-local-wrangler' },
						{ label: 'Probar y depurar', slug: 'modulos/02-configuracion-entorno/ejecutar-probar-depurar' },
						{ label: 'Desplegar el Worker', slug: 'modulos/02-configuracion-entorno/desplegar-primer-worker' },
						{ label: 'Logs y errores', slug: 'modulos/02-configuracion-entorno/consultar-logs-y-errores' },
					],
				},
				{
					label: '03. JavaScript y TypeScript',
					collapsed: true,
					items: [
						{ label: 'Entorno de ejecución', slug: 'modulos/03-javascript-typescript/entorno-de-ejecucion' },
						{ label: 'Diferencias con Node.js', slug: 'modulos/03-javascript-typescript/diferencias-con-nodejs' },
						{ label: 'APIs compatibles y límites', slug: 'modulos/03-javascript-typescript/apis-compatibles-y-limites' },
						{ label: 'Fetch API y HTTP', slug: 'modulos/03-javascript-typescript/fetch-api-y-http' },
						{ label: 'Request y Response', slug: 'modulos/03-javascript-typescript/request-y-response' },
						{ label: 'Headers y códigos HTTP', slug: 'modulos/03-javascript-typescript/headers-y-codigos-estado' },
						{ label: 'Variables y configuración', slug: 'modulos/03-javascript-typescript/variables-entorno-configuracion' },
						{ label: 'Gestión de errores', slug: 'modulos/03-javascript-typescript/gestion-de-errores' },
						{ label: 'Programación asíncrona', slug: 'modulos/03-javascript-typescript/programacion-asincrona' },
						{ label: 'Uso de TypeScript', slug: 'modulos/03-javascript-typescript/uso-de-typescript' },
						{ label: 'Código en módulos', slug: 'modulos/03-javascript-typescript/organizacion-en-modulos' },
						{ label: 'Lógica vs endpoints', slug: 'modulos/03-javascript-typescript/separacion-logica-endpoints' },
					],
				},
				{
					label: '04. Creación de APIs REST',
					collapsed: true,
					items: [
						{ label: 'Crear una API desde cero', slug: 'modulos/04-apis-rest/crear-api-desde-cero' },
						{ label: 'Rutas y endpoints', slug: 'modulos/04-apis-rest/definir-rutas-y-endpoints' },
						{ label: 'Métodos HTTP', slug: 'modulos/04-apis-rest/metodos-http-crud' },
						{ label: 'Parámetros de URL', slug: 'modulos/04-apis-rest/parametros-de-url' },
						{ label: 'Query parameters', slug: 'modulos/04-apis-rest/query-parameters' },
						{ label: 'Validación de solicitudes', slug: 'modulos/04-apis-rest/validacion-de-solicitudes' },
						{ label: 'Respuestas JSON', slug: 'modulos/04-apis-rest/respuestas-json' },
						{ label: 'Errores HTTP', slug: 'modulos/04-apis-rest/manejo-errores-http' },
						{ label: 'Middleware', slug: 'modulos/04-apis-rest/middleware' },
						{ label: 'CORS', slug: 'modulos/04-apis-rest/cors' },
						{ label: 'Autenticación por tokens', slug: 'modulos/04-apis-rest/autenticacion-tokens' },
						{ label: 'Versionado de APIs', slug: 'modulos/04-apis-rest/versionado-de-apis' },
						{ label: 'Documentación de endpoints', slug: 'modulos/04-apis-rest/documentacion-endpoints' },
						{ label: 'API completa de recursos', slug: 'modulos/04-apis-rest/api-funcional-recursos' },
					],
				},
				{
					label: '05. Persistencia y bases de datos',
					collapsed: true,
					items: [
						{ label: 'Opciones de almacenamiento', slug: 'modulos/05-persistencia-bases-datos/opciones-almacenamiento' },
						{ label: 'Introducción a KV', slug: 'modulos/05-persistencia-bases-datos/introduccion-workers-kv' },
						{ label: 'Crear y consultar en KV', slug: 'modulos/05-persistencia-bases-datos/crear-consultar-kv' },
						{ label: 'Casos y límites de KV', slug: 'modulos/05-persistencia-bases-datos/casos-y-limites-kv' },
						{ label: 'Introducción a D1', slug: 'modulos/05-persistencia-bases-datos/introduccion-cloudflare-d1' },
						{ label: 'SQL serverless', slug: 'modulos/05-persistencia-bases-datos/bases-datos-sql-serverless' },
						{ label: 'Crear una base D1', slug: 'modulos/05-persistencia-bases-datos/crear-base-datos-d1' },
						{ label: 'Tablas y relaciones', slug: 'modulos/05-persistencia-bases-datos/disenar-tablas-relaciones' },
						{ label: 'Consultas SQL en Workers', slug: 'modulos/05-persistencia-bases-datos/consultas-sql-workers' },
						{ label: 'Operaciones CRUD', slug: 'modulos/05-persistencia-bases-datos/operaciones-crud-d1' },
						{ label: 'Migraciones en D1', slug: 'modulos/05-persistencia-bases-datos/migraciones-bases-datos' },
						{ label: 'Durable Objects', slug: 'modulos/05-persistencia-bases-datos/introduccion-durable-objects' },
						{ label: 'KV vs D1 vs DO', slug: 'modulos/05-persistencia-bases-datos/cuando-usar-kv-d1-do' },
						{ label: 'Buenas prácticas de datos', slug: 'modulos/05-persistencia-bases-datos/gestion-datos-buenas-practicas' },
					],
				},
				{
					label: '06. Almacenamiento con R2',
					collapsed: true,
					items: [
						{ label: 'Qué es Cloudflare R2', slug: 'modulos/06-almacenamiento-r2/que-es-cloudflare-r2' },
						{ label: 'Crear un bucket', slug: 'modulos/06-almacenamiento-r2/crear-un-bucket' },
						{ label: 'Acceso desde Workers', slug: 'modulos/06-almacenamiento-r2/configurar-acceso-workers' },
						{ label: 'Subir archivos', slug: 'modulos/06-almacenamiento-r2/subir-archivos' },
						{ label: 'Descargar archivos', slug: 'modulos/06-almacenamiento-r2/descargar-archivos' },
						{ label: 'Eliminar archivos', slug: 'modulos/06-almacenamiento-r2/eliminar-archivos' },
						{ label: 'Gestionar metadatos', slug: 'modulos/06-almacenamiento-r2/gestionar-metadatos' },
						{ label: 'API de imágenes', slug: 'modulos/06-almacenamiento-r2/api-almacenamiento-imagenes' },
						{ label: 'Validación y seguridad', slug: 'modulos/06-almacenamiento-r2/validacion-archivos-seguridad' },
						{ label: 'Servir contenido desde R2', slug: 'modulos/06-almacenamiento-r2/servir-contenido-r2' },
						{ label: 'Gestor de archivos', slug: 'modulos/06-almacenamiento-r2/sistema-gestion-archivos' },
					],
				},
				{
					label: '07. Seguridad y autenticación',
					collapsed: true,
					items: [
						{ label: 'Seguridad serverless', slug: 'modulos/07-seguridad-autenticacion/seguridad-serverless' },
						{ label: 'Variables y secretos', slug: 'modulos/07-seguridad-autenticacion/variables-y-secretos' },
						{ label: 'Gestión de credenciales', slug: 'modulos/07-seguridad-autenticacion/gestion-segura-credenciales' },
						{ label: 'Autenticación y autorización', slug: 'modulos/07-seguridad-autenticacion/autenticacion-y-autorizacion' },
						{ label: 'Protección de endpoints', slug: 'modulos/07-seguridad-autenticacion/proteccion-de-endpoints' },
						{ label: 'Validación de datos', slug: 'modulos/07-seguridad-autenticacion/validacion-de-datos' },
						{ label: 'Solicitudes maliciosas', slug: 'modulos/07-seguridad-autenticacion/proteccion-solicitudes-maliciosas' },
						{ label: 'Rate limiting', slug: 'modulos/07-seguridad-autenticacion/rate-limiting' },
						{ label: 'CORS seguro', slug: 'modulos/07-seguridad-autenticacion/gestion-de-cors' },
						{ label: 'Control de acceso', slug: 'modulos/07-seguridad-autenticacion/control-de-acceso' },
						{ label: 'Seguridad de bases de datos', slug: 'modulos/07-seguridad-autenticacion/seguridad-bases-datos' },
						{ label: 'Checklist de producción', slug: 'modulos/07-seguridad-autenticacion/buenas-practicas-produccion' },
					],
				},
				{
					label: '07B. Gestión de cuentas y permisos',
					collapsed: true,
					items: [
						{ label: 'Gestión profesional de cuentas', slug: 'modulos/gestion-cuentas-clientes/introduccion-gestion-profesional-cuentas' },
						{ label: 'Cuenta y dominio del cliente', slug: 'modulos/gestion-cuentas-clientes/creacion-configuracion-cuenta-cliente' },
						{ label: 'Invitar desarrollador o agencia', slug: 'modulos/gestion-cuentas-clientes/invitar-desarrollador-o-agencia' },
						{ label: 'Sistema de roles y permisos', slug: 'modulos/gestion-cuentas-clientes/sistema-roles-y-permisos' },
						{ label: 'Acceso individual a Workers', slug: 'modulos/gestion-cuentas-clientes/acceso-individual-workers' },
						{ label: 'Gestión de varios clientes', slug: 'modulos/gestion-cuentas-clientes/gestion-varios-clientes' },
						{ label: 'Seguridad y buenas prácticas', slug: 'modulos/gestion-cuentas-clientes/seguridad-buenas-practicas-cuentas' },
						{ label: 'Retirada del acceso profesional', slug: 'modulos/gestion-cuentas-clientes/retirada-acceso-profesional' },
						{ label: 'Proyecto final: agencia y cliente', slug: 'modulos/gestion-cuentas-clientes/proyecto-final-agencia-cliente' },
					],
				},
				{
					label: '08. Integración con Astro',
					collapsed: true,
					items: [
						{ label: 'Arquitectura Astro + Workers', slug: 'modulos/08-integracion-astro/arquitectura-astro-workers' },
						{ label: 'Estático vs dinámico', slug: 'modulos/08-integracion-astro/frontend-estatico-vs-dinamico' },
						{ label: 'Worker como backend', slug: 'modulos/08-integracion-astro/worker-backend-astro' },
						{ label: 'Consumir APIs desde Astro', slug: 'modulos/08-integracion-astro/consumir-apis-astro' },
						{ label: 'Formularios con Workers', slug: 'modulos/08-integracion-astro/formularios-conectados-workers' },
						{ label: 'Datos dinámicos', slug: 'modulos/08-integracion-astro/gestion-datos-dinamicos' },
						{ label: 'Autenticación en Astro', slug: 'modulos/08-integracion-astro/autenticacion-en-astro' },
						{ label: 'Astro con D1', slug: 'modulos/08-integracion-astro/aplicacion-astro-d1' },
						{ label: 'Astro con R2', slug: 'modulos/08-integracion-astro/aplicacion-astro-r2' },
						{ label: 'Desplegar frontend y backend', slug: 'modulos/08-integracion-astro/desplegar-frontend-backend' },
						{ label: 'Dominios y rutas', slug: 'modulos/08-integracion-astro/configuracion-dominios-rutas' },
						{ label: 'Caché y optimización', slug: 'modulos/08-integracion-astro/cache-y-optimizacion' },
					],
				},
				{
					label: '09. Aplicaciones reales',
					collapsed: true,
					items: [
						{ label: 'Proyecto 1: API REST completa', slug: 'modulos/09-aplicaciones-reales/proyecto-1-api-rest' },
						{ label: 'Proyecto 2: Contacto con D1', slug: 'modulos/09-aplicaciones-reales/proyecto-2-formulario-d1' },
						{ label: 'Proyecto 3: Imágenes con R2', slug: 'modulos/09-aplicaciones-reales/proyecto-3-imagenes-r2' },
						{ label: 'Proyecto 4: Notas con Astro y D1', slug: 'modulos/09-aplicaciones-reales/proyecto-4-notas-astro-d1' },
						{ label: 'Proyecto 5: Auth y panel privado', slug: 'modulos/09-aplicaciones-reales/proyecto-5-auth-panel-privado' },
						{ label: 'Proyecto 6: Analizador web', slug: 'modulos/09-aplicaciones-reales/proyecto-6-analizador-web' },
					],
				},
				{
					label: '10. Despliegue y producción',
					collapsed: true,
					items: [
						{ label: 'Preparar para producción', slug: 'modulos/10-despliegue-produccion/preparar-para-produccion' },
						{ label: 'Configurar entornos', slug: 'modulos/10-despliegue-produccion/configurar-entornos' },
						{ label: 'Gestionar secretos', slug: 'modulos/10-despliegue-produccion/gestionar-secretos' },
						{ label: 'Dominios personalizados', slug: 'modulos/10-despliegue-produccion/dominios-personalizados' },
						{ label: 'Desplegar aplicaciones', slug: 'modulos/10-despliegue-produccion/desplegar-aplicaciones' },
						{ label: 'GitHub y CI/CD', slug: 'modulos/10-despliegue-produccion/github-y-cicd' },
						{ label: 'Monitorizar errores', slug: 'modulos/10-despliegue-produccion/monitorizar-errores' },
						{ label: 'Consultar logs', slug: 'modulos/10-despliegue-produccion/consultar-logs-produccion' },
						{ label: 'Gestionar versiones', slug: 'modulos/10-despliegue-produccion/gestionar-versiones' },
						{ label: 'Optimizar rendimiento', slug: 'modulos/10-despliegue-produccion/optimizar-rendimiento' },
						{ label: 'Consumo y costes', slug: 'modulos/10-despliegue-produccion/controlar-consumo-costes' },
						{ label: 'Mantenimiento', slug: 'modulos/10-despliegue-produccion/buenas-practicas-mantenimiento' },
					],
				},
			],
		}),
	],
});

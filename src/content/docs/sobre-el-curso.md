---
title: Sobre el curso y WebGae
description: "Información sobre el curso técnico de Cloudflare Workers, su metodología, el alojamiento estático en GitHub Pages y su desarrollo por WebGae."
kind: indice
---

Este curso de Cloudflare Workers ha sido desarrollado por [WebGae](https://webgae.com/), un proyecto dedicado al desarrollo web moderno, las nuevas tecnologías y la creación de soluciones digitales profesionales.

## Propósito y enfoque

La formación **Cloudflare Workers para desarrolladores web** ofrece una ruta progresiva, sobria y práctica en español para construir APIs, backends, aplicaciones web con Astro y servicios serverless sin administrar servidores tradicionales.

El temario se divide en **11 módulos**, **112 lecciones técnicas** y **7 proyectos completos** con código en TypeScript, configuración moderna mediante `wrangler.jsonc`, gestión profesional de cuentas y permisos de clientes, errores frecuentes, buenas prácticas y ejercicios propuestos. Puedes recorrer todas las unidades desde el [temario completo](/curso-Cloudflare/temario/) o utilizar el buscador (`Ctrl K`).

## Arquitectura educativa y ejecución de ejemplos

Esta plataforma educativa se genera de forma **100 % estática (SSG)** con Astro y Starlight y está preparada para publicarse directamente en **GitHub Pages**, sin depender de servidores backend, bases de datos ni funciones serverless para su lectura, navegación o búsqueda.

:::note[Diferencia entre la plataforma del curso y los proyectos Workers]
Aunque la documentación y el índice de búsqueda se alojan como archivos estáticos en GitHub Pages, **los ejemplos y proyectos de Cloudflare Workers mostrados en las lecciones se desarrollan, prueban en local y despliegan en Cloudflare** mediante Wrangler (`npx wrangler dev` y `npx wrangler deploy`). El alojamiento del curso es independiente del entorno donde ejecutarás tus propios Workers.
:::

## Identidad y proyecto WebGae

- **Autoría y publicación**: [WebGae](https://webgae.com/)
- **Enfoque**: desarrollo web moderno, arquitectura técnica, rendimiento, nuevas tecnologías y soluciones digitales profesionales.
- **Acceso al curso**: abierto y gratuito desde la web pública en GitHub Pages.
- **Código fuente**: [repositorio `ximosa/curso-Cloudflare` en GitHub](https://github.com/ximosa/curso-Cloudflare)

## Documentación y referencias oficiales

Para contrastar límites vigentes, parámetros de configuración y novedades del ecosistema, cada lección enlaza a las fuentes oficiales:

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Wrangler CLI y `wrangler.jsonc`](https://developers.cloudflare.com/workers/wrangler/)
- [Cloudflare D1, KV, Durable Objects y R2](https://developers.cloudflare.com/developer-platform/products/)
- [Astro Documentation](https://docs.astro.build/)

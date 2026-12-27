# jdatascreens.jgracia.es

Web de presentación de **JData Screens** y **JData Race**, dos pantallas de carrera para relojes Garmin.
Un reloj en 3D gira con el scroll y enseña cada pantalla, con los datos en movimiento.

Hecha con [Vite](https://vite.dev), [Three.js](https://threejs.org) y TypeScript. Es estática, sin CDN ni rastreadores. Está en español (`/`) y en inglés (`/en/`); nadie va al inglés sin elegirlo.

## Antes de publicar

Todo lo pendiente está en [`web.config.ts`](web.config.ts): los enlaces de Connect IQ Store y el vídeo final.
Mientras un enlace sea `null`, su botón sale desactivado y `npm run build` lo avisa.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm start` | Servidor local |
| `npm run build` | Comprueba los tipos y construye la web en `docs/` |
| `npm run preview` | Enseña la web construida |

`docs/` va en el repositorio: es lo que publica GitHub Pages. No se edita a mano; se cambia el código, se ejecuta `npm run build` y se guarda.

## Carpetas

| Carpeta | Contenido |
| --- | --- |
| `index.html` | Todos los textos, en español |
| `i18n/en.ts` | Los mismos textos en inglés. De aquí sale `/en/`; si falta alguno, `npm run build` se detiene y dice cuál |
| `src/guion.ts` | Dónde está el reloj en cada punto del scroll, el pulso y la luz |
| `src/viva.ts` | Une el scroll, el reloj y los nombres de los datos, y reparte el espacio en cada tamaño de ventana |
| `src/reloj.ts` | El reloj 3D: materiales, luces y fondo |
| `src/pantallas.ts` | Las pantallas, dibujadas en un canvas con las medidas de la app |
| `src/main.ts` | Elige entre la versión 3D y la versión con imágenes |
| `public/` | Lo que se copia tal cual: fuentes, fotos, modelo 3D e iconos |
| `docs/` | La web construida |
| `modelo/` | Scripts de Blender que exportan el reloj y hacen las fotos fijas |
| `pruebas/` | Revisión automática del reparto en muchos tamaños de ventana |

## Accesibilidad

- El texto es HTML real y cada pantalla lleva una descripción para lectores de pantalla.
- El botón 3D cambia entre el reloj en movimiento y las fotos, y recuerda la elección. Con «reducir movimiento» o sin WebGL se empieza con las fotos.

La letra es Saira Extra Condensed, con [licencia OFL](public/fuentes/OFL.txt). Proyecto independiente, sin relación con Garmin.

# jdatascreens.jgracia.es

Web de presentación de **JData Screens**, una app de pantallas de carrera para relojes Garmin con cuatro diseños: Arco, Carrera, Marea y Calles.
Un reloj en 3D gira con el scroll y enseña cada pantalla, con los datos en movimiento.

- ⌚ **App en Garmin:** [JData Screens en Connect IQ Store](https://apps.garmin.com/apps/0a33ac42-b209-4846-89e3-9a645efedaa9) (en revisión: el enlace se abre cuando Garmin la apruebe)
- ▶️ **Vídeo:** [vídeo de presentación](https://youtu.be/yMtDBXO7_Ew)
- 🌐 **Web:** [jdatascreens.jgracia.es](https://jdatascreens.jgracia.es)

Hecha con [Vite](https://vite.dev), [Three.js](https://threejs.org) y TypeScript. Es estática, sin CDN ni rastreadores. Está en español (`/`) y en inglés (`/en/`); nadie va al inglés sin elegirlo.

## Enlace de la tienda y vídeo

Los dos están en [`web.config.ts`](web.config.ts).
Con el enlace en `null`, la página dice «Muy pronto», el botón sale desactivado y `npm run build` lo avisa.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm start` | Servidor local |
| `npm run build` | Comprueba los tipos y construye la web en `docs/`, a la vez. Si algo falla, `docs/` no cambia |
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
| `src/modelo.ts` | Lee el modelo 3D comprimido |
| `src/main.ts` | El arranque: elige entre el 3D y las fotos (`src/fotos.ts`). Va dentro del HTML, igual que los estilos |
| `public/` | Lo que se copia tal cual: fuentes, fotos, modelo 3D e iconos |
| `docs/` | La web construida |
| `modelo/` | Scripts que exportan el reloj, hacen las fotos fijas (AVIF y WebP) y recortan la letra |
| `pruebas/` | Revisión automática del reparto en muchos tamaños de ventana |

## Accesibilidad

- El texto es HTML real y cada pantalla lleva una descripción para lectores de pantalla.
- El botón 3D cambia entre el reloj en movimiento y las fotos, y recuerda la elección. Con «reducir movimiento», sin WebGL o sin tarjeta gráfica se empieza con las fotos.

La letra, JData Condensed, es Saira Extra Condensed recortada a los caracteres del español y el inglés, con [licencia OFL](public/fuentes/OFL.txt). Lleva otro nombre porque la licencia reserva «Saira» para la original. Proyecto independiente, sin relación con Garmin.

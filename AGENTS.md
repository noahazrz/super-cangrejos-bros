# Instrucciones para agentes / modelos

Este proyecto es **Super Cangrejos Bros WEB**.

## Versión (obligatorio)

- Lee siempre `VERSION.md` y `src/version.js` antes de modificar nada.
- Cada cambio debe incrementar la versión y registrar una entrada en `VERSION.md`.
- Comando recomendado después de cada cambio:
  ```bash
  python3 tools/bump_version.py "resumen del cambio"
  ```
- Ese script actualiza `src/version.js`, `VERSION.md`, el meta de versión de `index.html`
  y el cache-busting `?v=X.Y.Z` de `index.html` y de los imports de `src/`.
- La versión visible en el menú principal es `APP_VERSION_LABEL` de `src/version.js`.

## Notas del proyecto

- Es un juego web sin build: se sirve `index.html` + módulos ES de `src/`.
- Los assets viven en `backgrounds/`, `sounds/` y `sprites/`.
- El renderizado es Canvas 2D (`src/renderer2d.js`) y la lógica de lucha está en `src/fighter.js`.
- Los controles táctiles están en `src/touch_controls.js`.
- El teclado en pantalla del personaje YOSERYAGO está en `src/typing_keyboard.js`.
- Los sprites de YOSERYAGO se regeneran con:
  ```bash
  python3 tools/generate_yoseryago_sprites.py
  ```
- El favicon es `icon.svg`; `icon-180.png` es la versión para iOS.

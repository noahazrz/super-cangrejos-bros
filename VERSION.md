# Super Cangrejos Bros WEB — Control de versiones

Versión actual: **0.13.18** — Alpha 0.13.18
Última actualización: 2026-12-12

La fuente de verdad para el código es `src/version.js` (`APP_VERSION`, `APP_VERSION_LABEL`, `APP_BUILD`).
La etiqueta visible en el menú principal usa `APP_VERSION_LABEL`.

## Reglas obligatorias para cualquier modelo/agente

1. **Antes de tocar el proyecto**, lee `VERSION.md` y `src/version.js`.
2. **Todo cambio** (código, arte, sonido, balance, textos…) debe subir `APP_VERSION`.
   - Cambio normal → subir el último número (patch).
   - Funciones nuevas grandes → subir el número del medio (minor).
   - Cambio incompatible / reescritura → subir el primer número (major).
3. **Añade siempre una entrada** al historial de abajo con la fecha y un resumen de lo cambiado.
4. Lo más rápido y seguro es ejecutar:
   ```bash
   python3 tools/bump_version.py "resumen breve del cambio"
   ```
   El script actualiza `src/version.js`, `VERSION.md`, el `<meta name="app-version">` de
   `index.html` y todas las cadenas de cache-busting `?v=X.Y.Z` del proyecto.
5. Si haces el cambio a mano, actualiza también las cadenas `?v=` de `index.html` y de los
   `import` de `src/*.js` para que los navegadores no sirvan código viejo.
6. No borres entradas antiguas del historial.

## Historial

### 0.13.18 — 2026-12-12
- optimización global: limpieza de audio/touch y verificación de sintaxis


### 0.13.17 — 2026-12-11
- DARIA: cooldown de 5 s al lanzar moto, sin lanzar motos en modo moto y atropello (+50%) al chocar en modo moto


### 0.13.16 — 2026-12-11
- Daria: patada lanza moto y ulti en moto 10s; spear de Fraga volumen 16


### 0.13.15 — 2026-12-11
- spear volumen x4; ulti Yoseryago solo por chat especial (modo ULTI)


### 0.13.14 — 2026-12-11
- Fraga spear volumen x4; ulti Yoseryago solo por chat especial YOSERYAGO


### 0.13.13 — 2026-12-11
- Fraga: doble salto, spear x2 volumen, hadouken solo sprite final (sin fallback)


### 0.13.12 — 2026-12-11
- Fraga: spear 0.4s cooldown, sin sonido genérico en lanza/mazo, pose de mazazo 0.5s al aterrizar


### 0.13.11 — 2026-12-11
- fix sonido spear de Fraga air_dash; mover Olot/Barcelona a slots 21-22


### 0.13.10 — 2026-12-11
- añadir mapa Barcelona (skyline) con foto de Wikimedia Commons


### 0.13.9 — 2026-12-11
- añadir mapa OLOT (Plaça Major) con foto de Wikimedia Commons


### 0.13.8 — 2026-12-11
- fix: voltear horizontalmente el sprite de Hollow Knight (idle/walk miraban al revés)


### 0.13.7 — 2026-12-11
- Fraga: sonido spear en patada aérea (air_dash) con 0.2s cooldown y sonido de mazo al conectar el picado (air_dive)


### 0.13.6 — 2026-12-11
- Fraga: patada aérea propulsada y patada en picado con daño según altura


### 0.13.5 — 2026-12-11
- fix online: enviar input del cliente durante ultis undertale/carnaval; Madeline muestra pelo en la ulti carnaval de YOSERYAGO


### 0.13.4 — 2026-12-11
- CPU de NOAH: coloca el ancla entre ella y el rival y la detona con patada abajo cuando el rival está en rango


### 0.13.3 — 2026-12-11
- Retrato de Hollow Knight (hollowknight_select.png) en selección; el HUD de combate usa el retrato de selección de cada luchador


### 0.13.2 — 2026-12-11
- Menú de selección: retrato de YOSERYAGO cambiado (yoseryago_select.png), solo en la selección


### 0.13.1 — 2026-12-11
- Menú de selección: retrato de Madeline cambiado (madeline_select.png), solo en la selección


### 0.13.0 — 2026-12-11
- CPU: salta y escala plataformas para llegar al rival (y baja atravesándolas); pantalla de resultado con selección REVANCHA / CAMBIAR LUCHADORES / MENÚ navegable con mando (cruceta/stick, A aceptar, B menú)


### 0.12.13 — 2026-12-11
- ALBA: precargar las vacas de la ulti


### 0.12.12 — 2026-12-11
- NOAH: ancla también en el aire


### 0.12.11 — 2026-12-11
- Mando en entrenamiento y voltear puño de NOAH


### 0.12.10 — 2026-12-11
- Modo entrenamiento


### 0.12.9 — 2026-12-11
- NOAH: frame de patada abajo (detonar ancla)


### 0.12.8 — 2026-12-11
- NOAH: tamaño anterior del segundo frame y sprites sin caché antigua


### 0.12.7 — 2026-12-11
- NOAH: voltear segundo frame de patada, limpiar y ajustar tamaño


### 0.12.6 — 2026-12-11
- NOAH: puño y segundo frame de patada antes del ancla


### 0.12.5 — 2026-12-11
- NOAH: ancla solo en el suelo, detonación de cerca y hacia el lado contrario


### 0.12.4 — 2026-12-11
- NOAH: sonido TNT, explosión hasta 200 px y partículas propias


### 0.12.3 — 2026-12-11
- NOAH: la patada coloca un ancla; patada abajo la hace explotar


### 0.12.2 — 2026-12-11
- NOAH: puño arriba, puño abajo y patada


### 0.12.1 — 2026-12-11
- Nuevo personaje NOAH en el slot 10


### 0.12.0 — 2026-12-11
- Página 2 de escenarios con flecha derecha: Las Vegas, Llaranes, Fac. Ciencias Uniovi, El Pozón, Gascona Oviedo, Gran Vía Madrid, Mondstadt, Escaleras de DIO y 4 placeholders


### 0.11.0 — 2026-12-11
- Variedad mecánica en los 12 escenarios: layouts únicos, plataformas móviles, brisa cantábrica en Gijón, Destino Final en Desierto y vista esquemática


### 0.10.3 — 2026-12-10
- Menú principal: fondo cyan con rayas diagonales cyan oscuro


### 0.10.2 — 2026-12-10
- Menú principal: fondo morado con rayas diagonales, patrón de cangrejos y blur


### 0.10.1 — 2026-12-10
- Selección de escenario: tecla C/mando para dificultad CPU y fondo más desenfocado


### 0.10.0 — 2026-12-10
- Actualización completa de la UI al estilo Aether Clash (menús DOM, HUD de combate, diálogos y tipografía Rajdhani)


### 0.9.11 — 2026-12-10
- YOSERYAGO: YOSER lanza líneas horizontales de sonido por todo el mapa, YAGO tarda más con estrella reina y se quita el dash por doble toque


### 0.9.10 — 2026-12-10
- YOSERYAGO: ulti ¡CUCHAO FUAO PIÑAO! (Carnaval de São Paulo con 4-7 carrozas y +60% de daño)


### 0.9.9 — 2026-12-10
- YOSERYAGO: sonido propio de explosión (Yoser Yago) en lugar de hadouken


### 0.9.8 — 2026-12-10
- YOSERYAGO un 33,33 % más pequeño


### 0.9.7 — 2026-12-10
- yoser futaba


### 0.9.6 — 2026-12-10
- Ajusta el alcance de las ondas de Futaba: YAGO corta y YOSER expansiva

### 0.9.5 — 2026-12-10
- YOSERYAGO ahora es Futaba (Persona 5) y sus ataques son ondas expansivas

### 0.9.4 — 2026-12-10
- Online: el jugador que se une ya apunta y dispara con ratón, mando o táctil en el duelo 3D de PUJU

### 0.9.3 — 2026-12-10
- Online: la ulti de PUJU (duelo 3D) se sincroniza con el jugador que se une y ya no la juega la CPU

### 0.9.2 — 2026-12-10
- Online: al acabar la partida ambos vuelven a la selección de personaje; atrás también vuelve a la selección


### 0.9.1 — 2026-12-10
- yoseryago

### 0.9.0 — 2026-12-10
- Añadido **YOSERYAGO** en el primer slot placeholder (índice 8).
  - En móvil, el botón **ATACAR** abre un teclado en pantalla.
  - Hay que escribir `YAGO` (ataque básico / puño) o `YOSER` (especial / patada).
  - El teclado en pantalla también se puede abrir y usar en PC, tablet y consola con navegador.
  - En PC/portátil aparece un botón flotante «TECLADO: YAGO / YOSER»; las teclas de ataque
    (Y / U / Enter o los binds de puño/patada) también abren el teclado.
  - En online, el cliente que controla a YOSERYAGO como jugador 2 también tiene teclado.
- Nuevo favicon de cangrejo (`icon.svg` + `icon-180.png`).
- Nuevo sistema de versión centralizado (`src/version.js`) y script de subida automática.

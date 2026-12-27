---
name: Panificador
description: Planificador personal de inspiración Monografía de Archivo, con tres temas planos conservados y voz editorial de galería.
colors:
  cotton-paper: "#ffffff"
  gallery-paper: "#ffffff"
  graphite-ink: "#111114"
  linen-muted: "#f6f6f7"
  slate-caption: "#63636a"
  ash-note: "#6e6e73"
  hairline-light: "#e9e9eb"
  cobalt-studio: "#2260e6"
  cobalt-wash: "#eef3ff"
  vermilion-alert: "#c8282f"
  vermilion-wash: "rgba(200, 40, 47, 0.1)"
  ochre-warning: "#9a4406"
  ochre-wash: "rgba(154, 68, 6, 0.1)"
  umber-carry: "#925208"
  umber-wash: "rgba(146, 82, 8, 0.1)"
  viridian-done: "#047857"
  viridian-wash: "rgba(4, 120, 87, 0.12)"
  archival-board: "#b2b8c2"
  archival-plate: "#c4cad4"
  charcoal-ink: "#090b0e"
  archival-muted: "#a6afbe"
  pewter-caption: "#2e3440"
  pewter-note: "#2f3642"
  hairline-archival: "#98a1af"
  cobalt-archival: "#163fb3"
  cobalt-archival-wash: "#b3ccf5"
  crimson-archival: "#7f1010"
  burnt-sienna-archival: "#6b250c"
  sepia-archival: "#5f2807"
  pine-archival: "#044d38"
  obsidian-room: "#0e0e11"
  slate-plinth: "#17171b"
  chalk-ink: "#f2f2f4"
  obsidian-muted: "#1d1d22"
  silver-caption: "#9a9aa6"
  smoke-note: "#8a8a96"
  hairline-dark: "#26262c"
  cobalt-luminous: "#4c8dff"
  cobalt-night-wash: "#16233c"
  coral-dark: "#ff7a80"
  amber-dark: "#f5b953"
  ochre-dark: "#e0a95c"
  emerald-dark: "#34d399"
typography:
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.02em"
    fontVariation: "'opsz' 36"
  headline:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.18
    letterSpacing: "-0.015em"
    fontVariation: "'opsz' 28"
  wordmark:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.015em"
    fontVariation: "'opsz' 20"
  title:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  nav:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "-0.005em"
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.08em"
  meta:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0.01em"
    fontFeature: "'tnum' 1"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-studio}"
    textColor: "{colors.cotton-paper}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.gallery-paper}"
    textColor: "{colors.graphite-ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "36px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.slate-caption}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "32px"
  composer-input:
    backgroundColor: "{colors.gallery-paper}"
    textColor: "{colors.graphite-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  nav-item-active:
    backgroundColor: "{colors.gallery-paper}"
    textColor: "{colors.graphite-ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  metadata-pill:
    backgroundColor: "{colors.umber-wash}"
    textColor: "{colors.umber-carry}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
---

# Design System: Panificador

## Overview

**Creative North Star: "Monografía de Archivo"**

Panificador se concibe como una monografía de artista o un catálogo de estudio impreso: un objeto tranquilo, preciso y duradero que se abre cada mañana sin ruido visual. En lugar de comportarse como una herramienta de software estridente, organiza el día como una lámina de archivo donde cada fecha y cada sección se presentan con solemnidad editorial en serif, las tareas respiran con claridad en una grotesca neutra y los datos técnicos —horas, contadores, etiquetas de arrastre y encabezados de catálogo— hablan en una monoespaciada exacta.

La identidad preserva íntegramente los tres soportes cromáticos existentes de la aplicación (**Claro**, **Gris** y **Oscuro**), tratados como tres papeles de impresión distintos con la misma gramática tipográfica y estructural. Se rechazan de forma explícita las tarjetas anidadas, los degradados decorativos, los resplandores neón en modo oscuro, las animaciones elásticas o "rebotonas" y la tipografía genérica de sistema para titulares.

**Key Characteristics:**
- Tres papeles planos conservados al píxel: algodón blanco (**Claro**), cartón de archivo mate (**Gris**) y sala de obsidiana (**Oscuro**).
- Contraste tipográfico de catálogo impreso: `Newsreader` para cabeceras y marca, `DM Sans` para lectura y operación, `IBM Plex Mono` para fichas técnicas, contadores y cronología.
- Geometría contenida: filetes finos de 1px, esquinas discretas (4–8px) y ausencia total de sombras decorativas.
- Silencio operativo: los controles secundarios permanecen discretos hasta ser necesarios, dejando protagonista al texto de las tareas y a la jornada.

## Colors

Tres soportes lumínicos planos que comparten exactamente la misma arquitectura semántica y reservan el azul cobalto como única firma de acción principal.

### Primary
- **Cobalt Studio** (`#2260e6`, tema Claro) / **Cobalt Archival** (`#163fb3`, tema Gris) / **Cobalt Luminous** (`#4c8dff`, tema Oscuro, con texto oscuro `#090b0e` sobre relleno cobalto para cumplir WCAG AA): único acento interactivo principal. Se usa en el botón primario, el círculo completado hoy, el indicador de vista activa en la barra lateral, los bordes de foco y la marca de progreso total cumplido.
- **Cobalt Wash** (`#eef3ff` Claro / `#b3ccf5` Gris / `#16233c` Oscuro): tinte suave de selección de bloques de agenda, etiquetas activas y fondos de énfasis sutil.

### Neutral
- **Tema Claro — Papel Algodón**: lienzo y superficie en **Cotton Paper** (`#ffffff`), tinta principal en **Graphite Ink** (`#111114`), fondo de barra lateral y estados suaves en **Linen Muted** (`#f6f6f7`), texto secundario en **Slate Caption** (`#63636a`), anotaciones tenues en **Ash Note** (`#6e6e73`) y filetes de 1px en **Hairline Light** (`#e9e9eb`).
- **Tema Gris — Cartón de Archivo**: lienzo mate en **Archival Board** (`#b2b8c2`), superficies activas en **Archival Plate** (`#c4cad4`), tinta profunda en **Charcoal Ink** (`#090b0e`), reposo en **Archival Muted** (`#a6afbe`), texto secundario en **Pewter Caption** (`#2e3440`), anotaciones en **Pewter Note** (`#2f3642`) y filetes en **Hairline Archival** (`#98a1af`).
- **Tema Oscuro — Sala de Obsidiana**: fondo en **Obsidian Room** (`#0e0e11`), superficies elevadas en **Slate Plinth** (`#17171b`), tinta en **Chalk Ink** (`#f2f2f4`), estados suaves en **Obsidian Muted** (`#1d1d22`), texto secundario en **Silver Caption** (`#9a9aa6`), notas en **Smoke Note** (`#8a8a96`) y filetes en **Hairline Dark** (`#26262c`).

### Semantic & Taxonomic
- **Peligro / Prioridad Alta**: **Vermilion Alert** (`#c8282f` Claro / `#7f1010` Gris / `#ff7a80` Oscuro) con lavado al 10–15%.
- **Aviso / Prioridad Media**: **Ochre Warning** (`#9a4406` Claro / `#6b250c` Gris / `#f5b953` Oscuro).
- **Arrastre de días anteriores**: **Umber Carry** (`#925208` Claro / `#5f2807` Gris / `#e0a95c` Oscuro) con lavado suave para píldoras de arrastre (`de ayer`, `hace 3 días`).
- **Éxito / Rachas**: **Viridian Done** (`#047857` Claro / `#044d38` Gris / `#34d399` Oscuro con tinta `#090b0e` sobre relleno sólido).
- **Carpetas y Hábitos**: paleta taxonómica puntual de 6 pigmentos (`blue #3b82f6`, `violet #8b5cf6`, `green #22c55e`, `amber #f59e0b`, `rose #f43f5e`, `teal #14b8a6` para carpetas; escala RGB con opacidad progresiva en 6 pasos de racha para hábitos).

### Named Rules
**The Three Papers Rule.** Ningún componente puede asumir fondo blanco ni oscuro fijo: todo color de fondo, borde y texto debe consumir los tokens semánticos (`--background`, `--surface`, `--foreground`, `--muted`, `--muted-foreground`, `--faded`, `--border`, `--accent`) para que Claro, Gris y Oscuro funcionen como tres ediciones igual de acabadas.

**The Single Cobalt Voice Rule.** El azul cobalto (`--accent`) se reserva a interacción principal, foco y logro del día; las categorías de usuario (carpetas y hábitos) se muestran solo como puntos pequeños (8–10px) o celdas en su propia rejilla para no competir con la lectura.

## Typography

**Display & Editorial Font:** `Newsreader` (variable con eje óptico `opsz`, pesos 400–600 y cursiva auténtica, autoalojada en WOFF2 `latin` y `latin-ext`), con respaldo `Georgia, serif`. Aporta la voz de catálogo de exposición y cuaderno de artista a los títulos de vista, cabeceras de fecha, marca *Panificador* y estados vacíos reflexivos.

**UI & Body Font:** `DM Sans` (variable, pesos 400–600, autoalojada en WOFF2 `latin` y `latin-ext`), con respaldo `system-ui, sans-serif`. Sostiene toda la lectura operativa —títulos de tareas, notas, botones, menús y barra lateral— con geometría limpia, alta legibilidad a 14–15px y excelente soporte de diacríticos en español.

**Archival & Technical Mono Font:** `IBM Plex Mono` (pesos 400 y 500, autoalojada en WOFF2 `latin` y `latin-ext`), con respaldo `ui-monospace, monospace`. Actúa como la tipografía de ficha de obra: encabezados técnicos de sección, contadores de tareas (`3/7 hechas`), marcas horarias de la agenda, fechas cortas, etiquetas de arrastre y metadatos de tiempo.

### Hierarchy
- **Display** (`Newsreader`, 400, `1.875rem` / 30px en escritorio y `1.625rem` / 26px en móvil, `line-height: 1.12`, `letter-spacing: -0.02em`, `text-wrap: balance`): cabeceras principales de vista (`Hoy`, fecha larga del día, `Futuras`, `Hábitos`, `Fortalezas`, `Análisis`, `Antiguas`, nombre de carpeta).
- **Headline** (`Newsreader`, 400, `1.5rem` / 24px, `line-height: 1.18`, `letter-spacing: -0.015em`): titular de pantalla de acceso (`LoginScreen`) y encabezados editoriales secundarios.
- **Wordmark** (`Newsreader`, 500, `1.125rem` / 18px, `line-height: 1.2`, `letter-spacing: -0.015em`): firma *Panificador* en la barra lateral y cabecera móvil; ligeramente más presente que la navegación sin parecer un logotipo publicitario.
- **Title / Task** (`DM Sans`, 400–500, `0.9375rem` / 15px, `line-height: 1.45`): texto de cada tarea, nota de fortaleza y compositor principal.
- **Nav & Controls** (`DM Sans`, 500, `0.875rem` / 14px, `line-height: 1.35`): entradas de la barra lateral, botones y elementos de menú desplegable.
- **Archival Label** (`IBM Plex Mono`, 500, `0.6875rem` / 11px, mayúsculas, `letter-spacing: 0.08em`, `line-height: 1.3`): separadores de sección (`CARPETAS`, `HECHAS · 4`, `DE DÍAS ANTERIORES`, `SIN HORA`, `TEMA`) y etiquetas de estado compactas.
- **Technical Meta** (`IBM Plex Mono`, 400, `0.75rem` / 12px, `font-variant-numeric: tabular-nums`, `line-height: 1.35`): subtítulos de fecha, contadores de pendientes en la barra lateral, progreso `done/total`, horas de la agenda (`09:30`), antigüedad de tareas y marcas de tiempo en Fortalezas.

### Named Rules
**The Three Voices Rule.** Cada familia cumple un contrato estricto y nunca invade el territorio de otra: `Newsreader` nombra el lugar y el tiempo principal (cabeceras y marca), `DM Sans` redacta el contenido y las acciones, e `IBM Plex Mono` cataloga exclusivamente mediciones, fechas técnicas, contadores y rótulos de archivo. Nunca usar monoespaciada como disfraz en párrafos de lectura.

**The Editorial Breath Rule.** Los titulares en `Newsreader` emplean peso regular (`400`) o medio (`500`) —nunca negrita gruesa (`700`)— apoyándose en contraste de tamaño, ajuste óptico (`opsz`) y separación mediante filete inferior de 1px para proyectar autoridad de monografía impresa.

## Layout

Arquitectura asimétrica de dos columnas (o tres cuando la agenda diaria está acoplada en escritorio `≥ 1024px`) sobre un lienzo continuo sin barras superiores en escritorio.

- **Barra lateral fija (`aside`)**: `240px` desplegada (`w-60`), `56px` colapsada (`md:w-14`), separada por un único filete vertical de 1px (`border-r border-border`) y un tinte suave `bg-muted/40`. En móvil (`< 768px`) se convierte en cajón deslizante y aparece una cabecera compacta fija arriba.
- **Columna principal (`main`)**: centrada con anchura máxima de lectura cómoda de `896px` (`max-w-4xl`, o `1152px` / `max-w-6xl` exclusivamente en la rejilla horizontal de Hábitos). Relleno horizontal `14px` en móvil (`px-3.5`), `24px` en tablet/escritorio (`sm:px-6`), respiración superior `20px` en móvil y `32px` en escritorio (`pt-5 sm:pt-8`), con `96px` de margen inferior (`pb-24`) para que la última tarea nunca quede pegada al borde.
- **Panel de agenda**: acoplado a la derecha (`380px` a `420px`) en escritorio `lg+` con filete izquierdo de 1px (`border-l border-border`); superpuesto en móvil/tablet.
- **Ritmo vertical**: separación generosa de `24px` (`space-y-6`) entre bloques de tareas y `20px` (`mb-5`) bajo las cabeceras de vista, rematadas con un filete inferior sutil (`border-b border-border pb-4`) que ordena la página como una ficha de catálogo.
- **Puntos de ruptura**: `sm: 640px`, `md: 768px` (aparición de barra lateral persistente), `lg: 1024px` (acoplamiento estático de la agenda).

## Elevation & Depth

Sistema estrictamente **plano y laminar**: la profundidad nace de diferencias tonales discretas (`--background` vs `--surface` vs `--muted`) y filetes de `1px` (`--border`), no de sombras proyectadas.

- **Superficies en flujo (listas, compositores, cabeceras, barras acopladas)**: `box-shadow: none`. En el tema Claro la distinción se traza con filete de 1px; en Gris y Oscuro se combina el filete de 1px con el paso tonal entre fondo y superficie (`#b2b8c2 → #c4cad4` y `#0e0e11 → #17171b`).
- **Shadow Vocabulary** (reservado únicamente a capas flotantes temporales):
  - `popover`: `0 10px 24px -6px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.05)` — menús desplegables de Radix (`DropdownMenuContent`).
  - `drawer`: `0 16px 40px rgba(0, 0, 0, 0.18)` — barra lateral y panel de agenda solo cuando flotan en móvil/tablet.
- **Movimiento sobrio**: desaceleración exponencial limpia (`cubic-bezier(0.16, 1, 0.3, 1)` entre `140ms` y `220ms`) en aparición de menús y confirmación de tareas; prohibidas las curvas elásticas o con rebote.

### Named Rules
**The Hairline Division Rule.** Cuando dos regiones conviven en el mismo plano (cabecera y lista, barra lateral y lienzo, subtareas bajo su madre), la separación se resuelve con una línea sólida de `1px` en `--border` o con espacio vacío; nunca con cajas dentro de cajas ni bordes de acento laterales gruesos.

## Shapes

Lenguaje geométrico contenido de ficha impresa: bordes ligeramente suavizados para ser táctiles en uso diario, pero notablemente más sobrios y arquitectónicos que las pastillas infladas de las apps genéricas.

- **Botones, ítems de navegación y controles compactos**: radio de `6px` (`rounded-md`).
- **Contenedores interactivos (compositor de tareas, menús desplegables, campos de acceso, tarjetas analíticas)**: radio de `8px` (`rounded-lg`).
- **Etiquetas de archivo y píldoras de metadatos (arrastre, hora planificada, etiquetas de fortaleza)**: radio de `4px` (`rounded-[4px]`), evocando sellos o fichas de catálogo en lugar de burbujas blandas.
- **Marcadores de estado y taxonomía**: círculo perfecto (`9999px`) exclusivamente para `TaskCircle` (círculo de completado de tarea) y puntos de color de carpeta (`size-2.5`).
- **Bordes**: siempre `1px solid var(--border)` en reposo y `1px solid var(--accent)` en foco de compositor o entrada activa.

## Components

### Buttons (`Button`)
Precisos y táctiles, con altura fija para alinear cabeceras sin vibración visual.
- **Forma**: `6px` de radio (`rounded-md`), tipografía `DM Sans 500` de `14px` (o `13px` en variante `sm`), transición de color de `150ms`.
- **Variantes**:
  - `default`: fondo `--accent`, texto blanco `#ffffff`, hover al 90% de opacidad.
  - `outline`: fondo `--surface`, borde `1px solid var(--border)`, texto `--foreground`, hover `--muted`.
  - `ghost`: fondo transparente, texto `--muted-foreground`, hover `--muted` y texto `--foreground`.
  - `subtle`: fondo `--muted`, texto `--foreground`, hover `--border`.
  - `danger`: texto `--danger`, hover `--danger-soft`.
- **Tamaños y foco**: `default` (`36px`, `px-3.5`), `sm` (`32px`, `px-2.5`), `icon` (`32×32px`), `iconSm` (`28×28px`). Foco de teclado con anillo `2px` en `--accent` al 50%, deshabilitado al 50% de opacidad.

### View Header & Day Header (`ViewHeader`, `DayHeader`)
La portada de cada lámina: establece el contraste editorial entre el título en `Newsreader` y el metadato técnico en `IBM Plex Mono`.
- **Anatomía**: bloque con filete inferior de `1px` (`border-b border-border pb-4 mb-5`), título `h1` en `Newsreader 400` (`26px` móvil / `30px` escritorio, `leading-[1.12]`, `tracking-[-0.02em]`), subtítulo en `IBM Plex Mono` (`12px`, `--muted-foreground`) y contador `done/total` tabular a la derecha junto a controles compactos (`Orden`, `Agenda`, flechas de día).

### Task Composer (`AddTaskBar`, `StrengthsView Composer`)
Una banda plana y serena para escribir sin fricción.
- **Anatomía**: superficie `--surface`, borde `1px solid var(--border)` que transiciona a `--accent` en `:focus-within`, radio `8px` (`rounded-lg`), padding `8px 12px`, icono `+` en `--faded`, campo de texto `DM Sans 15px` (`16px` en móvil para evitar zoom en iOS), selector de prioridad discreto y botón `Añadir` en variante `default` (`sm`).

### Task Row (`TaskRow` + `TaskCircle`)
Unidad fundamental de lectura y acción: despejada, escaneable y con metadatos subordinados.
- **Anatomía**: fila horizontal limpia con `TaskCircle` de `18px` (`rounded-full`) a la izquierda, título en `DM Sans 15px` (`--foreground`), píldoras de metadatos (`4px` de radio, `IBM Plex Mono 11px`) para arrastre, hora o carpeta, y menú contextual `⋯` revelado al pasar el cursor en escritorio.
- **Estados de completado**:
  - *Pendiente*: círculo vacío `border`, texto `--foreground`.
  - *Hecha hoy*: círculo relleno `--accent` con check blanco, texto atenuado sin tachar.
  - *Hecha otro día*: círculo neutro en `--faded`, texto tachado y más apagado.
- **Subtareas**: sangría de `11px` con filete vertical de `1px` en `--border`, hasta 2 niveles.

### Sidebar Navigation (`Sidebar`)
Índice de catálogo persistente, silencioso y colapsable.
- **Anatomía**: cabecera con marca *Panificador* en `Newsreader 500 18px`, lista principal (`Hoy`, `Futuras`, `Antiguas`, `Archivo`), respiro vertical antes de los módulos complementarios (`Hábitos`, `Fortalezas`, `Análisis`), rótulo `CARPETAS` en `IBM Plex Mono 11px` mayúsculas con `tracking-[0.08em]`, lista de carpetas con punto cromático y pie con selector segmentado de los 3 temas (`Claro` / `Gris` / `Oscuro`) y botón de colapso.
- **Estado activo**: fondo `--surface`, borde sutil `1px solid var(--border)`, texto `--foreground` e icono en `--accent`, sin sombras artificiales.

### Archival Metadata Chips (`PlanPill`, Carried Badge, Folder Tag)
Sellos informativos compactos que permiten leer estado y tiempo en un golpe de vista.
- **Anatomía**: radio `4px`, padding `2px 6px`, tipografía `IBM Plex Mono 11px` (`tabular-nums`), fondos translúcidos semánticos (`--umber-wash` para arrastre, `--accent-soft` para bloques con hora, `--muted` para etiquetas neutras).

### Agenda Timeline & Habit Matrix (`AgendaTimeline`, `HabitsView`)
Componentes firma de medición temporal del producto.
- **Agenda**: carril horario con marcas cada hora en `IBM Plex Mono 11px tabular-nums`, líneas guía de `1px` en `--border` y bloques arrastrables de radio `6px` tintados con `--accent-soft` y borde `--accent/30`.
- **Rejilla de Hábitos**: encabezados de días en `IBM Plex Mono 11px`, hoy destacado con marcador discreto en la última columna, celdas de radio `4px` con intensidad progresiva de 1 a 6 días y diagonal para días saltados.

## Do's and Don'ts

### Do:
- **Do** conservar exactamente las paletas CSS de `:root` (Claro), `.gray` (Gris) y `.dark` (Oscuro) definidas en `web/src/index.css`.
- **Do** usar `Newsreader` en peso `400`–`500` para titulares de página, fechas principales y el wordmark *Panificador*, aplicando `text-wrap: balance`.
- **Do** reservar `IBM Plex Mono` con `tabular-nums` para fechas técnicas, horas de agenda, contadores de tareas, subtítulos de ficha y rótulos de sección en mayúsculas (`11px`, `tracking: 0.08em`).
- **Do** separar bloques estructurales con filetes de `1px` en `--border` y espacio en blanco generoso (`20–24px`).
- **Do** cargar las fuentes localmente desde `web/public/fonts/` (`@font-face` WOFF2 `latin` y `latin-ext`) para garantizar renderizado rápido y autosuficiente.
- **Do** usar desaceleración exponencial suave (`cubic-bezier(0.16, 1, 0.3, 1)`) en micro-interacciones.

### Don't:
- **Don't** introducir degradados de color, sombras decorativas en tarjetas en flujo ni halos luminosos en modo oscuro.
- **Don't** usar `Inter`, `Roboto` o fuentes de sistema como voz de pantalla principal, ni aplicar negrita pesada (`font-bold` / `700`) sobre titulares en `Newsreader`.
- **Don't** usar `IBM Plex Mono` para el cuerpo de las tareas o notas largas de Fortalezas (ese territorio pertenece siempre a `DM Sans`).
- **Don't** añadir cejas/kickers decorativos sobre los títulos de vista ni numeración artificial (`01 / 02 / 03`) donde no exista una secuencia real.
- **Don't** anidar tarjetas con borde dentro de otras tarjetas ni poner barras laterales gruesas de acento en bloques redondeados.
- **Don't** bajar el tamaño de fuente de los `input` por debajo de `16px` en pantallas móviles (`< 768px`).

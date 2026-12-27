# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Uso personal diario (un único usuario, sin cuentas multiusuario). Se consulta desde escritorio durante la jornada de trabajo y desde móvil en movimiento para capturar tareas rápidas, planificar bloques horarios, registrar hábitos y anotar momentos de fortaleza.

## Product Purpose

Panificador es un espacio personal de planificación diaria sin ruido que reúne en una sola herramienta: tareas diarias con arrastre honesto de días anteriores, planificación horaria en agenda, carpetas temáticas, rejilla de hábitos con margen de error controlado, bitácora de fortalezas, vista de tareas antiguas anti-perfeccionismo y análisis del ritmo real de trabajo.

## Positioning

A diferencia de gestores corporativos sobrecargados o apps gamificadas, Panificador trata el día con calma y honestidad: las tareas no hechas se arrastran con transparencia (pudiendo ocultarse por hoy o archivarse sin culpa), los hábitos permiten hasta dos días saltados sin romper el progreso, las tareas antiguas ofrecen herramientas de reenfoque, y toda la aplicación vive en un único contenedor ligero propio sobre SQLite.

## Operating Context

- Escritorio (principal): vista de día con barra lateral plegable y panel lateral de agenda acoplado; edición rápida, arrastrar tareas a franjas horarias y revisión de análisis/hábitos.
- Móvil (complementario): captura rápida de tareas y notas, navegación por cajón lateral, sin zoom accidental en inputs.
- Tres escenas lumínicas seleccionables por el usuario: tema Claro (luz diurna), tema Gris (luz intermedia de estudio, sin deslumbramiento) y tema Oscuro (noche / baja luminosidad).
- Despliegue propio en Fly.io protegido por una contraseña única de sesión persistente (`APP_PASSWORD`).

## Capabilities and Constraints

- **Stack existente**: Backend .NET 10 Minimal API + EF Core + SQLite (`server/TodoApp.Api`); Frontend React 19 + Vite + TypeScript + Tailwind CSS 4 + Radix UI (`web`).
- **Idioma**: Español (`es`), fechas y copy redactados en tono cercano, directo y sobrio.
- **Vistas consolidadas**: Hoy (con agenda acoplable), Futuras, Antiguas, Archivo, Hábitos (rejilla de 14 días adaptable), Fortalezas (bitácora de 30 días), Análisis y Carpetas dinámicas con exclusión opcional de Hoy/Futuras.
- **Restricción de despliegue**: Activos estáticos (incluidas las fuentes) autosuficientes en el bundle compilado servido por `wwwroot`, sin depender de servicios externos para funcionar.

## Brand Commitments

- **Nombre**: Panificador.
- **Paleta protegida**: Los tres temas existentes (**Claro**, **Gris** y **Oscuro**) y sus valores exactos de color son un compromiso visual confirmado y deben conservarse intactos.
- **Dirección estética**: Minimalismo plano con carácter editorial de *portfolio de artista* / **Monografía de Archivo** (tipografía con voz editorial y metadatos técnicos precisos sobre las superficies planas existentes).

## Evidence on Hand

- Aplicación funcional completa en `web/` y `server/TodoApp.Api/`.
- Documentación funcional y de API en `README.md`.
- Variables de color y temas consolidados en `web/src/index.css`, colores de carpetas en `web/src/lib/folders.ts` y colores de hábitos en `web/src/lib/habits.ts`.

## Product Principles

- **Claridad por encima del adorno**: cada elemento visible cumple una función de planificación o reflexión; nada compite por atención innecesariamente.
- **Honestidad sin culpa**: el arrastre de tareas, el archivo, los días saltados en hábitos y el reenfoque de tareas antiguas acompañan ritmos humanos reales.
- **Continuidad entre escritorio y móvil**: la misma estructura mental en cualquier pantalla, adaptando densidad y controles sin ocultar capacidades clave.
- **Sobriedad atemporal**: diseño pensado para abrirse todos los días durante años sin fatiga visual ni modas pasajeras.

## Accessibility & Inclusion

- Contraste mínimo WCAG AA (≥ 4.5:1 en cuerpo y metadatos clave, ≥ 3:1 en texto grande y controles) verificado en los tres temas (Claro, Gris y Oscuro).
- Navegación por teclado y anillos de foco visibles (`focus-visible`), tamaño mínimo de texto de 16px en campos de entrada en móvil para evitar zoom forzado en iOS, y números tabulares en contadores y horarios.

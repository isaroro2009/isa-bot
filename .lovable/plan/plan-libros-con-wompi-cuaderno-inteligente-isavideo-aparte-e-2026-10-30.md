# Plan: Libros con Wompi, Cuaderno Inteligente, IsaVideo aparte e IsaBot estilo Claude

Es un cambio grande; se hará en 4 fases, en este orden.

## Fase 1 — Libros: impreso o digital
- En cada libro de la Biblioteca, el botón "Comprar" abre una elección: **Libro impreso** o **Libro digital**.
- Cada opción lleva a su propio enlace de pago de Wompi (dos enlaces por libro).
- Como aún no tienes los enlaces, los botones mostrarán "Próximamente" hasta que me los pases; solo habrá que pegarlos en un lugar.
- Se arreglan las portadas: mismo tamaño, sin recortes feos, buena vista en teléfono.

## Fase 2 — Cuaderno Inteligente (dentro de la Biblioteca)
- Nueva pestaña "Mi Cuaderno": crear libros, historias, cuentos, por capítulos.
- Tres estados por obra: **Borrador** (solo tú), **Privado** (guardado, solo tú), **Público**.
- Ayudante IA dentro del editor: continuar texto, mejorar estilo, ideas de trama, personajes, corregir ortografía, resumir capítulo.
- Las obras públicas se ven en **"Obras de la comunidad"** en la Biblioteca y se comparten también en **IsaSpace**, pasando por el filtro infantil existente.
- Exportar la obra a PDF con la plantilla profesional que ya existe.

## Fase 3 — IsaVideo como ventana aparte
- IsaVideo sale de IsaBot y se abre en su propia ventana/página completa (IsaBot mantiene un botón para abrirla).
- **Videos de 1 minuto o más con voz**: IsaBot escribe un guion, lo divide en 6–8 escenas, genera cada escena, crea la narración con voz IA y une todo en un solo video con barra de progreso.
- Selector de modelo de video con los disponibles en tu cuenta (Google Veo/Omni, Seedance de hasta 30 s si el administrador activa ByteDance, y otros que aparezcan).
- Aviso honesto: no existen modelos de video buenos gratis; cada escena gasta créditos de IA del espacio de trabajo. Mostraré el costo estimado antes de crear.

## Fase 4 — IsaBot rehecha al estilo Claude
- **Diseño limpio**: barra lateral con chats recientes, buscador y nuevo chat; conversación centrada; caja de mensaje grande abajo con adjuntar, modelo y modo Normal/Junta.
- **Proyectos**: carpetas con instrucciones propias, archivos de referencia y sus chats (se reutiliza lo que ya existe y se mueve a la barra lateral).
- **Skills**: vuelven como en Claude, se activan/desactivan por usuario y IsaBot las usa cuando aplica.
- **Panel de artefactos**: documentos, código, PDFs y tablas se abren al lado del chat para ver, editar, copiar o descargar.
- **Agente con pasos**: muestra en vivo lo que hace (buscar, leer páginas en IsaBrowser, crear archivo, enviar correo), con aprobación antes de acciones sensibles y botón Detener.
- Se mantiene la mascota de IsaBot, los correos con aprobación, la Junta, IsaBrowser y los hilos.

## Detalles técnicos
- Fase 1: `src/lib/library.ts` gana `wompiPrintUrl` / `wompiDigitalUrl` por libro; modal de formato en la Biblioteca; `object-contain` y relación de aspecto fija.
- Fase 2: tablas `notebooks` y `notebook_chapters` (owner_id, status `draft|private|public`) con GRANT + RLS (dueño todo; lectura pública solo `status='public'`); server fns con `requireSupabaseAuth`; IA vía Responses (`openai/gpt-6-astra`) en streaming; publicación en IsaSpace reutiliza el filtro kid-safe del servidor.
- Fase 3: nueva ruta `/_authenticated/isavideo`; orquestador de trabajos (tabla `video_projects` + `video_scenes`) que crea un trabajo por escena en `/v1/videos`, TTS con `google/gemini-3.1-flash-tts-preview`, y montaje final. Unir clips en el servidor sin ffmpeg no es viable en workers, así que el montaje se hará en el navegador (ffmpeg.wasm) y el MP4 final se sube al almacenamiento privado. Modelos listados desde `/v1/models`.
- Fase 4: nuevo layout de chat (`src/routes/index.tsx` dividido en sidebar / thread / composer / artifact panel); tablas `skills_installed` ya previstas en código; eventos de pasos del agente transmitidos por stream; sin cambiar modelos existentes.
- Pruebas: tests de estados del cuaderno (borrador/privado no visibles a otros) y de enlaces Wompi por formato; verificación con Playwright en móvil y escritorio.

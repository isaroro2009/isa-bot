<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- The authenticated root opens with a streaming-style IsaHaven catalog; the existing chat becomes visible through its dedicated action so tool and conversation logic stay isolated.
- Use the project-owned official mascot for catalog and face; derive chat illustrations and layered animation assets from it to preserve identity without cross-project references.
- Assign the ten chat illustrations by creation order independently of pin sorting; keep mascot movement and expression state isolated in FloatingIsaBot so dragging never changes chat state.
- Keep the welcome mascot editor independent of chat state; scope its locally saved wardrobe and drawing to the signed-in user so personalization never changes conversations.
- Route PRO purchases through a hosted payment-provider checkout link (today Wompi) so the app never collects or processes card details.
- IsaBrowser searches and renders pages through server-side search/reader functions so browsing stays inside IsaBot (framing restrictions can't block it); the agent cursor only drives IsaBrowser's own DOM.
- Catalog visibility follows the explicit dashboard state, not message content, so returning home preserves conversations.
- The virtual library is a per-user reading journal (books, notes, AI coach feedback) stored in the database with files in the private user-folder bucket; the KDP store reads a static catalog so selling never touches payment data.
- Certificate and CV originals of any type/size go straight from the browser to the private user-folder bucket; only a small JPEG preview reaches the server for AI validation.
- Authentication uses managed email/passphrase auth with verified-email recovery; legacy key endpoints must never issue credentials or mutate accounts.
- Signup consent is validated and timestamped by an auth lifecycle trigger; legal versions must match the public legal documents.
- The desktop web client remains sandboxed and loads the canonical domain; its optional native bridge in desktop/web binds opaque folder grants to the main frame, confirms every mutation and PC action, excludes credentials, never accepts shell commands, and revokes permissions on navigation/sign-out. Package it independently and require target-platform testing before releasing native control.
- macOS disk images wrap the existing sandboxed desktop bundle; preserve every symlink and executable mode, validate UDIF structure and bundle contents, and require macOS launch testing before claiming installation compatibility.
- Seasonal ideas and greeting requests are owner-scoped records, not paid orders; publish prizes and prices only after approval.
- Certificate analysis uses a server-only streamed Responses call with strict verdict schema so failed evaluations never masquerade as successful validation.
- Reject outdated optimized dependency requests in development so hot reloads cannot mix React hook and renderer module generations.
- Install development-only module recovery before React bootstraps; reload at most once per minute for stale imports, rather than serving mismatched dependencies.
- Pre-optimize the editorial chat's lazy UI dependencies together in development so visiting its route cannot repeatedly invalidate open preview module URLs.

- Skills are installable complements recorded per user; the catalog lives in code so adding one never needs a migration.
- News ingestion caches English and Spanish descriptions; all news placements share one language-aware description selector to keep language switching consistent.
- News ingestion runs through the authenticated tech-news hook via the GitHub schedule; panel reads and morning emails use stored news so visits never trigger ingestion. Repository CRON_SECRET must match the existing server secret; GitHub scheduled runs may be delayed.
- IsaSpace posts and comments pass a shared server-side kid-safe text filter so client changes cannot bypass moderation.
- IsaVideo shares one embedded studio between IsaBot and the legacy video route; website facts are extracted through bounded safe server reads and treated as untrusted source data, so promotional videos cannot invent website claims.
- IsaVideo gallery reads require explicit publication through both RLS and the public server query; only the authenticated publish action sets visibility, and private rows remain owner-readable.
- Library book chat uses scoped reading-chat theme tokens and a multiline composer; presentation must not change book conversation storage or AI behavior.
- KDP publishing (review, illustrations, print PDF) lives inside each Smart Notebook work, and the PDF is built in the browser with standard fonts, so stories are never duplicated into a separate tool.
- Manuscript reviews use a shared, testable shape validator without editorial length ceilings so complete feedback survives; malformed output gets a readable error without altering the manuscript.
- Creative Writing Studio reuses owner-scoped notebooks and editorial threads; explicit chat edit tools update the canonical draft with compare-and-swap protection, all threads read that document, and PDF tool snapshots render downloadable browser-built files inside chat without duplicating works or exposing private assets.
- Page, landing and chat surfaces read the shared haven theme tokens so the light/dark toggle changes every screen at once.
- The main IsaBot composer keeps a full-width multiline field above its controls, with bounded conversation scrolling, so controls cannot consume the writing space on small screens.
- External workspace projects appear as independent catalog entries opening their confirmed public URL; never copy their asset pointers or merge their accounts into this app.
- Chat, Studio and KDP share the server-only image service and existing model protocol so success requires a returned image, not an unverified external URL.
- CV improvement returns a reviewable proposal before applying it; drafts are account-scoped, originals remain private uploads and PDF extraction runs in the browser.
- The Game Making Machine (/maquina-videojuegos) generates single-file canvas games through a server-only strict-JSON call, runs them only in an allow-scripts sandboxed iframe, and stores them as isa_apps rows with category "Juegos" so saving and publishing reuse the apps gallery, its RLS and its kid-safe publish filter.
- The visual system is editorial (warm paper, ink, one plum accent; Fraunces for headings, DM Sans for text). Change colors through the shared --haven-* and shadcn tokens in styles.css, not per-screen overrides.
- AI models are honest: each catalog entry in src/lib/brains.ts is one real model under its real name with its own mascot (src/assets/models). The chat calls that exact provider; if it cannot answer, a free model answers and the reply says so (modelo/modeloAviso in /api/chat). Paid Claude models have per-user daily limits counted in analytics_events (event_type model_message), capped output tokens and trimmed history; Auto mode only picks free models.
- IsaVideo makes 1–5 minute motion-graphics videos in the browser: Gemini (own Google key) writes a scene script, optional Gemini TTS narrates each scene, music is a procedurally rendered loop, and src/lib/video-engine.ts draws and records the canvas with MediaRecorder (MP4 when supported, else WebM). No paid video-generation credits are used.
- Gallery categories live in a first-line "@isavideo {json}" header inside isa_videos.prompt (kind persona|negocio, business, site), parsed by listPublicVideos, so no schema change is needed; the gallery groups by the viewer's own videos, by person and by business.
- askJson (src/lib/ai/stream-json.server.ts) uses Gemini directly with GOOGLE_AI_API_KEY when present and only falls back to the Lovable AI gateway otherwise.
- IsaStudio's design editor (src/components/studio/DesignEditor.tsx) draws items in the DOM and exports through design-render.ts, which shares the shape paths and text line-breaking with the on-screen view, so downloads match the canvas; new item fields are optional so older designs keep opening.
- /emprendedores y /prensa son páginas públicas con el estilo de /pro (pro.css); solo afirman funciones que existen y el contacto es un mailto, sin guardar datos.
- IsaStudio's "Quitar fondo" (removeFlatBackground in design-render.ts) removes flat, single-color backgrounds in the browser by flood-filling from the image edges; no paid service, and Ctrl+Z restores the original.
- The home catalog (streamingRows in src/routes/index.tsx) is grouped into seven rows; HavenLanding filters it with an accent-insensitive search over titles, descriptions and each item's optional keywords, and "/" focuses the search. The calculators (/calculadora-notas, /calculadora-precios) are public, run fully in the browser and keep inputs only in localStorage.
- IsaStudio's short videos (kind "video") are lists of scenes, each a DesignDoc edited with the same DesignEditor; video-render.ts draws them through drawDesign (with a per-item animation callback) and records the canvas with MediaRecorder in the browser, adding the user's own audio file through WebAudio when given. No paid video service.
- /codigo-qr crea códigos QR (WhatsApp, enlace, wifi, texto) en el navegador con la librería qrcode; la clave del wifi nunca se guarda en localStorage.
- /cuenta-de-cobro arma una cuenta de cobro en el navegador (valor en letras con src/lib/numero-a-letras.ts) y se guarda en PDF con window.print y una hoja de impresión; los datos solo quedan en localStorage.
- /gratis reúne las herramientas públicas gratis (notas, precios, cuenta de cobro, QR y las del aula en isaClass).
- /puente (IsaPuente) es pública: un marcador lee el chat abierto en ChatGPT, Claude o Gemini y lo copia al portapapeles (nada va a un servidor); la página arma el texto para pegar en otra IA. 'Que las IAs conversen' alterna dos modelos reales de brains.ts llamando a /api/chat con sesión, así que respeta sus límites y su aviso de modelo.

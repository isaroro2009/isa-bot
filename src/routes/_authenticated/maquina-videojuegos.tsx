import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Code2, Download, Expand, Gamepad2, LayoutGrid, Play, RotateCcw, Save, Send, Share2, Undo2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { buildGame } from "@/lib/games.functions";
import { publishApp } from "@/lib/apps.functions";
import { shareAppLink } from "@/lib/share-app";
import { useI18n } from "@/lib/i18n";
import { GAME_GENRES, GAME_IDEAS, GAME_LEVELS, GAME_STYLES, GAME_TWEAKS, type GameGenre, type GameLevel, type GameStyle } from "@/lib/games";
import "@/game-machine.css";

export const Route = createFileRoute("/_authenticated/maquina-videojuegos")({
  head: () => ({
    meta: [
      { title: "Máquina de creación de videojuegos · IsaHaven" },
      { name: "description", content: "Describe un juego con tus palabras y juégalo en segundos. Ajústalo, descárgalo o publícalo en la galería de IsaHaven." },
      { property: "og:title", content: "Máquina de creación de videojuegos · IsaHaven" },
      { property: "og:description", content: "Describe un juego y juégalo en segundos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GameMachine,
});

type Msg = { role: "user" | "bot"; text: string };
type Version = { title: string; code: string; controls: string };
type MyGame = { id: string; title: string; code: string; status: string; description: string };

const T = {
  es: {
    back: "IsaHaven",
    title: "Máquina de creación de videojuegos",
    gallery: "Galería",
    step1: "¿De qué trata tu juego?",
    step1Hint: "Cuéntalo como se lo contarías a un amigo: quién es el personaje, qué tiene que hacer y qué lo complica.",
    placeholder: "Ej.: Una tortuga que esquiva cangrejos en la playa y gana puntos con cada concha que recoge.",
    ideas: "Ideas para empezar",
    genre: "Tipo de juego",
    style: "Estilo visual",
    level: "Dificultad",
    create: "Crear mi juego",
    workshop: "Taller",
    tweakTitle: "Cambios rápidos",
    change: "Pide un cambio: «que el personaje salte más alto»",
    send: "Enviar",
    newGame: "Juego nuevo",
    myGames: "Mis juegos",
    noGames: "Cuando guardes un juego aparecerá aquí.",
    published: "Publicado",
    draft: "Borrador",
    restart: "Reiniciar",
    fullscreen: "Pantalla completa",
    code: "Código",
    game: "Juego",
    download: "Descargar",
    save: "Guardar",
    publish: "Publicar",
    share: "Compartir",
    undo: "Versión anterior",
    focusHint: "Haz clic en el juego para usar el teclado.",
    emptyTitle: "Tu juego aparecerá aquí",
    emptySteps: ["Describe la idea y elige tipo, estilo y dificultad.", "La máquina programa el juego completo: pantallas, puntaje y controles.", "Juégalo, pide cambios y publícalo cuando te guste."],
    building: ["Pensando las reglas", "Dibujando los personajes", "Programando los controles", "Ajustando la dificultad", "Probando que se pueda ganar"],
    buildingNote: "Puede tardar hasta un minuto.",
    hello: "Listo. Juega un rato y dime qué quieres cambiar.",
    error: "No pude crearlo",
    saved: "Juego guardado en tu cuenta.",
    publishedOk: "Tu juego está publicado en la galería.",
    pubTitle: "Publicar en la galería",
    pubName: "Nombre del juego",
    pubDesc: "Descripción breve (cómo se juega)",
    cancel: "Cancelar",
    controls: "Cómo se juega",
  },
  en: {
    back: "IsaHaven",
    title: "Game Making Machine",
    gallery: "Gallery",
    step1: "What is your game about?",
    step1Hint: "Describe it like you would to a friend: who the character is, what they need to do and what gets in the way.",
    placeholder: "E.g. A turtle dodging crabs on the beach, scoring points for every shell it picks up.",
    ideas: "Ideas to get started",
    genre: "Game type",
    style: "Visual style",
    level: "Difficulty",
    create: "Make my game",
    workshop: "Workshop",
    tweakTitle: "Quick changes",
    change: "Ask for a change: \"make the character jump higher\"",
    send: "Send",
    newGame: "New game",
    myGames: "My games",
    noGames: "Saved games will show up here.",
    published: "Published",
    draft: "Draft",
    restart: "Restart",
    fullscreen: "Full screen",
    code: "Code",
    game: "Game",
    download: "Download",
    save: "Save",
    publish: "Publish",
    share: "Share",
    undo: "Previous version",
    focusHint: "Click the game to use the keyboard.",
    emptyTitle: "Your game will appear here",
    emptySteps: ["Describe the idea and pick a type, style and difficulty.", "The machine codes the whole game: screens, score and controls.", "Play it, ask for changes and publish it when you like it."],
    building: ["Working out the rules", "Drawing the characters", "Coding the controls", "Tuning the difficulty", "Making sure it can be won"],
    buildingNote: "This can take up to a minute.",
    hello: "Done. Play for a bit and tell me what you'd like to change.",
    error: "I couldn't make it",
    saved: "Game saved to your account.",
    publishedOk: "Your game is published in the gallery.",
    pubTitle: "Publish to the gallery",
    pubName: "Game name",
    pubDesc: "Short description (how to play)",
    cancel: "Cancel",
    controls: "How to play",
  },
};

function GameMachine() {
  const { lang } = useI18n();
  const t = T[lang];
  const en = lang === "en";
  const build = useServerFn(buildGame);
  const publish = useServerFn(publishApp);

  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState<GameGenre>("plataformas");
  const [style, setStyle] = useState<GameStyle>("pastel");
  const [level, setLevel] = useState<GameLevel>("normal");

  const [versions, setVersions] = useState<Version[]>([]);
  const current = versions[versions.length - 1] ?? null;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [change, setChange] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyStep, setBusyStep] = useState(0);
  const [view, setView] = useState<"game" | "code">("game");
  const [runKey, setRunKey] = useState(0);

  const [gameId, setGameId] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const [pubOpen, setPubOpen] = useState(false);
  const [pubName, setPubName] = useState("");
  const [pubDesc, setPubDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [mine, setMine] = useState<MyGame[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const loadMine = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data } = await supabase
      .from("isa_apps")
      .select("id,title,code,status,description")
      .eq("user_id", u.user.id)
      .eq("category", "Juegos")
      .order("updated_at", { ascending: false })
      .limit(12);
    setMine((data ?? []) as MyGame[]);
  }, []);
  useEffect(() => { void loadMine(); }, [loadMine]);

  useEffect(() => {
    if (!busy) return undefined;
    setBusyStep(0);
    const id = window.setInterval(() => setBusyStep((s) => s + 1), 3500);
    return () => window.clearInterval(id);
  }, [busy]);

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);

  async function run(prompt: string, fromScratch: boolean) {
    const p = prompt.trim();
    if (p.length < 3 || busy) return;
    setMsgs((m) => [...m, { role: "user", text: p }]);
    setBusy(true);
    try {
      const r = await build({ data: { prompt: p, code: fromScratch ? "" : current?.code ?? "", genre, style, level } });
      setVersions((v) => [...v, { title: r.title, code: r.code, controls: r.controls }]);
      setMsgs((m) => [...m, { role: "bot", text: `${r.summary}\n\n${t.controls}: ${r.controls}` }]);
      setView("game");
      setRunKey((k) => k + 1);
      if (fromScratch) { setGameId(null); setIsPublic(false); }
    } catch (e) {
      setMsgs((m) => [...m, { role: "bot", text: `${t.error}: ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    setVersions([]); setMsgs([]); setIdea(""); setChange(""); setGameId(null); setIsPublic(false); setView("game");
  }

  function openMine(g: MyGame) {
    setVersions([{ title: g.title, code: g.code, controls: g.description }]);
    setMsgs([{ role: "bot", text: g.description ? `${g.title}. ${t.controls}: ${g.description}` : g.title }]);
    setGameId(g.id); setIsPublic(g.status === "public"); setView("game"); setRunKey((k) => k + 1);
  }

  function undo() {
    if (versions.length < 2) return;
    setVersions((v) => v.slice(0, -1));
    setRunKey((k) => k + 1);
  }

  function download() {
    if (!current) return;
    const blob = new Blob([current.code], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${current.title.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "mi-juego"}.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function save(): Promise<string | null> {
    if (!current) return null;
    setSaving(true);
    try {
      if (isPublic && gameId) {
        await publish({ data: { id: gameId, title: current.title, description: current.controls.slice(0, 300), category: "Juegos", code: current.code } });
      } else if (gameId) {
        const { error } = await supabase.from("isa_apps").update({ title: current.title, code: current.code, description: current.controls.slice(0, 300) }).eq("id", gameId);
        if (error) throw error;
      } else {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) throw new Error(en ? "Sign in to save." : "Inicia sesión para guardar.");
        const { data, error } = await supabase
          .from("isa_apps")
          .insert({ user_id: u.user.id, title: current.title.slice(0, 80), code: current.code, category: "Juegos", description: current.controls.slice(0, 300) })
          .select("id")
          .single();
        if (error) throw error;
        setGameId(data.id);
        void loadMine();
        toast.success(t.saved);
        return data.id;
      }
      void loadMine();
      toast.success(t.saved);
      return gameId;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function doPublish() {
    if (!current) return;
    const id = gameId ?? (await save());
    if (!id) return;
    try {
      await publish({ data: { id, title: pubName.trim().slice(0, 80), description: pubDesc.trim().slice(0, 300), category: "Juegos", code: current.code } });
      setIsPublic(true); setPubOpen(false); void loadMine();
      toast.success(t.publishedOk);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const fullscreen = () => { void stageRef.current?.requestFullscreen?.().catch(() => undefined); };
  const focusGame = () => frameRef.current?.focus();
  const label = (o: { label: string; en: string }) => (en ? o.en : o.label);

  return (
    <div className="gm">
      <header className="gm-top">
        <Link to="/" className="gm-back"><ArrowLeft /> {t.back}</Link>
        <h1><Gamepad2 aria-hidden="true" /> {t.title}</h1>
        <Link to="/apps" className="gm-link"><LayoutGrid /> {t.gallery}</Link>
      </header>

      <div className={`gm-body ${current || busy ? "gm-has-game" : ""}`}>
        <aside className="gm-side">
          {!current && !busy ? (
            <form className="gm-setup" onSubmit={(e) => { e.preventDefault(); void run(idea, true); }}>
              <label className="gm-field">
                <span className="gm-label">{t.step1}</span>
                <small>{t.step1Hint}</small>
                <textarea value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={t.placeholder} rows={4} maxLength={2000} />
              </label>
              <div className="gm-ideas">
                <span className="gm-mini">{t.ideas}</span>
                {GAME_IDEAS.map((g) => (
                  <button key={g.es} type="button" onClick={() => setIdea(en ? g.en : g.es)}>{en ? g.en : g.es}</button>
                ))}
              </div>
              <fieldset className="gm-field">
                <legend className="gm-label">{t.genre}</legend>
                <div className="gm-options">
                  {GAME_GENRES.map((g) => (
                    <button key={g.id} type="button" className={genre === g.id ? "on" : ""} aria-pressed={genre === g.id} onClick={() => setGenre(g.id)}>{label(g)}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="gm-field">
                <legend className="gm-label">{t.style}</legend>
                <div className="gm-options">
                  {GAME_STYLES.map((s) => (
                    <button key={s.id} type="button" className={style === s.id ? "on" : ""} aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>{label(s)}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="gm-field">
                <legend className="gm-label">{t.level}</legend>
                <div className="gm-segment">
                  {GAME_LEVELS.map((l) => (
                    <button key={l.id} type="button" className={level === l.id ? "on" : ""} aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>{label(l)}</button>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="gm-primary" disabled={idea.trim().length < 3}><Play /> {t.create}</button>
            </form>
          ) : (
            <section className="gm-workshop">
              <div className="gm-side-head">
                <span className="gm-label">{t.workshop}</span>
                <button type="button" className="gm-ghost" onClick={startNew} disabled={busy}>{t.newGame}</button>
              </div>
              <div className="gm-log" ref={logRef}>
                {msgs.map((m, i) => <p key={i} className={`gm-msg gm-${m.role}`}>{m.text}</p>)}
                {busy && <p className="gm-msg gm-bot gm-working">{t.building[busyStep % t.building.length]}…</p>}
              </div>
              {current && (
                <div className="gm-tweaks">
                  <span className="gm-mini">{t.tweakTitle}</span>
                  <div>
                    {GAME_TWEAKS.map((tw) => (
                      <button key={tw.es} type="button" disabled={busy} onClick={() => void run(en ? tw.en : tw.es, false)}>{en ? tw.en : tw.es}</button>
                    ))}
                  </div>
                </div>
              )}
              <form className="gm-compose" onSubmit={(e) => { e.preventDefault(); const c = change; setChange(""); void run(c, false); }}>
                <textarea
                  value={change}
                  onChange={(e) => setChange(e.target.value)}
                  placeholder={t.change}
                  rows={2}
                  maxLength={2000}
                  disabled={busy || !current}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); const c = change; setChange(""); void run(c, false); } }}
                />
                <button type="submit" className="gm-primary gm-icon-btn" aria-label={t.send} disabled={busy || !current || change.trim().length < 3}><Send /></button>
              </form>
            </section>
          )}

          <section className="gm-mine">
            <span className="gm-mini">{t.myGames}</span>
            {mine.length === 0 ? <p className="gm-empty-note">{t.noGames}</p> : (
              <ul>
                {mine.map((g) => (
                  <li key={g.id}>
                    <button type="button" disabled={busy} className={g.id === gameId ? "on" : ""} onClick={() => openMine(g)}>
                      <span>{g.title}</span>
                      <small>{g.status === "public" ? t.published : t.draft}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <main className="gm-stage-wrap">
          <div className="gm-toolbar">
            <strong className="gm-game-title">{current?.title ?? t.emptyTitle}</strong>
            <span className="gm-sp" />
            {current && <>
              <div className="gm-segment gm-segment-sm" role="tablist">
                <button type="button" role="tab" aria-selected={view === "game"} className={view === "game" ? "on" : ""} onClick={() => setView("game")}><Gamepad2 /> {t.game}</button>
                <button type="button" role="tab" aria-selected={view === "code"} className={view === "code" ? "on" : ""} onClick={() => setView("code")}><Code2 /> {t.code}</button>
              </div>
              <button type="button" className="gm-tool" title={t.restart} aria-label={t.restart} onClick={() => setRunKey((k) => k + 1)}><RotateCcw /></button>
              <button type="button" className="gm-tool" title={t.undo} aria-label={t.undo} disabled={versions.length < 2 || busy} onClick={undo}><Undo2 /></button>
              <button type="button" className="gm-tool" title={t.fullscreen} aria-label={t.fullscreen} onClick={fullscreen}><Expand /></button>
              <button type="button" className="gm-tool" title={t.download} aria-label={t.download} onClick={download}><Download /></button>
              <button type="button" className="gm-ghost" disabled={saving || busy} onClick={() => void save()}><Save /> {t.save}</button>
              {isPublic && gameId
                ? <button type="button" className="gm-ghost" onClick={() => void shareAppLink(gameId, current.title)}><Share2 /> {t.share}</button>
                : <button type="button" className="gm-primary" disabled={busy} onClick={() => { setPubName(current.title); setPubDesc(current.controls.slice(0, 300)); setPubOpen(true); }}><Upload /> {t.publish}</button>}
            </>}
          </div>

          <div className="gm-stage" ref={stageRef}>
            {busy && !current ? (
              <div className="gm-placeholder" aria-live="polite">
                <div className="gm-loader" aria-hidden="true"><span /><span /><span /></div>
                <p className="gm-place-title">{t.building[busyStep % t.building.length]}…</p>
                <p>{t.buildingNote}</p>
              </div>
            ) : !current ? (
              <div className="gm-placeholder">
                <p className="gm-place-title">{t.emptyTitle}</p>
                <ol>{t.emptySteps.map((s, i) => <li key={i}><span>{String(i + 1).padStart(2, "0")}</span>{s}</li>)}</ol>
              </div>
            ) : view === "code" ? (
              <pre className="gm-code"><code>{current.code}</code></pre>
            ) : (
              <>
                <iframe
                  key={runKey}
                  ref={frameRef}
                  title={current.title}
                  sandbox="allow-scripts"
                  srcDoc={current.code}
                  onLoad={focusGame}
                />
                {busy && <div className="gm-overlay" aria-live="polite"><div className="gm-loader" aria-hidden="true"><span /><span /><span /></div><p>{t.building[busyStep % t.building.length]}…</p></div>}
              </>
            )}
          </div>
          {current && view === "game" && <p className="gm-hint">{t.focusHint}</p>}
        </main>
      </div>

      {pubOpen && current && (
        <div className="gm-modal" role="dialog" aria-modal="true" aria-label={t.pubTitle} onClick={() => setPubOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <h2>{t.pubTitle}</h2>
            <label className="gm-field"><span className="gm-label">{t.pubName}</span><input value={pubName} maxLength={80} onChange={(e) => setPubName(e.target.value)} /></label>
            <label className="gm-field"><span className="gm-label">{t.pubDesc}</span><textarea value={pubDesc} maxLength={300} rows={3} onChange={(e) => setPubDesc(e.target.value)} /></label>
            <div className="gm-modal-actions">
              <button type="button" className="gm-ghost" onClick={() => setPubOpen(false)}>{t.cancel}</button>
              <button type="button" className="gm-primary" disabled={!pubName.trim()} onClick={() => void doPublish()}><Upload /> {t.publish}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

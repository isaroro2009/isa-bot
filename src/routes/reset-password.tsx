import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from '@/components/ui/button';
import { validatePassphrase } from '@/lib/auth-rules';
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import "../isabot.css";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "IsaBot — Restablecer contraseña" },
      {
        name: "description",
        content: "Crea una nueva contraseña para tu cuenta de IsaBot y vuelve a tu copiloto de IA creativa.",
      },
      { property: "og:title", content: "IsaBot — Restablecer contraseña" },
      { property: "og:description", content: "Define una nueva contraseña segura para entrar a IsaBot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const linkError = hash.get('error_description') || params.get('error_description');
    if (linkError) setError('El enlace venció o ya se usó. Pide uno nuevo en «Recuperar acceso».');
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (session && event === 'SIGNED_IN')) setRecovery(true);
    });
    void (async () => {
      const code = params.get('code');
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exErr && !linkError) setError('El enlace venció o ya se usó. Pide uno nuevo en «Recuperar acceso».');
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) setRecovery(true);
    })();
    return () => subscription.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!recovery) throw new Error('Abre el enlace de recuperación enviado a tu correo.');
      validatePassphrase(password);
      if (password !== confirmation) throw new Error('Las palabras clave no coinciden.');
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setDone(true);
      toast.success(t("reset.done"));
      setTimeout(() => navigate({ to: "/" }), 1200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("auth.genericError");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-emoji">🔑</div>
          <h1 className="auth-title">{t("reset.title")}</h1>
          <p className="auth-sub">{t("reset.sub")}</p>
        </div>

        <form onSubmit={submit} className="auth-form">
          <input
            type="password"
            placeholder={t("reset.newPassword")}
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
            autoComplete="new-password"
          />
          <input aria-label="Repetir palabra clave" type="password" className="auth-input" autoComplete="new-password" required value={confirmation} onChange={e => setConfirmation(e.target.value)} placeholder="Repite tu palabra clave" />
          {!recovery && <p role="status">Abre el enlace de recuperación enviado a tu correo para continuar. Si ya lo abriste y no avanza, <Link to="/auth" className="underline">pide uno nuevo</Link>.</p>}

          {error && <div className="auth-alert auth-alert-error">{error}</div>}
          {done && <div className="auth-alert auth-alert-info">{t("reset.done")}</div>}

          <Button type="submit" disabled={loading || !recovery} className="auth-submit-btn">
            {loading ? "..." : t("reset.save")}
          </Button>
        </form>

        <p className="auth-back">
          <Link to="/auth">{t("reset.back")}</Link>
        </p>
      </div>
    </div>
  );
}

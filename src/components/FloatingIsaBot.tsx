import { useState } from "react";
import avatarAsset from "@/assets/isabot-mascot-current.png.asset.json";
import { Button } from "@/components/ui/button";

const PHRASES = [
  "¡Tú puedes con todo hoy! 💜",
  "Recuerda tomar agua 💧",
  "Un pasito a la vez también es avanzar ✨",
  "¿Ya hiciste una pausa? Respira hondo 🌸",
  "Tu creatividad es tu superpoder 🎨",
  "Haz hoy algo que tu yo del futuro agradezca 🚀",
  "Celebra tus pequeños logros 🏆",
  "No olvides revisar tus tareas pendientes 📝",
];

export function FloatingIsaBot() {
  const [msg, setMsg] = useState<string | null>(null);
  const speak = () => {
    setMsg((cur) => {
      let next = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      if (next === cur) next = PHRASES[(PHRASES.indexOf(next) + 1) % PHRASES.length];
      return next;
    });
  };
  return (
    <div className="floating-isabot">
      {msg && (
        <div className="fib-bubble" role="status" onClick={() => setMsg(null)}>
          {msg}
        </div>
      )}
      <Button variant="ghost" type="button" className="fib-btn" onClick={speak} aria-label="IsaBot: dame una frase motivadora">
        <img src={avatarAsset.url} alt="IsaBot" draggable={false} />
      </Button>
    </div>
  );
}

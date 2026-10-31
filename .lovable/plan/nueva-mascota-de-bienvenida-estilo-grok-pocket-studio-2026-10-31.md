# Nueva mascota de bienvenida estilo "Grok / Pocket Studio"

Reemplazar la IsaBot rosa que aparece debajo de la bienvenida por una mascotica plana y minimalista (forma de gotita con orejitas, ojos negros grandes, boquita y rubor), como la de tu captura.

## Qué verás
- Una criatura simple dibujada (no foto), color pastel, que **sigue el ratón/dedo con los ojos**, parpadea sola y se "aplasta" al tocarla ("Tap to squish").
- Botón **Personalizar** que abre un panel con tres pestañas:
  - **Cara:** 6 estilos de ojos (rectángulos, puntos, círculos, felices ^^, cerrados, guiño), tamaño, separación y altura; 3 bocas (recta, sonrisa, ondulada ~) con tamaño; rubor encendido/apagado, estilo e intensidad.
  - **Cuerpo:** formas (conejito, gatito, gotita, osito), color del cuerpo con paleta pastel, accesorios/ropa simples (gorro, moño, bufanda, gafas).
  - **Estados:** feliz, sorprendida, dormida, enojada (para probar expresiones).
- Botones **Sorpréndeme** (combinación al azar), **Deshacer**, **Dibujar** (se conserva el lienzo para garabatear encima) y **Exportar PNG**.
- Se guarda por usuario como ahora, sin afectar chats.

## Qué se quita
- La imagen de IsaBot rosa en esa zona de bienvenida (la mascota del catálogo y de los chats no se toca, según tu regla de identidad).

## Detalles técnicos
- Reescribir `src/components/WelcomeMascot.tsx` como SVG paramétrico (sin imágenes), con estado de configuración serializado en localStorage por `userId` (nueva clave versionada; la anterior se ignora).
- Seguimiento de ojos con pointermove global y clamp del desplazamiento; parpadeo con intervalo aleatorio; squish con transform CSS.
- Panel con controles shadcn (Tabs, Slider, Switch) y tokens del tema en `welcome-mascot.css`.
- Exportar: serializar SVG + capa de dibujo a canvas → PNG.

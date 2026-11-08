import { z } from "zod";

export const DocumentEdit = z.object({
  mode: z.enum(["append", "replace", "replaceFragment"]),
  text: z.string().min(1),
  fragment: z.string().nullable(),
});

export function applyDocumentEdit(current: string, edit: z.infer<typeof DocumentEdit>) {
  let next: string;
  if (edit.mode === "append")
    next = current.trimEnd() ? `${current.trimEnd()}\n\n${edit.text}` : edit.text;
  else if (edit.mode === "replace") next = edit.text;
  else {
    if (!edit.fragment || !current.includes(edit.fragment))
      throw new Error("No encontré ese fragmento. El documento no se ha cambiado.");
    if (current.indexOf(edit.fragment) !== current.lastIndexOf(edit.fragment))
      throw new Error("El fragmento aparece varias veces; indica uno más preciso.");
    next = current.replace(edit.fragment, () => edit.text);
  }
  if (next.length > 200000)
    throw new Error("El documento supera el espacio disponible; no se ha cambiado.");
  return next;
}

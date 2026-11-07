import { expect, it } from "vitest";
import { applyCvProposal, cvStorageKey, emptyCv } from "./cv";
it("preserves identity, contact and original attachments when applying suggestions", () => {
  const original = { ...emptyCv, name: "Ana", contact: "ana@example.test", filePath: "owner/cv/original.pdf" };
  const result = applyCvProposal(original, { ...emptyCv, name: "Other", contact: "changed", summary: "Perfil corregido" });
  expect(result.name).toBe("Ana"); expect(result.contact).toBe("ana@example.test"); expect(result.filePath).toBe("owner/cv/original.pdf"); expect(result.summary).toBe("Perfil corregido");
});
it("isolates CV drafts by account", () => expect(cvStorageKey("ana")).not.toBe(cvStorageKey("bea")));
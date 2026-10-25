import { describe, it, expect } from "vitest";
import { findInappropriate } from "./content-filter";

describe("filtro infantil de IsaSpace", () => {
  it("bloquea contenido sexual aunque use acentos o números", () => {
    expect(findInappropriate("mira mi p0rn0")).not.toBeNull();
    expect(findInappropriate("Fotos DESNUDAS")).not.toBeNull();
  });
  it("bloquea insultos y violencia", () => {
    expect(findInappropriate("eres un malparido")).not.toBeNull();
    expect(findInappropriate("te voy a matar")).not.toBeNull();
  });
  it("permite contenido normal", () => {
    expect(findInappropriate("Terminé mi proyecto de astronomía 🚀")).toBeNull();
    expect(findInappropriate("Mi empaque de galletas")).toBeNull();
  });
});

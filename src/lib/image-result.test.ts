import { describe, expect, it } from "vitest";
import { imageFromResponse, imageErrorMessage } from "./image-result";

describe("image response handling", () => {
  it("reads the current model's image", () => expect(imageFromResponse({ choices: [{ message: { images: [{ image_url: { url: "data:image/png;base64,YQ==" } }] } }] })).toBe("data:image/png;base64,YQ=="));
  it("reads normalized image bytes", () => expect(imageFromResponse({ data: [{ b64_json: "YQ==" }] })).toBe("data:image/png;base64,YQ=="));
  it("never treats an empty or denied response as an image", () => expect(imageFromResponse({ error: { message: "denied" } })).toBeNull());
  it("preserves the safe denial message", () => expect(imageErrorMessage({ error: { message: "Acceso denegado" } }, 403)).toBe("Acceso denegado"));
});
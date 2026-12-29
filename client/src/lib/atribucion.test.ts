import { describe, expect, it } from "vitest";
import { fusionarLlegada } from "./atribucion";

describe("fusionarLlegada", () => {
  it("guarda el referrer y las utm de la primera página", () => {
    const params = new URLSearchParams("utm_source=newsletter&utm_medium=email&utm_campaign=marzo");
    expect(fusionarLlegada(null, "https://google.com/", params)).toEqual({
      referrer: "https://google.com/",
      utm_source: "newsletter",
      utm_medium: "email",
      utm_campaign: "marzo",
      landing: "",
      utm_term: "",
      utm_content: "",
    });
  });

  it("no pisa una llegada que ya estaba guardada", () => {
    const previa = {
      referrer: "https://google.com/",
      utm_source: "google",
      utm_medium: "organic",
      utm_campaign: "",
    };
    const params = new URLSearchParams("utm_source=otra");
    expect(fusionarLlegada(previa, "https://bing.com/", params)).toBe(previa);
  });
});

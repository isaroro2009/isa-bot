import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("daily news schedule", () => {
  it("schedules one daily run at 06:00 Colombia, which is 11:00 UTC", () => {
    const workflow = readFileSync(new URL("../../.github/workflows/daily-tech-news.yml", import.meta.url), "utf8");
    expect(workflow.match(/cron: '([^']+)'/)?.[1]).toBe("0 11 * * *");
  });
});
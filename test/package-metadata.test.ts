import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("package metadata", () => {
    it("declares the same license as the LICENSE file", () => {
        const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
            license: string;
        };
        const fromFile = readFileSync("LICENSE", "utf8")
            .split("\n")[0]
            .replace(/\s*license\s*$/i, "")
            .trim();

        expect(pkg.license).toBe(fromFile);
    });
});

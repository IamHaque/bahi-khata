import { describe, expect, it } from "vitest";
import { ilikeContains } from "../search";

// String.raw shows the exact characters sent
describe("ilikeContains", () => {
  it("quotes a plain term as a contains pattern", () => {
    expect(ilikeContains("asha")).toBe('"%asha%"');
    expect(ilikeContains("a,b (x)")).toBe('"%a,b (x)%"');
  });

  it("escapes LIKE wildcards and PostgREST quotes", () => {
    expect(ilikeContains("50%")).toBe(String.raw`"%50\\%%"`);
    expect(ilikeContains("a_b")).toBe(String.raw`"%a\\_b%"`);
    expect(ilikeContains('"x"')).toBe(String.raw`"%\"x\"%"`);
    expect(ilikeContains("\\")).toBe(String.raw`"%\\\\%"`);
  });

  it("sends a typed asterisk as a single-character wildcard", () => {
    expect(ilikeContains("a*b")).toBe('"%a_b%"');
  });
});

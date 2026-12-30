import { describe, expect, it } from "vitest";
import { searchCondition } from "../search";

// String.raw shows the exact characters sent
describe("searchCondition", () => {
  it("quotes a plain term as a contains pattern", () => {
    expect(searchCondition("name", "asha")).toBe('name.ilike."%asha%"');
    expect(searchCondition("name", "a,b (x)")).toBe('name.ilike."%a,b (x)%"');
  });

  it("escapes LIKE wildcards and PostgREST quotes", () => {
    expect(searchCondition("name", "50%")).toBe(String.raw`name.ilike."%50\\%%"`);
    expect(searchCondition("name", "a_b")).toBe(String.raw`name.ilike."%a\\_b%"`);
    expect(searchCondition("name", '"x"')).toBe(String.raw`name.ilike."%\"x\"%"`);
    expect(searchCondition("name", "\\")).toBe(String.raw`name.ilike."%\\\\%"`);
  });

  it("matches a typed asterisk literally, as a regular expression", () => {
    expect(searchCondition("name", "a*b")).toBe(String.raw`name.imatch."a\\*b"`);
    expect(searchCondition("note", "a.(*")).toBe(String.raw`note.imatch."a\\.\\(\\*"`);
  });
});

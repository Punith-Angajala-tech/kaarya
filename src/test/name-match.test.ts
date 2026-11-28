import { describe, expect, it } from "vitest";
import { matchRoster } from "@/lib/name-match";

const roster = [
  { id: "1", full_name: "Ramesh Kumar" },
  { id: "2", full_name: "Ramesh Babu" },
  { id: "3", full_name: "Lakshmi Devi" },
];

describe("roster name matching", () => {
  it("finds an exact full name", () => {
    expect(matchRoster("Lakshmi Devi", roster).map((r) => r.id)).toEqual(["3"]);
  });
  it("returns every worker sharing a spoken first name so the worker must choose", () => {
    expect(matchRoster("Ramesh", roster).map((r) => r.id).sort()).toEqual(["1", "2"]);
  });
  it("tolerates small recognition errors", () => {
    expect(matchRoster("Laxmi Devi", roster).map((r) => r.id)).toContain("3");
  });
  it("returns nothing for an unknown name", () => {
    expect(matchRoster("Suresh Reddy", roster)).toEqual([]);
  });
});

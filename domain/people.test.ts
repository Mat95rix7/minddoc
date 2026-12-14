import { describe, expect, it } from "vitest";
import { sortPeople } from "./people";

const person = (firstName: string, isChild: boolean) => ({ firstName, isChild });

describe("sortPeople", () => {
  it("place les adultes avant les enfants, puis trie par prénom", () => {
    const sorted = sortPeople([
      person("Léa", true),
      person("hugo", false),
      person("Camille", false),
      person("Émilie", true),
      person("Zoé", false),
    ]);

    expect(sorted.map((p) => p.firstName)).toEqual(["Camille", "hugo", "Zoé", "Émilie", "Léa"]);
  });

  it("ne modifie pas le tableau d'origine", () => {
    const input = [person("Zoé", false), person("Alice", false)];
    sortPeople(input);
    expect(input.map((p) => p.firstName)).toEqual(["Zoé", "Alice"]);
  });
});

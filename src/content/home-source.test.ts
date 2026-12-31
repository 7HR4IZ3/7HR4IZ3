import { describe, expect, it } from "vitest";
import { homeSource, projectNamed, readSource } from "@/content/home-source";

describe("the editable home page", () => {
  it("reads its own source with nothing left over", () => {
    const { blocks, problems } = readSource(homeSource);
    expect(problems).toEqual([]);
    expect(blocks[0].tag).toBe("Headline");
    expect(blocks.at(-1)?.tag).toBe("Contact");
    for (const block of blocks.filter((item) => item.tag === "Project")) expect(projectNamed(block.props.name ?? ""), block.props.name).toBeTruthy();
  });

  it("keeps every other piece when one is broken", () => {
    const { blocks, problems } = readSource(homeSource.replace("</Headline>", ""));
    expect(problems.length).toBeGreaterThan(0);
    expect(blocks.length).toBeGreaterThan(3);
  });
});

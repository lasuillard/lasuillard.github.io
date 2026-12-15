import { makeToc, type TreeNode, type TreeSource } from "#lib/toc.js";
import { describe, expect, it } from "vitest";

/**
 * Helper to create string heading TreeSource items for makeToc tests.
 * @param headings Ordered list of heading levels (e.g. ["H1", "H2"]).
 * @returns Array of TreeSource items.
 */
function toTreeSources(headings: string[]): TreeSource<string, string>[] {
  return headings.map((v) => ({
    data: v,
    compare(other: TreeSource<string, string>): number {
      return this.data < other.data ? -1 : this.data === other.data ? 0 : 1;
    },
    toNode() {
      return {
        data: this.data,
        children: [],
      };
    },
  }));
}

describe(makeToc, () => {
  it("leaves root children empty for empty heading list", () => {
    const root: TreeNode<string> = { data: "H0", children: [] };
    makeToc(root, toTreeSources([]));
    expect(root.children).toEqual([]);
  });

  it("handles a single heading", () => {
    const root: TreeNode<string> = { data: "H0", children: [] };
    makeToc(root, toTreeSources(["H2"]));
    expect(root.children).toEqual([{ data: "H2", children: [] }]);
  });

  it("keeps flat same-level headings as siblings", () => {
    const root: TreeNode<string> = { data: "H0", children: [] };
    makeToc(root, toTreeSources(["H2", "H2", "H2"]));
    expect(root.children).toEqual([
      { data: "H2", children: [] },
      { data: "H2", children: [] },
      { data: "H2", children: [] },
    ]);
  });

  it("handles skipped heading levels (H1 -> H5 -> H2)", () => {
    const root: TreeNode<string> = { data: "H0", children: [] };
    makeToc(root, toTreeSources(["H1", "H5", "H2"]));
    expect(root.children).toEqual([
      {
        data: "H1",
        children: [
          { data: "H5", children: [] },
          { data: "H2", children: [] },
        ],
      },
    ]);
  });

  it("builds nested TOC tree from complex heading sequence", () => {
    const arr = [
      "H1",
      "H1",
      "H4",
      "H3",
      "H2",
      "H3",
      "H2",
      "H1",
      "H3",
      "H4",
      "H5",
      "H2",
      "H6",
    ];

    const root: TreeNode<string> = {
      data: "H0",
      children: [],
    };
    makeToc(root, toTreeSources(arr));

    /*
      H0(-1) -- Dummy root
      ├ H1(0)
      ├ H1(1)
      │ ├ H4(2)
      │ ├ H3(3)
      │ ├ H2(4)
      │ │ └ H3(5)
      │ └ H2(6)
      └ H1(7)
        ├ H3(8)
        │ └ H4(9)
        │   └ H5(10)
        └ H2(11)
          └ H6(12)
    */
    expect(root).toEqual({
      // Dummy root
      data: "H0",
      children: [
        {
          data: "H1",
          children: [],
        },
        {
          data: "H1",
          children: [
            {
              data: "H4",
              children: [],
            },
            {
              data: "H3",
              children: [],
            },
            {
              data: "H2",
              children: [
                {
                  data: "H3",
                  children: [],
                },
              ],
            },
            {
              data: "H2",
              children: [],
            },
          ],
        },
        {
          data: "H1",
          children: [
            {
              data: "H3",
              children: [
                {
                  data: "H4",
                  children: [
                    {
                      data: "H5",
                      children: [],
                    },
                  ],
                },
              ],
            },
            {
              data: "H2",
              children: [
                {
                  data: "H6",
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    });
  });
});

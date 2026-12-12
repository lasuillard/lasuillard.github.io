import { MetadataSchema, PostSchema } from "#lib/post.js";
import { describe, expect, it } from "vitest";

const baseMetadata = {
  id: 1,
  title: "Coke and Cider",
  slug: "coke-and-cider",
  publicationDate: "2020-04-13",
  preview: "/lorem-ipsum.png",
  summary:
    "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
  tags: ["beverage", "review"],
};

describe("PostSchema", () => {
  it("parses given JSON object class", () => {
    expect(
      PostSchema.parse({
        metadata: baseMetadata,
        content: "Polar bear",
      }),
    ).toEqual({
      metadata: {
        id: "1",
        title: "Coke and Cider",
        slug: "coke-and-cider",
        publicationDate: new Date("2020-04-13T12:00:00+09:00"),
        preview: "/lorem-ipsum.png",
        summary:
          "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
        tags: ["beverage", "review"],
      },
      content: "Polar bear",
    });
  });

  it("defaults preview to /no-image.svg and allows optional slug to be omitted", () => {
    const parsed = MetadataSchema.parse({
      id: "abc123",
      title: "Minimal Post",
      publicationDate: "2024-01-01",
      summary: "Minimal summary",
      tags: [],
    });

    expect(parsed.preview).toBe("/no-image.svg");
    expect(parsed.slug).toBeUndefined();
    expect(parsed.series).toBeUndefined();
    expect(parsed.changelog).toBeUndefined();
  });

  it("parses post metadata including optional series field", () => {
    expect(
      PostSchema.parse({
        metadata: {
          id: 2,
          title: "Fanta and Sprite",
          slug: "fanta-and-sprite",
          publicationDate: "2021-05-14",
          preview: "/sprite.png",
          summary: "Another review.",
          tags: ["beverage"],
          series: "Soda Chronicles",
        },
        content: "Yummy",
      }),
    ).toEqual({
      metadata: {
        id: "2",
        title: "Fanta and Sprite",
        slug: "fanta-and-sprite",
        publicationDate: new Date("2021-05-14T12:00:00+09:00"),
        preview: "/sprite.png",
        summary: "Another review.",
        tags: ["beverage"],
        series: "Soda Chronicles",
      },
      content: "Yummy",
    });
  });

  it("parses post metadata including optional changelog field", () => {
    expect(
      PostSchema.parse({
        metadata: {
          id: 3,
          title: "Dr Pepper",
          slug: "dr-pepper",
          publicationDate: "2022-06-15",
          preview: "/dr-pepper.png",
          summary: "Spicy soda review.",
          tags: ["beverage"],
          changelog: [
            {
              date: "2023-01-01",
              message: "Updated flavor notes.",
            },
          ],
        },
        content: "Tastes unique",
      }),
    ).toEqual({
      metadata: {
        id: "3",
        title: "Dr Pepper",
        slug: "dr-pepper",
        publicationDate: new Date("2022-06-15T12:00:00+09:00"),
        preview: "/dr-pepper.png",
        summary: "Spicy soda review.",
        tags: ["beverage"],
        changelog: [
          {
            date: new Date("2023-01-01T12:00:00+09:00"),
            message: "Updated flavor notes.",
          },
        ],
      },
      content: "Tastes unique",
    });
  });

  it("preserves explicit timezone-aware timestamps in publicationDate and changelog", () => {
    expect(
      PostSchema.parse({
        metadata: {
          id: 4,
          title: "Mountain Dew",
          slug: "mountain-dew",
          publicationDate: "2023-08-01T18:30:00+09:00",
          preview: "/dew.png",
          summary: "Citrus soda review.",
          tags: ["beverage"],
          changelog: [
            {
              date: "2023-08-05T09:15:00+09:00",
              message: "Added caffeine notes.",
            },
          ],
        },
        content: "Refreshing",
      }),
    ).toEqual({
      metadata: {
        id: "4",
        title: "Mountain Dew",
        slug: "mountain-dew",
        publicationDate: new Date("2023-08-01T18:30:00+09:00"),
        preview: "/dew.png",
        summary: "Citrus soda review.",
        tags: ["beverage"],
        changelog: [
          {
            date: new Date("2023-08-05T09:15:00+09:00"),
            message: "Added caffeine notes.",
          },
        ],
      },
      content: "Refreshing",
    });
  });

  it("preserves explicit Date instances without modifying their timestamps", () => {
    const utcMidnight = new Date("2023-08-01T00:00:00.000Z");
    expect(
      PostSchema.parse({
        metadata: {
          id: 5,
          title: "Sprite Zero",
          slug: "sprite-zero",
          publicationDate: utcMidnight,
          preview: "/sprite-zero.png",
          summary: "Zero sugar soda.",
          tags: ["beverage"],
        },
        content: "Crisp",
      }),
    ).toEqual({
      metadata: {
        id: "5",
        title: "Sprite Zero",
        slug: "sprite-zero",
        publicationDate: utcMidnight,
        preview: "/sprite-zero.png",
        summary: "Zero sugar soda.",
        tags: ["beverage"],
      },
      content: "Crisp",
    });
  });

  it.each(["", "-invalid", "!bang", "한글"])(
    "rejects invalid non-alphanumeric id %j",
    (invalidId) => {
      const result = MetadataSchema.safeParse({
        ...baseMetadata,
        id: invalidId,
      });
      expect(result.success).toBe(false);
    },
  );

  it.each(["title", "summary", "tags", "publicationDate"] as const)(
    "rejects metadata missing required field %s",
    (field) => {
      const candidate: Record<string, unknown> = { ...baseMetadata };
      delete candidate[field];
      expect(MetadataSchema.safeParse(candidate).success).toBe(false);
    },
  );

  it("rejects posts missing content or containing invalid dates", () => {
    expect(PostSchema.safeParse({ metadata: baseMetadata }).success).toBe(
      false,
    );
    expect(
      MetadataSchema.safeParse({
        ...baseMetadata,
        publicationDate: "not-a-date",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown keys via strict() on both MetadataSchema and PostSchema", () => {
    expect(
      MetadataSchema.safeParse({
        ...baseMetadata,
        unexpectedField: true,
      }).success,
    ).toBe(false);

    expect(
      PostSchema.safeParse({
        metadata: baseMetadata,
        content: "Body",
        extraRootKey: 123,
      }).success,
    ).toBe(false);
  });
});

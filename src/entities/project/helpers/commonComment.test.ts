import { describe, expect, it } from "vitest";
import type { ICreatePostForm } from "../types/createPost";
import {
  COMMON_COMMENT_MARKER as M,
  LEGACY_COMMON_COMMENT_MARKER as LEGACY,
  findCommonComment,
  formatCommentForDisplay,
  hasTooLongMergedComment,
  mergeCommonComment,
  stripCommonComment,
  withCommonComment,
  withCommonCommentPreview,
  withoutCommonComment,
} from "./commonComment";

describe("mergeCommonComment", () => {
  it("без общего комментария возвращает свой как есть", () => {
    expect(mergeCommonComment("свой", "")).toBe("свой");
    expect(mergeCommonComment("свой", "   ")).toBe("свой");
    expect(mergeCommonComment(undefined, undefined)).toBeUndefined();
  });

  it("без своего комментария ставит метку и общий", () => {
    expect(mergeCommonComment(undefined, "  общий ")).toBe(`${M}общий`);
    expect(mergeCommonComment("", "общий")).toBe(`${M}общий`);
    expect(mergeCommonComment(null, "общий")).toBe(`${M}общий`);
  });

  it("дописывает общий к своему через метку, не затирая свой", () => {
    expect(mergeCommonComment("свой\n", "общий")).toBe(`свой\n\n${M}общий`);
  });

  it("не дублирует, если общий уже пришит", () => {
    const merged = `свой\n\n${M}общий`;
    expect(mergeCommonComment(merged, "общий")).toBe(merged);
  });

  it("дописывает, даже если общий текст просто встречается в своём", () => {
    expect(mergeCommonComment("промокод ABC", "ABC")).toBe(
      `промокод ABC\n\n${M}ABC`,
    );
  });
});

describe("findCommonComment", () => {
  it("находит общий, одинаковый у всех постов", () => {
    expect(
      findCommonComment([
        `свой 1\n\n${M}общий`,
        `${M}общий`,
        `другой\nмногострочный\n\n${M}общий`,
      ]),
    ).toBe("общий");
  });

  it("нет общего, если хотя бы у одного поста его нет или он другой", () => {
    expect(
      findCommonComment([`свой\n\n${M}общий`, "без метки"]),
    ).toBeUndefined();
    expect(findCommonComment([`${M}общий`, undefined])).toBeUndefined();
    expect(findCommonComment([`${M}общий 1`, `${M}общий 2`])).toBeUndefined();
    expect(findCommonComment([])).toBeUndefined();
  });

  it("«----», набранный руками, разделителем не считается (1a)", () => {
    const sent = mergeCommonComment("Условия:\n----\nбез мата", "промо");
    const common = findCommonComment([sent]);
    expect(common).toBe("промо");
    expect(stripCommonComment(sent, common)).toBe("Условия:\n----\nбез мата");
  });

  it("старые комментарии без метки не разбираются (1b, 2)", () => {
    expect(
      findCommonComment(["Текст\n----\nХэштеги", "Текст\n----\nХэштеги"]),
    ).toBeUndefined();
    expect(
      findCommonComment(["Купон -10%\n----\nНе упоминать конкурентов"]),
    ).toBeUndefined();
  });

  it("туда-обратно: merge → find → strip возвращает исходное", () => {
    const owns = ["свой 1", "", undefined, "много\nстрок"];
    const merged = owns.map((own) => mergeCommonComment(own, "общий"));
    const common = findCommonComment(merged);
    expect(common).toBe("общий");
    expect(merged.map((c) => stripCommonComment(c, common))).toEqual([
      "свой 1",
      undefined,
      undefined,
      "много\nстрок",
    ]);
  });
});

describe("stripCommonComment", () => {
  it("пустой свой комментарий — undefined, а не пустая строка (7)", () => {
    expect(stripCommonComment(`${M}общий`, "общий")).toBeUndefined();
  });

  it("разбирает проекты с прежней span-меткой", () => {
    expect(
      findCommonComment([`свой\n\n${LEGACY}общий`, `${LEGACY}общий`]),
    ).toBe("общий");
    expect(stripCommonComment(`свой\n\n${LEGACY}общий`, "общий")).toBe("свой");
  });

  it("на бэк пишет только тире, без span", () => {
    expect(mergeCommonComment("свой", "общий")).toBe("свой\n\n------общий");
  });

  it("если общий не распознан — вычищает метку, текст сохраняет", () => {
    expect(stripCommonComment(`свой\n\n${M}старый общий`, undefined)).toBe(
      "свой\n\nстарый общий",
    );
  });
});

describe("withoutCommonComment / withCommonComment", () => {
  it("снимает общий с постов формы и не мутирует исходные", () => {
    const posts = [
      { order_id: "a", comment: `${M}общий` },
      { order_id: "b", comment: `свой\n\n${M}общий` },
    ];
    expect(withoutCommonComment(posts, "общий").map((p) => p.comment)).toEqual([
      undefined,
      "свой",
    ]);
    expect(posts[1].comment).toBe(`свой\n\n${M}общий`);
  });

  it("без общего комментария withCommonComment возвращает тот же массив", () => {
    const posts = [{ order_id: "a", comment: "свой" }];
    expect(withCommonComment(posts, "")).toBe(posts);
  });
});

describe("withCommonCommentPreview", () => {
  it("отдаёт готовый текст без метки в обоих режимах, остальное не трогает", () => {
    const form = {
      commonComment: "общий",
      isMultiPost: true,
      selectedMultiPostId: "b",
      posts: [{ platform: 1, post_type: 4, comment: "свой" }],
      multiposts: [
        { order_id: "a", platform: 1, comment: "свой а" },
        { order_id: "b", platform: 1 },
      ],
    } as unknown as ICreatePostForm;

    const preview = withCommonCommentPreview(form);

    expect(preview.posts?.[0].comment).toBe("свой\n\nобщий");
    expect(preview.multiposts?.map((p) => [p.order_id, p.comment])).toEqual([
      ["a", "свой а\n\nобщий"],
      ["b", "общий"],
    ]);
    expect(preview.selectedMultiPostId).toBe("b");
    // сама форма не изменилась
    expect(form.multiposts?.[1]).not.toHaveProperty("comment");
  });
});

describe("formatCommentForDisplay", () => {
  it("на экране метки нет: свой, пустая строка, общий", () => {
    expect(formatCommentForDisplay(`свой\n\n${M}общий`)).toBe("свой\n\nобщий");
    expect(formatCommentForDisplay(`${M}общий`)).toBe("общий");
    expect(formatCommentForDisplay(`свой\n\n${LEGACY}общий`)).toBe(
      "свой\n\nобщий",
    );
    expect(formatCommentForDisplay("обычный")).toBe("обычный");
    expect(formatCommentForDisplay(undefined)).toBe("");
  });
});

describe("hasTooLongMergedComment", () => {
  it("считает длину того, что реально уйдёт на бэк, вместе с меткой", () => {
    const sentLength = `12\n\n${M}678`.length;
    expect(
      hasTooLongMergedComment([{ comment: "12" }], "678", sentLength - 1),
    ).toBe(true);
    expect(
      hasTooLongMergedComment([{ comment: "12" }], "678", sentLength),
    ).toBe(false);
  });
});

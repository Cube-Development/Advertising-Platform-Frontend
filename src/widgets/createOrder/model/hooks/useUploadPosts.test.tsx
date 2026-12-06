import { ICreatePostForm } from "@entities/project";
import { COMMON_COMMENT_MARKER as M } from "@entities/project/helpers/commonComment";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useUploadPosts } from "./useUploadPosts";

const ok = () => ({ unwrap: () => Promise.resolve({ success: true }) });
const createPost = vi.fn(ok);
const createUniquePost = vi.fn(ok);

// Настоящие хелперы склейки и групп, мутации — подменены
vi.mock("@entities/project", async () => ({
  ...(await import("@entities/project/helpers/commonComment")),
  ...(await import("@entities/project/helpers/multipostGroup")),
  useCreatePostMutation: () => [createPost],
  useCreateUniquePostMutation: () => [createUniquePost],
}));

vi.mock("@shared/ui", () => ({ useToast: () => ({ toast: vi.fn() }) }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const upload = async (form: Partial<ICreatePostForm>) => {
  const { result } = renderHook(() => useUploadPosts());
  await act(() =>
    result.current.uploadPosts(form as ICreatePostForm, "project-1"),
  );
};

const sentComments = (mock: typeof createPost) =>
  mock.mock.calls.map(
    (call) => (call as unknown as [{ comment?: string }])[0].comment,
  );

describe("useUploadPosts: общий комментарий уходит на бэк с переносами", () => {
  beforeEach(() => {
    createPost.mockClear();
    createUniquePost.mockClear();
  });

  test("один пост для всех: свой + общий через метку", async () => {
    await upload({
      isMultiPost: false,
      commonComment: "общий",
      posts: [
        { platform: 1, post_type: 4, comment: "свой" },
        { platform: 3, post_type: 3 },
      ],
    });

    expect(sentComments(createPost)).toEqual([
      `свой\n\n${M}общий`,
      `${M}общий`,
    ]);
  });

  test("уникальные посты: одна отправка на группу, переносы на месте", async () => {
    await upload({
      isMultiPost: true,
      commonComment: "общий",
      multiposts: [
        { order_id: "a", post_group_id: "g1", comment: "свой" },
        { order_id: "b", post_group_id: "g1", comment: "свой" },
        { order_id: "c", post_group_id: "c" },
      ],
    });

    expect(sentComments(createUniquePost)).toEqual([
      `свой\n\n${M}общий`,
      `${M}общий`,
    ]);
    expect(
      createUniquePost.mock.calls.map(
        (call) => (call as unknown as [{ orders: string[] }])[0].orders,
      ),
    ).toEqual([["a", "b"], ["c"]]);
  });

  test("без общего комментария уходит только свой", async () => {
    await upload({
      isMultiPost: false,
      commonComment: "",
      posts: [{ platform: 1, post_type: 4, comment: "свой" }],
    });

    expect(sentComments(createPost)).toEqual(["свой"]);
  });
});

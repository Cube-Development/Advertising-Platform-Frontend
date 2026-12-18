import type {
  ICreatePost,
  ICreatePostForm,
  IManagerOrderPost,
} from "@entities/project";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useGetUniquePosts } from "./useGetUniquePosts";
import { useGetUniversalPosts } from "./useGetUniversalPosts";

const downloadAllFiles = vi.fn(async () => [] as File[]);

// Настоящие enum-ы без баррелей сущностей (они тянут UI)
vi.mock("@entities/platform", async () => ({
  ...(await import("@entities/platform/config/config")),
}));
vi.mock("@entities/project", async () => ({
  ...(await import("@entities/project/config/createPostData")),
}));
vi.mock("../helpers", async () => ({
  ...(await import("../helpers/getPostsHydrationKey")),
  downloadAllFiles: () => downloadAllFiles(),
}));

const TG = 1;
const TG_POST = 4;
const IG = 3;
const FEED = 3;
const UNIVERSAL = 1;
const UNIQUE = 2;
const TEXT = 1;
const PHOTO = 2;

const backPost = (
  id: string,
  match_type: number,
  platform: number,
  post_type: number,
  content: string,
  order_ids: string[] = [],
): IManagerOrderPost =>
  ({
    id,
    match_type,
    platform,
    post_type,
    comment: "",
    orders: order_ids.map((order_id) => ({ order_id, channel_name: "" })),
    files: [
      { content_type: TEXT, content },
      { content_type: PHOTO, content: `${id}.jpg` },
    ],
  }) as IManagerOrderPost;

type Props = {
  form: Partial<ICreatePostForm>;
  posts: IManagerOrderPost[];
};

beforeEach(() => {
  downloadAllFiles.mockClear();
});

describe("useGetUniversalPosts — посты с бэка не затирают правки", () => {
  const renderUniversal = (initial: Props) =>
    renderHook(
      ({ form, posts }: Props) =>
        useGetUniversalPosts({
          form: form as ICreatePostForm,
          posts,
          skip: !form.posts?.length || !posts.length,
        }),
      { initialProps: initial },
    );

  const telegramSlot: ICreatePost = { platform: TG, post_type: TG_POST };
  const feedSlot: ICreatePost = { platform: IG, post_type: FEED };
  const posts = [backPost("p1", UNIVERSAL, TG, TG_POST, "с бэка")];

  test("слоты появились на маунте — пост подтягивается с бэка", async () => {
    const { result, rerender } = renderUniversal({
      form: { posts: [] },
      posts,
    });

    rerender({ form: { posts: [telegramSlot] }, posts });

    await waitFor(() =>
      expect(result.current.data?.[0]?.text?.[0]?.content).toBe("с бэка"),
    );
    expect(downloadAllFiles).toHaveBeenCalledTimes(1);
  });

  test("слоты пересобрали (смена формата) — повторной загрузки нет", async () => {
    const { result, rerender } = renderUniversal({
      form: { posts: [] },
      posts,
    });
    rerender({ form: { posts: [telegramSlot] }, posts });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const hydrated = result.current.data;
    downloadAllFiles.mockClear();

    rerender({ form: { posts: [telegramSlot, feedSlot] }, posts });

    expect(downloadAllFiles).not.toHaveBeenCalled();
    expect(result.current.data).toBe(hydrated);
  });

  test("с бэка пришли другие посты — загружаем заново", async () => {
    const { result, rerender } = renderUniversal({
      form: { posts: [] },
      posts,
    });
    rerender({ form: { posts: [telegramSlot] }, posts });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({
      form: { posts: [telegramSlot] },
      posts: [backPost("p2", UNIVERSAL, TG, TG_POST, "обновлён")],
    });

    await waitFor(() =>
      expect(result.current.data?.[0]?.text?.[0]?.content).toBe("обновлён"),
    );
  });
});

describe("useGetUniquePosts — посты с бэка не затирают правки", () => {
  const renderUnique = (initial: Props) =>
    renderHook(
      ({ form, posts }: Props) =>
        useGetUniquePosts({
          form: form as ICreatePostForm,
          posts,
          skip: !form.multiposts?.length || !posts.length,
        }),
      { initialProps: initial },
    );

  const slot = (order_id: string): ICreatePost => ({
    order_id,
    platform: TG,
    post_type: TG_POST,
    post_group_id: order_id,
  });
  const posts = [backPost("p1", UNIQUE, TG, TG_POST, "с бэка", ["a"])];

  test("слоты появились на маунте — пост заказа подтягивается с бэка", async () => {
    const { result, rerender } = renderUnique({
      form: { multiposts: [] },
      posts,
    });

    rerender({ form: { multiposts: [slot("a")] }, posts });

    await waitFor(() =>
      expect(result.current.data?.[0]?.text?.[0]?.content).toBe("с бэка"),
    );
    expect(result.current.isMultiPost).toBe(true);
  });

  test("число постов изменилось (новый или удалённый заказ) — повторной загрузки нет", async () => {
    const { result, rerender } = renderUnique({
      form: { multiposts: [] },
      posts,
    });
    rerender({ form: { multiposts: [slot("a")] }, posts });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    const hydrated = result.current.data;
    downloadAllFiles.mockClear();

    rerender({ form: { multiposts: [slot("a"), slot("b")] }, posts });

    expect(downloadAllFiles).not.toHaveBeenCalled();
    expect(result.current.data).toBe(hydrated);
  });
});

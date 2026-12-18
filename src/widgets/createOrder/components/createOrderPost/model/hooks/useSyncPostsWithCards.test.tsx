import type {
  ICreatePost,
  ICreatePostForm,
  IFile,
  IPostChannel,
} from "@entities/project";
import { renderHook } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, test, vi } from "vitest";
import { useSyncPostsWithCards } from "./useSyncPostsWithCards";

// Настоящий список платформ без барреля сущности (он тянет UI)
vi.mock("@entities/platform", async () => ({
  ...(await import("@entities/platform/config/config")),
}));

const TG = 1;
const IG = 3;
const STORIES = 2;
const FEED = 3;
const TG_POST = 4;

const card = (id: string, platform: number, post_type: number) =>
  ({ id, platform, post_type }) as IPostChannel;

const text = (content: string) => [{ content } as IFile];

/** Шаг поста как на экране: форма + синхронизация с заказами */
const renderStep = (cards: IPostChannel[], values: Partial<ICreatePostForm>) =>
  renderHook(
    ({ cards }: { cards: IPostChannel[] }) => {
      const form = useForm<ICreatePostForm>({
        defaultValues: values as ICreatePostForm,
      });
      useSyncPostsWithCards({
        cards,
        getValues: form.getValues,
        setValue: form.setValue,
      });
      return form;
    },
    { initialProps: { cards } },
  );

const stories: ICreatePost = {
  platform: IG,
  post_type: STORIES,
  text: text("сторис"),
};
const telegram: ICreatePost = {
  platform: TG,
  post_type: TG_POST,
  text: text("телеграм"),
};

describe("useSyncPostsWithCards — обычные посты", () => {
  test("первый рендер ничего не трогает: посты собирает сам шаг", () => {
    const cards = [card("a", IG, STORIES)];
    const { result } = renderStep(cards, { posts: [stories] });

    expect(result.current.getValues("posts")).toEqual([stories]);
  });

  test("заказы перезапросили без изменений — введённое не трогаем", () => {
    const cards = [card("a", IG, STORIES), card("b", TG, TG_POST)];
    const { result, rerender } = renderStep(cards, {
      posts: [stories, telegram],
    });
    const edited = { ...stories, text: text("правка пользователя") };
    result.current.setValue("posts", [edited, telegram]);

    rerender({ cards: [card("a", IG, STORIES), card("b", TG, TG_POST)] });

    expect(result.current.getValues("posts")).toEqual([edited, telegram]);
  });

  test("единственный заказ сменил сторис на ленту — пост переезжает, вкладка тоже", () => {
    const { result, rerender } = renderStep(
      [card("a", IG, STORIES), card("b", TG, TG_POST)],
      {
        posts: [stories, telegram],
        platformFilter: { id: IG } as ICreatePostForm["platformFilter"],
        selectedPostType: STORIES,
      },
    );

    rerender({ cards: [card("a", IG, FEED), card("b", TG, TG_POST)] });

    // Порядок слотов — порядок заказов (бэк их сортирует)
    expect(result.current.getValues("posts")).toEqual([
      { platform: IG, post_type: FEED, text: text("сторис") },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ]);
    expect(result.current.getValues("selectedPostType")).toBe(FEED);
  });

  test("у сторис остались заказы — сторис на месте, лента получает копию поста", () => {
    const { result, rerender } = renderStep(
      [card("a", IG, STORIES), card("b", IG, STORIES)],
      {
        posts: [stories],
        platformFilter: { id: IG } as ICreatePostForm["platformFilter"],
        selectedPostType: STORIES,
      },
    );

    rerender({ cards: [card("a", IG, FEED), card("b", IG, STORIES)] });

    expect(result.current.getValues("posts")).toEqual([
      { ...stories, post_type: FEED },
      stories,
    ]);
    // Выбранный тип ещё есть у платформы — вкладку не переключаем
    expect(result.current.getValues("selectedPostType")).toBe(STORIES);
  });

  test("заказ удалён — пост его типа убирается, остальные на месте", () => {
    const { result, rerender } = renderStep(
      [card("a", IG, STORIES), card("b", TG, TG_POST)],
      {
        posts: [stories, telegram],
        platformFilter: { id: TG } as ICreatePostForm["platformFilter"],
        selectedPostType: TG_POST,
      },
    );

    rerender({ cards: [card("b", TG, TG_POST)] });

    expect(result.current.getValues("posts")).toEqual([telegram]);
  });

  test("у выбранной платформы не осталось заказов — переключаемся на оставшуюся", () => {
    const { result, rerender } = renderStep(
      [card("a", IG, STORIES), card("b", TG, TG_POST)],
      {
        posts: [stories, telegram],
        platformFilter: { id: IG } as ICreatePostForm["platformFilter"],
        selectedPostType: STORIES,
      },
    );

    rerender({ cards: [card("b", TG, TG_POST)] });

    expect(result.current.getValues("platformFilter")?.id).toBe(TG);
    expect(result.current.getValues("selectedPostType")).toBe(TG_POST);
  });
});

describe("useSyncPostsWithCards — уникальные посты", () => {
  const multipost = (
    order_id: string,
    platform: number,
    post_type: number,
    post_group_id = order_id,
  ): ICreatePost => ({
    order_id,
    platform,
    post_type,
    post_group_id,
    text: text(`пост ${order_id}`),
  });

  test("заказ сменил тип — пост остаётся, выходит из группы, выбор переходит", () => {
    const { result, rerender } = renderStep(
      [card("a", IG, STORIES), card("b", IG, STORIES)],
      {
        isMultiPost: true,
        multiposts: [
          multipost("a", IG, STORIES, "group"),
          multipost("b", IG, STORIES, "group"),
        ],
        platformFilter: { id: IG } as ICreatePostForm["platformFilter"],
        selectedPostType: STORIES,
        selectedMultiPostId: "a",
      },
    );

    rerender({ cards: [card("a", IG, FEED), card("b", IG, STORIES)] });

    expect(result.current.getValues("multiposts")).toEqual([
      { ...multipost("a", IG, FEED, "a"), text: text("пост a") },
      multipost("b", IG, STORIES, "group"),
    ]);
    expect(result.current.getValues("selectedMultiPostId")).toBe("b");
  });

  test("заказ удалён — его пост убирается, выбор переходит на оставшийся", () => {
    const { result, rerender } = renderStep(
      [card("a", TG, TG_POST), card("b", TG, TG_POST)],
      {
        isMultiPost: true,
        multiposts: [multipost("a", TG, TG_POST), multipost("b", TG, TG_POST)],
        platformFilter: { id: TG } as ICreatePostForm["platformFilter"],
        selectedPostType: TG_POST,
        selectedMultiPostId: "a",
      },
    );

    rerender({ cards: [card("b", TG, TG_POST)] });

    expect(result.current.getValues("multiposts")).toEqual([
      multipost("b", TG, TG_POST),
    ]);
    expect(result.current.getValues("selectedMultiPostId")).toBe("b");
  });
});

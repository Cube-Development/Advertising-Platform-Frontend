import type { ICreatePost, IFile, IPostChannel } from "@entities/project";
import { describe, expect, test } from "vitest";
import {
  syncPostSelection,
  syncUniquePosts,
  syncUniversalPosts,
} from "./syncFormPosts";

const IG = 2;
const STORIES = 2;
const FEED = 3;
const TG = 1;
const TG_POST = 4;

const card = (id: string, platform: number, post_type: number) =>
  ({ id, platform, post_type }) as IPostChannel;

const text = (content: string) => [{ content } as IFile];

describe("syncUniversalPosts — смена формата и удаление заказа", () => {
  test("заказы не менялись — посты формы те же", () => {
    const cards = [card("a", IG, STORIES), card("b", TG, TG_POST)];
    const posts: ICreatePost[] = [
      { platform: IG, post_type: STORIES, text: text("сторис") },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ];

    expect(syncUniversalPosts(posts, cards, cards)).toEqual(posts);
  });

  test("единственный заказ типа перешёл в другой тип — пост переезжает", () => {
    const prev = [card("a", IG, STORIES), card("b", TG, TG_POST)];
    const next = [card("a", IG, FEED), card("b", TG, TG_POST)];
    const posts: ICreatePost[] = [
      { platform: IG, post_type: STORIES, text: text("сторис") },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ];

    expect(syncUniversalPosts(posts, prev, next)).toEqual([
      { platform: IG, post_type: FEED, text: text("сторис") },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ]);
  });

  test("у старого типа остались заказы — он сохраняется, новый получает копию", () => {
    const prev = [card("a", IG, STORIES), card("b", IG, STORIES)];
    const next = [card("a", IG, FEED), card("b", IG, STORIES)];
    const posts: ICreatePost[] = [
      { platform: IG, post_type: STORIES, text: text("сторис") },
    ];

    expect(syncUniversalPosts(posts, prev, next)).toEqual([
      { platform: IG, post_type: FEED, text: text("сторис") },
      { platform: IG, post_type: STORIES, text: text("сторис") },
    ]);
  });

  test("заказ перешёл в тип, который уже есть, — берётся пост этого типа", () => {
    const prev = [card("a", IG, STORIES), card("b", IG, FEED)];
    const next = [card("a", IG, FEED), card("b", IG, FEED)];
    const posts: ICreatePost[] = [
      { platform: IG, post_type: STORIES, text: text("сторис") },
      { platform: IG, post_type: FEED, text: text("лента") },
    ];

    expect(syncUniversalPosts(posts, prev, next)).toEqual([
      { platform: IG, post_type: FEED, text: text("лента") },
    ]);
  });

  test("заказ удалён — пост его типа убирается", () => {
    const prev = [card("a", IG, STORIES), card("b", TG, TG_POST)];
    const next = [card("b", TG, TG_POST)];
    const posts: ICreatePost[] = [
      { platform: IG, post_type: STORIES, text: text("сторис") },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ];

    expect(syncUniversalPosts(posts, prev, next)).toEqual([
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ]);
  });

  test("новый тип без истории — пустой слот", () => {
    const prev = [card("b", TG, TG_POST)];
    const next = [card("a", IG, FEED), card("b", TG, TG_POST)];
    const posts: ICreatePost[] = [
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ];

    expect(syncUniversalPosts(posts, prev, next)).toEqual([
      { platform: IG, post_type: FEED },
      { platform: TG, post_type: TG_POST, text: text("телеграм") },
    ]);
  });
});

describe("syncUniquePosts — пост на каждый заказ", () => {
  test("заказ сменил тип — пост сохраняется, но выходит из группы", () => {
    const cards = [card("a", IG, FEED), card("b", IG, STORIES)];
    const multiposts: ICreatePost[] = [
      {
        order_id: "a",
        platform: IG,
        post_type: STORIES,
        post_group_id: "group",
        text: text("общий"),
      },
      {
        order_id: "b",
        platform: IG,
        post_type: STORIES,
        post_group_id: "group",
        text: text("общий"),
      },
    ];

    expect(syncUniquePosts(multiposts, cards)).toEqual([
      {
        order_id: "a",
        platform: IG,
        post_type: FEED,
        post_group_id: "a",
        text: text("общий"),
      },
      multiposts[1],
    ]);
  });

  test("удалённый заказ убирается, новый получает пустой пост", () => {
    const cards = [card("b", TG, TG_POST), card("c", IG, FEED)];
    const multiposts: ICreatePost[] = [
      { order_id: "a", platform: IG, post_type: STORIES, post_group_id: "a" },
      {
        order_id: "b",
        platform: TG,
        post_type: TG_POST,
        post_group_id: "b",
        text: text("телеграм"),
      },
    ];

    expect(syncUniquePosts(multiposts, cards)).toEqual([
      multiposts[1],
      { order_id: "c", platform: IG, post_type: FEED, post_group_id: "c" },
    ]);
  });
});

describe("syncPostSelection — что выбрано на шаге поста", () => {
  test("выбор по-прежнему есть — ничего не меняем", () => {
    const cards = [card("a", IG, STORIES), card("b", IG, FEED)];

    expect(
      syncPostSelection(
        { platformId: IG, selectedPostType: FEED, selectedMultiPostId: "b" },
        cards,
      ),
    ).toEqual({});
  });

  test("выбранного типа у платформы больше нет — первый оставшийся тип", () => {
    const cards = [card("a", IG, FEED), card("b", TG, TG_POST)];

    expect(
      syncPostSelection({ platformId: IG, selectedPostType: STORIES }, cards),
    ).toEqual({ selectedPostType: FEED });
  });

  test("у платформы не осталось заказов — первая оставшаяся платформа и её тип", () => {
    const cards = [card("b", TG, TG_POST)];

    expect(
      syncPostSelection(
        { platformId: IG, selectedPostType: STORIES, selectedMultiPostId: "a" },
        cards,
      ),
    ).toEqual({
      platformId: TG,
      selectedPostType: TG_POST,
      selectedMultiPostId: "b",
    });
  });

  test("выбранный уникальный пост ушёл в другой тип — первый заказ выбранного типа", () => {
    const cards = [
      card("a", IG, FEED),
      card("b", IG, STORIES),
      card("c", IG, STORIES),
    ];

    expect(
      syncPostSelection(
        { platformId: IG, selectedPostType: STORIES, selectedMultiPostId: "a" },
        cards,
      ),
    ).toEqual({ selectedMultiPostId: "b" });
  });

  test("выбранный уникальный пост удалён — первый заказ выбранного типа", () => {
    const cards = [card("b", IG, STORIES)];

    expect(
      syncPostSelection(
        { platformId: IG, selectedPostType: STORIES, selectedMultiPostId: "a" },
        cards,
      ),
    ).toEqual({ selectedMultiPostId: "b" });
  });

  test("уникальный пост не выбран (обычный режим) — выбор не трогаем", () => {
    const cards = [card("b", IG, STORIES)];

    expect(
      syncPostSelection(
        {
          platformId: IG,
          selectedPostType: STORIES,
          selectedMultiPostId: null,
        },
        cards,
      ),
    ).toEqual({});
  });

  test("заказов нет совсем — ничего не меняем", () => {
    expect(
      syncPostSelection({ platformId: IG, selectedPostType: STORIES }, []),
    ).toEqual({});
  });
});

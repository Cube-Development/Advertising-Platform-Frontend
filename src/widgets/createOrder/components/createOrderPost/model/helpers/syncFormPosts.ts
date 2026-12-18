import type { PostTypesNum } from "@entities/platform";
import type { ICreatePost, IPostChannel } from "@entities/project";
import { getFormUniversalPost } from "./getFormUniversalPost";

type PostSlot = Pick<ICreatePost, "platform" | "post_type">;

const isSameSlot = (a: PostSlot, b: PostSlot) =>
  a.platform === b.platform && a.post_type === b.post_type;

/**
 * Общие посты формы под свежий список заказов.
 *
 * Тип поста бэкенд считает по формату заказа: после смены формата заказ может
 * перейти в другой тип (сторис → лента), а заказ — исчезнуть из проекта.
 * - тип, у которого остались заказы, сохраняет введённый пост;
 * - тип без заказов убирается: иначе при отправке POST /order/post снёс бы
 *   общий пост у заказов другого типа, а для этого типа заказов уже нет;
 * - новый тип получает прежний пост заказа, который в него перешёл
 *   (пост при смене формата не меняется), иначе — пустой.
 */
export const syncUniversalPosts = (
  posts: ICreatePost[],
  prevCards: IPostChannel[],
  cards: IPostChannel[],
): ICreatePost[] =>
  getFormUniversalPost(cards).map((slot) => {
    const existing = posts.find((post) => isSameSlot(post, slot));
    if (existing) return existing;

    const previousSlot = cards
      .filter((card) => isSameSlot(card, slot))
      .map((card) => prevCards.find((prev) => prev.id === card.id))
      .find((prev) => prev && !isSameSlot(prev, slot));
    const previousPost =
      previousSlot && posts.find((post) => isSameSlot(post, previousSlot));

    return previousPost ? { ...previousPost, ...slot } : slot;
  });

/**
 * Уникальные посты формы (по одному на заказ) под свежий список заказов:
 * пост удалённого заказа убирается, у нового заказа появляется пустой.
 * Заказ, сменивший тип поста, сохраняет свой пост, но выходит из группы:
 * общий контент группы другого типа ему больше не подходит.
 */
export const syncUniquePosts = (
  multiposts: ICreatePost[],
  cards: IPostChannel[],
): ICreatePost[] => {
  const cardById = new Map(cards.map((card) => [card.id, card]));

  const kept = multiposts
    .filter((post) => !post.order_id || cardById.has(post.order_id))
    .map((post) => {
      const card = post.order_id ? cardById.get(post.order_id) : undefined;
      if (!card || isSameSlot(post, card)) return post;
      return {
        ...post,
        platform: card.platform,
        post_type: card.post_type,
        post_group_id: card.id,
      };
    });

  const added = cards
    .filter((card) => !kept.some((post) => post.order_id === card.id))
    .map((card) => ({
      platform: card.platform,
      post_type: card.post_type,
      order_id: card.id,
      post_group_id: card.id,
    }));

  return [...kept, ...added];
};

export interface IPostSelection {
  /** Платформа выбранной вкладки (platformFilter.id) */
  platformId?: number;
  selectedPostType?: PostTypesNum;
  selectedMultiPostId?: string | null;
}

/**
 * Что выбрано на шаге поста после перезапроса заказов. Возвращает только то,
 * что нужно поменять:
 * - у платформы не осталось заказов — первая платформа из оставшихся;
 * - выбранного типа поста у платформы больше нет — первый оставшийся тип;
 * - выбранный уникальный пост: заказ удалён или ушёл в другой тип/платформу —
 *   первый заказ выбранной платформы и типа.
 */
export const syncPostSelection = (
  selection: IPostSelection,
  cards: IPostChannel[],
): IPostSelection => {
  if (!cards.length) return {};

  const changes: IPostSelection = {};
  let platformId = selection.platformId;
  let platformCards = cards.filter((card) => card.platform === platformId);
  if (!platformCards.length) {
    platformId = cards[0].platform;
    platformCards = cards.filter((card) => card.platform === platformId);
    changes.platformId = platformId;
  }

  const selectedPostType = platformCards.some(
    (card) => card.post_type === selection.selectedPostType,
  )
    ? selection.selectedPostType
    : platformCards[0].post_type;
  if (selectedPostType !== selection.selectedPostType) {
    changes.selectedPostType = selectedPostType;
  }

  if (selection.selectedMultiPostId) {
    const selectedCard = cards.find(
      (card) => card.id === selection.selectedMultiPostId,
    );
    const isStillSelectable =
      !!selectedCard &&
      selectedCard.platform === platformId &&
      selectedCard.post_type === selectedPostType;
    if (!isStillSelectable) {
      changes.selectedMultiPostId =
        platformCards.find((card) => card.post_type === selectedPostType)?.id ??
        null;
    }
  }

  return changes;
};

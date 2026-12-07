import type { ICreatePost, ICreatePostForm } from "../types/createPost";

/**
 * Машинная метка начала общего комментария РК в строке комментария поста.
 * Хранится на бэке:
 *   "<свой>\n\n<метка><общий>"   или   "<метка><общий>", если своего нет.
 * Разбор берёт последнюю метку, поэтому тире в своём тексте выше не мешают.
 * Человеку метка никогда не показывается: при выводе вырезается.
 */
export const COMMON_COMMENT_MARKER = "------";

/**
 * Прежняя метка. На бэк больше не пишется, но проекты, сохранённые с ней,
 * разбираются так же.
 */
export const LEGACY_COMMON_COMMENT_MARKER =
  '<span aria-hidden="true" data-common></span>';

/** Последняя метка в строке — новая или прежняя */
const findMarker = (
  comment: string,
): { index: number; length: number } | null => {
  const found = [COMMON_COMMENT_MARKER, LEGACY_COMMON_COMMENT_MARKER]
    .map((marker) => ({
      index: comment.lastIndexOf(marker),
      length: marker.length,
    }))
    .filter(({ index }) => index !== -1)
    .sort((a, b) => b.index - a.index);
  return found[0] ?? null;
};

/** Комментарий для показа на экране: метка общего вырезана, прежние — все */
export const formatCommentForDisplay = (
  comment: string | null | undefined,
): string => {
  const text = comment ?? "";
  const marker = findMarker(text);
  const withoutMarker = marker
    ? text.slice(0, marker.index) + text.slice(marker.index + marker.length)
    : text;
  return withoutMarker.split(LEGACY_COMMON_COMMENT_MARKER).join("");
};

/**
 * Режет сохранённый комментарий по ПОСЛЕДНЕЙ метке на «свой | общий».
 * Без метки (старые проекты, «----», набранный руками) — null.
 */
const splitByMarker = (
  comment: string | null | undefined,
): { own: string; common: string } | null => {
  if (!comment) return null;
  const marker = findMarker(comment);
  if (!marker) return null;
  const common = comment.slice(marker.index + marker.length).trim();
  if (!common) return null;
  return { own: comment.slice(0, marker.index).trimEnd(), common };
};

/** Убирает из своего комментария оставшиеся метки — в форме их быть не должно */
const cleanOwnComment = (comment: string): string =>
  formatCommentForDisplay(comment).trim();

/**
 * Сшивает комментарий канала с общим комментарием РК для отправки на бэк:
 *   "<свой>\n\n<метка><общий>"   или   "<метка><общий>", если своего нет.
 * На экране метка вырезается — блогер видит свой, пустую строку и общий.
 * Свой комментарий канала не затирается. Если общий уже пришит — не дублирует.
 */
export const mergeCommonComment = (
  own: string | null | undefined,
  common: string | null | undefined,
): string | undefined => {
  const addition = (common ?? "").trim();
  if (!addition) return own ?? undefined;

  const base = (own ?? "").trimEnd();
  if (splitByMarker(base)?.common === addition) return base;

  return base
    ? `${base}\n\n${COMMON_COMMENT_MARKER}${addition}`
    : `${COMMON_COMMENT_MARKER}${addition}`;
};

/**
 * Находит общий комментарий РК в комментариях постов, пришедших с бэка:
 * у каждого поста есть метка, и текст после неё у всех одинаковый.
 * Иначе — undefined.
 */
export const findCommonComment = (
  comments: (string | null | undefined)[],
): string | undefined => {
  if (!comments.length) return undefined;

  let common: string | undefined;
  for (const comment of comments) {
    const split = splitByMarker(comment);
    if (!split) return undefined;
    if (common !== undefined && split.common !== common) return undefined;
    common = split.common;
  }
  return common;
};

/**
 * Свой комментарий канала из сохранённого: общий отрезан, мусора (меток)
 * не осталось. Пустой результат — undefined, как у поста без комментария.
 */
export const stripCommonComment = (
  comment: string | undefined,
  common: string | undefined,
): string | undefined => {
  if (!comment) return comment;
  const split = splitByMarker(comment);
  const own = split && common && split.common === common ? split.own : comment;
  const cleaned = cleanOwnComment(own);
  return cleaned ? cleaned : undefined;
};

/** Посты формы после получения с бэка: без общего комментария и без меток */
export const withoutCommonComment = (
  posts: ICreatePost[],
  common: string | undefined,
): ICreatePost[] =>
  posts.map((post) => ({
    ...post,
    comment: stripCommonComment(post.comment, common),
  }));

/** Посты с уже сшитым комментарием — для отправки и проверки заполненности */
export const withCommonComment = (
  posts: ICreatePost[] | undefined,
  common: string | null | undefined,
): ICreatePost[] | undefined => {
  if (!posts || !(common ?? "").trim()) return posts;
  return posts.map((post) => ({
    ...post,
    comment: mergeCommonComment(post.comment, common),
  }));
};

/** Посты для показа: свой + общий, метки нет — превью получает готовый текст */
const toPreviewPosts = (
  posts: ICreatePost[] | undefined,
  common: string | null | undefined,
): ICreatePost[] | undefined =>
  posts?.map((post) => {
    const merged = mergeCommonComment(post.comment, common);
    return {
      ...post,
      comment: merged === undefined ? merged : formatCommentForDisplay(merged),
    };
  });

/**
 * Форма для превью поста: комментарий — как его увидит блогер (свой, пустая
 * строка, общий), уже без метки. Только для отображения: в саму форму это
 * не записывается. Используется во всех превью страницы создания РК
 * (шаг поста, карточки каналов).
 */
export const withCommonCommentPreview = (
  form: ICreatePostForm,
): ICreatePostForm => ({
  ...form,
  posts: toPreviewPosts(form.posts, form.commonComment),
  multiposts: toPreviewPosts(form.multiposts, form.commonComment),
});

/** Есть ли пост, у которого сшитый комментарий превышает лимит */
export const hasTooLongMergedComment = (
  posts: ICreatePost[] | undefined,
  common: string | null | undefined,
  maxLength: number,
): boolean =>
  (posts || []).some(
    (post) =>
      (mergeCommonComment(post.comment, common)?.length ?? 0) > maxLength,
  );

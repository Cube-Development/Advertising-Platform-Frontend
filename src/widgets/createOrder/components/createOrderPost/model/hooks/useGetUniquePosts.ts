import { MatchTypesNum } from "@entities/platform";
import {
  ContentType,
  ICreatePost,
  ICreatePostForm,
  IManagerOrderPost,
} from "@entities/project";
import { useEffect, useMemo, useState } from "react";
import { downloadAllFiles, getPostsHydrationKey } from "../helpers";

const assignMultipostGroupsFromBackend = (
  posts: IManagerOrderPost[],
  multiPosts: ICreatePost[],
): ICreatePost[] => {
  const groupIdByBackendPost = new Map<string, string>();

  return multiPosts.map((formPost) => {
    const backPost = posts.find(
      (post) =>
        post.match_type === MatchTypesNum.unique &&
        !!post.orders.find((order) => order.order_id === formPost.order_id),
    );

    if (backPost && backPost.orders.length > 1) {
      if (!groupIdByBackendPost.has(backPost.id)) {
        groupIdByBackendPost.set(backPost.id, crypto.randomUUID());
      }
      return {
        ...formPost,
        post_group_id: groupIdByBackendPost.get(backPost.id),
      };
    }

    return {
      ...formPost,
      post_group_id: formPost.post_group_id ?? formPost.order_id,
    };
  });
};

interface Props {
  form: ICreatePostForm;
  posts: IManagerOrderPost[];
  skip: boolean;
}

export const useGetUniquePosts = ({ form, posts, skip }: Props) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [processedPosts, setProcessedPosts] = useState<ICreatePost[]>([]);

  const orders = useMemo(
    () => posts.filter((post) => post.match_type === MatchTypesNum.unique),
    [posts],
  );
  const isMultiPost = useMemo(() => !!orders.length, [orders]);
  const postsHydrationKey = getPostsHydrationKey(posts);
  // Как в useGetUniversalPosts: не перезагружаем с бэка на каждое изменение
  // числа постов формы — иначе затираются введённые, но не отправленные правки
  const hasFormMultiposts = !!form?.multiposts?.length;

  useEffect(() => {
    if (skip) {
      setProcessedPosts([]);
      setIsLoading(false);
      return;
    } else {
      if (orders?.length) {
        const process = async () => {
          setIsLoading(true);

          // Этап 1: Обработка текстовых данных
          const textDataUpdatedMultiPosts = (form?.multiposts || []).map(
            (formPost) => {
              const backPost = posts.find(
                (post) =>
                  post.match_type === MatchTypesNum.unique &&
                  !!post.orders.find(
                    (order) => order.order_id === formPost.order_id,
                  ),
              );

              const text = backPost?.files?.filter(
                (el) => el?.content_type === ContentType.text,
              );
              const buttons = backPost?.files?.filter(
                (el) => el?.content_type === ContentType.button,
              );
              const comment = backPost?.comment;

              return {
                ...formPost,
                buttons,
                text,
                comment,
              };
            },
          );

          // Этап 2: Загрузка файлов
          const multiPostsWithFiles = await Promise.all(
            textDataUpdatedMultiPosts.map(async (formPost) => {
              const backPost = posts.find(
                (post) =>
                  post.match_type === MatchTypesNum.unique &&
                  !!post.orders.find(
                    (order) => order.order_id === formPost.order_id,
                  ),
              );

              const backFiles = backPost?.files?.filter(
                (el) => el?.content_type === ContentType.file,
              );
              const backMedia = backPost?.files?.filter((el) =>
                [ContentType.photo, ContentType.video].includes(
                  el?.content_type,
                ),
              );

              let files: File[] | undefined;
              let media: File[] | undefined;

              if (backFiles?.length) {
                files = await downloadAllFiles(backFiles);
              }
              if (backMedia?.length) {
                media = await downloadAllFiles(backMedia);
              }

              return {
                ...formPost,
                files,
                media,
              };
            }),
          );

          setIsLoading(false);
          setProcessedPosts(
            assignMultipostGroupsFromBackend(posts, multiPostsWithFiles),
          );
        };

        process();
      }
    }
  }, [postsHydrationKey, hasFormMultiposts, skip]);

  return { data: processedPosts, isLoading, isMultiPost };
};

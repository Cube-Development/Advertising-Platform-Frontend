import { platformTypes } from "@entities/platform";
import type { ICreatePostForm, IPostChannel } from "@entities/project";
import { useEffect, useRef } from "react";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import {
  syncPostSelection,
  syncUniquePosts,
  syncUniversalPosts,
} from "../helpers/syncFormPosts";

interface Props {
  cards: IPostChannel[];
  getValues: UseFormGetValues<ICreatePostForm>;
  setValue: UseFormSetValue<ICreatePostForm>;
}

/**
 * Заказы перезапросили (сменили формат — тип поста бэкенд считает по формату;
 * заказ удалён): посты формы и выбор на шаге поста подгоняем под новый список,
 * не теряя введённое. На маунте ничего не делает — там посты собирает сам шаг
 */
export const useSyncPostsWithCards = ({
  cards,
  getValues,
  setValue,
}: Props) => {
  const cardsKey = cards
    .map((card) => `${card.id}:${card.platform}:${card.post_type}`)
    .join("|");
  const prevCardsRef = useRef(cards);

  useEffect(() => {
    const prevCards = prevCardsRef.current;
    prevCardsRef.current = cards;
    if (prevCards === cards) return;

    const values = getValues();
    setValue("posts", syncUniversalPosts(values.posts || [], prevCards, cards));
    setValue("multiposts", syncUniquePosts(values.multiposts || [], cards));

    const selection = syncPostSelection(
      {
        platformId: values.platformFilter?.id,
        selectedPostType: values.selectedPostType,
        selectedMultiPostId: values.selectedMultiPostId,
      },
      cards,
    );
    if (selection.platformId !== undefined) {
      const platform = platformTypes.find(
        (type) => type.id === selection.platformId,
      );
      if (platform) setValue("platformFilter", platform);
    }
    if (selection.selectedPostType !== undefined) {
      setValue("selectedPostType", selection.selectedPostType);
    }
    if (selection.selectedMultiPostId !== undefined) {
      setValue("selectedMultiPostId", selection.selectedMultiPostId);
    }
  }, [cardsKey]);
};

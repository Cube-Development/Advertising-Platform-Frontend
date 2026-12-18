import { useGetChannelFormatsQuery } from "@entities/channel";
import { platformTypesNum } from "@entities/platform";
import { useFindLanguage } from "@entities/user";
import { USER_LANGUAGES_LIST } from "@shared/languages";
import { IOption } from "@shared/types";
import { useCallback, useMemo } from "react";

interface ICatalogFormatOptions {
  /** Варианты списка: `name` — полное название формата (`big`) */
  options: IOption[];
  /** Короткое название (`small`) для чипа выбранного формата */
  chipName: (option: IOption) => string;
}

/**
 * Форматы размещения платформы для `filter.format` каталога. Без `elements_on_page`
 * первая страница отдаёт все форматы платформы. У каждой платформы свои id, поэтому
 * запрос — той же платформы, что и `filter.platform`
 */
export const useCatalogFormatOptions = (
  platform?: platformTypesNum,
): ICatalogFormatOptions => {
  const language = useFindLanguage();
  const { data } = useGetChannelFormatsQuery(
    {
      language: language?.id || USER_LANGUAGES_LIST[0].id,
      page: 1,
      platform,
    },
    { skip: !platform },
  );

  const contents = data?.contents;

  const options = useMemo(
    () =>
      (contents ?? []).map((format) => ({
        id: format.id,
        name: format.big || format.small,
      })),
    [contents],
  );

  const chipName = useCallback(
    (option: IOption) =>
      contents?.find((format) => format.id === option.id)?.small || option.name,
    [contents],
  );

  return { options, chipName };
};

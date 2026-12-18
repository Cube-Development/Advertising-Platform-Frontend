import { channelData, channelParameterData } from "@entities/channel";
import { getCatalogReq } from "@entities/project";
import { SelectOptions } from "@features/other";
import { FC } from "react";
import { UseFormSetValue } from "react-hook-form";
import { useCatalogFormatOptions } from "../../../model";

/** Стабильная ссылка: `MultiSelect` синхронизирует выбор по `defaultValue` */
const NO_FORMATS: number[] = [];

interface CatalogFormatFilterProps {
  formState: getCatalogReq;
  setValue: UseFormSetValue<getCatalogReq>;
}

/** `filter.format`: каналы, у которых есть все выбранные форматы платформы */
export const CatalogFormatFilter: FC<CatalogFormatFilterProps> = ({
  formState,
  setValue,
}) => {
  const { options, chipName } = useCatalogFormatOptions(
    formState?.filter?.platform,
  );

  return (
    <SelectOptions
      data={formState?.filter}
      typeData={channelData.filter}
      typeParameter={channelParameterData.format}
      onChangeOption={setValue}
      options={options}
      textData={"catalog.format"}
      defaultValue={formState?.filter?.format ?? NO_FORMATS}
      isRow={true}
      showSelectedChips
      chipName={chipName}
    />
  );
};

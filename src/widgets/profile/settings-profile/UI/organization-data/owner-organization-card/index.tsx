import {
  ENUM_ORGANIZATION_STATUS,
  IGetMyOrganizationResponse,
  ORGANIZATION_STATUS_LIST,
} from "@entities/organization";
import { cn } from "@shared/ui";
import { FC } from "react";
import { useTranslation } from "react-i18next";

interface IOwnerOrganizationCardProps {
  organization: IGetMyOrganizationResponse;
}

/** Организация мейна у дочернего без входа по ЭЦП: только чтение */
export const OwnerOrganizationCard: FC<IOwnerOrganizationCardProps> = ({
  organization,
}) => {
  const { t } = useTranslation();

  const statusLabel =
    ORGANIZATION_STATUS_LIST.find((item) => item.status === organization.status)
      ?.label || "";
  const isApproved = organization.status === ENUM_ORGANIZATION_STATUS.ACTIVE;

  const fields = [
    {
      label: "profile.user_block.organization_data.fields.inn",
      value: organization.TIN || "—",
    },
    {
      label: "profile.user_block.organization_data.fields.pinfl",
      value: organization.PINFL || "—",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-x-2.5 gap-y-[25px] max-sm:flex max-sm:flex-col max-sm:gap-5">
      {fields.map((field) => (
        <div
          key={field.label}
          className="grid grid-flow-row gap-[15px] max-sm:gap-2.5"
        >
          <span className="text-[#757575] text-xs font-medium leading-none">
            {t(field.label)}
          </span>
          <span className="text-black text-xs font-medium leading-none break-all">
            {field.value}
          </span>
        </div>
      ))}
      <div className="grid grid-flow-row gap-[15px] max-sm:gap-2.5">
        <span className="text-[#757575] text-xs font-medium leading-none">
          {t("profile.user_block.organization_data.fields.status")}
        </span>
        <span
          className={cn(
            "text-xs font-medium leading-none",
            isApproved ? "text-[#48d23c]" : "text-[#ff0000]",
          )}
        >
          {statusLabel ? t(statusLabel) : "—"}
        </span>
      </div>
    </div>
  );
};

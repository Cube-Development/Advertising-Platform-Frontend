import { useGetOrganizationQuery } from "@entities/organization";
import { TeamNotice, useAccountType } from "@entities/user";
import { LoginModal } from "@features/organization";
import { MyButton } from "@shared/ui";
import { Building2, UserPlus } from "lucide-react";
import { FC } from "react";
import { useTranslation } from "react-i18next";

interface INotLoginProps extends React.HTMLAttributes<HTMLDivElement> {}

export const NotLogin: FC<INotLoginProps> = ({
  className = "container",
  ...props
}) => {
  const { t } = useTranslation();
  const { isChild, ownerEmail } = useAccountType();
  const { data: organization, isLoading } = useGetOrganizationQuery(undefined, {
    skip: !isChild,
  });

  // Организацию дочернему добавляет мейн: создание недоступно
  const isChildWithoutOrganization = isChild && !isLoading && !organization;

  return (
    <div className={className} {...props}>
      <div className="justify-center page_wrapper h-[50vh] items-center">
        <div className="flex flex-col items-center justify-center space-y-5 text-center md:space-y-10">
          <div className="space-y-2 md:space-y-4">
            <div>
              <Building2
                size={64}
                className="mx-auto mb-4 text-[var(--Personal-colors-main)]"
              />
            </div>

            <h1 className="text-lg md:text-xl  lg:text-2xl font-semibold text-[var(--Personal-colors-black)]">
              {isChildWithoutOrganization
                ? t("team.organization.absent_title")
                : t("organization.not_login.title")}
            </h1>

            {isChild ? (
              <TeamNotice
                className="text-left"
                text={
                  isChildWithoutOrganization
                    ? t("team.hints.create_org", { email: ownerEmail })
                    : t("team.hints.ecp_owner_key", { email: ownerEmail })
                }
              />
            ) : (
              <p className="text-sm text-gray-600 md:text-md lg:text-lg">
                {t("organization.not_login.description")}
              </p>
            )}
          </div>
          <div>
            {isChildWithoutOrganization ? (
              <MyButton
                type="button"
                disabled
                title={t("team.hints.create_org", { email: ownerEmail })}
                className="flex items-center justify-center gap-2 w-none"
              >
                {t("organization.not_login.buttons.add")}
                <UserPlus size={18} />
              </MyButton>
            ) : (
              <LoginModal open={!isChild || !isLoading} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

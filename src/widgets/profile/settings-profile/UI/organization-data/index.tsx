import { useGetOrganizationQuery } from "@entities/organization";
import { TeamNotice, useAccountType } from "@entities/user";
import { LogoutEcp } from "@features/organization";
import { useAppSelector } from "@shared/hooks";
import {
  NotLogin,
  OrganizationDataForm as OrganizationForm,
} from "@widgets/organization";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { CommittentCard } from "./committent-card";
import { OwnerOrganizationCard } from "./owner-organization-card";

export const OrganizationDataForm: FC = ({}) => {
  const { t } = useTranslation();
  const { isAuthEcp, isCommittent } = useAppSelector((state) => state.user);
  const { data: organization, isLoading } = useGetOrganizationQuery();
  const { isChild, ownerEmail } = useAccountType();

  if (isLoading) return null;

  // Дочерний видит организацию мейна только для чтения: добавляет и меняет её мейн
  if (isChild && organization) {
    return (
      <div className="relative frame grid gap-5">
        <TeamNotice
          title={t("team.organization.owner_title")}
          text={t("team.hints.organization_readonly", { email: ownerEmail })}
        />
        {isCommittent ? (
          <CommittentCard organization={organization} />
        ) : isAuthEcp ? (
          <>
            <div className="flex justify-end">
              <LogoutEcp />
            </div>
            <OrganizationForm />
          </>
        ) : (
          <OwnerOrganizationCard organization={organization} />
        )}
      </div>
    );
  }

  if (isCommittent && organization) {
    return (
      <div className="frame">
        <CommittentCard organization={organization} />
      </div>
    );
  }

  if (!isAuthEcp || !organization) {
    return <NotLogin className="frame" />;
  }

  return (
    <div className="relative frame">
      <div className="absolute top-4 right-4">
        <LogoutEcp />
      </div>
      <OrganizationForm />
    </div>
  );
};

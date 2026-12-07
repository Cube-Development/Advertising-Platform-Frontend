import { useGetOrganizationQuery } from "@entities/organization";
import { TeamNotice, useAccountType } from "@entities/user";
import { FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DidoxLogin } from "./didox-login/didox-login";
import { LoginModalStep } from "./model";
import {
  RegistrationType,
  RegistrationTypeSelect,
} from "./registration-type-select";
import { SelfEmployedLogin } from "./self-employed-login";

interface IModalContentProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const ModalContent: FC<IModalContentProps> = ({
  isOpen = false,
  onClose,
}) => {
  const { t } = useTranslation();
  const { data: organization, isLoading } = useGetOrganizationQuery();
  const { isChild, ownerEmail } = useAccountType();
  const isEcpOnly = organization && organization.self_employed === null;

  const [step, setStep] = useState<LoginModalStep>(
    LoginModalStep.RegistrationType,
  );

  useEffect(() => {
    if (!isOpen) {
      setStep(LoginModalStep.RegistrationType);
    }
  }, [isOpen]);

  const handleBack = () => setStep(LoginModalStep.RegistrationType);

  const handleRegistrationContinue = (type: RegistrationType) => {
    if (type === RegistrationType.Legal) {
      setStep(LoginModalStep.Didox);
    } else {
      setStep(LoginModalStep.SelfEmployed);
    }
  };

  // Дочерний не создаёт организацию: только вход ключом организации мейна
  if (isChild) {
    if (isLoading) return null;
    return organization ? (
      <DidoxLogin />
    ) : (
      <div className="px-5 pt-16 pb-10">
        <TeamNotice
          title={t("team.organization.absent_title")}
          text={t("team.hints.create_org", { email: ownerEmail })}
        />
      </div>
    );
  }

  if (isEcpOnly) {
    return <DidoxLogin />;
  }

  switch (step) {
    case LoginModalStep.Didox:
      return <DidoxLogin onBack={handleBack} />;
    case LoginModalStep.SelfEmployed:
      return <SelfEmployedLogin onBack={handleBack} />;
    case LoginModalStep.RegistrationType:
    default:
      return <RegistrationTypeSelect onContinue={handleRegistrationContinue} />;
  }
};

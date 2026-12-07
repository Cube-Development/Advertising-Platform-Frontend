import { useAccountType, useGetTeamQuery } from "@entities/user";
import { IOption } from "@shared/types";
import { MultiSelect } from "@shared/ui";
import { Users } from "lucide-react";
import { FC, useMemo } from "react";
import { useTranslation } from "react-i18next";

interface ITeamAccountFilterProps {
  /** Выбранные id; пусто — вся команда */
  value: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}

/**
 * Фильтр мейна по аккаунтам: «Мой аккаунт» и каждый дочерний.
 * Ничего или всё выбрано — пустой список, то есть вся команда
 */
export const TeamAccountFilter: FC<ITeamAccountFilterProps> = ({
  value,
  onChange,
  className,
}) => {
  const { t } = useTranslation();
  const { user, isMain } = useAccountType();
  const { data: members = [] } = useGetTeamQuery(undefined, { skip: !isMain });

  // MultiSelect работает с числовыми id: номер варианта ↔ id аккаунта
  const accounts = useMemo(
    () => [
      { id: user?.id ?? "", name: t("team.filter.me") },
      ...members.map((member) => ({ id: member.user_id, name: member.email })),
    ],
    [user?.id, members, t],
  );

  const options = useMemo<IOption[]>(
    () => accounts.map((account, index) => ({ id: index, name: account.name })),
    [accounts],
  );

  const selected = useMemo(
    () =>
      accounts
        .map((account, index) => (value.includes(account.id) ? index : -1))
        .filter((index) => index !== -1),
    [accounts, value],
  );

  const handleChange = (indexes: number[]) => {
    const ids = indexes
      .map((index) => accounts[index]?.id)
      .filter((id): id is string => !!id);
    onChange(ids.length === accounts.length ? [] : ids);
  };

  if (!isMain) return null;

  return (
    <div className={className}>
      <div className="flex items-center gap-2 mb-2">
        <Users size={18} className="text-[var(--Personal-colors-main)]" />
        <span className="font-semibold gradient_color">
          {t("team.filter.title")}
        </span>
      </div>
      <MultiSelect
        options={options}
        defaultValue={selected}
        onValueChange={handleChange}
        placeholder={t("team.filter.all")}
        className="!p-2 w-full md:max-w-[360px]"
      />
    </div>
  );
};

import { setupStore } from "@app/providers/store";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import { HistoryCard } from ".";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "ru" },
  }),
}));

const card = {
  id: "tx-1",
  transaction_datetime: "05.01.2026 13:57",
  transaction_type: "Оплата рекламы",
  way_type: "С баланса",
  amount: 150000,
  status: "Выполнено",
  user_id: "child-id",
  email: "child@example.com",
};

const renderCard = (accountLabel?: string) =>
  render(
    <Provider store={setupStore()}>
      <HistoryCard card={card} accountLabel={accountLabel} />
    </Provider>,
  );

describe("HistoryCard: колонка «Аккаунт»", () => {
  it("у мейна показывает, кто совершил операцию", () => {
    renderCard("child@example.com");
    expect(screen.getByText("child@example.com")).toBeTruthy();
  });

  it("без подписи (дочерний, обычный) колонки нет", () => {
    renderCard();
    expect(screen.queryByText("child@example.com")).toBeNull();
    expect(screen.queryByText("team.history.account:")).toBeNull();
  });
});

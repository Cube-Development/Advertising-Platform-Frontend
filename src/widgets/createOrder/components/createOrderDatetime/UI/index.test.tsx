import type { ICreatePostForm, IPostChannel } from "@entities/project";
import { ENUM_ROLES } from "@entities/user";
import { render, screen } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CreateOrderDatetime } from "./index";

const PROJECT_ID = "00000000-0000-4000-8600-000000000321";
const useSyncOrderDates = vi.fn();

// Карточка заказа показывает только слот смены формата
vi.mock("@features/createOrder", () => ({
  OrderCard: ({
    card,
    formatAction,
  }: {
    card: IPostChannel;
    formatAction?: ReactNode;
  }) => <div data-testid={`card-${card.id}`}>{formatAction}</div>,
  ChangeOrderFormat: ({
    card,
    projectId,
  }: {
    card: IPostChannel;
    projectId: string;
  }) => (
    <span>
      change:{card.id}:{projectId}
    </span>
  ),
  ContinueOrder: () => null,
  CustomCalendar: () => null,
  ResetConfirmButton: () => null,
  TimeSlider: () => null,
}));

vi.mock("@widgets/createOrder/model", () => ({
  useResetOrderDatetime: () => ({
    resetDates: vi.fn(),
    resetTimes: vi.fn(),
    resetDateAndTime: vi.fn(),
  }),
  useResetDatetimeQuery: () => undefined,
  useSyncOrderDates: (props: unknown) => useSyncOrderDates(props),
}));

vi.mock("@entities/project", () => ({
  CreatePostFormData: { datetime: "datetime" },
}));

vi.mock("@shared/ui", () => ({ useToast: () => ({ toast: vi.fn() }) }));

vi.mock("@shared/utils", () => ({
  formatRuStringToDate: (value: string) => new Date(value),
}));

const cards = [
  { id: "a", platform: 1, post_type: 4 },
  { id: "b", platform: 3, post_type: 3, format_unavailable: true },
] as IPostChannel[];

const formState = {
  datetime: { project_id: PROJECT_ID, orders: [] },
} as unknown as ICreatePostForm;

const renderStep = (role: ENUM_ROLES) => {
  const getValues = vi.fn(() => formState) as never;
  const setValue = vi.fn() as never;
  render(
    <CreateOrderDatetime
      cards={cards}
      onChangeBlur={vi.fn()}
      setValue={setValue}
      getValues={getValues}
      formState={formState}
      role={role}
      projectId={PROJECT_ID}
    />,
  );
  return { getValues, setValue };
};

beforeEach(() => {
  useSyncOrderDates.mockClear();
});

describe("CreateOrderDatetime — смена формата на шаге дат", () => {
  test("рекламодатель: кнопка у каждого заказа, с id проекта", () => {
    renderStep(ENUM_ROLES.ADVERTISER);

    expect(screen.getByTestId("card-a").textContent).toBe(
      `change:a:${PROJECT_ID}`,
    );
    expect(screen.getByTestId("card-b").textContent).toBe(
      `change:b:${PROJECT_ID}`,
    );
  });

  test("менеджер: тарифный проект — кнопки нет", () => {
    renderStep(ENUM_ROLES.MANAGER);

    expect(screen.getByTestId("card-a").textContent).toBe("");
    expect(screen.getByTestId("card-b").textContent).toBe("");
  });

  test("даты формы синхронизируются со списком заказов", () => {
    const { getValues, setValue } = renderStep(ENUM_ROLES.ADVERTISER);

    expect(useSyncOrderDates).toHaveBeenCalledWith({
      cards,
      getValues,
      setValue,
    });
  });
});

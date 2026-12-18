import type { ICreatePostForm, IPostChannel } from "@entities/project";
import { ENUM_ROLES } from "@entities/user";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CreateOrderBlock } from "./index";

const PROJECT_ID = "00000000-0000-4000-8600-000000000321";

const toast = vi.fn();
const scrollToSection = vi.fn();
const payment = vi.fn(async () => true);
const usePaymentPromocode = vi.fn((props: { totalAmount: number }) => ({
  payableAmount: props.totalAmount,
  amountBefore: undefined,
}));
const datetimeProps = vi.fn();
let orders: Partial<IPostChannel>[] = [];

const FORM_DATA = {
  posts: [{ platform: 1, post_type: 4 }],
  datetime: { project_id: PROJECT_ID, orders: [{ order_id: "a" }] },
  wallet_type: "deposit",
} as unknown as ICreatePostForm;

vi.mock("@shared/hooks", () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ user: { role: 1 } }),
}));

vi.mock("@shared/ui", () => ({
  SpinnerLoader: () => null,
  useToast: () => ({ toast }),
}));

vi.mock("@entities/user", () => ({
  ENUM_ROLES: { ADVERTISER: 1, MANAGER: 2, AGENCY: 3 },
}));

// Шаги экрана: оплата — две кнопки, как ведёт себя настоящий шаг
vi.mock("../components", () => ({
  CreateOrderTop: () => null,
  CreateOrderLoading: () => null,
  CreateOrderPost: () => null,
  CreateOrderPrices: () => null,
  CreateOrderDatetime: (props: { projectId: string }) => {
    datetimeProps(props);
    return null;
  },
  CreateOrderPayment: (props: {
    blocked?: boolean;
    onAction: () => void;
    onBlocked?: () => void;
  }) => (
    <>
      <button
        type="button"
        onClick={() => (props.blocked ? props.onBlocked?.() : props.onAction())}
      >
        pay
      </button>
      <button type="button" onClick={() => props.onAction()}>
        submit-form
      </button>
    </>
  ),
}));

vi.mock("../model", () => ({
  useRequireProjectId: () => ({ projectId: PROJECT_ID }),
  useChangeBlur: () => ({
    blur: { post: false, datetime: false, prices: false, payment: false },
    handleOnChangeBlur: vi.fn(),
    sectionId: "",
    scrollToSection,
  }),
  useOnSubmitPayment: () => ({ isLoading: false, payment }),
  useCreateOrderLoad: () => ({
    projectName: { name: "Проект" },
    isProjectNameLoading: false,
    projectChannels: { orders },
    isOrdersLoading: false,
    projectPosts: { posts: [] },
    isPostsLoading: false,
    totalPrice: { amount: 1000 },
    projectPrices: { items: [] },
  }),
  useCreateOrderForm: () => ({
    register: vi.fn(),
    getValues: vi.fn(() => FORM_DATA),
    setValue: vi.fn(),
    formState: { ...FORM_DATA, isDownloadPosts: false },
    handleSubmit:
      (onValid: (data: ICreatePostForm) => unknown) =>
      (event?: { preventDefault?: () => void }) => {
        event?.preventDefault?.();
        return onValid(FORM_DATA);
      },
  }),
  usePaymentPromocode: (props: { totalAmount: number }) =>
    usePaymentPromocode(props),
  useCheckBalance: () => ({ checkBalance: () => true }),
  useTopUpFromCreateOrder: () => ({ handleTopUp: vi.fn() }),
}));

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByText(name));
  });
};

beforeEach(() => {
  toast.mockClear();
  scrollToSection.mockClear();
  payment.mockClear();
  usePaymentPromocode.mockClear();
  datetimeProps.mockClear();
});

describe("CreateOrderBlock — заказ с удалённым форматом", () => {
  beforeEach(() => {
    orders = [
      { id: "a", format_unavailable: true },
      { id: "b", format_unavailable: false },
    ];
  });

  test("кнопка оплаты заблокирована: тост и прокрутка к шагу дат, оплаты нет", async () => {
    render(<CreateOrderBlock />);

    await click("pay");

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: "error",
        title: "toasts.create_order.format_unavailable",
      }),
    );
    expect(scrollToSection).toHaveBeenCalledWith("datetime");
    expect(payment).not.toHaveBeenCalled();
  });

  test("отправка формы в обход кнопки — тоже не платит и ведёт к датам", async () => {
    render(<CreateOrderBlock />);

    await click("submit-form");

    expect(payment).not.toHaveBeenCalled();
    expect(scrollToSection).toHaveBeenCalledWith("datetime");
  });

  test("промокод не проверяется, пока формат не сменят", () => {
    render(<CreateOrderBlock />);

    expect(usePaymentPromocode).toHaveBeenLastCalledWith(
      expect.objectContaining({ projectId: PROJECT_ID, isBlocked: true }),
    );
  });

  test("шаг дат получает id проекта для смены формата", () => {
    render(<CreateOrderBlock />);

    expect(datetimeProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        projectId: PROJECT_ID,
        role: ENUM_ROLES.ADVERTISER,
      }),
    );
  });
});

describe("CreateOrderBlock — все форматы доступны", () => {
  beforeEach(() => {
    orders = [{ id: "a", format_unavailable: false }];
  });

  test("оплата уходит; если бэк ответит про удалённый формат — прокрутка к датам", async () => {
    render(<CreateOrderBlock />);

    await click("pay");

    expect(usePaymentPromocode).toHaveBeenLastCalledWith(
      expect.objectContaining({ isBlocked: false }),
    );
    expect(payment).toHaveBeenCalledWith(
      FORM_DATA,
      PROJECT_ID,
      ENUM_ROLES.ADVERTISER,
      false,
      { onFormatUnavailable: expect.any(Function) },
    );
    expect(scrollToSection).not.toHaveBeenCalled();

    const options = (payment.mock.calls[0] as unknown[])[4] as {
      onFormatUnavailable: () => void;
    };
    options.onFormatUnavailable();

    expect(scrollToSection).toHaveBeenCalledWith("datetime");
    expect(toast).not.toHaveBeenCalled();
  });
});

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useChangeOrderFormat } from "./useChangeOrderFormat";

const ORDER_ID = "00000000-0000-4000-8600-000000000777";

const ok = () => ({ unwrap: () => Promise.resolve({ success: true }) });
const changeOrderFormat = vi.fn(ok);
const toast = vi.fn();
const dispatch = vi.fn();
const invalidateTags = vi.fn((tags: string[]) => ({
  type: "test/invalidateTags",
  payload: tags,
}));

// Настоящие ошибки бэка и хелпер без барреля сущности (он тянет API и UI)
vi.mock("@entities/project", async () => ({
  ...(await import("@entities/project/config/orderFormat")),
  ...(await import("@entities/project/helpers/getOrderFormatError")),
  // vi.mock поднимается выше объявлений: обращаемся к моку лениво
  advProjectsAPI: {
    util: { invalidateTags: (tags: string[]) => invalidateTags(tags) },
  },
  useChangeOrderFormatMutation: () => [changeOrderFormat, { isLoading: false }],
}));

vi.mock("@shared/api", () => ({
  CREATE_PROJECT_DATES: "CREATE_PROJECT_DATES",
  CREATE_PROJECT_AMOUNT: "CREATE_PROJECT_AMOUNT",
}));

vi.mock("@shared/hooks", () => ({ useAppDispatch: () => dispatch }));

vi.mock("@shared/ui", () => ({ useToast: () => ({ toast }) }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const failWith = (message: string, status = 400) =>
  changeOrderFormat.mockImplementationOnce(() => ({
    unwrap: () =>
      Promise.reject({ status, data: { success: false, message } }) as never,
  }));

const setup = () => {
  const onClose = vi.fn();
  const onFormatGone = vi.fn();
  const { result } = renderHook(() =>
    useChangeOrderFormat({ orderId: ORDER_ID, onClose, onFormatGone }),
  );
  const change = async (format: number) => {
    let isChanged = false;
    await act(async () => {
      isChanged = await result.current.changeFormat(format);
    });
    return isChanged;
  };
  return { change, onClose, onFormatGone };
};

beforeEach(() => {
  changeOrderFormat.mockClear();
  toast.mockClear();
  dispatch.mockClear();
  invalidateTags.mockClear();
});

describe("useChangeOrderFormat", () => {
  test("формат сменён: запрос по заказу, тост успеха, модалка закрывается", async () => {
    const { change, onClose, onFormatGone } = setup();

    expect(await change(2)).toBe(true);

    expect(changeOrderFormat).toHaveBeenCalledWith({
      order_id: ORDER_ID,
      format: 2,
    });
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: "success",
        title: "toasts.create_order.change_format.success",
      }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onFormatGone).not.toHaveBeenCalled();
  });

  test("формат успели удалить: список перезапрашивается, модалка открыта", async () => {
    failWith("Format not found");
    const { change, onClose, onFormatGone } = setup();

    expect(await change(2)).toBe(false);

    expect(onFormatGone).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "toasts.create_order.change_format.format_not_found",
      }),
    );
  });

  test.each([
    ["Project already paid", "toasts.create_order.change_format.project_paid"],
    ["Order not found", "toasts.create_order.change_format.order_not_found"],
  ])(
    "%s: экран обновляется, модалка закрывается",
    async (message, toastKey) => {
      failWith(message);
      const { change, onClose, onFormatGone } = setup();

      expect(await change(2)).toBe(false);

      expect(invalidateTags).toHaveBeenCalledWith([
        "CREATE_PROJECT_DATES",
        "CREATE_PROJECT_AMOUNT",
      ]);
      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onFormatGone).not.toHaveBeenCalled();
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: toastKey }),
      );
    },
  );

  test("403 и прочее: общий тост, модалка остаётся", async () => {
    failWith("", 403);
    const { change, onClose, onFormatGone } = setup();

    expect(await change(2)).toBe(false);

    expect(onClose).not.toHaveBeenCalled();
    expect(onFormatGone).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "toasts.create_order.change_format.error",
      }),
    );
  });
});

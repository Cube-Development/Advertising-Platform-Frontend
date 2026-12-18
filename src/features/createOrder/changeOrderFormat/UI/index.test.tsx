import type { IFormat, IPostChannel } from "@entities/project";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ChangeOrderFormat } from "./index";

const PROJECT_ID = "00000000-0000-4000-8600-000000000321";
const LANGUAGE_RU = 3;

const ok = () => ({ unwrap: () => Promise.resolve({ success: true }) });
const changeOrderFormat = vi.fn(ok);
const toast = vi.fn();
const dispatch = vi.fn();
const refetch = vi.fn();
const getChannel = vi.fn();
let channelResponse: {
  data?: { format: IFormat[] };
  isFetching: boolean;
};

vi.mock("@entities/channel", () => ({
  useGetChannelByIdQuery: (...args: unknown[]) => {
    getChannel(...args);
    return { ...channelResponse, refetch };
  },
}));

// Настоящие ошибки бэка и хелпер без барреля сущности (он тянет API и UI)
vi.mock("@entities/project", async () => ({
  ...(await import("@entities/project/config/orderFormat")),
  ...(await import("@entities/project/helpers/getOrderFormatError")),
  advProjectsAPI: {
    util: {
      invalidateTags: (tags: string[]) => ({ type: "invalidate", tags }),
    },
  },
  useChangeOrderFormatMutation: () => [changeOrderFormat, { isLoading: false }],
}));

vi.mock("@entities/user", () => ({
  useFindLanguage: () => ({ id: LANGUAGE_RU }),
}));

vi.mock("@shared/api", () => ({
  CREATE_PROJECT_DATES: "CREATE_PROJECT_DATES",
  CREATE_PROJECT_AMOUNT: "CREATE_PROJECT_AMOUNT",
}));

vi.mock("@shared/assets", () => ({ CancelIcon2: () => <span>close</span> }));

vi.mock("@shared/hooks", () => ({ useAppDispatch: () => dispatch }));

vi.mock("@shared/languages", () => ({ USER_LANGUAGES_LIST: [{ id: 1 }] }));

// Настоящий диалог Radix без барреля shared/ui
vi.mock("@shared/ui", async () => ({
  ...(await import("@shared/ui/shadcn-ui/ui/alert-dialog")),
  ScrollArea: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SpinnerLoader: () => <div>loading</div>,
  useToast: () => ({ toast }),
}));

const format = (code: number, name: string, price: number | null): IFormat => ({
  format: code,
  format_name: { small: name, big: name },
  price,
});

const ORDER: IPostChannel = {
  id: "order-1",
  channel_id: "channel-1",
  format: 1,
  name: "Example",
  avatar: "",
  category: "",
  platform: 1,
  post_type: 4,
  channel_url: "",
};

const renderModal = (card: Partial<IPostChannel> = {}) =>
  render(
    <ChangeOrderFormat card={{ ...ORDER, ...card }} projectId={PROJECT_ID} />,
  );

const open = () => fireEvent.click(screen.getByRole("button"));

const dialog = () => screen.getByRole("alertdialog");

const option = (name: string) =>
  within(dialog()).getByText(name).closest("button")!;

const failWith = (message: string) =>
  changeOrderFormat.mockImplementationOnce(() => ({
    unwrap: () =>
      Promise.reject({
        status: 400,
        data: { success: false, message },
      }) as never,
  }));

beforeEach(() => {
  changeOrderFormat.mockClear();
  toast.mockClear();
  dispatch.mockClear();
  refetch.mockClear();
  getChannel.mockClear();
  channelResponse = {
    isFetching: false,
    data: {
      format: [
        format(1, "1/24", 100_000),
        format(2, "2/48", 150_000),
        format(3, "Без цены", null),
      ],
    },
  };
});

describe("ChangeOrderFormat — кнопка", () => {
  test("обычный заказ: кнопка «Формат», страница канала не запрашивается", () => {
    renderModal();

    expect(screen.getByRole("button").textContent).toBe(
      "create_order.change_format.button",
    );
    expect(getChannel).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ skip: true }),
    );
  });

  test("формат удалён: кнопка «Сменить формат»", () => {
    renderModal({ format_unavailable: true });

    expect(screen.getByRole("button").textContent).toBe(
      "create_order.change_format.button_unavailable",
    );
  });

  test("кнопка не отправляет форму, внутри которой стоит", () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) =>
      e.preventDefault(),
    );
    render(
      <form onSubmit={onSubmit}>
        <ChangeOrderFormat card={ORDER} projectId={PROJECT_ID} />
      </form>,
    );

    open();

    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("ChangeOrderFormat — список форматов", () => {
  test("при открытии — свежий запрос страницы канала с проектом и языком", () => {
    renderModal();
    open();

    expect(getChannel).toHaveBeenLastCalledWith(
      {
        channel_id: "channel-1",
        language: LANGUAGE_RU,
        project_id: PROJECT_ID,
      },
      { skip: false, refetchOnMountOrArgChange: true },
    );
  });

  test("форматы с ценой, текущий отмечен по format заказа, без цены скрыт", () => {
    renderModal();
    open();

    expect(within(dialog()).getByText("Example")).toBeTruthy();
    expect(option("1/24").textContent).toContain(
      "create_order.change_format.current",
    );
    expect(option("1/24").textContent).toContain((100_000).toLocaleString());
    expect(option("2/48").textContent).not.toContain(
      "create_order.change_format.current",
    );
    expect(within(dialog()).queryByText("Без цены")).toBeNull();
    expect(
      within(dialog()).queryByText("create_order.format_unavailable"),
    ).toBeNull();
  });

  test("текущего формата у канала нет — пометка, ни один не отмечен текущим", () => {
    renderModal({ format: 9, format_unavailable: true });
    open();

    expect(
      within(dialog()).getByText("create_order.format_unavailable"),
    ).toBeTruthy();
    expect(dialog().textContent).not.toContain(
      "create_order.change_format.current",
    );
  });

  test("идёт загрузка — спиннер вместо списка", () => {
    channelResponse = { isFetching: true, data: undefined };
    renderModal();
    open();

    expect(within(dialog()).getByText("loading")).toBeTruthy();
    expect(within(dialog()).queryByText("1/24")).toBeNull();
  });

  test("у канала нет форматов с ценой — пустое состояние", () => {
    channelResponse = {
      isFetching: false,
      data: { format: [format(3, "Без цены", null)] },
    };
    renderModal();
    open();

    expect(
      within(dialog()).getByText("create_order.change_format.empty"),
    ).toBeTruthy();
  });
});

describe("ChangeOrderFormat — выбор формата", () => {
  test("тот же формат — модалка закрывается без запроса", () => {
    renderModal();
    open();

    fireEvent.click(option("1/24"));

    expect(changeOrderFormat).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  test("другой формат — запрос по заказу, тост успеха, модалка закрывается", async () => {
    renderModal();
    open();

    await act(async () => {
      fireEvent.click(option("2/48"));
    });

    expect(changeOrderFormat).toHaveBeenCalledWith({
      order_id: "order-1",
      format: 2,
    });
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: "success",
        title: "toasts.create_order.change_format.success",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  test("формат успели удалить — список перезапрашивается, модалка открыта", async () => {
    failWith("Format not found");
    renderModal();
    open();

    await act(async () => {
      fireEvent.click(option("2/48"));
    });

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "toasts.create_order.change_format.format_not_found",
      }),
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  test("проект уже оплачен — тост, экран обновляется, модалка закрывается", async () => {
    failWith("Project already paid");
    renderModal();
    open();

    await act(async () => {
      fireEvent.click(option("2/48"));
    });

    expect(dispatch).toHaveBeenCalledWith({
      type: "invalidate",
      tags: ["CREATE_PROJECT_DATES", "CREATE_PROJECT_AMOUNT"],
    });
    expect(refetch).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

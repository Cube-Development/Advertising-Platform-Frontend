import type { ICreatePostForm, IPostChannel } from "@entities/project";
import { renderHook } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, test } from "vitest";
import { useSyncOrderDates } from "./useSyncOrderDates";

const card = (id: string) => ({ id }) as IPostChannel;

const DATES = {
  a: {
    order_id: "a",
    date: "20.12.2026",
    time_from: "10:00",
    time_to: "12:00",
  },
  b: {
    order_id: "b",
    date: "21.12.2026",
    time_from: "12:00",
    time_to: "14:00",
  },
};

const renderDates = (cards: IPostChannel[]) =>
  renderHook(
    ({ cards }: { cards: IPostChannel[] }) => {
      const form = useForm<ICreatePostForm>({
        defaultValues: {
          datetime: { project_id: "project-1", orders: [DATES.a, DATES.b] },
        } as ICreatePostForm,
      });
      useSyncOrderDates({
        cards,
        getValues: form.getValues,
        setValue: form.setValue,
      });
      return form;
    },
    { initialProps: { cards } },
  );

describe("useSyncOrderDates", () => {
  test("все заказы на месте — даты не меняются", () => {
    const { result, rerender } = renderDates([card("a"), card("b")]);

    rerender({ cards: [card("a"), card("b")] });

    expect(result.current.getValues("datetime.orders")).toEqual([
      DATES.a,
      DATES.b,
    ]);
  });

  test("заказ удалён после перезапроса — его даты убираются, остальные целы", () => {
    const { result, rerender } = renderDates([card("a"), card("b")]);

    rerender({ cards: [card("b")] });

    expect(result.current.getValues("datetime")).toEqual({
      project_id: "project-1",
      orders: [DATES.b],
    });
  });

  test("сменился только формат (id те же) — даты сохраняются", () => {
    const { result, rerender } = renderDates([card("a"), card("b")]);

    rerender({
      cards: [
        { ...card("a"), format: 2 } as IPostChannel,
        { ...card("b"), format: 7 } as IPostChannel,
      ],
    });

    expect(result.current.getValues("datetime.orders")).toEqual([
      DATES.a,
      DATES.b,
    ]);
  });
});

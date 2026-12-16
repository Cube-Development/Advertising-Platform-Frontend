import { describe, expect, test } from "vitest";
import { isOrderFormatUnavailable } from "./isOrderFormatUnavailable";

describe("isOrderFormatUnavailable", () => {
  test("оплата или промокод: в проекте заказ с удалённым форматом", () => {
    expect(
      isOrderFormatUnavailable({
        status: 400,
        data: {
          success: false,
          message: "Order format is not available, select another format",
          value: "order-1,order-2",
        },
      }),
    ).toBe(true);
  });

  test.each([
    ["промокод", { status: 400, data: { message: "Promocode is expired" } }],
    [
      "формат при смене",
      { status: 400, data: { message: "Format not found" } },
    ],
    [
      "тот же текст не 400",
      { status: 500, data: { message: "Order format is not available" } },
    ],
    ["сеть", { status: "FETCH_ERROR", error: "TypeError: Failed to fetch" }],
    ["пусто", undefined],
    ["null", null],
  ])("не про формат: %s", (_, error) => {
    expect(isOrderFormatUnavailable(error)).toBe(false);
  });
});

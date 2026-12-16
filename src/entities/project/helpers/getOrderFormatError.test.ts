import { describe, expect, test } from "vitest";
import {
  ENUM_ORDER_FORMAT_ERROR,
  ORDER_FORMAT_ERROR_DEFAULT,
  ORDER_FORMAT_ERROR_LIST,
} from "../config/orderFormat";
import { getOrderFormatError } from "./getOrderFormatError";

describe("getOrderFormatError", () => {
  test.each(Object.values(ENUM_ORDER_FORMAT_ERROR))(
    "известная причина: %s",
    (message) => {
      expect(
        getOrderFormatError({
          status: 400,
          data: { success: false, message, value: "project-1" },
        }),
      ).toEqual({ type: message, key: ORDER_FORMAT_ERROR_LIST[message] });
    },
  );

  test.each([
    ["незнакомый текст 400", { status: 400, data: { message: "Limit" } }],
    ["403 чужой или тарифный проект", { status: 403, data: { error: {} } }],
    ["422 валидация", { status: 422, data: { detail: [] } }],
    ["сеть", { status: "FETCH_ERROR", error: "TypeError: Failed to fetch" }],
    ["5xx", { status: 500, data: { message: "Format not found" } }],
    ["пусто", undefined],
    ["null", null],
  ])("общая ошибка: %s", (_, error) => {
    expect(getOrderFormatError(error)).toEqual({
      type: null,
      key: ORDER_FORMAT_ERROR_DEFAULT,
    });
  });
});

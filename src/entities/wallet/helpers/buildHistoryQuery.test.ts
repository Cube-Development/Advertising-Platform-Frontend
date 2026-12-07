import { describe, expect, it } from "vitest";
import type { IHistoryRequest } from "../types";
import { ENUM_LANGUAGES_NUM } from "@shared/languages";
import { buildHistoryQuery } from "./buildHistoryQuery";

const base = {
  language: ENUM_LANGUAGES_NUM.RU,
  page: 1,
  elements_on_page: 10,
  // Строкой, без барреля platform: он тянет в тест весь API
  date_sort: "decrease" as IHistoryRequest["date_sort"],
};

describe("buildHistoryQuery", () => {
  it("повторяет user_ids на каждый id, а не склеивает через запятую", () => {
    const query = new URLSearchParams(
      buildHistoryQuery({ ...base, user_ids: ["main", "child"] }),
    );

    expect(query.getAll("user_ids")).toEqual(["main", "child"]);
    expect(query.get("page")).toBe("1");
    expect(query.get("language")).toBe("3");
  });

  it("пустой или отсутствующий фильтр — без user_ids (вся команда)", () => {
    expect(buildHistoryQuery({ ...base, user_ids: [] })).not.toContain(
      "user_ids",
    );
    expect(buildHistoryQuery(base)).not.toContain("user_ids");
  });

  it("не передаёт неопределённые параметры", () => {
    const query = new URLSearchParams(
      buildHistoryQuery({ ...base, elements_on_page: undefined }),
    );
    expect(query.has("elements_on_page")).toBe(false);
  });
});

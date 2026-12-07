import { describe, expect, it } from "vitest";
import { ENUM_TEAM_ERROR_CODE } from "../config/team-error";
import { getTeamError, isAccountBlockedError } from "./get-team-error";

const error403 = (body: object) => ({ status: 403, data: body });

describe("getTeamError", () => {
  it("берёт код из поля code", () => {
    expect(
      getTeamError(
        error403({
          error: { message: ["Permission required"] },
          code: "TEAM_PERMISSION_REQUIRED",
          details: { permission: "orders.sign_invoice" },
        }),
      ),
    ).toEqual({
      code: ENUM_TEAM_ERROR_CODE.PERMISSION_REQUIRED,
      key: "team.errors.permission_required",
    });
  });

  it("без кода распознаёт текст 403 (message — массив)", () => {
    expect(
      getTeamError(
        error403({ error: { message: ["Child account cannot withdraw"] } }),
      )?.code,
    ).toBe(ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_WITHDRAW);
    expect(
      getTeamError(
        error403({
          error: { message: ["Child account cannot create organizations"] },
        }),
      )?.code,
    ).toBe(ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_CREATE_ORG);
  });

  it("чужие ошибки и бан — не ошибки команды", () => {
    expect(getTeamError(error403({ detail: "Forbidden" }))).toBeNull();
    expect(
      getTeamError({ status: 400, data: { success: false, message: "x" } }),
    ).toBeNull();
    expect(getTeamError(error403({ code: "UNKNOWN" }))).toBeNull();
    expect(getTeamError(undefined)).toBeNull();
    expect(getTeamError(new Error("network"))).toBeNull();
  });
});

describe("isAccountBlockedError", () => {
  it("бан — 403", () => {
    expect(isAccountBlockedError(error403({ detail: "Forbidden" }))).toBe(true);
  });

  it("401, сеть и отсутствие ошибки — не бан", () => {
    expect(isAccountBlockedError({ status: 401, data: {} })).toBe(false);
    expect(isAccountBlockedError({ status: "FETCH_ERROR" })).toBe(false);
    expect(isAccountBlockedError(undefined)).toBe(false);
  });
});

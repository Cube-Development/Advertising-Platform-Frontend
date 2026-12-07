import { describe, expect, it } from "vitest";
import { ENUM_ACCOUNT_TYPE, ENUM_TEAM_PERMISSION } from "../types/team";
import { canSignInvoice, getAccountType } from "./get-account-type";

describe("getAccountType", () => {
  it("дочерний — задан team_owner_id, даже если count пришёл", () => {
    expect(
      getAccountType({ team_owner_id: "owner", team_members_count: 0 }),
    ).toBe(ENUM_ACCOUNT_TYPE.CHILD);
  });

  it("мейн — team_members_count больше 0", () => {
    expect(getAccountType({ team_owner_id: null, team_members_count: 2 })).toBe(
      ENUM_ACCOUNT_TYPE.MAIN,
    );
  });

  it("обычный — нет полей команды или профиль ещё не загружен", () => {
    expect(getAccountType({ team_owner_id: null, team_members_count: 0 })).toBe(
      ENUM_ACCOUNT_TYPE.REGULAR,
    );
    expect(getAccountType({})).toBe(ENUM_ACCOUNT_TYPE.REGULAR);
    expect(getAccountType(undefined)).toBe(ENUM_ACCOUNT_TYPE.REGULAR);
  });
});

describe("canSignInvoice", () => {
  it("мейн и обычный подписывают без прав", () => {
    expect(canSignInvoice({ team_members_count: 1 })).toBe(true);
    expect(canSignInvoice({})).toBe(true);
  });

  it("дочерний — только с правом orders.sign_invoice", () => {
    expect(
      canSignInvoice({ team_owner_id: "owner", team_permissions: [] }),
    ).toBe(false);
    expect(
      canSignInvoice({
        team_owner_id: "owner",
        team_permissions: [ENUM_TEAM_PERMISSION.ORDERS_SIGN_INVOICE],
      }),
    ).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { isCertificateOfOrganization } from "./is-certificate-of-organization";

describe("isCertificateOfOrganization", () => {
  const legal = { TIN: "301234567", PINFL: "31234567890123" };

  it("юрлицо: подходит ключ с ИНН организации", () => {
    expect(
      isCertificateOfOrganization(
        { uid: "301234567", pnfl: "39999999999999" },
        legal,
      ),
    ).toBe(true);
  });

  it("юрлицо: личный ключ директора (совпал только ПИНФЛ) не подходит", () => {
    expect(
      isCertificateOfOrganization(
        { uid: "999999999", pnfl: "31234567890123" },
        legal,
      ),
    ).toBe(false);
    expect(
      isCertificateOfOrganization({ uid: null, pnfl: "31234567890123" }, legal),
    ).toBe(false);
  });

  it("без ИНН сверяется ПИНФЛ", () => {
    const individual = { TIN: "", PINFL: "31234567890123" };
    expect(
      isCertificateOfOrganization(
        { uid: null, pnfl: "31234567890123" },
        individual,
      ),
    ).toBe(true);
    expect(
      isCertificateOfOrganization(
        { uid: null, pnfl: "30000000000000" },
        individual,
      ),
    ).toBe(false);
  });

  it("нет организации — не подходит никакой ключ", () => {
    expect(
      isCertificateOfOrganization({ uid: "301234567", pnfl: "1" }, undefined),
    ).toBe(false);
    expect(
      isCertificateOfOrganization(
        { uid: "", pnfl: "No data" },
        { TIN: "", PINFL: "" },
      ),
    ).toBe(false);
  });
});

import { IGetMyOrganizationResponse, ParsedCertificateInfo } from "../types";

/**
 * Относится ли сертификат к организации (у дочернего — к организации мейна).
 * У организации с ИНН сверяем ИНН: личный ключ директора к ней не подходит.
 * Без ИНН (физлицо, самозанятый) — ПИНФЛ
 */
export const isCertificateOfOrganization = (
  certificate: Pick<ParsedCertificateInfo, "uid" | "pnfl">,
  organization?: Pick<IGetMyOrganizationResponse, "TIN" | "PINFL"> | null,
): boolean => {
  const tin = organization?.TIN?.trim();
  if (tin) return certificate.uid?.trim() === tin;

  const pinfl = organization?.PINFL?.trim();
  return !!pinfl && certificate.pnfl?.trim() === pinfl;
};

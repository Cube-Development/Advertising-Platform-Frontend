/** Коды ошибок мультиаккаунта в поле `code` тела ответа */
export enum ENUM_TEAM_ERROR_CODE {
  CHILD_CANNOT_WITHDRAW = "TEAM_CHILD_CANNOT_WITHDRAW",
  CHILD_CANNOT_CREATE_ORG = "TEAM_CHILD_CANNOT_CREATE_ORG",
  PERMISSION_REQUIRED = "TEAM_PERMISSION_REQUIRED",
}

/** Ключи перевода по коду ошибки */
export const TEAM_ERROR_LABELS: Record<ENUM_TEAM_ERROR_CODE, string> = {
  [ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_WITHDRAW]: "team.errors.cannot_withdraw",
  [ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_CREATE_ORG]:
    "team.errors.cannot_create_org",
  [ENUM_TEAM_ERROR_CODE.PERMISSION_REQUIRED]: "team.errors.permission_required",
};

/** Текст ошибки, по которому код определяется, пока бэкенд не присылает `code` */
export const TEAM_ERROR_MESSAGES: Record<string, ENUM_TEAM_ERROR_CODE> = {
  "Child account cannot withdraw": ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_WITHDRAW,
  "Child account cannot create organizations":
    ENUM_TEAM_ERROR_CODE.CHILD_CANNOT_CREATE_ORG,
};

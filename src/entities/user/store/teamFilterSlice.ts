import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { logout } from "./userSlice";

/**
 * Фильтры мейна по аккаунтам команды. Пустой список — вся команда.
 * Лежат в store, чтобы обновление по вебсокету запрашивало тот же срез,
 * что открыт на странице, и не подмешивало строки других аккаунтов
 */
interface TeamFilterState {
  /** `user_ids` истории транзакций */
  historyUserIds: string[];
  /** `executor_ids` заказов блогера */
  executorIds: string[];
}

const initialState: TeamFilterState = {
  historyUserIds: [],
  executorIds: [],
};

export const teamFilterSlice = createSlice({
  name: "teamFilter",
  initialState,
  reducers: {
    setHistoryUserIds: (state, action: PayloadAction<string[]>) => {
      state.historyUserIds = action.payload;
    },
    setExecutorIds: (state, action: PayloadAction<string[]>) => {
      state.executorIds = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const { setHistoryUserIds, setExecutorIds } = teamFilterSlice.actions;

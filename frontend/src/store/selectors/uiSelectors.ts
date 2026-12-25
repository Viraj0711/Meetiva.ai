import { RootState } from '@/store';

export const selectUI = (state: RootState) => state.ui;
export const selectToasts = (state: RootState) => state.ui.toasts;
export const selectSidebarOpen = (state: RootState) => state.ui.isSidebarOpen;
export const selectTheme = (state: RootState) => state.ui.theme;
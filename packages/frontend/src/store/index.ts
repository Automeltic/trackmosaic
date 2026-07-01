import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import tilesReducer from './slices/tilesSlice';
import presenceReducer from './slices/presenceSlice';
import projectsReducer from './slices/projectsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tiles: tilesReducer,
    presence: presenceReducer,
    projects: projectsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

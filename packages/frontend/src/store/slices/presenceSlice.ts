import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface PresenceUser {
  id: string;
  displayName: string;
  avatarUrl?: string;
  cursor?: { x: number; y: number };
  activeTileId?: string;
}

interface PresenceState {
  users: PresenceUser[];
  isConnected: boolean;
  error: string | null;
}

const initialState: PresenceState = {
  users: [],
  isConnected: false,
  error: null,
};

const presenceSlice = createSlice({
  name: 'presence',
  initialState,
  reducers: {
    userJoined: (state, action: PayloadAction<PresenceUser>) => {
      const exists = state.users.some(u => u.id === action.payload.id);
      if (!exists) {
        state.users.push(action.payload);
      }
    },
    userLeft: (state, action: PayloadAction<{ id: string }>) => {
      state.users = state.users.filter(u => u.id !== action.payload.id);
    },
    setUsers: (state, action: PayloadAction<PresenceUser[]>) => {
      state.users = action.payload;
    },
    setConnected: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearPresence: (state) => {
      state.users = [];
      state.isConnected = false;
    },
  },
});

export const { userJoined, userLeft, setUsers, setConnected, setError, clearPresence } = presenceSlice.actions;
export default presenceSlice.reducer;

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Tile {
  id: string;
  projectId: string;
  parentTileId?: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: number;
  color: string;
  assigneeId?: string;
  dueDate?: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    displayName: string;
    avatarUrl?: string;
  };
}

interface TilesState {
  tiles: Tile[];
  selectedTileId: string | null;
  isLoading: boolean;
  error: string | null;
  filter: {
    status?: 'todo' | 'in_progress' | 'done';
    assigneeId?: string;
    search?: string;
  };
}

const initialState: TilesState = {
  tiles: [],
  selectedTileId: null,
  isLoading: false,
  error: null,
  filter: {},
};

const tilesSlice = createSlice({
  name: 'tiles',
  initialState,
  reducers: {
    setTiles: (state, action: PayloadAction<Tile[]>) => {
      state.tiles = action.payload;
      state.isLoading = false;
    },
    tileCreated: (state, action: PayloadAction<Tile>) => {
      const exists = state.tiles.some(t => t.id === action.payload.id);
      if (!exists) {
        state.tiles.push(action.payload);
      }
    },
    tileUpdated: (state, action: PayloadAction<Tile>) => {
      const index = state.tiles.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.tiles[index] = { ...state.tiles[index], ...action.payload };
      }
    },
    tileDeleted: (state, action: PayloadAction<{ id: string }>) => {
      state.tiles = state.tiles.filter(t => t.id !== action.payload.id);
      if (state.selectedTileId === action.payload.id) {
        state.selectedTileId = null;
      }
    },
    tileMoved: (state, action: PayloadAction<{ id: string; positionX: number; positionY: number }>) => {
      const tile = state.tiles.find(t => t.id === action.payload.id);
      if (tile) {
        tile.positionX = action.payload.positionX;
        tile.positionY = action.payload.positionY;
      }
    },
    tileResized: (state, action: PayloadAction<{ id: string; width: number; height: number }>) => {
      const tile = state.tiles.find(t => t.id === action.payload.id);
      if (tile) {
        tile.width = action.payload.width;
        tile.height = action.payload.height;
      }
    },
    selectTile: (state, action: PayloadAction<string | null>) => {
      state.selectedTileId = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    setFilter: (state, action: PayloadAction<TilesState['filter']>) => {
      state.filter = action.payload;
    },
    clearFilter: (state) => {
      state.filter = {};
    },
  },
});

export const {
  setTiles,
  tileCreated,
  tileUpdated,
  tileDeleted,
  tileMoved,
  tileResized,
  selectTile,
  setLoading,
  setError,
  setFilter,
  clearFilter,
} = tilesSlice.actions;

export default tilesSlice.reducer;

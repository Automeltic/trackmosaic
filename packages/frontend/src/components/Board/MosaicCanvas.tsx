import { useCallback, useRef, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../store';
import { setTiles, tileMoved, tileResized, selectTile } from '../../store/slices/tilesSlice';
import { emitTileMove, emitTileResize } from '../../services/socket';
import Tile from '../Tile';
import TileDetail from '../Tile/TileDetail';

export default function MosaicCanvas() {
  const dispatch = useDispatch<AppDispatch>();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showDetail, setShowDetail] = useState(false);

  const tiles = useSelector((state: RootState) => state.tiles.tiles);
  const selectedTileId = useSelector((state: RootState) => state.tiles.selectedTileId);
  const filter = useSelector((state: RootState) => state.tiles.filter);
  const boardConfig = useSelector((state: RootState) => state.projects.projects.find(
    (p) => p.id === state.projects.selectedProjectId
  )?.boardConfig);

  const filteredTiles = tiles.filter((tile) => {
    if (filter.status && tile.status !== filter.status) return false;
    if (filter.assigneeId && tile.assigneeId !== filter.assigneeId) return false;
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      if (
        !tile.title.toLowerCase().includes(searchLower) &&
        !tile.description?.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
    }
    return true;
  });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      dispatch(selectTile(null));
      setShowDetail(false);
    }
  }, [dispatch]);

  const handleTileMove = useCallback((tileId: string, positionX: number, positionY: number) => {
    dispatch(tileMoved({ id: tileId, positionX, positionY }));
    emitTileMove(tileId, positionX, positionY);
  }, [dispatch]);

  const handleTileResize = useCallback((tileId: string, width: number, height: number) => {
    dispatch(tileResized({ id: tileId, width, height }));
    emitTileResize(tileId, width, height);
  }, [dispatch]);

  const handleTileSelect = useCallback((tileId: string) => {
    dispatch(selectTile(tileId));
    setShowDetail(true);
  }, [dispatch]);

  const handleCloseDetail = useCallback(() => {
    setShowDetail(false);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-background">
      <div
        ref={canvasRef}
        className="absolute inset-0"
        style={{
          backgroundColor: boardConfig?.backgroundColor || '#1a1a2e',
          backgroundImage: boardConfig?.snapToGrid
            ? `linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
               linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)`
            : 'none',
          backgroundSize: `${boardConfig?.gridSize || 20}px ${boardConfig?.gridSize || 20}px`,
        }}
        onMouseDown={handleMouseDown}
      >
        {filteredTiles.map((tile) => (
          <Tile
            key={tile.id}
            tile={tile}
            isSelected={tile.id === selectedTileId}
            onMove={handleTileMove}
            onResize={handleTileResize}
            onSelect={handleTileSelect}
            gridSize={boardConfig?.gridSize || 20}
            snapToGrid={boardConfig?.snapToGrid ?? true}
          />
        ))}
      </div>

      {showDetail && selectedTileId && (
        <TileDetail tileId={selectedTileId} onClose={handleCloseDetail} />
      )}

      {filteredTiles.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-gray-500 text-lg mb-4">No tiles yet</div>
            <div className="text-gray-600 text-sm">
              Create your first tile to get started
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

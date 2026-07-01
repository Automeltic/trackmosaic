import { useState, useCallback, useRef, useEffect } from 'react';
import { Tile as TileType } from '../../store/slices/tilesSlice';
import { RootState } from '../../store';
import { useSelector } from 'react-redux';

interface TileProps {
  tile: TileType;
  isSelected: boolean;
  onMove: (tileId: string, positionX: number, positionY: number) => void;
  onResize: (tileId: string, width: number, height: number) => void;
  onSelect: (tileId: string) => void;
  gridSize: number;
  snapToGrid: boolean;
}

export default function Tile({ tile, isSelected, onMove, onResize, onSelect, gridSize, snapToGrid }: TileProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialPos, setInitialPos] = useState({ x: 0, y: 0 });
  const [initialSize, setInitialSize] = useState({ width: 0, height: 0 });
  const tileRef = useRef<HTMLDivElement>(null);

  const presenceUsers = useSelector((state: RootState) => state.presence.users);
  const otherUsers = presenceUsers.filter((u) => u.activeTileId === tile.id);

  const snapValue = useCallback(
    (value: number) => {
      return snapToGrid ? Math.round(value / gridSize) * gridSize : value;
    },
    [snapToGrid, gridSize]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('.resize-handle')) return;

      e.stopPropagation();
      onSelect(tile.id);

      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setInitialPos({ x: tile.positionX, y: tile.positionY });
    },
    [tile.id, tile.positionX, tile.positionY, onSelect]
  );

  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsResizing(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setInitialSize({ width: tile.width, height: tile.height });
    },
    [tile.width, tile.height]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;
        const newX = snapValue(initialPos.x + deltaX);
        const newY = snapValue(initialPos.y + deltaY);
        onMove(tile.id, newX, newY);
      }

      if (isResizing) {
        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;
        const newWidth = Math.max(100, snapValue(initialSize.width + deltaX));
        const newHeight = Math.max(80, snapValue(initialSize.height + deltaY));
        onResize(tile.id, newWidth, newHeight);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragStart, initialPos, initialSize, tile, onMove, snapValue]);

  const statusColors: Record<string, string> = {
    todo: 'border-l-gray-400',
    in_progress: 'border-l-yellow-500',
    done: 'border-l-green-500',
  };

  return (
    <div
      ref={tileRef}
      className={`mosaic-tile ${statusColors[tile.status]} ${
        isSelected ? 'ring-2 ring-primary-500' : ''
      } ${isDragging ? 'opacity-80 shadow-2xl' : ''}`}
      style={{
        left: tile.positionX,
        top: tile.positionY,
        width: tile.width,
        height: tile.height,
        backgroundColor: tile.color,
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="h-full flex flex-col p-3 text-white">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm leading-tight line-clamp-2">{tile.title}</h3>
          {tile.priority > 0 && (
            <span
              className={`flex-shrink-0 px-1.5 py-0.5 rounded text-xs font-medium ${
                tile.priority >= 7
                  ? 'bg-red-500/80'
                  : tile.priority >= 4
                  ? 'bg-yellow-500/80'
                  : 'bg-gray-500/80'
              }`}
            >
              P{tile.priority}
            </span>
          )}
        </div>

        {tile.description && (
          <p className="text-xs opacity-80 line-clamp-2 flex-1">{tile.description}</p>
        )}

        <div className="mt-auto pt-2 flex items-center justify-between">
          {tile.assignee && (
            <div className="flex items-center gap-1">
              <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center text-xs font-medium">
                {tile.assignee.displayName.charAt(0).toUpperCase()}
              </div>
            </div>
          )}

          {tile.dueDate && (
            <span className="text-xs opacity-70">
              {new Date(tile.dueDate).toLocaleDateString()}
            </span>
          )}
        </div>

        {otherUsers.length > 0 && (
          <div className="absolute -top-1 -right-1 flex -space-x-1">
            {otherUsers.slice(0, 3).map((user) => (
              <div
                key={user.id}
                className="w-5 h-5 rounded-full bg-primary-500 border-2 border-white flex items-center justify-center text-xs"
                title={user.displayName}
              >
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
        )}

        <div
          className="resize-handle absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
          onMouseDown={handleResizeMouseDown}
        >
          <svg
            className="w-full h-full text-white/50"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 19l-4-4m0 0l-4 4m4-4V5" />
          </svg>
        </div>
      </div>
    </div>
  );
}

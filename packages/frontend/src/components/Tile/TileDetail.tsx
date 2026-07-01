import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../store';
import { tileUpdated, tileDeleted, selectTile } from '../../store/slices/tilesSlice';
import { emitTileUpdate, emitTileDelete } from '../../services/socket';

interface TileDetailProps {
  tileId: string;
  onClose: () => void;
}

export default function TileDetail({ tileId, onClose }: TileDetailProps) {
  const dispatch = useDispatch<AppDispatch>();
  const tile = useSelector((state: RootState) =>
    state.tiles.tiles.find((t) => t.id === tileId)
  );

  const [title, setTitle] = useState(tile?.title || '');
  const [description, setDescription] = useState(tile?.description || '');
  const [status, setStatus] = useState(tile?.status || 'todo');
  const [priority, setPriority] = useState(tile?.priority || 0);
  const [color, setColor] = useState(tile?.color || '#3b82f6');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (tile) {
      setTitle(tile.title);
      setDescription(tile.description || '');
      setStatus(tile.status);
      setPriority(tile.priority);
      setColor(tile.color);
    }
  }, [tile]);

  if (!tile) return null;

  const handleSave = () => {
    emitTileUpdate(tileId, {
      title,
      description,
      status,
      priority,
      color,
    });
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this tile?')) {
      emitTileDelete(tileId);
      dispatch(selectTile(null));
      onClose();
    }
  };

  const handleClose = () => {
    dispatch(selectTile(null));
    onClose();
  };

  const statusOptions = [
    { value: 'todo', label: 'To Do', color: 'bg-gray-500' },
    { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-500' },
    { value: 'done', label: 'Done', color: 'bg-green-500' },
  ];

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-surface border-l border-gray-700 shadow-2xl z-50 animate-slide-in">
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold">Tile Details</h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <label className="label">Title</label>
            {isEditing ? (
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input"
              />
            ) : (
              <p className="text-white">{tile.title}</p>
            )}
          </div>

          <div>
            <label className="label">Description</label>
            {isEditing ? (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input min-h-[100px] resize-y"
                placeholder="Add a description..."
              />
            ) : (
              <p className="text-gray-300">
                {tile.description || 'No description'}
              </p>
            )}
          </div>

          <div>
            <label className="label">Status</label>
            <div className="flex gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => isEditing && setStatus(option.value as typeof status)}
                  disabled={!isEditing}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                    status === option.value
                      ? `${option.color} text-white`
                      : 'bg-surface-hover text-gray-300 hover:bg-gray-600'
                  } ${!isEditing ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span className={`w-2 h-2 rounded-full ${option.color}`} />
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Priority (0-10)</label>
            {isEditing ? (
              <input
                type="range"
                min="0"
                max="10"
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                className="w-full"
              />
            ) : (
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-1 rounded text-sm font-medium ${
                    priority >= 7
                      ? 'bg-red-500/20 text-red-400'
                      : priority >= 4
                      ? 'bg-yellow-500/20 text-yellow-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}
                >
                  P{priority}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="label">Color</label>
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg border-2 border-white/20"
                style={{ backgroundColor: color }}
              />
              {isEditing && (
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="input flex-1"
                  placeholder="#3b82f6"
                />
              )}
            </div>
          </div>

          {tile.assignee && (
            <div>
              <label className="label">Assignee</label>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-sm font-medium">
                  {tile.assignee.displayName.charAt(0).toUpperCase()}
                </div>
                <span>{tile.assignee.displayName}</span>
              </div>
            </div>
          )}

          {tile.dueDate && (
            <div>
              <label className="label">Due Date</label>
              <p>{new Date(tile.dueDate).toLocaleDateString()}</p>
            </div>
          )}

          <div>
            <label className="label">Created</label>
            <p className="text-sm text-gray-400">
              {new Date(tile.createdAt).toLocaleString()}
            </p>
          </div>

          <div>
            <label className="label">Last Updated</label>
            <p className="text-sm text-gray-400">
              {new Date(tile.updatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-gray-700">
          {isEditing ? (
            <div className="flex gap-2">
              <button onClick={handleSave} className="btn-primary flex-1">
                Save Changes
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(true)}
                className="btn-primary flex-1"
              >
                Edit
              </button>
              <button onClick={handleDelete} className="btn-danger">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

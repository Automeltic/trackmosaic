import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../store';
import { tileCreated } from '../../store/slices/tilesSlice';
import { emitTileCreate } from '../../services/socket';

interface CreateTileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateTileModal({ isOpen, onClose }: CreateTileModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const projectId = useSelector((state: RootState) => state.projects.selectedProjectId);
  const boardConfig = useSelector((state: RootState) => {
    const project = state.projects.projects.find((p) => p.id === state.projects.selectedProjectId);
    return project?.boardConfig;
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'todo' | 'in_progress' | 'done'>('todo');
  const [priority, setPriority] = useState(0);
  const [color, setColor] = useState('#3b82f6');
  const [positionX, setPositionX] = useState(50);
  const [positionY, setPositionY] = useState(50);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;

    setIsSubmitting(true);

    const tileData = {
      projectId,
      title,
      description,
      status,
      priority,
      color,
      positionX,
      positionY,
      width: boardConfig?.defaultTileWidth || 200,
      height: boardConfig?.defaultTileHeight || 150,
    };

    emitTileCreate(tileData);

    setTitle('');
    setDescription('');
    setStatus('todo');
    setPriority(0);
    setColor('#3b82f6');
    setPositionX(50);
    setPositionY(50);
    setIsSubmitting(false);
    onClose();
  };

  const colorOptions = [
    '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
    '#a855f7', '#ec4899', '#14b8a6', '#f97316',
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-surface rounded-xl border border-gray-700 w-full max-w-md mx-4 animate-scale-in">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold">Create New Tile</h2>
          <button
            onClick={onClose}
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

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="label">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input"
              placeholder="Enter tile title..."
              required
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input min-h-[80px] resize-y"
              placeholder="Add a description..."
            />
          </div>

          <div>
            <label className="label">Status</label>
            <div className="flex gap-2">
              {[
                { value: 'todo', label: 'To Do' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'done', label: 'Done' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatus(option.value as typeof status)}
                  className={`flex-1 px-3 py-2 rounded-lg transition-colors ${
                    status === option.value
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface-hover text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Priority (0-10)</label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="10"
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="w-12 text-center font-medium">{priority}</span>
            </div>
          </div>

          <div>
            <label className="label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {colorOptions.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg transition-transform ${
                    color === c ? 'ring-2 ring-white scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Position X</label>
              <input
                type="number"
                value={positionX}
                onChange={(e) => setPositionX(parseInt(e.target.value) || 0)}
                className="input"
                min="0"
              />
            </div>
            <div>
              <label className="label">Position Y</label>
              <input
                type="number"
                value={positionY}
                onChange={(e) => setPositionY(parseInt(e.target.value) || 0)}
                className="input"
                min="0"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title || isSubmitting}
              className="btn-primary flex-1"
            >
              Create Tile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

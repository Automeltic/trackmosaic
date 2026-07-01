import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../store';
import { setFilter, clearFilter } from '../../store/slices/tilesSlice';

interface BoardToolbarProps {
  onAddTile: () => void;
}

export default function BoardToolbar({ onAddTile }: BoardToolbarProps) {
  const dispatch = useDispatch<AppDispatch>();
  const filter = useSelector((state: RootState) => state.tiles.filter);
  const [searchValue, setSearchValue] = useState(filter.search || '');
  const [showFilters, setShowFilters] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(setFilter({ ...filter, search: searchValue }));
  };

  const handleStatusFilter = (status: 'todo' | 'in_progress' | 'done' | undefined) => {
    dispatch(setFilter({ ...filter, status }));
  };

  const handleClearFilters = () => {
    dispatch(clearFilter());
    setSearchValue('');
  };

  const statusOptions = [
    { value: undefined, label: 'All' },
    { value: 'todo', label: 'To Do' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'done', label: 'Done' },
  ];

  return (
    <div className="bg-surface border-b border-gray-700 px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search tiles..."
              className="input w-64 pl-10"
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </form>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 rounded-lg transition-colors ${
                showFilters ? 'bg-primary-600 text-white' : 'text-gray-300 hover:bg-surface-hover'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
            </button>

            {(filter.status || filter.search) && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-gray-400 hover:text-white"
              >
                Clear filters
              </button>
            )}
          </div>

          {showFilters && (
            <div className="flex items-center gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value || 'all'}
                  onClick={() => handleStatusFilter(option.value)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    filter.status === option.value
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface-hover text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button onClick={onAddTile} className="btn-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Tile
        </button>
      </div>
    </div>
  );
}

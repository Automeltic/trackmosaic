import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setTiles, setLoading } from '../store/slices/tilesSlice';
import { selectProject } from '../store/slices/projectsSlice';
import { joinProject, leaveProject } from '../services/socket';
import { MosaicCanvas, BoardToolbar } from '../components/Board';
import CreateTileModal from '../components/Tile/CreateTileModal';

export default function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const dispatch = useDispatch<AppDispatch>();

  const project = useSelector((state: RootState) =>
    state.projects.projects.find((p) => p.id === projectId)
  );
  const tiles = useSelector((state: RootState) => state.tiles.tiles);
  const isLoading = useSelector((state: RootState) => state.tiles.isLoading);
  const presenceUsers = useSelector((state: RootState) => state.presence.users);

  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (projectId) {
      dispatch(selectProject(projectId));
      dispatch(setLoading(true));

      fetchTiles();

      joinProject(projectId);
    }

    return () => {
      if (projectId) {
        leaveProject(projectId);
      }
    };
  }, [projectId, dispatch]);

  const fetchTiles = async () => {
    const token = localStorage.getItem('token');
    if (!token || !projectId) return;

    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            query GetProject($id: ID!) {
              project(id: $id) {
                id
                name
                description
                boardConfig {
                  gridSize
                  snapToGrid
                  showDependencies
                  defaultTileWidth
                  defaultTileHeight
                  backgroundColor
                }
                tiles {
                  id
                  projectId
                  title
                  description
                  status
                  priority
                  color
                  assigneeId
                  dueDate
                  positionX
                  positionY
                  width
                  height
                  metadata
                  createdAt
                  updatedAt
                  assignee {
                    id
                    displayName
                    avatarUrl
                  }
                }
              }
            }
          `,
          variables: { id: projectId },
        }),
      });

      const data = await response.json();

      if (data.data?.project?.tiles) {
        dispatch(setTiles(data.data.project.tiles));
      }
    } catch (error) {
      console.error('Error fetching tiles:', error);
    }
  };

  const handleAddTile = useCallback(() => {
    setShowCreateModal(true);
  }, []);

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Project not found</h2>
          <p className="text-gray-400">The project you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <header className="bg-surface border-b border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-gray-400">{project.description}</p>
            )}
          </div>

          <div className="flex items-center gap-4">
            {presenceUsers.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">
                  {presenceUsers.length} online
                </span>
                <div className="flex -space-x-2">
                  {presenceUsers.slice(0, 5).map((user) => (
                    <div
                      key={user.id}
                      className="w-8 h-8 rounded-full bg-primary-500 border-2 border-surface flex items-center justify-center text-xs font-medium"
                      title={user.displayName}
                    >
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <BoardToolbar onAddTile={handleAddTile} />

      <div className="flex-1 overflow-hidden">
        <MosaicCanvas />
      </div>

      <CreateTileModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}

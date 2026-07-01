import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setProjects, setTeams, addTeam } from '../store/slices/projectsSlice';
import { useAuth } from '../contexts/AuthContext';

export default function DashboardPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const projects = useSelector((state: RootState) => state.projects.projects);
  const teams = useSelector((state: RootState) => state.projects.teams);

  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            query {
              myTeams {
                id
                name
                description
                createdAt
              }
              projects {
                id
                teamId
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
                createdAt
              }
            }
          `,
        }),
      });

      const data = await response.json();

      if (data.data) {
        dispatch(setTeams(data.data.myTeams || []));
        dispatch(setProjects(data.data.projects || []));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !newTeamName.trim()) return;

    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation CreateTeam($input: CreateTeamInput!) {
              createTeam(input: $input) {
                id
                name
                description
                createdAt
              }
            }
          `,
          variables: { input: { name: newTeamName } },
        }),
      });

      const data = await response.json();

      if (data.data?.createTeam) {
        dispatch(addTeam(data.data.createTeam));
        setNewTeamName('');
        setIsCreatingTeam(false);
      }
    } catch (error) {
      console.error('Error creating team:', error);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !newProjectName.trim() || !selectedTeamId) return;

    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation CreateProject($input: CreateProjectInput!) {
              createProject(input: $input) {
                id
                teamId
                name
                description
                boardConfig
                createdAt
              }
            }
          `,
          variables: { input: { teamId: selectedTeamId, name: newProjectName } },
        }),
      });

      const data = await response.json();

      if (data.data?.createProject) {
        dispatch(setProjects([...projects, data.data.createProject]));
        setNewProjectName('');
        setSelectedTeamId('');
        setIsCreatingProject(false);
        navigate(`/project/${data.data.createProject.id}`);
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Welcome back, {user?.displayName || 'User'}</h1>
          <p className="text-gray-400">Manage your projects and teams</p>
        </div>

        <div className="grid gap-8">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Teams</h2>
              <button
                onClick={() => setIsCreatingTeam(true)}
                className="btn-primary text-sm"
              >
                Create Team
              </button>
            </div>

            {isCreatingTeam && (
              <form onSubmit={handleCreateTeam} className="mb-4 p-4 bg-surface rounded-lg">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    className="input flex-1"
                    placeholder="Team name"
                    autoFocus
                  />
                  <button type="submit" className="btn-primary">
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingTeam(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {teams.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-gray-400 mb-4">No teams yet</p>
                <p className="text-sm text-gray-500">
                  Create a team to start organizing your projects
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teams.map((team) => (
                  <div key={team.id} className="card p-4">
                    <h3 className="font-semibold mb-2">{team.name}</h3>
                    {team.description && (
                      <p className="text-sm text-gray-400 mb-4">{team.description}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {projects.filter((p) => p.teamId === team.id).length} projects
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Projects</h2>
              <button
                onClick={() => setIsCreatingProject(true)}
                disabled={teams.length === 0}
                className="btn-primary text-sm"
              >
                Create Project
              </button>
            </div>

            {isCreatingProject && (
              <form onSubmit={handleCreateProject} className="mb-4 p-4 bg-surface rounded-lg">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="input"
                    required
                  >
                    <option value="">Select team</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="input"
                    placeholder="Project name"
                    required
                  />
                </div>
                <div className="flex gap-3 mt-3">
                  <button type="submit" className="btn-primary">
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingProject(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {projects.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-gray-400 mb-4">No projects yet</p>
                <p className="text-sm text-gray-500">
                  {teams.length > 0
                    ? 'Create a project to start building your mosaic'
                    : 'Create a team first to start creating projects'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    to={`/project/${project.id}`}
                    className="card p-4 hover:bg-surface-hover transition-colors"
                  >
                    <div
                      className="w-full h-24 rounded-lg mb-3"
                      style={{
                        backgroundColor: project.boardConfig?.backgroundColor || '#1a1a2e',
                      }}
                    />
                    <h3 className="font-semibold mb-1">{project.name}</h3>
                    {project.description && (
                      <p className="text-sm text-gray-400 line-clamp-2">{project.description}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                      <span>{teams.find((t) => t.id === project.teamId)?.name}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

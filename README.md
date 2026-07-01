# TrackMosaic

A sleek, web-based project management platform that replaces conventional kanban boards with an interactive mosaic layout. Each tile represents a task or milestone, and users can drag, resize, and color-code them to reflect priority, status, or team ownership.

## Features

- **Interactive Mosaic Board** - Drag, resize, and rearrange tiles freely on an infinite canvas
- **Real-time Collaboration** - Multiple users can see live updates via WebSockets
- **AI-Powered Suggestions** - Analyzes task dependencies and suggests optimal prioritization
- **Team Management** - Create teams, manage members, and control access
- **GitHub, Slack, and Jira Integrations** - Connect your favorite tools via the plugin system
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Activity Logging** - Complete audit trail for all changes

## Architecture

```
├── packages/
│   ├── frontend/          # React + Tailwind CSS frontend
│   ├── backend/           # Node.js + Express + GraphQL backend
│   ├── ai-engine/         # Python FastAPI AI microservice
│   ├── plugin-sdk/         # SDK for building integrations
│   └── shared/            # Shared TypeScript types and utilities
```

## Tech Stack

### Frontend
- React 18 with TypeScript
- Redux Toolkit for state management
- Tailwind CSS for styling
- Socket.io-client for real-time updates
- Apollo Client for GraphQL

### Backend
- Node.js with Express
- GraphQL with Apollo Server
- PostgreSQL with TypeORM
- Socket.io for WebSocket communication
- JWT for authentication

### AI Engine
- Python FastAPI
- NetworkX for dependency graph analysis
- Provides priority suggestions and resource allocation

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- PostgreSQL 14+
- npm or yarn

### Environment Setup

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Copy the example environment file:

```bash
cp .env.example .env
```

3. Update the `.env` file with your configuration, especially:
   - `DATABASE_URL` - PostgreSQL connection string
   - `JWT_SECRET` - Secret key for JWT signing

### Database Setup

1. Create the database:

```sql
CREATE DATABASE trackmosaic;
```

2. Run migrations:

```bash
npm run db:migrate
```

3. (Optional) Seed the database with demo data:

```bash
npm run db:seed
```

### Running the Application

#### Development Mode

Start all services concurrently:

```bash
npm run dev
```

This starts:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- AI Engine: http://localhost:3002

#### Individual Services

Start only the backend:

```bash
npm run dev:backend
```

Start only the frontend:

```bash
npm run dev:frontend
```

Start only the AI engine:

```bash
npm run dev:ai
```

### Demo Credentials

After seeding the database, you can log in with:

- **Email:** demo@trackmosaic.io
- **Password:** Password123!

## Project Structure

### Frontend (`packages/frontend`)

```
src/
├── components/          # React components
│   ├── Board/         # Mosaic board components
│   ├── Layout/        # App layout components
│   └── Tile/          # Tile components
├── contexts/          # React contexts
├── hooks/             # Custom React hooks
├── lib/               # Third-party library configuration
├── pages/             # Page components
├── services/          # API and WebSocket services
├── store/             # Redux store and slices
├── styles/            # Global styles
└── types/             # TypeScript type definitions
```

### Backend (`packages/backend`)

```
src/
├── config/            # Configuration
├── db/                # Database entities and migrations
├── graphql/           # GraphQL schema and resolvers
├── middleware/        # Express middleware
├── routes/            # REST API routes
├── services/          # Business logic services
├── socket/            # WebSocket handlers
└── index.ts           # Application entry point
```

### AI Engine (`packages/ai-engine`)

```
app/
├── api/               # API endpoints
├── services/          # AI analysis services
│   ├── dependency_analyzer.py
│   ├── priority_suggester.py
│   └── resource_allocator.py
└── main.py            # FastAPI entry point
```

## API Documentation

### GraphQL Endpoint

`POST /graphql`

The GraphQL API provides the following main operations:

#### Queries

- `me` - Get current user
- `myTeams` - Get user's teams
- `projects(teamId)` - Get projects
- `tiles(projectId, filter)` - Get tiles with optional filters
- `tileGroups(projectId)` - Get tile groups
- `aiSuggestions(projectId)` - Get AI suggestions

#### Mutations

- `register(input)` - Register new user
- `login(input)` - Login user
- `createTeam(input)` - Create a team
- `createProject(input)` - Create a project
- `createTile(input)` - Create a tile
- `updateTile(id, input)` - Update a tile
- `moveTile(id, input)` - Move a tile
- `resizeTile(id, input)` - Resize a tile
- `deleteTile(id)` - Delete a tile
- `createDependency(input)` - Create dependency between tiles
- `requestAISuggestions(projectId)` - Request AI analysis

### REST Endpoints

- `POST /api/upload` - Upload file attachments
- `POST /api/webhooks/github` - GitHub webhook receiver
- `POST /api/webhooks/slack` - Slack webhook receiver
- `POST /api/webhooks/jira` - Jira webhook receiver

### WebSocket Events

See `packages/shared/src/constants.ts` for the complete list of WebSocket events.

## Integrations

### GitHub Integration

Configure GitHub integration to:
- Pull issues as tiles
- Link pull requests to tiles
- Trigger CI/CD pipelines
- Track commit status

### Slack Integration

Configure Slack integration to:
- Post tile updates to channels
- Receive slash commands to create tiles
- Get notifications for tile changes

### Jira Integration

Configure Jira integration to:
- Bidirectional sync of issues
- Sync status changes
- Import epics and stories

## Building for Production

Build all packages:

```bash
npm run build
```

The build outputs are:
- Frontend: `packages/frontend/dist/`
- Backend: `packages/backend/dist/`
- Shared: `packages/shared/dist/`

## Testing

Run all tests:

```bash
npm run test
```

Run tests for a specific package:

```bash
npm run test --workspace=@trackmosaic/backend
```

## License

Private - All rights reserved

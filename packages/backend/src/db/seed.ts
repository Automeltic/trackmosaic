import { dataSource } from './data-source';
import { User } from './entities/User';
import { Team } from './entities/Team';
import { TeamMember } from './entities/TeamMember';
import { Project } from './entities/Project';
import { Tile } from './entities/Tile';
import { TileGroup } from './entities/TileGroup';
import { Dependency } from './entities/Dependency';
import bcrypt from 'bcryptjs';

async function seed() {
  try {
    await dataSource.initialize();
    console.log('Database connected');

    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    console.log('Seeding database...');

    const passwordHash = await bcrypt.hash('Password123!', 10);

    const user1 = queryRunner.manager.create(User, {
      email: 'demo@trackmosaic.io',
      passwordHash,
      displayName: 'Demo User',
    });
    await queryRunner.manager.save(user1);

    const user2 = queryRunner.manager.create(User, {
      email: 'alice@trackmosaic.io',
      passwordHash,
      displayName: 'Alice Johnson',
    });
    await queryRunner.manager.save(user2);

    const user3 = queryRunner.manager.create(User, {
      email: 'bob@trackmosaic.io',
      passwordHash,
      displayName: 'Bob Smith',
    });
    await queryRunner.manager.save(user3);

    const team = queryRunner.manager.create(Team, {
      name: 'TrackMosaic Team',
      description: 'The main development team for TrackMosaic',
    });
    await queryRunner.manager.save(team);

    const member1 = queryRunner.manager.create(TeamMember, {
      userId: user1.id,
      teamId: team.id,
      role: 'owner',
    });
    await queryRunner.manager.save(member1);

    const member2 = queryRunner.manager.create(TeamMember, {
      userId: user2.id,
      teamId: team.id,
      role: 'admin',
    });
    await queryRunner.manager.save(member2);

    const member3 = queryRunner.manager.create(TeamMember, {
      userId: user3.id,
      teamId: team.id,
      role: 'member',
    });
    await queryRunner.manager.save(member3);

    const project = queryRunner.manager.create(Project, {
      teamId: team.id,
      name: 'TrackMosaic Development',
      description: 'Main development project for TrackMosaic platform',
    });
    await queryRunner.manager.save(project);

    const sprint1Group = queryRunner.manager.create(TileGroup, {
      projectId: project.id,
      name: 'Sprint 1',
      color: '#22c55e',
    });
    await queryRunner.manager.save(sprint1Group);

    const sprint2Group = queryRunner.manager.create(TileGroup, {
      projectId: project.id,
      name: 'Sprint 2',
      color: '#f59e0b',
    });
    await queryRunner.manager.save(sprint2Group);

    const backendGroup = queryRunner.manager.create(TileGroup, {
      projectId: project.id,
      name: 'Backend',
      color: '#6366f1',
    });
    await queryRunner.manager.save(backendGroup);

    const frontendGroup = queryRunner.manager.create(TileGroup, {
      projectId: project.id,
      name: 'Frontend',
      color: '#ec4899',
    });
    await queryRunner.manager.save(frontendGroup);

    const tile1 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Setup project architecture',
      description: 'Define the overall system architecture and tech stack',
      status: 'done',
      priority: 10,
      color: '#3b82f6',
      assigneeId: user1.id,
      positionX: 0,
      positionY: 0,
      width: 250,
      height: 180,
    });
    await queryRunner.manager.save(tile1);

    const tile2 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Implement user authentication',
      description: 'Create JWT-based auth system with login/register',
      status: 'done',
      priority: 9,
      color: '#ef4444',
      assigneeId: user2.id,
      positionX: 260,
      positionY: 0,
      width: 220,
      height: 160,
    });
    await queryRunner.manager.save(tile2);

    const tile3 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Build mosaic board UI',
      description: 'Create the interactive drag-and-drop mosaic canvas',
      status: 'in_progress',
      priority: 8,
      color: '#22c55e',
      assigneeId: user3.id,
      positionX: 0,
      positionY: 190,
      width: 280,
      height: 200,
    });
    await queryRunner.manager.save(tile3);

    const tile4 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Implement WebSocket real-time sync',
      description: 'Add Socket.io for live collaboration features',
      status: 'todo',
      priority: 7,
      color: '#f59e0b',
      assigneeId: user1.id,
      positionX: 290,
      positionY: 190,
      width: 240,
      height: 170,
    });
    await queryRunner.manager.save(tile4);

    const tile5 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Create GraphQL API',
      description: 'Build the GraphQL schema and resolvers',
      status: 'in_progress',
      priority: 8,
      color: '#a855f7',
      assigneeId: user2.id,
      positionX: 540,
      positionY: 0,
      width: 230,
      height: 180,
    });
    await queryRunner.manager.save(tile5);

    const tile6 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Setup CI/CD pipeline',
      description: 'Configure GitHub Actions for automated testing and deployment',
      status: 'todo',
      priority: 5,
      color: '#14b8a6',
      assigneeId: user3.id,
      positionX: 540,
      positionY: 190,
      width: 200,
      height: 150,
    });
    await queryRunner.manager.save(tile6);

    const tile7 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'Design system implementation',
      description: 'Create reusable UI components with Tailwind CSS',
      status: 'todo',
      priority: 6,
      color: '#ec4899',
      assigneeId: user1.id,
      positionX: 0,
      positionY: 400,
      width: 260,
      height: 180,
    });
    await queryRunner.manager.save(tile7);

    const tile8 = queryRunner.manager.create(Tile, {
      projectId: project.id,
      title: 'PostgreSQL schema design',
      description: 'Design and implement database schema',
      status: 'done',
      priority: 9,
      color: '#6366f1',
      assigneeId: user2.id,
      positionX: 270,
      positionY: 400,
      width: 240,
      height: 160,
    });
    await queryRunner.manager.save(tile8);

    const dep1 = queryRunner.manager.create(Dependency, {
      sourceTileId: tile1.id,
      targetTileId: tile2.id,
      type: 'blocks',
    });
    await queryRunner.manager.save(dep1);

    const dep2 = queryRunner.manager.create(Dependency, {
      sourceTileId: tile2.id,
      targetTileId: tile3.id,
      type: 'blocks',
    });
    await queryRunner.manager.save(dep2);

    const dep3 = queryRunner.manager.create(Dependency, {
      sourceTileId: tile1.id,
      targetTileId: tile5.id,
      type: 'blocks',
    });
    await queryRunner.manager.save(dep3);

    const dep4 = queryRunner.manager.create(Dependency, {
      sourceTileId: tile5.id,
      targetTileId: tile4.id,
      type: 'blocks',
    });
    await queryRunner.manager.save(dep4);

    const dep5 = queryRunner.manager.create(Dependency, {
      sourceTileId: tile3.id,
      targetTileId: tile7.id,
      type: 'relates_to',
    });
    await queryRunner.manager.save(dep5);

    console.log('Seed data inserted successfully');
    await queryRunner.commitTransaction();

    await queryRunner.release();
    await dataSource.destroy();

    console.log('\nDemo credentials:');
    console.log('Email: demo@trackmosaic.io');
    console.log('Password: Password123!');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();

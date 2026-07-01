import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1709300000000 implements MigrationInterface {
  name = 'InitialSchema1709300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        display_name VARCHAR(100) NOT NULL,
        avatar_url TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE teams (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE team_members (
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
        role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
        joined_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, team_id)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        board_config JSONB DEFAULT '{"gridSize": 20, "snapToGrid": true, "showDependencies": true, "defaultTileWidth": 200, "defaultTileHeight": 150, "backgroundColor": "#1a1a2e"}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE tiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        parent_tile_id UUID REFERENCES tiles(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'todo',
        priority INTEGER DEFAULT 0,
        color VARCHAR(7) DEFAULT '#3b82f6',
        assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
        due_date DATE,
        position_x FLOAT NOT NULL DEFAULT 0,
        position_y FLOAT NOT NULL DEFAULT 0,
        width FLOAT DEFAULT 200,
        height FLOAT DEFAULT 150,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_tiles_project ON tiles(project_id)
    `);

    await queryRunner.query(`
      CREATE INDEX idx_tiles_position ON tiles(project_id, position_x, position_y)
    `);

    await queryRunner.query(`
      CREATE TABLE tile_groups (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        color VARCHAR(7) DEFAULT '#3b82f6',
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE tile_group_members (
        tile_id UUID REFERENCES tiles(id) ON DELETE CASCADE,
        group_id UUID REFERENCES tile_groups(id) ON DELETE CASCADE,
        PRIMARY KEY (tile_id, group_id)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE dependencies (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        source_tile_id UUID REFERENCES tiles(id) ON DELETE CASCADE,
        target_tile_id UUID REFERENCES tiles(id) ON DELETE CASCADE,
        type VARCHAR(20) CHECK (type IN ('blocks', 'blocked_by', 'relates_to')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(source_tile_id, target_tile_id)
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_dependencies_source ON dependencies(source_tile_id)
    `);

    await queryRunner.query(`
      CREATE INDEX idx_dependencies_target ON dependencies(target_tile_id)
    `);

    await queryRunner.query(`
      CREATE TABLE integrations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        service VARCHAR(50) NOT NULL,
        config JSONB NOT NULL,
        enabled BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE activity_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id UUID NOT NULL,
        action VARCHAR(50) NOT NULL,
        changes JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_activity_project_created ON activity_logs(project_id, created_at DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS activity_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS integrations`);
    await queryRunner.query(`DROP TABLE IF EXISTS dependencies`);
    await queryRunner.query(`DROP TABLE IF EXISTS tile_group_members`);
    await queryRunner.query(`DROP TABLE IF EXISTS tile_groups`);
    await queryRunner.query(`DROP TABLE IF EXISTS tiles`);
    await queryRunner.query(`DROP TABLE IF EXISTS projects`);
    await queryRunner.query(`DROP TABLE IF EXISTS team_members`);
    await queryRunner.query(`DROP TABLE IF EXISTS teams`);
    await queryRunner.query(`DROP TABLE IF EXISTS users`);
  }
}

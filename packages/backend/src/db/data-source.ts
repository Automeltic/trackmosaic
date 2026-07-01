import { DataSource } from 'typeorm';
import { config } from '../config';
import {
  User,
  Team,
  TeamMember,
  Project,
  Tile,
  TileGroup,
  Dependency,
  Integration,
  ActivityLog,
} from './entities';

export const dataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  entities: [
    User,
    Team,
    TeamMember,
    Project,
    Tile,
    TileGroup,
    Dependency,
    Integration,
    ActivityLog,
  ],
  migrations: ['./src/db/migrations/*.ts'],
  synchronize: false,
  logging: config.nodeEnv === 'development',
});

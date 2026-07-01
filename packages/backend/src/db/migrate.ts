import { dataSource } from './data-source';
import { InitialSchema1709300000000 } from './migrations/1709300000000-InitialSchema';

async function migrate() {
  try {
    await dataSource.initialize();
    console.log('Database connected');

    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();

    console.log('Running migrations...');
    const migration = new InitialSchema1709300000000();
    await migration.up(queryRunner);

    console.log('Migrations completed successfully');
    await queryRunner.release();
    await dataSource.destroy();
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();

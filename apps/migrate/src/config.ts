import dotenv from 'dotenv';

dotenv.config();

export function createMigrateConfig(env: NodeJS.ProcessEnv = process.env) {
	return {
		DB_NAME: env.DB_NAME || 'northernexplorer',
		DB_USER: env.DB_USER || 'postgres',
		DB_PASS: env.DB_PASS || 'password',
		DB_HOST: env.DB_HOST || '127.0.0.1',
		DB_PORT: parseInt(env.DB_PORT || '5432', 10),
	};
}

export const config = createMigrateConfig();

import dotenv from 'dotenv';

dotenv.config();

export function createImageProcessorConfig(env: NodeJS.ProcessEnv = process.env) {
	return {
		PORT: env.PORT ? parseInt(env.PORT, 10) : 5002,
		DB_HOST: env.DB_HOST || 'localhost',
		DB_PORT: parseInt(env.DB_PORT || '5432', 10),
		DB_NAME: env.DB_NAME || 'northernexplorer',
		DB_USER: env.DB_USER || 'postgres',
		DB_PASS: env.DB_PASS || 'password',
		DEBUG: env.NODE_ENV !== 'production',
		SPACES_DOCUMENT_ROOT: env.SPACES_DOCUMENT_ROOT || 'development',
		SPACES_REGION: env.SPACES_REGION || '',
		SPACES_BUCKET: env.SPACES_BUCKET || '',
		SPACES_CDN_URL: env.SPACES_CDN_URL || '',
		SPACES_ACCESS_KEY: env.SPACES_ACCESS_KEY || '',
		SPACES_SECRET_KEY: env.SPACES_SECRET_KEY || '',
	};
}

export const config = createImageProcessorConfig();

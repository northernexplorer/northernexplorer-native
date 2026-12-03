import {configureDomainConfig} from '@northernexplorer/domain/config';
import dotenv from 'dotenv';

dotenv.config();

export function createMigrateConfig(env: NodeJS.ProcessEnv = process.env) {
	return {
		DB_NAME: env.DB_NAME || 'northernexplorer',
		DB_USER: env.DB_USER || 'postgres',
		DB_PASS: env.DB_PASS || 'password',
		DB_HOST: env.DB_HOST || '127.0.0.1',
		DB_PORT: parseInt(env.DB_PORT || '5432', 10),
		WEATHER_API_KEY: env.WEATHER_API_KEY,
		ACCESS_SECRET: env.ACCESS_SECRET || 'TEMP_ACCESS_SECRET',
		REFRESH_SECRET: env.REFRESH_SECRET || 'TEMP_REFRESH_SECRET',
		EMAIL_API_KEY: env.EMAIL_API_KEY,
		EMAIL_FROM: env.EMAIL_FROM || 'noreply@northernexplorer.org',
		ACTIVATION_SECRET: env.ACTIVATION_SECRET || 'TEMP_ACTIVATION_SECRET',
		WEB_URL: env.WEB_URL || 'http://localhost:7001',
		REVENUE_CAT_ACCESS_CODE: env.REVENUE_CAT_ACCESS_CODE || 'TEMP_REVENUE_CAT_ACCESS_CODE',
		REQUIRED_ANDROID_VERSION: env.REQUIRED_ANDROID_VERSION || '1',
		REQUIRED_IOS_VERSION: env.REQUIRED_IOS_VERSION || '1',
		SPACES_DOCUMENT_ROOT: env.SPACES_DOCUMENT_ROOT || 'development',
		SPACES_REGION: env.SPACES_REGION || '',
		SPACES_BUCKET: env.SPACES_BUCKET || '',
		SPACES_ACCESS_KEY: env.SPACES_ACCESS_KEY || '',
		SPACES_SECRET_KEY: env.SPACES_SECRET_KEY || '',
	};
}

export const config = createMigrateConfig();

configureDomainConfig(config);

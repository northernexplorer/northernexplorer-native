import './domain-config-bootstrap';
import 'reflect-metadata';
import {defineConfig} from '@mikro-orm/postgresql';
import {entities} from '@northernexplorer/domain';
import {config} from './config';

export default defineConfig({
	host: config.DB_HOST,
	port: config.DB_PORT,
	dbName: config.DB_NAME,
	user: config.DB_USER,
	password: config.DB_PASS,
	entities,
	debug: process.env.NODE_ENV !== 'production',
});

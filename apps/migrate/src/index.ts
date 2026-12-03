import './domain-config-bootstrap';
import 'reflect-metadata';
import {MikroORM} from '@mikro-orm/core';
import {PostgreSqlDriver} from '@mikro-orm/postgresql';
import {Migration} from '@northernexplorer/domain';
import ormConfig from './mikro-orm.config';
import {migrationsRegistry} from './migrations';

async function runIncrementalMigrations() {
	console.log('Initializing Native SQL Migration Service...');
	let orm: MikroORM<PostgreSqlDriver> | undefined;

	try {
		orm = await MikroORM.init(ormConfig);
		const em = orm.em.fork();
		await em.getConnection().execute(`
        CREATE TABLE IF NOT EXISTS "migration" (
                                                           "migration_key" VARCHAR(255) PRIMARY KEY,
            "executed_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
                                        );
    `);

		// Query already executed migrations
		const executedMigrations = await em.find(Migration, {});
		const executedKeys = new Set(executedMigrations.map(migration => migration.migrationKey));

		const pendingKeys = Object.keys(migrationsRegistry).filter(key => !executedKeys.has(key));

		if (pendingKeys.length === 0) {
			console.log('Database schema is up to date. No pending migrations found.');
			return;
		}

		console.log(`Found ${pendingKeys.length} pending migration batches to execute.`);

		// Process each missing migration file sequentially
		for (const key of pendingKeys) {
			console.log(`\nProcessing batch: [${key}]`);
			const sqlLines = migrationsRegistry[key];

			await em.transactional(async transactionalEm => {
				// Run every line in the array
				for (let i = 0; i < sqlLines.length; i++) {
					const sqlLine = sqlLines[i].trim();
					if (!sqlLine) continue;

					await transactionalEm.getConnection().execute(sqlLine);
				}

				transactionalEm.persist(new Migration({migrationKey: key}));
				await transactionalEm.flush();
			});
			console.log(`Completed and recorded migration: [${key}]`);
		}

		console.log('\nAll structural updates applied cleanly!');
	} catch (error) {
		console.error('\n Migration batch aborted due to execution error. Changes rolled back.');
		console.error(error);
		process.exitCode = 1;
	} finally {
		if (orm) {
			try {
				await orm.close(true);
				console.log('MikroORM connection closed cleanly.');
			} catch (error) {
				console.error('Failed to close MikroORM connection cleanly.', error);
				process.exitCode = 1;
			}
		}
	}
}

runIncrementalMigrations().catch(error => {
	console.error('Failed to initialize Native SQL Migration Service.', error);
	process.exitCode = 1;
});

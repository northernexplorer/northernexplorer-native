import {Pool} from 'pg';
import {configureDomainConfig, Migration} from '@northernexplorer/domain';
import {config} from './config';
import {migrationsRegistry} from './migrations';

configureDomainConfig(config);

const pool = new Pool({
	database: config.DB_NAME,
	user: config.DB_USER,
	password: config.DB_PASS,
	host: config.DB_HOST,
	port: config.DB_PORT,
});

async function runIncrementalMigrations() {
	console.log('Initializing Native SQL Migration Service...');
	const client = await pool.connect();

	try {
		await client.query(`
        CREATE TABLE IF NOT EXISTS "migration" (
                                                           "migration_key" VARCHAR(255) PRIMARY KEY,
            "executed_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
                                        );
    `);

		// Query already executed migrations
		const {rows} = await client.query('SELECT migration_key FROM migration');
		const executedKeys = new Set(rows.map(row => row.migration_key));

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

			// Start transaction
			await client.query('BEGIN');

			try {
				// Run every line in the array
				for (let i = 0; i < sqlLines.length; i++) {
					const sqlLine = sqlLines[i].trim();
					if (!sqlLine) continue;

					await client.query(sqlLine);
				}

				// Log this key so it skips next time (using standard $1 token placeholder for pg)
				const migration = new Migration({migrationKey: key});
				await client.query('INSERT INTO migration (migration_key, executed_at) VALUES ($1, CURRENT_TIMESTAMP)', [migration.migrationKey]);
				await client.query('COMMIT');
				console.log(`Completed and recorded migration: [${key}]`);
			} catch (txError) {
				await client.query('ROLLBACK');
				throw txError;
			}
		}

		console.log('\nAll structural updates applied cleanly!');
	} catch (error) {
		console.error('\n Migration batch aborted due to execution error. Changes rolled back.');
		console.error(error);
		process.exit(1);
	} finally {
		client.release();
		await pool.end();
		console.log('Connection pool released cleanly.');
		process.exit(0);
	}
}

runIncrementalMigrations();

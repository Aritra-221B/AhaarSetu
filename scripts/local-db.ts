import { existsSync } from 'node:fs';
import EmbeddedPostgres from 'embedded-postgres';

/** Runs PostgreSQL for development without Docker. Matches the URLs in .env.example. Data stays in .local-db. */
async function main() {
  const databaseDir = '.local-db';
  const isNew = !existsSync(databaseDir);
  const postgres = new EmbeddedPostgres({
    databaseDir,
    user: 'ahaar',
    password: 'ahaar',
    port: 5432,
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--no-locale'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: () => {},
  });
  if (isNew) await postgres.initialise();
  await postgres.start();
  if (isNew) await postgres.createDatabase('ahaarsetu');
  console.log('PostgreSQL is running on 127.0.0.1:5432. Press Ctrl+C to stop it.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

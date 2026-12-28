import { execFileSync } from 'node:child_process';

const DEFAULT_URL =
  'postgresql://emarket:emarket@localhost:5433/emarket_test?schema=public';

export default function globalSetup(): void {
  const url = new URL(process.env.TEST_DATABASE_URL ?? DEFAULT_URL);
  if (!url.pathname.endsWith('_test')) {
    throw new Error(
      'The integration tests erase all data: the database name must end with _test',
    );
  }
  url.searchParams.set('connection_limit', '10');
  process.env.DATABASE_URL = url.toString();

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { stdio: 'inherit' });
}

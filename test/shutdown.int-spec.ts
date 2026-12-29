import { ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { AddressInfo, createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { PrismaService } from '../src/infra/db/prisma/prisma-service';
import { runQueuedBehind } from './lock-queue';

const LOCK_PRODUCTS = Prisma.sql`LOCK TABLE "Product" IN ACCESS EXCLUSIVE MODE`;

const prisma = new PrismaService();

let server: ChildProcess;
let baseUrl: string;
let serverLog = '';

const freePort = async () => {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address() as AddressInfo;
  probe.close();
  return port;
};

const isUp = () =>
  fetch(`${baseUrl}/health`).then(
    ({ ok }) => ok,
    () => false,
  );

const waitUntilUp = async (expected: boolean) => {
  for (let attempt = 0; attempt < 200; attempt++) {
    if ((await isUp()) === expected) return;
    await sleep(100);
  }
  throw new Error(
    `The server did not ${expected ? 'start' : 'stop accepting requests'}:\n${serverLog}`,
  );
};

describe('Health and shutdown', () => {
  beforeAll(async () => {
    await prisma.$connect();
    const port = await freePort();
    baseUrl = `http://127.0.0.1:${port}`;
    server = spawn(
      process.execPath,
      ['-r', 'ts-node/register/transpile-only', 'src/main.ts'],
      {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          PORT: String(port),
          TRUST_PROXY: '0',
          JWT_SECRET: 'integration-test-secret-with-32-characters',
        },
      },
    );
    for (const stream of [server.stdout, server.stderr]) {
      stream?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));
    }
    await waitUntilUp(true);
  }, 60_000);

  afterAll(async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      server.kill('SIGKILL');
      await once(server, 'exit');
    }
    await prisma.$disconnect();
  });

  it('answers the health check without a token', async () => {
    const response = await request(baseUrl).get('/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('sends security headers', async () => {
    const { headers } = await request(baseUrl).get('/health');

    expect(headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'strict-transport-security': 'max-age=31536000',
    });
    expect(headers).not.toHaveProperty('x-powered-by');
  });

  it('finishes running requests before exiting on SIGTERM', async () => {
    const exited = once(server, 'exit');

    const [result] = await runQueuedBehind(
      prisma,
      LOCK_PRODUCTS,
      [() => fetch(`${baseUrl}/products/categories`)],
      async () => {
        server.kill('SIGTERM');
        await waitUntilUp(false);
        expect(server.signalCode).toBeNull();
      },
    );

    expect(result).toMatchObject({
      status: 'fulfilled',
      value: { status: 200 },
    });
    await exited;
  });
});

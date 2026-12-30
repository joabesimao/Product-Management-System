import { setTimeout as sleep } from 'node:timers/promises';
import { Prisma, PrismaClient } from '@prisma/client';

const POLL_INTERVAL = 20;
const MAX_POLLS = 250;

type Operation = () => Promise<unknown>;

const waitForBlocked = async (
  prisma: PrismaClient,
  expected: number,
): Promise<void> => {
  let blocked = 0;
  for (let poll = 0; poll < MAX_POLLS; poll++) {
    const [row] = await prisma.$queryRaw<{ blocked: number }[]>`
      SELECT count(*)::int AS "blocked"
      FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    blocked = row.blocked;
    if (blocked === expected) return;
    await sleep(POLL_INTERVAL);
  }
  throw new Error(`Expected ${expected} blocked operations, found ${blocked}`);
};

export const lockAccount = (id: number) =>
  Prisma.sql`SELECT "id" FROM "Account" WHERE "id" = ${id} FOR NO KEY UPDATE`;

export const lockProduct = (id: number) =>
  Prisma.sql`SELECT "id" FROM "Product" WHERE "id" = ${id} FOR NO KEY UPDATE`;

export const lockOrder = (id: number) =>
  Prisma.sql`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR NO KEY UPDATE`;

export const runQueuedBehind = async (
  prisma: PrismaClient,
  lock: Prisma.Sql,
  operations: Operation[],
  whileBlocked?: Operation,
): Promise<PromiseSettledResult<unknown>[]> => {
  const running: Promise<PromiseSettledResult<unknown>[]>[] = [];
  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw(lock);
      for (const operation of operations) {
        running.push(Promise.allSettled([operation()]));
        await waitForBlocked(prisma, running.length);
      }
      await whileBlocked?.();
    },
    { timeout: 20_000 },
  );
  return (await Promise.all(running)).flat();
};

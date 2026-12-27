import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import {
  addOutboxEntry,
  addPlateToTodayCache,
  countUnconfirmedForToday,
  isPlateKnownToday,
  listOutboxForToday,
  markRejectedDuplicate,
  migrateDatabase,
  pendingForSync,
  readCachedToday,
  unacknowledgedRejections,
} from '../src/utils/local-db-core.ts';

const TODAY = '2026-12-08';
const YESTERDAY = '2026-12-07';

function open() {
  const raw = new DatabaseSync(':memory:');
  return { raw, db: adapter(raw) };
}

/** Thin expo-sqlite-shaped adapter over node:sqlite. */
function adapter(db) {
  return {
    execAsync: async (sql) => {
      db.exec(sql);
    },
    runAsync: async (sql, ...params) => {
      db.prepare(sql).run(...params);
    },
    getAllAsync: async (sql, ...params) => db.prepare(sql).all(...params),
    getFirstAsync: async (sql, ...params) => db.prepare(sql).get(...params) ?? null,
    withTransactionAsync: async (task) => {
      db.exec('begin');
      try {
        await task();
        db.exec('commit');
      } catch (error) {
        db.exec('rollback');
        throw error;
      }
    },
  };
}

test('migrateDatabase prepares v2 schema and stamps the version', async () => {
  const { db } = open();
  await migrateDatabase(db);
  const version = await db.getFirstAsync('pragma user_version');
  assert.equal(version.user_version, 2);
  const columns = (await db.getAllAsync('pragma table_info(outbox)')).map((row) => row.name);
  assert.ok(columns.includes('user_id'));
  const meta = (await db.getAllAsync('pragma table_info(today_meta)')).map((row) => row.name);
  assert.deepEqual(meta.sort(), ['entry_date', 'fetched_at', 'my_count', 'user_id'].sort());
});

test('migrateDatabase resets v1 data and stamps v2', async () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec(`
    create table outbox (id text primary key, plate text, plate_normalized text, plate_source text, captured_at text, status text, attempts integer, last_error text, created_at text, acknowledged_at text);
    create table today_plates (entry_date text, plate_normalized text, primary key (entry_date, plate_normalized));
    create table today_meta (entry_date text primary key, server_count integer, fetched_at text);
    insert into outbox (id, plate, plate_normalized, plate_source, captured_at, status, created_at) values ('legacy', 'X', 'X', 'ocr', 'x', 'pending', 'x');
    insert into today_meta (entry_date, server_count, fetched_at) values ('${TODAY}', 2, 'x');
    pragma user_version = 1;
  `);

  await migrateDatabase(adapter(raw));
  assert.equal(raw.prepare('select count(*) as n from outbox').get().n, 0);
  assert.equal(raw.prepare('pragma user_version').get().user_version, 2);
  assert.ok(raw.prepare('pragma table_info(outbox)').all().some((row) => row.name === 'user_id'));
});

test('pending and count queries are owner-scoped; rejections stay with their owner', async () => {
  const { db } = open();
  await migrateDatabase(db);
  const aEntry = await addOutboxEntry(db, {
    userId: 'user-a',
    plate: 'AG 2119 KC',
    source: 'ocr',
    capturedAt: '2026-12-08T01:00:00.000Z',
  });
  const bEntry = await addOutboxEntry(db, {
    userId: 'user-b',
    plate: 'B 9101 QAA',
    source: 'manual',
    capturedAt: '2026-12-08T02:00:00.000Z',
  });

  const pendingA = await pendingForSync(db, 'user-a');
  assert.deepEqual(pendingA.map((row) => row.id), [aEntry.id]);

  assert.equal(await countUnconfirmedForToday(db, 'user-a', TODAY), 1);
  assert.equal(await countUnconfirmedForToday(db, 'user-b', TODAY), 1);
  assert.equal(await countUnconfirmedForToday(db, 'user-c', TODAY), 0);

  await markRejectedDuplicate(db, bEntry.id, 'duplicate');
  const rejectionsB = await unacknowledgedRejections(db, 'user-b');
  assert.deepEqual(
    rejectionsB.map((row) => ({ id: row.id, userId: row.userId })),
    [{ id: bEntry.id, userId: 'user-b' }],
  );
  assert.equal((await unacknowledgedRejections(db, 'user-a')).length, 0);
});

test('duplicate rule stays cross-account through the real functions', async () => {
  const { db } = open();
  await migrateDatabase(db);
  await addOutboxEntry(db, {
    userId: 'user-a',
    plate: 'AG 2119 KC',
    source: 'ocr',
    capturedAt: '2026-12-08T01:00:00.000Z',
  });

  // Another account's pending plate blocks the same plate today.
  assert.equal(await isPlateKnownToday(db, 'AG2119KC', TODAY), true);
  // The global server plate cache blocks as well.
  await addPlateToTodayCache(db, 'B9101QAA', TODAY);
  assert.equal(await isPlateKnownToday(db, 'B 9101 QAA', TODAY), true);
});

test('late-synced duplicate is cached under the entry day, not today', async () => {
  const { db } = open();
  await migrateDatabase(db);
  // A 23:59 entry synced at 00:05 was rejected for yesterday.
  await addPlateToTodayCache(db, 'Z5702DBL', YESTERDAY);

  assert.equal(await isPlateKnownToday(db, 'Z 5702 DBL', TODAY), false);
  const cached = await readCachedToday(db, 'user-a', TODAY);
  assert.ok(!cached.plates.includes('Z5702DBL'));
});

test('today count cache is per user while the plate set is global', async () => {
  const { raw, db } = open();
  await migrateDatabase(db);
  raw.prepare(
    "insert into today_meta (entry_date, user_id, my_count, fetched_at) values (?, 'user-a', 2, 'x')",
  ).run(TODAY);
  raw.prepare(
    "insert into today_meta (entry_date, user_id, my_count, fetched_at) values (?, 'user-b', 1, 'x')",
  ).run(TODAY);

  const forA = await readCachedToday(db, 'user-a', TODAY);
  const forB = await readCachedToday(db, 'user-b', TODAY);
  assert.equal(forA.myCount, 2);
  assert.equal(forB.myCount, 1);

  await addPlateToTodayCache(db, 'AG2119KC', TODAY);
  assert.equal((await listOutboxForToday(db, TODAY)).length, 0);
  const todayPlates = await db.getAllAsync(
    'select plate_normalized from today_plates where entry_date = ?',
    TODAY,
  );
  assert.deepEqual(todayPlates.map((row) => row.plate_normalized), ['AG2119KC']);
});

test('migrateDatabase reruns crash reset and purge without resetting v2 data', async () => {
  const { raw, db } = open();
  await migrateDatabase(db);
  const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
  await addOutboxEntry(db, {
    userId: 'user-a',
    plate: 'B 1234 CD',
    source: 'manual',
    capturedAt: old,
  });
  raw.prepare("update outbox set status = 'synced' where plate_normalized = 'B1234CD'").run();
  await addOutboxEntry(db, {
    userId: 'user-a',
    plate: 'F 6509 MZ',
    source: 'manual',
    capturedAt: old,
  });
  raw.prepare("update outbox set status = 'syncing' where plate_normalized = 'F6509MZ'").run();
  // The purge is keyed on created_at, which addOutboxEntry sets to now.
  raw.prepare("update outbox set created_at = ? where plate_normalized in ('B1234CD', 'F6509MZ')").run(old);

  await migrateDatabase(db);
  const rows = await db.getAllAsync('select plate_normalized, status from outbox');
  assert.deepEqual(
    rows.map((row) => ({ plate_normalized: row.plate_normalized, status: row.status })),
    [{ plate_normalized: 'F6509MZ', status: 'pending' }],
  );
});

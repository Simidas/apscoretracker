import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

import { createLoader } from "./load-ts.mjs";

const migration = readFileSync(
  new URL("../migrations/0001_v2_core.sql", import.meta.url),
  "utf8"
);
const input = { subjectId: "ap-lang", mcqScore: 30, frqScore: 12 };

function loadModules(db) {
  const load = createLoader(db);
  return {
    ...load("@/lib/v2/records"),
    ...load("@/lib/v2/limits"),
    ...load("@/lib/v2/api"),
  };
}

function fixture(t, { runResult } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec("PRAGMA foreign_keys = ON");
  sqlite.exec(migration);
  const queries = [];
  const db = {
    prepare(query) {
      queries.push(query);
      const statement = sqlite.prepare(query);
      let bindings = [];
      const prepared = {
        bind(...values) {
          bindings = values;
          return prepared;
        },
        async first() {
          return statement.get(...bindings) ?? null;
        },
        async all() {
          return { success: true, results: statement.all(...bindings) };
        },
        async run() {
          // Yield before writing so overlapping requests can both reach the DB.
          // SQLite, not this adapter, executes the quota predicate atomically.
          await new Promise(setImmediate);
          if (runResult) return runResult;
          const { changes } = statement.run(...bindings);
          return { success: true, meta: { changes: Number(changes) } };
        },
      };
      return prepared;
    },
  };

  function user(id = "free-user", tier = "free", status = "none") {
    sqlite
      .prepare(
        `INSERT INTO users (id, email, subscription_tier, subscription_status)
         VALUES (?, ?, ?, ?)`
      )
      .run(id, `${id}@example.test`, tier, status);
    return sqlite.prepare("SELECT * FROM users WHERE id = ?").get(id);
  }

  function seed(owner, count, subjectId = input.subjectId, deletedAt = null) {
    const statement = sqlite.prepare(
      `INSERT INTO exam_records (
         id, user_id, subject_id, date, mcq_score, frq_score,
         total_percent, ap_score, deleted_at
       ) VALUES (?, ?, ?, ?, 30, 12, 67, 4, ?)`
    );
    for (let index = 0; index < count; index += 1) {
      statement.run(
        randomUUID(), owner.id, subjectId, "2026-01-02", deletedAt
      );
    }
  }

  function count(owner, subjectId = input.subjectId) {
    return sqlite
      .prepare(
        `SELECT COUNT(*) AS count FROM exam_records
         WHERE user_id = ? AND subject_id = ? AND deleted_at IS NULL`
      )
      .get(owner.id, subjectId).count;
  }

  return { ...loadModules(db), sqlite, queries, user, seed, count };
}

function assertLimit(error, api) {
  assert.ok(error instanceof api.ApiError);
  assert.equal(error.status, 403);
  assert.equal(error.code, "LIMIT_REACHED");
  assert.equal(api.apiErrorResponse(error).status, 403);
  assert.equal(
    error.message,
    `Free accounts can save up to ${api.getPlanLimits("free").recordsPerSubject} practice tests per subject.`
  );
  return true;
}

test("Free: concurrent writes at 9 records allow exactly one insert", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  api.seed(owner, 9);

  const results = await Promise.allSettled([
    api.createRecord(owner, input),
    api.createRecord(owner, input),
  ]);

  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const rejected = results.filter((result) => result.status === "rejected");
  assert.equal(rejected.length, 1);
  assertLimit(rejected[0].reason, api);
  assert.equal(api.count(owner), 10);
  assert.equal(api.queries.length, 2);
  assert.ok(api.queries.every((query) => /^\s*INSERT INTO exam_records/.test(query)));
});

test("Free: the 10th record is saved and the 11th returns LIMIT_REACHED", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  api.seed(owner, 9);

  const record = await api.createRecord(owner, {
    ...input,
    date: "2026-01-03",
    topicScores: { style: 72.4 },
    notes: "  saved notes  ",
  });
  assert.equal(api.count(owner), 10);
  assert.equal(record.date, "2026-01-03");
  assert.equal(record.notes, "saved notes");
  assert.deepEqual(record.topicScores, { style: 72 });
  assert.equal(record.totalPercent, 67);
  assert.equal(record.apScore, 4);
  const row = api.sqlite.prepare("SELECT * FROM exam_records WHERE id = ?").get(record.id);
  assert.deepEqual(api.mapRecordRow(row), record);

  await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
  assert.equal(api.count(owner), 10);
});

test("Free: an existing over-limit set of 11 records stays blocked", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  api.seed(owner, 11);

  await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
  assert.equal(api.count(owner), 11);
});

test("soft-deleted records do not count, and deleting one frees only one slot", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  api.seed(owner, 10);
  api.seed(owner, 3, input.subjectId, "2026-01-01T00:00:00.000Z");

  await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
  const existing = (await api.listRecords(owner.id, input.subjectId))[0];
  await api.deleteRecord(owner.id, existing.id);
  assert.equal(api.count(owner), 9);
  assert.ok(api.sqlite.prepare("SELECT deleted_at FROM exam_records WHERE id = ?").get(existing.id).deleted_at);

  await api.createRecord(owner, input);
  assert.equal(api.count(owner), 10);
  assert.equal((await api.listRecords(owner.id, input.subjectId)).length, 10);
  assert.equal((await api.getUsageSummary(owner.id)).recordsTotal, 10);
  await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
});

for (const status of ["active", "trialing", "past_due"]) {
  test(`Pro (${status}): concurrent writes beyond the Free limit are allowed`, async (t) => {
    const api = fixture(t);
    const owner = api.user("pro-user", "pro", status);
    api.seed(owner, 11);

    const records = await Promise.all([
      api.createRecord(owner, input),
      api.createRecord(owner, input),
    ]);

    assert.equal(records.length, 2);
    assert.equal(api.count(owner), 13);
  });
}

for (const status of ["none", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]) {
  test(`Pro (${status}): the existing Free fallback still applies`, async (t) => {
    const api = fixture(t);
    const owner = api.user("inactive-pro", "pro", status);
    api.seed(owner, 10);

    await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
    assert.equal(api.count(owner), 10);
  });
}

test("quotas are isolated by both user and subject", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  const other = api.user("other-user");
  const otherSubject = "ap-psych";
  api.seed(owner, 10);
  api.seed(owner, 9, otherSubject);
  api.seed(other, 9);

  // A non-owner must not be able to free the owner's quota through deletion.
  const record = (await api.listRecords(owner.id, input.subjectId))[0];
  await api.deleteRecord(other.id, record.id);
  assert.equal(api.count(owner), 10);

  await Promise.all([
    api.createRecord(owner, { ...input, subjectId: otherSubject }),
    api.createRecord(other, input),
  ]);

  assert.equal(api.count(owner), 10);
  assert.equal(api.count(owner, otherSubject), 10);
  assert.equal(api.count(other), 10);
  assert.equal(api.count(other, otherSubject), 0);
  await assert.rejects(api.createRecord(owner, input), (error) => assertLimit(error, api));
});

for (const [name, runResult] of [
  ["failed result with zero changes", { success: false, meta: { changes: 0 }, error: "D1 failure" }],
  ["failed result with nonzero changes", { success: false, meta: { changes: 1 }, error: "D1 failure" }],
  ["missing metadata", { success: true }],
]) {
  test(`database ${name} is SERVER_ERROR, not LIMIT_REACHED`, async (t) => {
    const api = fixture(t, { runResult });
    const owner = api.user();

    await assert.rejects(api.createRecord(owner, input), (error) => {
      assert.ok(error instanceof api.ApiError);
      assert.equal(error.status, 500);
      assert.equal(error.code, "SERVER_ERROR");
      assert.equal(api.apiErrorResponse(error).status, 500);
      return true;
    });
    assert.equal(api.count(owner), 0);
  });
}

test("an unexpected Pro zero-change result is SERVER_ERROR", async (t) => {
  const api = fixture(t, { runResult: { success: true, meta: { changes: 0 } } });
  const owner = api.user("pro-user", "pro", "active");

  await assert.rejects(api.createRecord(owner, input), { status: 500, code: "SERVER_ERROR" });
});

test("a real SQLite failure propagates as a database error, not a quota error", async (t) => {
  const api = fixture(t);
  const owner = api.user();
  t.mock.method(console, "error", () => {});

  let databaseError;
  await assert.rejects(
    api.createRecord({ ...owner, id: "missing-user" }, input),
    (error) => {
      assert.equal(error instanceof api.ApiError, false);
      assert.match(error.message, /FOREIGN KEY constraint failed/);
      databaseError = error;
      return true;
    }
  );
  const response = api.apiErrorResponse(databaseError);
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error.code, "SERVER_ERROR");
  assert.equal(api.count(owner), 0);
});

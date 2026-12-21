import assert from "node:assert/strict";
import test from "node:test";
import { createLoader } from "./load-ts.mjs";

const load = createLoader();
const { isExamRecord, subjects, calculateTotalPercent, calculateApScore } =
  load("@/lib/tracker-data");
const { assertNumber, readJsonObject } = load("@/lib/v2/api");

const record = {
  id: "attempt",
  subjectId: "ap-lang",
  date: "2026-12-13T14:00:00.000Z",
  mcqScore: 30,
  frqScore: 12,
  totalPercent: 67,
  apScore: 4,
  topicScores: { style: 90 },
  notes: "Practice, round 1",
};

test("all subjects accept JSON backups with zero or maximum scores", () => {
  for (const subject of subjects) {
    for (const fraction of [0, 1]) {
      const mcq = subject.mcqMax * fraction;
      const frq = subject.frqMax * fraction;
      const total = calculateTotalPercent(subject, mcq, frq);
      const score = calculateApScore(subject, total);
      assert.equal(total, 100 * fraction);
      assert.equal(score, fraction ? 5 : 1);
      const row = {
        ...record, subjectId: subject.id, mcqScore: mcq, frqScore: frq,
        totalPercent: total, apScore: score,
        topicScores: { [subject.topics[0].id]: total },
      };
      assert.ok(isExamRecord(JSON.parse(JSON.stringify(row))));
    }
  }
});

test("invalid backup rows are rejected before import", () => {
  assert.ok(isExamRecord(record));
  for (const patch of [
    { subjectId: "unknown" }, { date: "invalid" }, { mcqScore: 46 },
    { frqScore: -1 }, { mcqScore: null }, { apScore: 2.5 },
    { totalPercent: 101 }, { notes: {} }, { topicScores: [] },
    { topicScores: { style: -1 } }, { topicScores: { unknown: 50 } },
  ]) {
    assert.equal(isExamRecord({ ...record, ...patch }), false, JSON.stringify(patch));
  }
});

const invalid = { status: 400, code: "INVALID_INPUT" };

test("API rejects malformed JSON and non-object request bodies", async () => {
  for (const body of ["{", "[]", "null"]) {
    const request = new Request("https://example.test", { method: "POST", body });
    await assert.rejects(readJsonObject(request), invalid);
  }
});

test("API distinguishes zero from missing or non-numeric marks", () => {
  assert.equal(assertNumber(0, "score"), 0);
  assert.equal(assertNumber("0", "score"), 0);
  for (const input of [null, " ", undefined, false, [], [1], Infinity]) {
    assert.throws(() => assertNumber(input, "score"), invalid);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURSES,
  BATCHES,
  getBatchClassState,
  getPreviousInstructionalDay,
  evaluateDailyTypingEligibility,
  getNextCategoryBLanguage,
  computeTypingMetrics,
  canRevealTestAnswerKeys,
  computeTypingCourseLevel,
  canUnlockRound,
  computeCompositeScore,
  rankStudents,
  computeMasteryBadge,
  computeAttendancePct,
} from './academy';

test('courses and batches match exact canonical counts and Batch 4 Maghrib rule', () => {
  assert.equal(COURSES.length, 10);
  assert.equal(BATCHES.length, 4);
  const msOffice = COURSES.find((c) => c.id === 'ms-office');
  assert.deepEqual(msOffice?.submodules, ['Excel', 'Word', 'PowerPoint']);
  assert.equal(BATCHES[3].block2Type, 'MAGHRIB');
  assert.equal(BATCHES[0].block2Type, 'REVISION');
});

test('PKT class window and Batch 4 Maghrib block selection', () => {
  // Thu Dec 17, 2026 17:25 PKT = 12:25 UTC
  const batch4MaghribTime = new Date('2026-12-17T12:25:00.000Z');
  const state = getBatchClassState('BATCH_4', batch4MaghribTime, []);
  assert.equal(state.isBatchActive, true);
  assert.equal(state.currentBlock, 'MAGHRIB');

  // Saturday Dec 19, 2026 -> weekend off
  const saturday = new Date('2026-12-19T06:00:00.000Z');
  const wkState = getBatchClassState('BATCH_1', saturday, []);
  assert.equal(wkState.currentBlock, 'WEEKEND_OR_HOLIDAY');
  assert.equal(wkState.isBatchActive, false);
});

test('previous instructional day skips weekends and holidays', () => {
  // Mon Dec 21, 2026 -> previous instructional day is Fri Dec 18, 2026
  assert.equal(getPreviousInstructionalDay('2026-12-21', []), '2026-12-18');
  // If Fri Dec 18 was a holiday, skips to Thu Dec 17
  assert.equal(getPreviousInstructionalDay('2026-12-21', ['2026-12-18']), '2026-12-17');
});

test('Category B typing enforces 720s remaining threshold (LOCKED_LATE_ARRIVAL) and EN/UR alternation', () => {
  assert.equal(getNextCategoryBLanguage(0), 'en');
  assert.equal(getNextCategoryBLanguage(1), 'ur');
  assert.equal(getNextCategoryBLanguage(2), 'en');

  // Batch 1 typing slot is 10:00-10:20 PKT (05:00-05:20 UTC)
  // At 10:05 PKT -> 15 min (900s) left >= 720s -> ACTIVE_ELIGIBLE
  const onTime = evaluateDailyTypingEligibility({
    batchId: 'BATCH_1',
    now: new Date('2026-12-17T05:05:00.000Z'),
    qualifyingCompletedCount: 0,
    completedToday: false,
  });
  assert.equal(onTime.status, 'ACTIVE_ELIGIBLE');
  assert.equal(onTime.canStartActiveSession, true);
  assert.equal(onTime.language, 'en');

  // At 10:09 PKT -> 11 min (660s) left < 720s -> LOCKED_LATE_ARRIVAL
  const late = evaluateDailyTypingEligibility({
    batchId: 'BATCH_1',
    now: new Date('2026-12-17T05:09:00.000Z'),
    qualifyingCompletedCount: 1,
    completedToday: false,
  });
  assert.equal(late.status, 'LOCKED_LATE_ARRIVAL');
  assert.equal(late.canStartActiveSession, false);
  assert.equal(late.language, 'ur');
});

test('Daily test answer keys remain withheld until 7:00 PM PKT final-batch close', () => {
  // Dec 17, 2026 18:59 PKT = 13:59 UTC
  assert.equal(canRevealTestAnswerKeys('2026-12-17', new Date('2026-12-17T13:59:00.000Z')), false);
  // Dec 17, 2026 19:00 PKT = 14:00 UTC
  assert.equal(canRevealTestAnswerKeys('2026-12-17', new Date('2026-12-17T14:00:00.000Z')), true);
});

test('Category A levels and progressive rounds', () => {
  assert.equal(computeTypingCourseLevel(9), 0);
  assert.equal(computeTypingCourseLevel(10), 1);
  assert.equal(computeTypingCourseLevel(24), 2);
  assert.equal(canUnlockRound(1, []), true);
  assert.equal(canUnlockRound(2, []), false);
  assert.equal(canUnlockRound(2, [1]), true);
});

test('Composite 35/40/25 score, tie-breakers, attendance holiday exclusion, and badges', () => {
  const score = computeCompositeScore({
    englishTypingPct: 90,
    urduTypingPct: 90,
    dailyTestsPct: 90,
    diaryPct: 100,
    attendancePct: 100,
    punctualityPct: 100,
  });
  // Typing: 31.5 + Tests: 27 + Diary: 10 + Att: 15 + Punct: 10 = 93.5
  assert.equal(score.total, 93.5);

  const ranked = rankStudents([
    {
      studentId: 's1',
      compositeScore: 90,
      lateMinutes: 10,
      combinedTypingAccuracyPct: 97,
      consecutiveValidDiaryStreak: 8,
    },
    {
      studentId: 's2',
      compositeScore: 90,
      lateMinutes: 4,
      combinedTypingAccuracyPct: 94,
      consecutiveValidDiaryStreak: 5,
    },
    {
      studentId: 's3',
      compositeScore: 90,
      lateMinutes: 4,
      combinedTypingAccuracyPct: 96,
      consecutiveValidDiaryStreak: 2,
    },
  ]);
  assert.deepEqual(
    ranked.map((r) => r.studentId),
    ['s3', 's2', 's1']
  );

  // Platinum requires >=96 overall, >=98 att, <=2 lateMinutes, >=95 diary, >=94 tests
  assert.equal(
    computeMasteryBadge({
      compositeScore: 96.5,
      attendancePct: 99,
      diaryPct: 96,
      testsPct: 95,
      lateMinutes: 1,
    }),
    'Platinum'
  );
  // High composite but low attendance caps below Platinum/Gold
  assert.equal(
    computeMasteryBadge({
      compositeScore: 92,
      attendancePct: 86,
      diaryPct: 92,
      testsPct: 90,
      lateMinutes: 0,
    }),
    'Silver'
  );

  assert.equal(computeAttendancePct({ presentCount: 18, lateCount: 1, absentCount: 1 }), 95);

  const metrics = computeTypingMetrics({
    targetText: 'hello world',
    typedText: 'hello world',
    elapsedSeconds: 60,
  });
  assert.equal(metrics.accuracyPct, 100);
  assert.ok(metrics.wpm >= 2);
});

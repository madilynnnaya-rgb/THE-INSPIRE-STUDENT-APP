import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server';
import { createStore } from './store';

async function withTestServer(
  run: (baseUrl: string, store: ReturnType<typeof createStore>) => Promise<void>,
): Promise<void> {
  const store = createStore();
  const { app } = createApp(store);
  const server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${address.port}`, store);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}


test('20-40 MCQ test creation, start/submit, post-7PM review, and Category A 70% threshold', async () => {
  await withTestServer(async (baseUrl, store) => {
    const claimRes = await fetch(`${baseUrl}/api/auth/claim-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'SuperSecurePassword123' }),
    });
    const { token: adminToken } = (await claimRes.json()) as { token: string };

    // Reject < 20 MCQs
    const tooFewRes = await fetch(`${baseUrl}/api/admin/assessments/daily-test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        batchId: 'BATCH_1',
        courseId: 'ms-office',
        title: 'Invalid Short Quiz',
        questions: [{ id: 'q1', prompt: 'Only one', options: ['A', 'B'], correctIndex: 0 }],
      }),
    });
    assert.equal(tooFewRes.status, 400);

    // Activate schedule simulation before creating test for 2026-12-17
    store.setScheduleMode('batch1_test_open');

    // Accept 20 MCQs
    const validQuestions = Array.from({ length: 20 }, (_, i) => ({
      id: `q${i + 1}`,
      prompt: `Question ${i + 1}`,
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 0,
    }));
    const createOk = await fetch(`${baseUrl}/api/admin/assessments/daily-test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        batchId: 'BATCH_1',
        courseId: 'ms-office',
        title: 'Valid 20-MCQ Daily Lecture Test',
        questions: validQuestions,
      }),
    });
    assert.equal(createOk.status, 201);
    const { test: createdTest } = (await createOk.json()) as { test: { id: string } };

    // Activate sample student Ayesha
    const stuTokenRaw = store.createSingleUseActivationToken('usr-stu-1');
    const actRes = await fetch(`${baseUrl}/api/auth/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: stuTokenRaw,
        newPassword: 'StudentPassword123',
        expectedPortal: 'student',
      }),
    });
    const { token: stuToken } = (await actRes.json()) as { token: string };

    // Start timed test during Batch 1 test window
    const startRes = await fetch(`${baseUrl}/api/student/daily-test/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    assert.equal(startRes.status, 200);
    const startJson = (await startRes.json()) as { activeSession: { questionOrder: number[]; remainingSeconds: number } };
    assert.equal(startJson.activeSession.questionOrder.length, 20);
    assert.ok(startJson.activeSession.remainingSeconds > 0);

    // Submit answers before 7 PM PKT -> keysReleased false, answers withheld
    const submitRes = await fetch(`${baseUrl}/api/student/daily-test/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        testId: createdTest.id,
        answers: Array.from({ length: 20 }, () => 0),
        tabAwayCount: 0,
        disconnectCount: 0,
      }),
    });
    assert.equal(submitRes.status, 201);
    const subJson = (await submitRes.json()) as { keysReleased: boolean; attempt: Record<string, unknown> };
    assert.equal(subJson.keysReleased, false);
    assert.equal('answers' in subJson.attempt, false);

    // Switch to Post-7 PM PKT -> keys and itemized answers released
    store.setScheduleMode('post_7pm_keys_released');
    const postRes = await fetch(`${baseUrl}/api/student/daily-test`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    const postJson = (await postRes.json()) as {
      keysReleased: boolean;
      test: { questions: Array<{ correctIndex?: number }> };
      attempt: { answers?: number[] };
    };
    assert.equal(postJson.keysReleased, true);
    assert.equal(postJson.test.questions[0].correctIndex, 0);
    assert.equal(postJson.attempt.answers?.length, 20);

    // Category A 10-task grading: fail < 70% blocks unlock; pass >= 70% unlocks Round 2
    const tcRes = await fetch(`${baseUrl}/api/student/typing-course`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });
    const tcJson = (await tcRes.json()) as { rounds: Array<{ roundNumber: number; tasks: Array<{ id: string; type: string }> }> };
    const r1Tasks = tcJson.rounds[0].tasks;
    assert.equal(r1Tasks.length, 10);

    const failRoundRes = await fetch(`${baseUrl}/api/student/typing-course/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        roundNumber: 1,
        responses: r1Tasks.map((t) => ({ taskId: t.id, selectedIndex: 3, answerText: 'wrong' })),
      }),
    });
    assert.equal(failRoundRes.status, 400);

    // Now supply answers using store's authoritative task definitions for >= 70%
    const { getCategoryARoundTasks } = await import('./store');
    const authTasks = getCategoryARoundTasks(1);
    const passRoundRes = await fetch(`${baseUrl}/api/student/typing-course/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stuToken}` },
      body: JSON.stringify({
        roundNumber: 1,
        wpm: 42,
        responses: authTasks.map((t) => ({
          taskId: t.id,
          selectedIndex: t.correctIndex,
          answerText: t.expectedText ?? 'ok',
        })),
      }),
    });
    assert.equal(passRoundRes.status, 200);
    const passJson = (await passRoundRes.json()) as { scorePct: number; student: { completedCatARounds: number[] } };
    assert.equal(passJson.scorePct, 100);
    assert.ok(passJson.student.completedCatARounds.includes(1));
  });
});

test('Fee voiding, certificate revocation, Batch Admin CRUD, WhatsApp missing phone guard, and attendance recalc', async () => {
  await withTestServer(async (baseUrl, store) => {
    const claimRes = await fetch(`${baseUrl}/api/auth/claim-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'SuperSecurePassword123' }),
    });
    const { token: superToken } = (await claimRes.json()) as { token: string };

    // 1. Batch Admin creation & duplicate batch block
    const dupBa = await fetch(`${baseUrl}/api/admin/batch-admins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({
        fullName: 'Duplicate B1',
        username: 'dup_b1',
        email: 'dupb1@inspire.local',
        batchScope: 'BATCH_1',
      }),
    });
    assert.equal(dupBa.status, 409);

    const newBa = await fetch(`${baseUrl}/api/admin/batch-admins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({
        fullName: 'Batch 4 Supervisor',
        username: 'batch4_admin',
        email: 'batch4@inspire.local',
        batchScope: 'BATCH_4',
      }),
    });
    assert.equal(newBa.status, 201);

    // 2. Fee installment + record + void with balance restoration
    const stuBefore = store.students.find((s) => s.id === 'usr-stu-1')!;
    const instRes = await fetch(`${baseUrl}/api/admin/fees/installments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({
        studentId: 'usr-stu-1',
        periodLabel: 'January 2027',
        dueDate: '2027-01-10',
        amountDuePkr: 1500,
      }),
    });
    assert.equal(instRes.status, 201);
    const dueBefore = stuBefore.feesDuePkr;
    const payRes = await fetch(`${baseUrl}/api/admin/fees/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({
        studentId: 'usr-stu-1',
        amountPkr: 1500,
        monthLabel: 'December 2026',
        method: 'Cash',
      }),
    });
    assert.equal(payRes.status, 201);
    const { transaction } = (await payRes.json()) as { transaction: { id: string } };

    const voidRes = await fetch(`${baseUrl}/api/admin/fees/${transaction.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ voidReason: 'Duplicate cash receipt' }),
    });
    assert.equal(voidRes.status, 200);
    assert.equal(stuBefore.feesDuePkr, dueBefore);

    // 3. Certificate issuance + revocation invalidates public verification
    const issueRes = await fetch(`${baseUrl}/api/admin/certificates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ studentId: 'usr-stu-1', credentialTitle: 'MS Office Honors' }),
    });
    assert.equal(issueRes.status, 201);
    const { certificate, verificationCode } = (await issueRes.json()) as {
      certificate: { id: string };
      verificationCode: string;
    };
    const revokeRes = await fetch(`${baseUrl}/api/admin/certificates/${certificate.id}/revoke`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ revocationReason: 'Clerical date typo' }),
    });
    assert.equal(revokeRes.status, 200);
    const verifyAfter = await fetch(`${baseUrl}/api/certificates/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verificationCode }),
    });
    const verifyJson = (await verifyAfter.json()) as { valid: boolean };
    assert.equal(verifyJson.valid, false);

    // 4. WhatsApp summary rejects missing/invalid guardian phone cleanly
    stuBefore.guardianPhone = 'N/A';
    const waFail = await fetch(`${baseUrl}/api/admin/reports/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ studentId: 'usr-stu-1', reportType: 'weekly-student' }),
    });
    assert.equal(waFail.status, 400);

    // 5. Retroactive attendance recalculation preview & patch
    const markRes = await fetch(`${baseUrl}/api/admin/attendance/mark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ studentId: 'usr-stu-1', status: 'Absent', dateStr: '2026-12-16' }),
    });
    assert.equal(markRes.status, 201);
    const { entry } = (await markRes.json()) as { entry: { id: string } };
    const previewRes = await fetch(`${baseUrl}/api/admin/attendance/recalculate-preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ entryId: entry.id, newStatus: 'Present' }),
    });
    assert.equal(previewRes.status, 200);
    const previewJson = (await previewRes.json()) as {
      before: { compositeScore: number };
      after: { compositeScore: number };
    };
    assert.ok(previewJson.after.compositeScore >= previewJson.before.compositeScore);

    const patchAttRes = await fetch(`${baseUrl}/api/admin/attendance/${entry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
      body: JSON.stringify({ status: 'Present', adminNote: 'Verified medical slip' }),
    });
    assert.equal(patchAttRes.status, 200);
  });
});

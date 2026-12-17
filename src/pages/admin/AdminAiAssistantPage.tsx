import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { BATCHES } from '../../domain/academy';
import { AdminLayout } from '../../layouts/AdminLayout';

interface AiProposalItem {
  id: string;
  createdAt: string;
  instruction: string;
  status: 'pending' | 'approved' | 'rejected';
  draft: {
    assistantReply: string;
    actionType: string;
    targetBatchId: string | null;
    targetStudentId: string | null;
    targetStudentName: string | null;
    sensitive: boolean;
    summary: string;
    beforeValue: string;
    afterValue: string;
    consequences?: string;
    whatsappDraft: string;
  };
}

const STITCH_SHORTCUTS = [
  {
    label: 'Search student records',
    prompt: 'Search student records and summarize attendance and fees due across my authorized scope.',
  },
  {
    label: 'Prepare attendance',
    prompt: 'Prepare a Present attendance check-in proposal for Ayesha Khan (IBA-B1-001).',
  },
  {
    label: 'Manage fee entries',
    prompt: 'Prepare a fee payment entry of Rs.2500/- for Ayesha Khan (Batch 1) for December 2026 and draft WhatsApp receipt text.',
  },
  {
    label: 'Assign daily test',
    prompt: 'Prepare a 20-MCQ Daily Lecture Test draft for Batch 1 MS Office covering spreadsheet formulas.',
  },
  {
    label: 'Generate reports',
    prompt: 'Analyze weekly performance and recommend a guardian progress report for top/overdue students.',
  },
  {
    label: 'Manage syllabus',
    prompt: 'Draft a syllabus milestone update notice for Enrolled Students in MS Office (Excel Module).',
  },
  {
    label: 'Draft announcement',
    prompt: 'Draft an announcement reminding all batches that Daily Lecture Test answer keys release at 7:00 PM PKT.',
  },
  {
    label: 'Analyze risk',
    prompt: 'Analyze overdue fee and attendance dropoff risk across my authorized batch.',
  },
  {
    label: 'Coaching notes',
    prompt: 'Prepare targeted typing accuracy coaching notes for students below 30 WPM.',
  },
  {
    label: 'WhatsApp text',
    prompt: 'Draft polite Urdu/English WhatsApp fee reminder text for guardians of overdue accounts.',
  },
];

/* ==================== SCREEN 23: AI ADMIN ASSISTANT ==================== */
export const AdminAiAssistantPage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [proposals, setProposals] = useState<AiProposalItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [batchFilter, setBatchFilter] = useState<string>(user?.batchScope ?? 'ALL');
  const [moduleFilter, setModuleFilter] = useState<string>('Fees & Ledger');
  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const [verificationCodeOnce, setVerificationCodeOnce] = useState('');
  const [copiedWa, setCopiedWa] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    void apiFetch<{ proposals: AiProposalItem[] }>('/api/admin/ai')
      .then((res) => {
        setProposals(res.proposals);
        if (res.proposals.length && !selectedId) {
          setSelectedId(res.proposals[0].id);
        }
      })
      .catch(() => {});
  }, [apiFetch, selectedId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeProposal = proposals.find((p) => p.id === selectedId) ?? proposals[0] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim()) return;
    setError('');
    setStatusMsg('');
    setVerificationCodeOnce('');
    setLoading(true);
    try {
      const contextualInstruction =
        batchFilter !== 'ALL'
          ? `[Context Batch: ${batchFilter}, Module: ${moduleFilter}] ${instruction.trim()}`
          : `[Context Module: ${moduleFilter}] ${instruction.trim()}`;
      const res = await apiFetch<{ proposal: AiProposalItem }>('/api/admin/ai', {
        method: 'POST',
        body: JSON.stringify({ instruction: contextualInstruction }),
      });
      setProposals((prev) => [res.proposal, ...prev]);
      setSelectedId(res.proposal.id);
      setInstruction('');
      setConfirmSensitive(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI service unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!activeProposal) return;
    setError('');
    setStatusMsg('');
    setVerificationCodeOnce('');
    try {
      const res = await apiFetch<{ proposal: AiProposalItem; verificationCodeOnce?: string }>(
        '/api/admin/ai/approve',
        {
          method: 'POST',
          body: JSON.stringify({
            proposalId: activeProposal.id,
            confirmSensitive,
          }),
        }
      );
      setProposals((prev) => prev.map((p) => (p.id === res.proposal.id ? res.proposal : p)));
      if (res.verificationCodeOnce) setVerificationCodeOnce(res.verificationCodeOnce);
      setStatusMsg('Server Confirmed & Applied. Action logged to immutable audit trail.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not apply proposal.');
    }
  };

  const handleReject = async () => {
    if (!activeProposal) return;
    setError('');
    setStatusMsg('');
    try {
      const res = await apiFetch<{ proposal: AiProposalItem }>('/api/admin/ai/reject', {
        method: 'POST',
        body: JSON.stringify({ proposalId: activeProposal.id }),
      });
      setProposals((prev) => prev.map((p) => (p.id === res.proposal.id ? res.proposal : p)));
      setStatusMsg('Proposal rejected. No records were modified.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reject proposal.');
    }
  };

  const handleCopyWa = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      setError('Unable to copy WhatsApp text.');
    }
  };

  return (
    <AdminLayout title="AI Admin Assistant">
      <div className="bg-surface border border-border rounded-lg px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full font-body text-label-sm">
          {t('Approval Required for Changes')}
        </span>
        <span className="font-body text-label-sm text-muted">
          Scope:{' '}
          <strong className="text-navy">
            {user?.role === 'super_admin' ? 'Super Admin (All 4 Batches)' : user?.batchScope}
          </strong>{' '}
          · {t('No silent DB mutations · No student-facing AI')}
        </span>
      </div>

      {error && (
        <div className="bg-danger-soft border border-danger text-on-danger-soft rounded-xl p-gutter-md">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="bg-success-soft border border-success text-on-success-soft rounded-xl p-gutter-md">
          {statusMsg}
        </div>
      )}
      {verificationCodeOnce && (
        <div className="bg-warm-gold-soft border border-warm-gold text-on-warm-gold-soft rounded-xl p-gutter-md flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-label-sm font-semibold">
              AI-Approved Certificate Verification Code (Shown Once):
            </p>
            <p className="font-mono text-label-lg select-all" dir="ltr">
              {verificationCodeOnce}
            </p>
          </div>
          <Link to={`/verify/${verificationCodeOnce}`} className="text-primary underline text-label-sm">
            Verify Publicly →
          </Link>
        </div>
      )}

      {/* Three-Zone Desktop Grid matching Stitch code_66938300.html */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        {/* Zone 1: Conversation & Task Shortcuts */}
        <section className="lg:col-span-4 bg-surface border border-border rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-label-lg text-navy">{t('Suggested Admin Tasks')}</h2>
            <div className="flex flex-wrap gap-1.5">
              {STITCH_SHORTCUTS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => setInstruction(sc.prompt)}
                  className="px-2.5 py-1.5 rounded-DEFAULT bg-surface-subtle border border-border text-label-sm text-navy hover:bg-primary-soft transition-colors"
                >
                  {t(sc.label)}
                </button>
              ))}
            </div>

            {activeProposal && (
              <div className="border-t border-border pt-3 flex flex-col gap-2.5">
                <div className="bg-primary-soft/60 rounded-lg p-3 text-body-md text-navy">
                  <span className="font-headline text-label-sm text-primary block mb-1">
                    {t('Admin Prompt')}
                  </span>
                  {activeProposal.instruction}
                </div>
                <div className="bg-surface-subtle rounded-lg p-3 text-body-md text-navy">
                  <span className="font-headline text-label-sm text-navy block mb-1">
                    {t('AI Assistant')}
                  </span>
                  {activeProposal.draft.assistantReply}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="flex gap-2 border-t border-border pt-3">
            <input
              type="text"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder={t('Ask AI to search, draft, or prepare changes...')}
              className="flex-1 min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-on-primary px-4 min-h-10 rounded-DEFAULT text-label-lg disabled:opacity-50"
            >
              {loading ? '...' : t('Send')}
            </button>
          </form>
        </section>

        {/* Zone 2: Context & Filters Panel */}
        <section className="lg:col-span-4 bg-surface border border-border rounded-xl p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-label-lg text-navy">{t('Record Context & Filters')}</h2>
            <span className="bg-primary-soft text-on-primary-soft px-2 py-0.5 rounded-full text-label-sm">
              {activeProposal?.draft.targetBatchId ?? (user?.batchScope || 'All Batches')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter by batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border text-body-md px-2.5 bg-surface"
            >
              {user?.role === 'super_admin' && <option value="ALL">{t('All 4 Batches')}</option>}
              {(user?.role === 'super_admin'
                ? BATCHES
                : BATCHES.filter((b) => b.id === user?.batchScope)
              ).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border text-body-md px-2.5 bg-surface"
            >
              <option value="Fees & Ledger">Fees & Ledger</option>
              <option value="Attendance">Attendance</option>
              <option value="Daily Tests">Daily Tests</option>
              <option value="Announcements">Announcements</option>
            </select>
          </div>

          {activeProposal ? (
            <>
              <div className="bg-surface-subtle border border-border rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-label-lg text-navy">
                    {activeProposal.draft.targetStudentName || 'Academy Scope'}
                  </span>
                  {activeProposal.draft.targetStudentId && (
                    <span className="font-mono text-label-sm text-muted" dir="ltr">
                      {activeProposal.draft.targetStudentId}
                    </span>
                  )}
                </div>
                <p className="text-body-md text-muted">{activeProposal.draft.summary}</p>
              </div>

              {activeProposal.draft.whatsappDraft && (
                <div className="border border-border rounded-lg p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-label-sm text-navy">
                      {t('WhatsApp Receipt Draft (Manual Copy)')}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyWa(activeProposal.draft.whatsappDraft)}
                      className="text-label-sm text-primary hover:underline"
                    >
                      {copiedWa ? t('Copied!') : t('Copy Message Text')}
                    </button>
                  </div>
                  <p className="text-body-md text-muted bg-surface-subtle p-2 rounded">
                    {activeProposal.draft.whatsappDraft}
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="text-body-md text-muted">
              {t('Send an instruction or select a task shortcut to prepare a role-scoped AI proposal.')}
            </p>
          )}

          <div className="mt-auto border-t border-border pt-3 flex flex-col gap-1">
            <span className="font-headline text-label-sm text-navy">{t('Recent AI Audit Trail')}</span>
            {proposals.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`text-left font-mono text-label-sm px-2 py-1 rounded ${
                  p.id === activeProposal?.id
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted hover:bg-surface-subtle'
                }`}
              >
                {p.id} · {p.draft.actionType} ({p.status})
              </button>
            ))}
          </div>
        </section>

        {/* Zone 3: Proposed-Action Review Panel */}
        <section className="lg:col-span-4 bg-surface border border-border rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-md">
          {!activeProposal ? (
            <div className="flex flex-col items-center text-center gap-2 py-6">
              <span className="material-symbols-outlined text-primary text-[32px]" aria-hidden="true">
                smart_toy
              </span>
              <p className="font-headline text-label-lg text-navy">{t('No Pending Action')}</p>
              <p className="text-body-md text-muted">
                {t('Ask the assistant to prepare a student, attendance, test, or fee action for review.')}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-label-lg text-navy">{t('Proposed Action Review')}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                    activeProposal.status === 'approved'
                      ? 'bg-success-soft text-on-success-soft'
                      : activeProposal.status === 'rejected'
                        ? 'bg-danger-soft text-on-danger-soft'
                        : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {activeProposal.status}
                </span>
              </div>

              <div className="bg-surface-subtle border border-border rounded-lg p-3 flex flex-col gap-2 text-body-md">
                <div className="flex justify-between">
                  <span className="text-muted">{t('Action Type:')}</span>
                  <strong className="text-navy">{activeProposal.draft.actionType}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">{t('Batch Scope:')}</span>
                  <strong className="text-navy">{activeProposal.draft.targetBatchId ?? 'ALL'}</strong>
                </div>
              </div>

              <div className="border border-border rounded-lg overflow-hidden">
                <div className="bg-surface-subtle px-3 py-2 text-label-sm text-navy font-headline border-b border-border">
                  {t('Before / After Field Preview')}
                </div>
                <div className="p-3 flex flex-col gap-2 text-body-md">
                  <div>
                    <span className="text-label-sm text-muted block">{t('Before')}</span>
                    <span className="text-danger">{activeProposal.draft.beforeValue}</span>
                  </div>
                  <div>
                    <span className="text-label-sm text-muted block">{t('After')}</span>
                    <strong className="text-on-success-soft">{activeProposal.draft.afterValue}</strong>
                  </div>
                </div>
              </div>

              {activeProposal.draft.consequences && (
                <div className="bg-primary-soft/60 rounded-lg p-3 text-label-sm text-on-primary-soft">
                  <strong>{t('Consequence:')}</strong> {activeProposal.draft.consequences}
                </div>
              )}

              {activeProposal.status === 'pending' && (
                <>
                  {activeProposal.draft.sensitive && (
                    <label className="flex items-start gap-2 text-body-md text-navy bg-danger-soft/50 p-3 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmSensitive}
                        onChange={(e) => setConfirmSensitive(e.target.checked)}
                        className="mt-1 rounded border-border text-danger"
                      />
                      <span>
                        {t('I confirm this sensitive action and understand it will be permanently audited.')}
                      </span>
                    </label>
                  )}

                  <div className="flex gap-gutter-sm pt-2">
                    <button
                      type="button"
                      onClick={() => void handleApprove()}
                      className="flex-1 min-h-[44px] bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg hover:bg-navy"
                    >
                      {t('Approve & Apply')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReject()}
                      className="min-h-[44px] px-4 bg-surface border border-border text-navy rounded-DEFAULT font-body text-label-lg"
                    >
                      {t('Reject Proposal')}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
};

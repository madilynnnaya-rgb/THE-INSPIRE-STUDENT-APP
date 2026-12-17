import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  BATCHES,
  COURSES,
  getBatchConfig,
  type BatchId,
  type CourseId,
  type CourseTrack,
  type MsOfficeSubmodule,
} from '../../domain/academy';
import { AdminLayout } from '../../layouts/AdminLayout';
import { uploadMedia } from '../../lib/media';

interface AdminStudentRow {
  id: string;
  rollNo: string;
  fullName: string;
  fatherName?: string;
  batchId: BatchId;
  enrolledCourses: CourseId[];
  msOfficeModules: MsOfficeSubmodule[];
  status: 'active' | 'inactive';
  accountStatus: string;
  studentPhone: string;
  guardianPhone: string;
  admissionDate?: string;
  courseDurationMonths?: number | null;
  monthlyFeePkr: number;
  feesDuePkr: number;
  attendancePct: number;
  compositeScore: number;
  masteryBadge: string;
}

interface BatchAdminRow {
  id: string;
  username: string;
  fullName: string;
  email: string;
  batchScope: BatchId | null;
  status: string;
}

interface InquiryRow {
  id: string;
  fullName: string;
  phone: string;
  preferredBatch: BatchId;
  courseInterest: string;
  msOfficeModule?: string;
  message: string;
  status: 'New' | 'Contacted' | 'Converted' | 'Closed' | 'Spam';
  internalNotes?: string;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  timestampPkt: string;
  actorName: string;
  actorRole: string;
  batchScope: string;
  action: string;
  details: string;
}

type AdminCourseTrack = CourseTrack & { published?: boolean };

/* ==================== SCREEN 24: STUDENT & ACCOUNT MANAGEMENT ==================== */
export const AdminStudentsPage: React.FC = () => {
  const { apiFetch, user, token } = useAuth();
  const { t } = useLanguage();
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [batchAdmins, setBatchAdmins] = useState<BatchAdminRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [selected, setSelected] = useState<AdminStudentRow | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create student form state
  const [newName, setNewName] = useState('');
  const [newFatherName, setNewFatherName] = useState('');
  const [newBatch, setNewBatch] = useState<BatchId>(user?.batchScope ?? 'BATCH_1');
  const [newPhone, setNewPhone] = useState('');
  const [newGuardianPhone, setNewGuardianPhone] = useState('');
  const [newCourse, setNewCourse] = useState<CourseId>('ms-office');
  const [msModules, setMsModules] = useState<MsOfficeSubmodule[]>(['Excel', 'Word']);
  const [newFee, setNewFee] = useState('3500');
  const [newDurationMonths, setNewDurationMonths] = useState('');

  // Edit student modal state
  const [editingStudent, setEditingStudent] = useState<AdminStudentRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editFatherName, setEditFatherName] = useState('');
  const [editBatch, setEditBatch] = useState<BatchId>('BATCH_1');
  const [editPhone, setEditPhone] = useState('');
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editFee, setEditFee] = useState('3500');
  const [editDurationMonths, setEditDurationMonths] = useState('');
  const [editCourses, setEditCourses] = useState<CourseId[]>([]);
  const [editMsModules, setEditMsModules] = useState<MsOfficeSubmodule[]>([]);

  // Batch Admin provisioning state (Super Admin only)
  const [showBatchAdminForm, setShowBatchAdminForm] = useState(false);
  const [baName, setBaName] = useState('');
  const [baUsername, setBaUsername] = useState('');
  const [baEmail, setBaEmail] = useState('');
  const [baPhone, setBaPhone] = useState('');
  const [baScope, setBaScope] = useState<BatchId>('BATCH_2');

  // Inquiry notes draft map
  const [inqStatusDraft, setInqStatusDraft] = useState<Record<string, InquiryRow['status']>>({});
  const [inqNotesDraft, setInqNotesDraft] = useState<Record<string, string>>({});

  const [oneTimeActivationLink, setOneTimeActivationLink] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const query = batchFilter !== 'ALL' ? `?batchId=${batchFilter}` : '';
    void apiFetch<{
      students: AdminStudentRow[];
      batchAdmins: BatchAdminRow[];
      inquiries: InquiryRow[];
      auditLogs: AuditLogRow[];
    }>(`/api/admin/students${query}`)
      .then((res) => {
        setStudents(res.students);
        setBatchAdmins(res.batchAdmins || []);
        setInquiries(res.inquiries || []);
        setAuditLogs(res.auditLogs || []);
        setError('');
        setSelected((prev) => {
          if (!res.students.length) return null;
          if (prev) return res.students.find((s) => s.id === prev.id) ?? res.students[0];
          return res.students[0];
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load students.'));
  }, [apiFetch, batchFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setOneTimeActivationLink('');
    try {
      const res = await apiFetch<{ student: AdminStudentRow; activationPath: string }>('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newName,
          fatherName: newFatherName,
          batchId: newBatch,
          enrolledCourses: [newCourse],
          msOfficeModules: newCourse === 'ms-office' ? msModules : [],
          studentPhone: newPhone,
          guardianPhone: newGuardianPhone || newPhone,
          monthlyFeePkr: Number(newFee) || 3500,
          courseDurationMonths: newDurationMonths ? Number(newDurationMonths) : null,
        }),
      });
      setOneTimeActivationLink(`${window.location.origin}${res.activationPath}`);
      setMsg(`Provisioned ${res.student.fullName} (${res.student.rollNo}). Copy single-use activation link below.`);
      setNewName('');
      setNewFatherName('');
      setNewPhone('');
      setNewGuardianPhone('');
      setNewDurationMonths('');
      setShowCreate(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create student.');
    }
  };

  const openEditModal = (s: AdminStudentRow) => {
    setEditingStudent(s);
    setEditName(s.fullName);
    setEditFatherName(s.fatherName ?? '');
    setEditBatch(s.batchId);
    setEditPhone(s.studentPhone);
    setEditGuardianPhone(s.guardianPhone);
    setEditFee(String(s.monthlyFeePkr));
    setEditDurationMonths(s.courseDurationMonths ? String(s.courseDurationMonths) : '');
    setEditCourses(s.enrolledCourses);
    setEditMsModules(s.msOfficeModules || []);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/students/${editingStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editName,
          fatherName: editFatherName,
          batchId: user?.role === 'super_admin' ? editBatch : undefined,
          studentPhone: editPhone,
          guardianPhone: editGuardianPhone,
          enrolledCourses: editCourses,
          msOfficeModules: editCourses.includes('ms-office') ? editMsModules : [],
          monthlyFeePkr: Number(editFee),
          courseDurationMonths: editDurationMonths ? Number(editDurationMonths) : null,
        }),
      });
      setMsg(`Updated profile and enrollment for ${editName}.`);
      setEditingStudent(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update student profile.');
    }
  };

  const handleResetLink = async (id: string) => {
    setError('');
    setOneTimeActivationLink('');
    try {
      const res = await apiFetch<{ activationPath: string }>(`/api/admin/students/${id}/reset-link`, {
        method: 'POST',
      });
      setOneTimeActivationLink(`${window.location.origin}${res.activationPath}`);
      setMsg('Single-use password setup/reset link generated. Valid once — copy now.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate activation link.');
    }
  };

  const toggleStatus = async (s: AdminStudentRow) => {
    const nextStatus = s.status === 'active' ? 'inactive' : 'active';
    await apiFetch(`/api/admin/students/${s.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    load();
  };

  const handleCreateBatchAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setOneTimeActivationLink('');
    try {
      const res = await apiFetch<{ batchAdmin: BatchAdminRow; activationPath: string }>('/api/admin/batch-admins', {
        method: 'POST',
        body: JSON.stringify({
          fullName: baName,
          username: baUsername,
          email: baEmail,
          phone: baPhone,
          batchScope: baScope,
        }),
      });
      setOneTimeActivationLink(`${window.location.origin}${res.activationPath}`);
      setMsg(`Batch Admin ${res.batchAdmin.fullName} provisioned for ${res.batchAdmin.batchScope}.`);
      setBaName('');
      setBaUsername('');
      setBaEmail('');
      setBaPhone('');
      setShowBatchAdminForm(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not provision Batch Admin.');
    }
  };

  const toggleBatchAdminStatus = async (ba: BatchAdminRow) => {
    setError('');
    try {
      const nextStatus = ba.status === 'inactive' ? 'active' : 'inactive';
      await apiFetch(`/api/admin/batch-admins/${ba.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setMsg(`Updated Batch Admin ${ba.fullName} (${nextStatus}).`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update Batch Admin.');
    }
  };

  const handleSaveInquiry = async (inq: InquiryRow) => {
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/inquiries/${inq.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: inqStatusDraft[inq.id] ?? inq.status,
          internalNotes: inqNotesDraft[inq.id] ?? inq.internalNotes ?? '',
        }),
      });
      setMsg(`Saved inquiry status for ${inq.fullName}.`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update inquiry.');
    }
  };

  const filtered = students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(search.toLowerCase()) ||
      s.studentPhone.includes(search)
  );

  return (
    <AdminLayout title="Student & Account Management">
      {/* Credential Security Notice */}
      <div className="bg-surface border border-border rounded-lg px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm">
        <p className="font-body text-body-md text-muted">
          <strong className="text-navy">{t('Credential Security:')}</strong>{' '}
          {t(
            'Plaintext passwords are never stored or revealed. Use single-use, time-limited activation/reset links sent via verified email or WhatsApp.'
          )}
        </p>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="bg-primary text-on-primary px-4 min-h-10 rounded-DEFAULT font-body text-label-lg inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
          <span>{showCreate ? t('Close Form') : t('Create Student')}</span>
        </button>
      </div>

      {error && <div className="bg-danger-soft text-on-danger-soft rounded-xl p-gutter-md">{error}</div>}
      {msg && <div className="bg-success-soft text-on-success-soft rounded-xl p-gutter-md">{msg}</div>}

      {oneTimeActivationLink && (
        <div className="bg-warm-gold-soft border border-warm-gold text-on-warm-gold-soft rounded-xl p-gutter-md flex flex-col gap-2">
          <strong className="text-label-lg">
            {t('Single-Use Activation Link (Shown Once — No Plaintext Password Exists)')}
          </strong>
          <div className="flex flex-wrap items-center gap-2">
            <code className="font-mono text-label-sm bg-surface px-3 py-2 rounded border border-border break-all" dir="ltr">
              {oneTimeActivationLink}
            </code>
            <button
              type="button"
              onClick={() => void navigator.clipboard?.writeText(oneTimeActivationLink)}
              className="px-3 min-h-10 bg-navy text-on-navy rounded-DEFAULT text-label-sm"
            >
              {t('Copy Link')}
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <section className="bg-surface border border-primary rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Provision New Student Account')}</h2>
          <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Full Name')}</span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Father / Guardian Name')}</span>
              <input
                type="text"
                value={newFatherName}
                onChange={(e) => setNewFatherName(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Batch Assignment')}</span>
              <select
                value={newBatch}
                onChange={(e) => setNewBatch(e.target.value as BatchId)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              >
                {(user?.role === 'super_admin'
                  ? BATCHES
                  : BATCHES.filter((b) => b.id === user?.batchScope)
                ).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label} ({b.timeRangeLabel})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Student Phone')}</span>
              <input
                type="tel"
                required
                dir="ltr"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Guardian WhatsApp')}</span>
              <input
                type="tel"
                dir="ltr"
                value={newGuardianPhone}
                onChange={(e) => setNewGuardianPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Primary Course Track')}</span>
              <select
                value={newCourse}
                onChange={(e) => setNewCourse(e.target.value as CourseId)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              >
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Monthly Fee (PKR)')}</span>
              <input
                type="number"
                dir="ltr"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-navy">{t('Duration (Months — Optional)')}</span>
              <input
                type="number"
                min={1}
                max={36}
                dir="ltr"
                placeholder="Admin configured"
                value={newDurationMonths}
                onChange={(e) => setNewDurationMonths(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
              />
            </label>

            {newCourse === 'ms-office' && (
              <div className="md:col-span-3 flex flex-wrap items-center gap-3 bg-surface-subtle p-3 rounded-lg">
                <span className="text-label-sm text-navy font-semibold">{t('MS Office Modules:')}</span>
                {(['Excel', 'Word', 'PowerPoint'] as MsOfficeSubmodule[]).map((m) => (
                  <label key={m} className="inline-flex items-center gap-1.5 text-body-md">
                    <input
                      type="checkbox"
                      checked={msModules.includes(m)}
                      onChange={(e) =>
                        setMsModules((prev) =>
                          e.target.checked ? [...prev, m] : prev.filter((x) => x !== m)
                        )
                      }
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="md:col-span-3">
              <button
                type="submit"
                className="min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT font-body text-label-lg"
              >
                {t('Create Account & Generate Single-Use Activation Link')}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filter */}
      <section className="bg-surface border border-border rounded-xl p-gutter-md flex flex-wrap items-center gap-gutter-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('Search by student name, ID, or phone...')}
          className="flex-1 min-w-[220px] min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
        />
        <select
          aria-label="Filter by batch"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
        >
          <option value="ALL">{t('Authorized Scope')}</option>
          {(user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope)).map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </section>

      {/* Directory + Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <section className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter-md overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-label-sm text-muted">
                <th className="py-2 pr-3">{t('Student')}</th>
                <th className="py-2 pr-3">{t('Batch')}</th>
                <th className="py-2 pr-3">{t('Status')}</th>
                <th className="py-2">{t('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-md">
              {filtered.map((s) => (
                <tr key={s.id} className={selected?.id === s.id ? 'bg-primary-soft/30' : ''}>
                  <td className="py-3 pr-3">
                    <p className="font-headline text-label-lg text-navy">{s.fullName}</p>
                    <span className="font-mono text-label-sm text-muted" dir="ltr">{s.rollNo}</span>
                  </td>
                  <td className="py-3 pr-3 text-navy">{getBatchConfig(s.batchId).label}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-label-sm ${
                        s.status === 'active'
                          ? 'bg-success-soft text-on-success-soft'
                          : 'bg-danger-soft text-on-danger-soft'
                      }`}
                    >
                      {s.status === s.accountStatus ? s.status : `${s.status} (${s.accountStatus})`}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => setSelected(s)}
                      className="text-primary font-label text-label-sm hover:underline"
                    >
                      {t('Manage')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          {selected ? (
            <>
              <div className="border-b border-border pb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-sm text-navy">{selected.fullName}</h2>
                  <p className="font-mono text-label-sm text-muted" dir="ltr">
                    {selected.rollNo} · {getBatchConfig(selected.batchId).label}
                  </p>
                </div>
                <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full text-label-sm">
                  {selected.masteryBadge} ({selected.compositeScore})
                </span>
              </div>
              <div className="flex flex-col gap-1.5 text-body-md">
                {selected.fatherName && <p><strong>Father/Guardian:</strong> {selected.fatherName}</p>}
                <p><strong>Phone:</strong> <span className="font-mono" dir="ltr">{selected.studentPhone}</span></p>
                <p><strong>Guardian WhatsApp:</strong> <span className="font-mono" dir="ltr">{selected.guardianPhone}</span></p>
                <p>
                  <strong>Courses:</strong> {selected.enrolledCourses.join(', ')}
                  {selected.msOfficeModules?.length ? ` [${selected.msOfficeModules.join(', ')}]` : ''}
                </p>
                {selected.courseDurationMonths ? (
                  <p><strong>Duration:</strong> {selected.courseDurationMonths} months</p>
                ) : null}
                <p><strong>Fee Due:</strong> <span className="font-mono text-danger" dir="ltr">Rs.{selected.feesDuePkr}/-</span></p>
                <p><strong>Password:</strong> <span className="text-muted">Encrypted hash only (never retrievable)</span></p>
              </div>
              <div className="flex flex-col gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => openEditModal(selected)}
                  className="w-full min-h-10 bg-navy text-on-navy rounded-DEFAULT text-label-lg"
                >
                  {t('Edit Student Profile & Courses')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleResetLink(selected.id)}
                  className="w-full min-h-10 bg-primary text-on-primary rounded-DEFAULT text-label-lg"
                >
                  {t('Generate Single-Use Activation / Reset Link')}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(selected)}
                  className="w-full min-h-10 bg-surface-subtle border border-border text-navy rounded-DEFAULT text-label-sm"
                >
                  {selected.status === 'active' ? t('Deactivate Student Account') : t('Reactivate Student Account')}
                </button>
              </div>
            </>
          ) : (
            <p className="text-muted">{t('Select a student from the directory to manage credentials.')}</p>
          )}
        </section>
      </div>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-border rounded-xl max-w-2xl w-full p-gutter-lg max-h-[90vh] overflow-y-auto flex flex-col gap-gutter-md">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <h3 className="font-headline text-headline-sm text-navy">
                {t('Edit Student')} — {editingStudent.rollNo}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="px-3 py-1 rounded border border-border text-label-sm text-navy"
              >
                {t('Close')}
              </button>
            </div>
            <form onSubmit={(e) => void handleSaveEdit(e)} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Full Name')}</span>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Father / Guardian Name')}</span>
                <input
                  type="text"
                  value={editFatherName}
                  onChange={(e) => setEditFatherName(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Student Phone')}</span>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Guardian WhatsApp')}</span>
                <input
                  type="tel"
                  dir="ltr"
                  value={editGuardianPhone}
                  onChange={(e) => setEditGuardianPhone(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Monthly Fee (PKR)')}</span>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-navy">{t('Duration (Months — Optional)')}</span>
                <input
                  type="number"
                  min={1}
                  max={36}
                  dir="ltr"
                  value={editDurationMonths}
                  onChange={(e) => setEditDurationMonths(e.target.value)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
                />
              </label>
              {user?.role === 'super_admin' && (
                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="text-label-sm text-navy">{t('Transfer Batch (Super Admin Only)')}</span>
                  <select
                    value={editBatch}
                    onChange={(e) => setEditBatch(e.target.value as BatchId)}
                    className="min-h-10 rounded-DEFAULT border border-border px-3"
                  >
                    {BATCHES.map((b) => (
                      <option key={b.id} value={b.id}>{b.label} ({b.timeRangeLabel})</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="md:col-span-2 bg-surface-subtle rounded-lg p-3 flex flex-col gap-2">
                <span className="text-label-sm font-semibold text-navy">{t('Enrolled Course Tracks (10 Approved Tracks)')}</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {COURSES.map((c) => (
                    <label key={c.id} className="inline-flex items-center gap-2 text-label-sm text-navy">
                      <input
                        type="checkbox"
                        checked={editCourses.includes(c.id)}
                        onChange={(e) =>
                          setEditCourses((prev) =>
                            e.target.checked
                              ? [...prev, c.id]
                              : prev.length > 1
                              ? prev.filter((x) => x !== c.id)
                              : prev
                          )
                        }
                      />
                      <span>{c.number}. {c.title}</span>
                    </label>
                  ))}
                </div>
                {editCourses.includes('ms-office') && (
                  <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
                    <span className="text-label-sm font-semibold text-navy">MS Office Submodules:</span>
                    {(['Excel', 'Word', 'PowerPoint'] as MsOfficeSubmodule[]).map((m) => (
                      <label key={m} className="inline-flex items-center gap-1.5 text-label-sm">
                        <input
                          type="checkbox"
                          checked={editMsModules.includes(m)}
                          onChange={(e) =>
                            setEditMsModules((prev) =>
                              e.target.checked ? [...prev, m] : prev.filter((x) => x !== m)
                            )
                          }
                        />
                        <span>{m}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 min-h-10 rounded-DEFAULT border border-border text-navy text-label-sm"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 min-h-10 rounded-DEFAULT bg-primary text-on-primary text-label-lg"
                >
                  {t('Save Student Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Admin Provisioning (Super Admin Only) */}
      {user?.role === 'super_admin' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-sm text-navy">{t('Batch Admin Accounts (Super Admin Control)')}</h2>
              <p className="text-label-sm text-muted">
                {t('Each Batch Admin is locked server-side to exactly one assigned batch.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBatchAdminForm((v) => !v)}
              className="px-4 min-h-10 bg-navy text-on-navy rounded-DEFAULT text-label-sm font-label"
            >
              {showBatchAdminForm ? t('Close Form') : t('Provision Batch Admin')}
            </button>
          </div>

          {showBatchAdminForm && (
            <form onSubmit={(e) => void handleCreateBatchAdmin(e)} className="bg-surface-subtle border border-border rounded-lg p-gutter-md grid grid-cols-1 md:grid-cols-5 gap-2">
              <input
                type="text"
                required
                placeholder={t('Full Name')}
                value={baName}
                onChange={(e) => setBaName(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
              />
              <input
                type="text"
                required
                dir="ltr"
                placeholder="Username (e.g. batch2_admin)"
                value={baUsername}
                onChange={(e) => setBaUsername(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface font-mono"
              />
              <input
                type="email"
                required
                dir="ltr"
                placeholder="Email (batch2@inspire.local)"
                value={baEmail}
                onChange={(e) => setBaEmail(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
              />
              <input
                type="tel"
                dir="ltr"
                placeholder="Phone (+92 300 ...)"
                value={baPhone}
                onChange={(e) => setBaPhone(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
              />
              <select
                value={baScope}
                onChange={(e) => setBaScope(e.target.value as BatchId)}
                className="min-h-10 rounded-DEFAULT border border-border px-3 bg-surface"
              >
                {BATCHES.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
              <button type="submit" className="md:col-span-5 w-fit px-4 min-h-10 bg-primary text-on-primary rounded-DEFAULT text-label-lg">
                {t('Create Scoped Batch Admin & Generate Activation Link')}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {batchAdmins.map((ba) => (
              <div key={ba.id} className="border border-border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy">{ba.fullName}</p>
                  <p className="font-mono text-label-sm text-muted" dir="ltr">
                    {ba.username} · {ba.email} · {ba.batchScope} · {ba.status}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleResetLink(ba.id)}
                    className="px-3 py-1.5 rounded bg-primary text-on-primary text-label-sm"
                  >
                    {t('Reset Link')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleBatchAdminStatus(ba)}
                    className="px-3 py-1.5 rounded border border-border text-navy text-label-sm"
                  >
                    {ba.status === 'inactive' ? t('Activate') : t('Deactivate')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admissions Inquiries */}
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-navy">{t('Recent Admissions Inquiries')}</h2>
        {inquiries.length === 0 ? (
          <p className="text-muted">{t('No admissions inquiries recorded yet.')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {inquiries.map((inq) => (
              <div key={inq.id} className="border border-border rounded-lg p-3 text-body-md flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <strong className="text-navy">{inq.fullName}</strong>
                  <span className="font-mono text-label-sm text-primary" dir="ltr">{inq.phone}</span>
                </div>
                <p className="text-label-sm text-muted">
                  {inq.preferredBatch} · {inq.courseInterest}{inq.msOfficeModule ? ` (${inq.msOfficeModule})` : ''}
                </p>
                {inq.message && <p className="text-body-md text-navy">{inq.message}</p>}
                <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
                  <select
                    aria-label={`Status for ${inq.fullName}`}
                    value={inqStatusDraft[inq.id] ?? inq.status}
                    onChange={(e) =>
                      setInqStatusDraft((m) => ({ ...m, [inq.id]: e.target.value as InquiryRow['status'] }))
                    }
                    className="min-h-9 rounded border border-border px-2 text-label-sm"
                  >
                    {(['New', 'Contacted', 'Converted', 'Closed', 'Spam'] as const).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder={t('Internal follow-up note...')}
                    value={inqNotesDraft[inq.id] ?? inq.internalNotes ?? ''}
                    onChange={(e) => setInqNotesDraft((m) => ({ ...m, [inq.id]: e.target.value }))}
                    className="flex-1 min-w-[140px] min-h-9 rounded border border-border px-2 text-label-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveInquiry(inq)}
                    className="px-3 min-h-9 rounded bg-navy text-on-navy text-label-sm"
                  >
                    {t('Save')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Scoped Audit History */}
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-navy">{t('Account & Scope Audit Trail')}</h2>
        <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="border-b border-border py-1.5 text-label-sm flex flex-wrap justify-between gap-2">
              <span className="text-navy">
                <strong>{log.action}</strong> — {log.details}
              </span>
              <span className="font-mono text-muted" dir="ltr">
                {log.actorName} ({log.batchScope}) · {log.timestampPkt}
              </span>
            </div>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
};

/* ==================== SCREEN 25: ATTENDANCE & BATCHES ==================== */
interface AttendanceEntryRow {
  id: string;
  dateStr: string;
  batchId: BatchId;
  studentId: string;
  status: 'Present' | 'Late' | 'Absent' | 'Approved Leave';
  checkInPkt?: string;
  checkOutPkt?: string;
  lateMinutes: number;
  adminNote?: string;
  markedBy: string;
  updatedAt: string;
}

interface RecalcPreview {
  studentName: string;
  dateStr: string;
  before: {
    status: string;
    lateMinutes: number;
    attendancePct: number;
    punctualityPct: number;
    compositeScore: number;
    masteryBadge: string;
  };
  after: {
    status: string;
    lateMinutes: number;
    attendancePct: number;
    punctualityPct: number;
    compositeScore: number;
    masteryBadge: string;
  };
}

export const AdminAttendancePage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [batchId, setBatchId] = useState<BatchId>(user?.batchScope ?? 'BATCH_1');
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [entries, setEntries] = useState<AttendanceEntryRow[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [dateStr, setDateStr] = useState('');
  const [holidayInput, setHolidayInput] = useState('');
  const [holidayLabel, setHolidayLabel] = useState('');
  const [lateMinsMap, setLateMinsMap] = useState<Record<string, number>>({});
  const [checkInMap, setCheckInMap] = useState<Record<string, string>>({});
  const [checkOutMap, setCheckOutMap] = useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  // Retroactive Edit modal state
  const [editingEntry, setEditingEntry] = useState<AttendanceEntryRow | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceEntryRow['status']>('Present');
  const [editLateMins, setEditLateMins] = useState('0');
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [recalcPreview, setRecalcPreview] = useState<RecalcPreview | null>(null);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback((targetBatch: BatchId) => {
    void apiFetch<{
      dateStr: string;
      students: AdminStudentRow[];
      entries: AttendanceEntryRow[];
      holidays: string[];
    }>(`/api/admin/attendance?batchId=${targetBatch}`)
      .then((res) => {
        setDateStr(res.dateStr);
        setStudents(res.students);
        setEntries(res.entries || []);
        setHolidays(res.holidays);
        setErr('');
      })
      .catch((e) => setErr(e instanceof Error ? e.message : 'Unable to load attendance.'));
  }, [apiFetch]);

  useEffect(() => {
    load(batchId);
  }, [batchId, load]);

  const mark = async (studentId: string, status: AttendanceEntryRow['status']) => {
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/attendance/mark', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          status,
          lateMinutes: status === 'Late' ? lateMinsMap[studentId] || undefined : 0,
          checkInPkt: checkInMap[studentId] || undefined,
          checkOutPkt: checkOutMap[studentId] || undefined,
          adminNote: noteMap[studentId] || undefined,
        }),
      });
      setMsg(`Marked ${status} and updated attendance stats.`);
      load(batchId);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to mark attendance.');
    }
  };

  const handleBulkPresent = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch<{ markedCount: number; dateStr: string }>('/api/admin/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({ batchId, status: 'Present' }),
      });
      setMsg(`Bulk marked ${res.markedCount} unmarked active student(s) as Present for ${res.dateStr}.`);
      load(batchId);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Bulk mark failed.');
    }
  };

  const openRetroEdit = (entry: AttendanceEntryRow) => {
    setEditingEntry(entry);
    setEditStatus(entry.status);
    setEditLateMins(String(entry.lateMinutes || 5));
    setEditCheckIn(entry.checkInPkt ?? '');
    setEditCheckOut(entry.checkOutPkt ?? '');
    setEditAdminNote(entry.adminNote ?? '');
    setRecalcPreview(null);
  };

  const handlePreviewRecalc = async () => {
    if (!editingEntry) return;
    setErr('');
    try {
      const res = await apiFetch<RecalcPreview>('/api/admin/attendance/recalculate-preview', {
        method: 'POST',
        body: JSON.stringify({
          entryId: editingEntry.id,
          newStatus: editStatus,
          newLateMinutes: editStatus === 'Late' ? Number(editLateMins) || 5 : 0,
        }),
      });
      setRecalcPreview(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not calculate preview.');
    }
  };

  const handleApplyRetroEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    setErr('');
    try {
      await apiFetch(`/api/admin/attendance/${editingEntry.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          lateMinutes: editStatus === 'Late' ? Number(editLateMins) || 5 : 0,
          checkInPkt: editCheckIn,
          checkOutPkt: editCheckOut,
          adminNote: editAdminNote,
        }),
      });
      setMsg('Retroactive attendance change audited and composite score recalculated.');
      setEditingEntry(null);
      setRecalcPreview(null);
      load(batchId);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not update attendance record.');
    }
  };

  const declareHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await apiFetch('/api/admin/holidays', {
        method: 'POST',
        body: JSON.stringify({ dateStr: holidayInput, label: holidayLabel }),
      });
      setMsg(`Declared holiday ${holidayInput}.`);
      setHolidayInput('');
      setHolidayLabel('');
      load(batchId);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not declare holiday.');
    }
  };

  const removeHoliday = async (d: string) => {
    setErr('');
    try {
      await apiFetch(`/api/admin/holidays/${encodeURIComponent(d)}`, { method: 'DELETE' });
      setMsg(`Removed holiday ${d}.`);
      load(batchId);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not remove holiday.');
    }
  };

  const visibleBatches = user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope);

  return (
    <AdminLayout title="Attendance & Batch Management">
      <section className="bg-surface border border-border rounded-xl p-gutter-md flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-headline text-label-lg text-navy">{t('Batch Selector')}:</span>
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value as BatchId)}
            className="min-h-10 rounded-DEFAULT border border-border px-3 text-body-md"
          >
            {visibleBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label} ({b.timeRangeLabel})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void handleBulkPresent()}
            className="px-3 min-h-10 rounded-DEFAULT bg-primary text-on-primary text-label-sm font-label"
          >
            {t('Mark Unmarked Present')}
          </button>
        </div>
        <span className="font-mono text-label-sm text-muted" dir="ltr">
          PKT Date: {dateStr || '—'} · Sat–Sun Excluded
        </span>
      </section>

      {err && <div className="bg-danger-soft border border-danger text-on-danger-soft rounded-xl p-gutter-md">{err}</div>}
      {msg && <div className="bg-success-soft border border-success text-on-success-soft rounded-xl p-gutter-md">{msg}</div>}

      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-navy">{t('Daily Attendance Sheet')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-label-sm text-muted">
                <th className="py-2 pr-3">{t('Student')}</th>
                <th className="py-2 pr-3">{t('Rate')}</th>
                <th className="py-2 pr-3">{t('Check-In / Out (PKT)')}</th>
                <th className="py-2 pr-3">{t('Late Min')}</th>
                <th className="py-2 pr-3">{t('Admin Note')}</th>
                <th className="py-2">{t('Mark Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-md">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-navy">{s.fullName}</p>
                    <span className="font-mono text-label-sm text-muted" dir="ltr">{s.rollNo}</span>
                  </td>
                  <td className="py-3 pr-3 font-mono text-navy" dir="ltr">{s.attendancePct}%</td>
                  <td className="py-3 pr-3">
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="10:05"
                        dir="ltr"
                        value={checkInMap[s.id] ?? ''}
                        onChange={(e) => setCheckInMap((m) => ({ ...m, [s.id]: e.target.value }))}
                        aria-label={`PKT check-in for ${s.fullName}`}
                        className="w-16 min-h-9 rounded-DEFAULT border border-border px-1.5 font-mono text-label-sm"
                      />
                      <input
                        type="text"
                        placeholder="12:00"
                        dir="ltr"
                        value={checkOutMap[s.id] ?? ''}
                        onChange={(e) => setCheckOutMap((m) => ({ ...m, [s.id]: e.target.value }))}
                        aria-label={`PKT check-out for ${s.fullName}`}
                        className="w-16 min-h-9 rounded-DEFAULT border border-border px-1.5 font-mono text-label-sm"
                      />
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      dir="ltr"
                      value={lateMinsMap[s.id] ?? 10}
                      onChange={(e) => setLateMinsMap((m) => ({ ...m, [s.id]: Number(e.target.value) }))}
                      aria-label={`Late minutes for ${s.fullName}`}
                      className="w-16 min-h-9 rounded-DEFAULT border border-border px-2 font-mono text-label-sm"
                    />
                  </td>
                  <td className="py-3 pr-3">
                    <input
                      type="text"
                      placeholder={t('Optional note')}
                      value={noteMap[s.id] ?? ''}
                      onChange={(e) => setNoteMap((m) => ({ ...m, [s.id]: e.target.value }))}
                      className="w-28 min-h-9 rounded-DEFAULT border border-border px-2 text-label-sm"
                    />
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void mark(s.id, 'Present')}
                        className="px-2.5 py-1 rounded bg-success-soft text-on-success-soft text-label-sm"
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        onClick={() => void mark(s.id, 'Late')}
                        className="px-2.5 py-1 rounded bg-warning-soft text-on-warning-soft text-label-sm"
                      >
                        Late
                      </button>
                      <button
                        type="button"
                        onClick={() => void mark(s.id, 'Absent')}
                        className="px-2.5 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm"
                      >
                        Absent
                      </button>
                      <button
                        type="button"
                        onClick={() => void mark(s.id, 'Approved Leave')}
                        className="px-2.5 py-1 rounded bg-primary-soft text-on-primary-soft text-label-sm"
                      >
                        Leave
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Batch Attendance Entries & Retroactive Edit */}
      <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-navy">
          {t('Batch Attendance Log & Retroactive Correction')}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-label-sm text-muted">
                <th className="py-2 pr-3">{t('Date')}</th>
                <th className="py-2 pr-3">{t('Student')}</th>
                <th className="py-2 pr-3">{t('Status')}</th>
                <th className="py-2 pr-3">{t('Check-In / Out')}</th>
                <th className="py-2 pr-3">{t('Late')}</th>
                <th className="py-2">{t('Correction')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-md">
              {entries.slice(0, 25).map((entry) => {
                const st = students.find((s) => s.id === entry.studentId);
                return (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-3 font-mono text-label-sm text-navy" dir="ltr">{entry.dateStr}</td>
                    <td className="py-2.5 pr-3 text-navy">{st ? `${st.fullName} (${st.rollNo})` : entry.studentId}</td>
                    <td className="py-2.5 pr-3 font-semibold text-navy">{entry.status}</td>
                    <td className="py-2.5 pr-3 font-mono text-label-sm text-muted" dir="ltr">
                      {entry.checkInPkt || '—'} / {entry.checkOutPkt || '—'}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-label-sm" dir="ltr">{entry.lateMinutes}m</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => openRetroEdit(entry)}
                        className="px-3 py-1 rounded border border-primary text-primary text-label-sm hover:bg-primary-soft/20"
                      >
                        {t('Retroactive Edit')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-border rounded-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md">
            <h3 className="font-headline text-headline-sm text-navy">
              {t('Retroactive Attendance & Score Recalculation')} — {editingEntry.dateStr}
            </h3>
            <form onSubmit={(e) => void handleApplyRetroEdit(e)} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-navy">{t('New Status')}</span>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AttendanceEntryRow['status'])}
                    className="min-h-10 rounded-DEFAULT border border-border px-3"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Absent">Absent</option>
                    <option value="Approved Leave">Approved Leave</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-navy">{t('Late Minutes')}</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    dir="ltr"
                    disabled={editStatus !== 'Late'}
                    value={editStatus === 'Late' ? editLateMins : '0'}
                    onChange={(e) => setEditLateMins(e.target.value)}
                    className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-navy">{t('Check-In PKT')}</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="10:05"
                    value={editCheckIn}
                    onChange={(e) => setEditCheckIn(e.target.value)}
                    className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-navy">{t('Check-Out PKT')}</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="12:00"
                    value={editCheckOut}
                    onChange={(e) => setEditCheckOut(e.target.value)}
                    className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder={t('Audit reason / admin note...')}
                value={editAdminNote}
                onChange={(e) => setEditAdminNote(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />

              <button
                type="button"
                onClick={() => void handlePreviewRecalc()}
                className="min-h-10 rounded-DEFAULT bg-surface-subtle border border-primary text-primary text-label-sm font-label"
              >
                {t('Preview Score Recalculation Impact')}
              </button>

              {recalcPreview && (
                <div className="bg-warm-gold-soft border border-warm-gold rounded-lg p-3 text-label-sm grid grid-cols-2 gap-2">
                  <div>
                    <strong className="text-navy">Before ({recalcPreview.before.status})</strong>
                    <p>Attendance: {recalcPreview.before.attendancePct}% · Punctuality: {recalcPreview.before.punctualityPct}%</p>
                    <p>Composite: {recalcPreview.before.compositeScore} ({recalcPreview.before.masteryBadge})</p>
                  </div>
                  <div>
                    <strong className="text-navy">After ({recalcPreview.after.status})</strong>
                    <p>Attendance: {recalcPreview.after.attendancePct}% · Punctuality: {recalcPreview.after.punctualityPct}%</p>
                    <p>Composite: {recalcPreview.after.compositeScore} ({recalcPreview.after.masteryBadge})</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="px-4 min-h-10 rounded-DEFAULT border border-border text-navy text-label-sm"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 min-h-10 rounded-DEFAULT bg-primary text-on-primary text-label-lg"
                >
                  {t('Apply Audited Update')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {user?.role === 'super_admin' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-navy">{t('Declare Academy Holiday (Super Admin)')}</h2>
          <form onSubmit={(e) => void declareHoliday(e)} className="flex flex-wrap gap-2">
            <input
              type="date"
              required
              dir="ltr"
              value={holidayInput}
              onChange={(e) => setHolidayInput(e.target.value)}
              className="min-h-10 rounded-DEFAULT border border-border px-3 font-mono"
            />
            <input
              type="text"
              placeholder={t('Holiday Label (e.g. Quaid-e-Azam Day)')}
              value={holidayLabel}
              onChange={(e) => setHolidayLabel(e.target.value)}
              className="flex-1 min-w-[200px] min-h-10 rounded-DEFAULT border border-border px-3"
            />
            <button type="submit" className="min-h-10 px-4 bg-navy text-on-navy rounded-DEFAULT text-label-lg">
              {t('Declare Holiday')}
            </button>
          </form>
          <div className="flex flex-wrap gap-2 pt-2">
            {holidays.length === 0 ? (
              <span className="text-label-sm text-muted">{t('No declared holidays configured.')}</span>
            ) : (
              holidays.map((h) => (
                <span key={h} className="inline-flex items-center gap-2 bg-surface-subtle border border-border rounded-lg px-3 py-1.5 font-mono text-label-sm text-navy" dir="ltr">
                  {h}
                  <button
                    type="button"
                    onClick={() => void removeHoliday(h)}
                    className="text-danger hover:underline text-label-sm"
                  >
                    Remove
                  </button>
                </span>
              ))
            )}
          </div>
        </section>
      )}
    </AdminLayout>
  );
};

/* ==================== SCREEN 26: COURSES & SYLLABUS MANAGER ==================== */
export const AdminCoursesPage: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<'catalogue' | 'lectures' | 'syllabus' | 'sources' | 'announcements' | 'diaries'>('catalogue');
  const [courses, setCourses] = useState<AdminCourseTrack[]>(COURSES);
  const [lectures, setLectures] = useState<
    Array<{ id: string; courseId: string; submodule?: string; title: string; dateStr: string; summary: string; externalVideoUrl: string }>
  >([]);
  const [syllabusItems, setSyllabusItems] = useState<
    Array<{ id: string; courseId: CourseId; submodule?: MsOfficeSubmodule; sortOrder: number; title: string; description: string }>
  >([]);
  const [sources, setSources] = useState<
    Array<{ id: string; courseId: CourseId; submodule?: MsOfficeSubmodule; batchId: string; title: string; resourceType: string; fileName?: string; externalUrl?: string; description: string }>
  >([]);
  const [announcements, setAnnouncements] = useState<
    Array<{ id: string; title: string; body: string; batchId: string; pinned: boolean; createdAt: string }>
  >([]);
  const [diaries, setDiaries] = useState<
    Array<{ id: string; studentName: string; rollNo: string; batchId: string; dateStr: string; summary: string; fileName: string; reviewStatus: string; moderationNote?: string }>
  >([]);

  // Course edit modal (Super Admin)
  const [editingCourse, setEditingCourse] = useState<AdminCourseTrack | null>(null);
  const [cShortDesc, setCShortDesc] = useState('');
  const [cOverview, setCOverview] = useState('');
  const [cTopics, setCTopics] = useState('');
  const [cPublished, setCPublished] = useState(true);

  // Lecture state
  const [courseId, setCourseId] = useState<CourseId>('ms-office');
  const [submodule, setSubmodule] = useState<MsOfficeSubmodule>('Excel');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [externalVideoUrl, setExternalVideoUrl] = useState('https://www.instagram.com/reel/DP6IeyxlHhW/');

  // Syllabus state
  const [sylCourse, setSylCourse] = useState<CourseId>('ms-office');
  const [sylSub, setSylSub] = useState<MsOfficeSubmodule>('Excel');
  const [sylTitle, setSylTitle] = useState('');
  const [sylDesc, setSylDesc] = useState('');
  const [sylOrder, setSylOrder] = useState('1');

  // Sources (R2) state
  const [srcCourse, setSrcCourse] = useState<CourseId>('ms-office');
  const [srcSub, setSrcSub] = useState<MsOfficeSubmodule>('Excel');
  const [srcBatch, setSrcBatch] = useState<BatchId | 'ALL'>(user?.role === 'super_admin' ? 'ALL' : user?.batchScope ?? 'BATCH_1');
  const [srcTitle, setSrcTitle] = useState('');
  const [srcType, setSrcType] = useState<'pdf' | 'document' | 'prompt_file' | 'external_link'>('external_link');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcDesc, setSrcDesc] = useState('');
  const [srcFileName, setSrcFileName] = useState('');
  const [srcFile, setSrcFile] = useState<File | null>(null);

  // Announcements state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annBatch, setAnnBatch] = useState<BatchId | 'ALL'>(user?.role === 'super_admin' ? 'ALL' : user?.batchScope ?? 'BATCH_1');
  const [annPinned, setAnnPinned] = useState(true);

  // Diary moderation note draft
  const [modNoteMap, setModNoteMap] = useState<Record<string, string>>({});

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    void apiFetch<{
      courses: AdminCourseTrack[];
      lectures: typeof lectures;
      syllabusItems: typeof syllabusItems;
      sources: typeof sources;
      announcements: typeof announcements;
    }>('/api/admin/courses')
      .then((res) => {
        setCourses(res.courses);
        setLectures(res.lectures);
        setSyllabusItems(res.syllabusItems || []);
        setSources(res.sources || []);
        setAnnouncements(res.announcements || []);
      })
      .catch(() => {});

    void apiFetch<{ diaries: typeof diaries }>('/api/admin/diaries')
      .then((res) => setDiaries(res.diaries || []))
      .catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/courses/${editingCourse.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          shortDesc: cShortDesc,
          overview: cOverview,
          syllabusTopics: cTopics.split('\n').map((x) => x.trim()).filter(Boolean),
          published: cPublished,
        }),
      });
      setMsg(`Updated course track "${editingCourse.title}".`);
      setEditingCourse(null);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update course.');
    }
  };

  const handleAddLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/courses/lectures', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          submodule: courseId === 'ms-office' ? submodule : undefined,
          title,
          summary,
          externalVideoUrl,
        }),
      });
      setMsg('Lecture note & external video link published to Student Learning Hub.');
      setTitle('');
      setSummary('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to publish lecture.');
    }
  };

  const handleAddSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/syllabus', {
        method: 'POST',
        body: JSON.stringify({
          courseId: sylCourse,
          submodule: sylCourse === 'ms-office' ? sylSub : undefined,
          title: sylTitle,
          description: sylDesc,
          sortOrder: Number(sylOrder) || 1,
        }),
      });
      setMsg('Syllabus roadmap item added.');
      setSylTitle('');
      setSylDesc('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not add syllabus item.');
    }
  };

  const handleDeleteSyllabus = async (id: string) => {
    setErr('');
    try {
      await apiFetch(`/api/admin/syllabus/${id}`, { method: 'DELETE' });
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Delete failed.');
    }
  };

  const handleSourceFileChange = (file?: File) => {
    if (!file) return;
    setSrcFileName(file.name);
    setSrcFile(file);
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      let mediaObjectId: string | undefined;
      if (srcType !== 'external_link') {
        if (!srcFile) throw new Error('Choose a resource file first.');
        const uploaded = await uploadMedia(srcFile, 'course_resource', token);
        mediaObjectId = uploaded.mediaObjectId;
      }
      await apiFetch('/api/admin/sources', {
        method: 'POST',
        body: JSON.stringify({
          courseId: srcCourse,
          submodule: srcCourse === 'ms-office' ? srcSub : undefined,
          batchId: srcBatch,
          title: srcTitle,
          resourceType: srcType,
          externalUrl: srcType === 'external_link' ? srcUrl : undefined,
          fileName: srcType !== 'external_link' ? srcFileName : undefined,
          mediaObjectId,
          description: srcDesc,
        }),
      });
      setMsg('Source resource published for enrolled students.');
      setSrcTitle('');
      setSrcUrl('');
      setSrcDesc('');
      setSrcFileName('');
      setSrcFile(null);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not add resource.');
    }
  };

  const handleDeleteSource = async (id: string) => {
    setErr('');
    try {
      await apiFetch(`/api/admin/sources/${id}`, { method: 'DELETE' });
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Delete failed.');
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, body: annBody, batchId: annBatch, pinned: annPinned }),
      });
      setMsg('Announcement published.');
      setAnnTitle('');
      setAnnBody('');
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setErr('');
    try {
      await apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Delete failed.');
    }
  };

  const moderateDiary = async (id: string, reviewStatus: 'Approved' | 'Needs Revision' | 'Deleted') => {
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/api/admin/diaries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ reviewStatus, moderationNote: modNoteMap[id] ?? '' }),
      });
      setMsg(`Diary status updated to ${reviewStatus}.`);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Moderation failed.');
    }
  };

  return (
    <AdminLayout title="Courses, Syllabus, Sources & Diary Moderation">
      <div className="bg-surface border border-border rounded-xl p-2 flex flex-wrap gap-1.5" role="tablist">
        {(
          [
            ['catalogue', 'Catalogue (10 Tracks)'],
            ['lectures', 'Lectures'],
            ['syllabus', 'Syllabus'],
            ['sources', 'Sources (R2)'],
            ['announcements', 'Announcements'],
            ['diaries', 'Diary Moderation'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3 min-h-10 rounded-DEFAULT text-label-sm font-label ${
              subTab === key ? 'bg-navy text-on-navy' : 'bg-surface-subtle text-navy'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {err && <div className="bg-danger-soft text-on-danger-soft p-3 rounded-xl">{err}</div>}
      {msg && <div className="bg-success-soft text-on-success-soft p-3 rounded-xl">{msg}</div>}

      {subTab === 'catalogue' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="bg-warm-gold-soft border border-warm-gold text-on-warm-gold-soft rounded-xl p-gutter-md text-body-md">
            <strong>{t('10 Approved Category A Tracks Policy:')}</strong>{' '}
            {t('Only the 10 approved Category A course tracks are offered. Category B Daily Typing Practice is separate and never added as an 11th course.')}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {courses.map((c) => (
              <article key={c.id} className="bg-surface border border-border rounded-xl p-gutter-md flex flex-col gap-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="font-mono text-label-sm text-primary" dir="ltr">Track #{c.number}</span>
                    <h3 className="font-headline text-label-lg text-navy">{c.title}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-label-sm ${(c.published ?? true) ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'}`}>
                    {(c.published ?? true) ? 'Published' : 'Hidden'}
                  </span>
                </div>
                <p className="text-body-md text-muted">{c.shortDesc}</p>
                {c.submodules && (
                  <p className="text-label-sm text-navy">Submodules: {c.submodules.join(' · ')}</p>
                )}
                {user?.role === 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(c);
                      setCShortDesc(c.shortDesc);
                      setCOverview(c.overview);
                      setCTopics(c.syllabusTopics.join('\n'));
                      setCPublished(c.published ?? true);
                    }}
                    className="w-fit px-3 py-1.5 rounded border border-primary text-primary text-label-sm"
                  >
                    {t('Edit Course Details')}
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={(e) => void handleSaveCourse(e)} className="bg-surface border border-border rounded-xl max-w-xl w-full p-gutter-lg flex flex-col gap-3">
            <h3 className="font-headline text-headline-sm text-navy">{t('Edit Course')} — {editingCourse.title}</h3>
            <input type="text" required value={cShortDesc} onChange={(e) => setCShortDesc(e.target.value)} className="min-h-10 rounded border border-border px-3" />
            <textarea rows={3} required value={cOverview} onChange={(e) => setCOverview(e.target.value)} className="rounded border border-border p-3" />
            <textarea rows={4} value={cTopics} onChange={(e) => setCTopics(e.target.value)} placeholder="One topic per line" className="rounded border border-border p-3 font-mono text-label-sm" />
            <label className="inline-flex items-center gap-2 text-body-md text-navy">
              <input type="checkbox" checked={cPublished} onChange={(e) => setCPublished(e.target.checked)} />
              <span>{t('Published in Public Catalogue')}</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCourse(null)} className="px-4 min-h-10 border border-border rounded text-label-sm">{t('Cancel')}</button>
              <button type="submit" className="px-4 min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Save Course')}</button>
            </div>
          </form>
        </div>
      )}

      {subTab === 'lectures' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-navy">{t('Publish Lecture Note & External Video Link')}</h2>
            <form onSubmit={(e) => void handleAddLecture(e)} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value as CourseId)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.number}. {c.title}</option>
                ))}
              </select>
              {courseId === 'ms-office' && (
                <select
                  value={submodule}
                  onChange={(e) => setSubmodule(e.target.value as MsOfficeSubmodule)}
                  className="min-h-10 rounded-DEFAULT border border-border px-3"
                >
                  <option value="Excel">MS Excel</option>
                  <option value="Word">MS Word</option>
                  <option value="PowerPoint">MS PowerPoint</option>
                </select>
              )}
              <input
                type="text"
                required
                placeholder={t('Lecture Title')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
              <input
                type="url"
                dir="ltr"
                placeholder="https://youtube.com/... or https://www.instagram.com/reel/..."
                value={externalVideoUrl}
                onChange={(e) => setExternalVideoUrl(e.target.value)}
                className="min-h-10 rounded-DEFAULT border border-border px-3"
              />
              <textarea
                rows={2}
                required
                placeholder={t('Lecture Summary / Revision Notes')}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="md:col-span-2 rounded-DEFAULT border border-border p-3"
              />
              <button type="submit" className="w-fit min-h-[44px] px-gutter-lg bg-primary text-on-primary rounded-DEFAULT text-label-lg">
                {t('Publish Lecture Resource')}
              </button>
            </form>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {lectures.map((l) => (
              <article key={l.id} className="bg-surface border border-border rounded-xl p-gutter-md flex flex-col gap-1">
                <span className="font-mono text-label-sm text-primary" dir="ltr">
                  {l.dateStr} · {l.courseId} {l.submodule ? `(${l.submodule})` : ''}
                </span>
                <h3 className="font-headline text-label-lg text-navy">{l.title}</h3>
                <p className="text-body-md text-muted">{l.summary}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {subTab === 'syllabus' && (
        <section className="flex flex-col gap-gutter-md">
          <form onSubmit={(e) => void handleAddSyllabus(e)} className="bg-surface border border-border rounded-xl p-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-3">
            <h2 className="md:col-span-3 font-headline text-headline-sm text-navy">{t('Add Syllabus Roadmap Module')}</h2>
            <select value={sylCourse} onChange={(e) => setSylCourse(e.target.value as CourseId)} className="min-h-10 rounded border border-border px-3">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.number}. {c.title}</option>)}
            </select>
            {sylCourse === 'ms-office' && (
              <select value={sylSub} onChange={(e) => setSylSub(e.target.value as MsOfficeSubmodule)} className="min-h-10 rounded border border-border px-3">
                <option value="Excel">Excel</option>
                <option value="Word">Word</option>
                <option value="PowerPoint">PowerPoint</option>
              </select>
            )}
            <input type="number" min={1} dir="ltr" placeholder="Sort Order" value={sylOrder} onChange={(e) => setSylOrder(e.target.value)} className="min-h-10 rounded border border-border px-3 font-mono" />
            <input type="text" required placeholder={t('Module Title')} value={sylTitle} onChange={(e) => setSylTitle(e.target.value)} className="md:col-span-3 min-h-10 rounded border border-border px-3" />
            <textarea rows={2} required placeholder={t('Module Description / Outcomes')} value={sylDesc} onChange={(e) => setSylDesc(e.target.value)} className="md:col-span-3 rounded border border-border p-3" />
            <button type="submit" className="w-fit px-4 min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Add Syllabus Item')}</button>
          </form>
          <div className="flex flex-col gap-2">
            {syllabusItems.map((item) => (
              <div key={item.id} className="bg-surface border border-border rounded-lg p-3 flex justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-label-sm text-primary" dir="ltr">
                    #{item.sortOrder} · {item.courseId}{item.submodule ? ` (${item.submodule})` : ''}
                  </span>
                  <h3 className="font-semibold text-navy">{item.title}</h3>
                  <p className="text-label-sm text-muted">{item.description}</p>
                </div>
                {user?.role === 'super_admin' && (
                  <button type="button" onClick={() => void handleDeleteSyllabus(item.id)} className="px-3 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm">
                    {t('Delete')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'sources' && (
        <section className="flex flex-col gap-gutter-md">
          <form onSubmit={(e) => void handleAddSource(e)} className="bg-surface border border-border rounded-xl p-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-3">
            <h2 className="md:col-span-3 font-headline text-headline-sm text-navy">{t('Publish Sources & Learning Files (R2 / Links)')}</h2>
            <select value={srcCourse} onChange={(e) => setSrcCourse(e.target.value as CourseId)} className="min-h-10 rounded border border-border px-3">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.number}. {c.title}</option>)}
            </select>
            {srcCourse === 'ms-office' && (
              <select value={srcSub} onChange={(e) => setSrcSub(e.target.value as MsOfficeSubmodule)} className="min-h-10 rounded border border-border px-3">
                <option value="Excel">Excel</option>
                <option value="Word">Word</option>
                <option value="PowerPoint">PowerPoint</option>
              </select>
            )}
            <select value={srcBatch} onChange={(e) => setSrcBatch(e.target.value as BatchId | 'ALL')} className="min-h-10 rounded border border-border px-3">
              {user?.role === 'super_admin' && <option value="ALL">All Batches</option>}
              {(user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope)).map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
            <select value={srcType} onChange={(e) => setSrcType(e.target.value as typeof srcType)} className="min-h-10 rounded border border-border px-3">
              <option value="external_link">External Resource Link</option>
              <option value="pdf">PDF Handout (Magic-Byte Verified)</option>
              <option value="document">Document</option>
              <option value="prompt_file">Prompt / Practice Sheet</option>
            </select>
            <input type="text" required placeholder={t('Resource Title')} value={srcTitle} onChange={(e) => setSrcTitle(e.target.value)} className="md:col-span-2 min-h-10 rounded border border-border px-3" />
            {srcType === 'external_link' ? (
              <input type="url" required dir="ltr" placeholder="https://..." value={srcUrl} onChange={(e) => setSrcUrl(e.target.value)} className="md:col-span-3 min-h-10 rounded border border-border px-3" />
            ) : (
              <input type="file" onChange={(e) => handleSourceFileChange(e.target.files?.[0])} className="md:col-span-3 text-label-sm" />
            )}
            <input type="text" placeholder={t('Short description...')} value={srcDesc} onChange={(e) => setSrcDesc(e.target.value)} className="md:col-span-3 min-h-10 rounded border border-border px-3" />
            <button type="submit" className="w-fit px-4 min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Publish Source')}</button>
          </form>

          <div className="flex flex-col gap-2">
            {sources.map((src) => (
              <div key={src.id} className="bg-surface border border-border rounded-lg p-3 flex justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-label-sm text-primary" dir="ltr">
                    {src.resourceType} · {src.courseId} · {src.batchId}
                  </span>
                  <h3 className="font-semibold text-navy">{src.title}</h3>
                  <p className="text-label-sm text-muted">{src.description || src.fileName || src.externalUrl}</p>
                </div>
                <button type="button" onClick={() => void handleDeleteSource(src.id)} className="px-3 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm">
                  {t('Delete')}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'announcements' && (
        <section className="flex flex-col gap-gutter-md">
          <form onSubmit={(e) => void handleAddAnnouncement(e)} className="bg-surface border border-border rounded-xl p-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-3">
            <h2 className="md:col-span-3 font-headline text-headline-sm text-navy">{t('Publish Academy / Batch Announcement')}</h2>
            <input type="text" required placeholder={t('Notice Title')} value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} className="md:col-span-2 min-h-10 rounded border border-border px-3" />
            <select value={annBatch} onChange={(e) => setAnnBatch(e.target.value as BatchId | 'ALL')} className="min-h-10 rounded border border-border px-3">
              {user?.role === 'super_admin' && <option value="ALL">All Batches (Super Admin)</option>}
              {(user?.role === 'super_admin' ? BATCHES : BATCHES.filter((b) => b.id === user?.batchScope)).map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
            <textarea rows={2} required placeholder={t('Announcement message...')} value={annBody} onChange={(e) => setAnnBody(e.target.value)} className="md:col-span-3 rounded border border-border p-3" />
            <label className="md:col-span-2 inline-flex items-center gap-2 text-body-md text-navy">
              <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} />
              <span>{t('Pin Notice to Top')}</span>
            </label>
            <button type="submit" className="min-h-10 bg-primary text-on-primary rounded text-label-lg">{t('Publish Announcement')}</button>
          </form>

          <div className="flex flex-col gap-2">
            {announcements.map((a) => (
              <div key={a.id} className="bg-surface border border-border rounded-lg p-3 flex justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-label-sm text-primary" dir="ltr">{a.batchId} {a.pinned ? '· PINNED' : ''}</span>
                  <h3 className="font-semibold text-navy">{a.title}</h3>
                  <p className="text-label-sm text-muted">{a.body}</p>
                </div>
                <button type="button" onClick={() => void handleDeleteAnnouncement(a.id)} className="px-3 py-1 rounded bg-danger-soft text-on-danger-soft text-label-sm">
                  {t('Delete')}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'diaries' && (
        <section className="bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-navy">{t('Student Daily Diary Moderation')}</h2>
          {diaries.length === 0 ? (
            <p className="text-muted">{t('No student diary submissions in your scope yet.')}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {diaries.map((d) => (
                <article key={d.id} className="border border-border rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="font-semibold text-navy">
                      {d.studentName} <span className="font-mono text-label-sm text-muted" dir="ltr">({d.rollNo} · {d.dateStr})</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-label-sm bg-surface-subtle text-navy">{d.reviewStatus}</span>
                  </div>
                  <p className="text-body-md text-navy">{d.summary}</p>
                  <p className="font-mono text-label-sm text-muted" dir="ltr">File: {d.fileName}</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      placeholder={t('Moderation feedback / reason...')}
                      value={modNoteMap[d.id] ?? d.moderationNote ?? ''}
                      onChange={(e) => setModNoteMap((m) => ({ ...m, [d.id]: e.target.value }))}
                      className="flex-1 min-w-[180px] min-h-9 rounded border border-border px-2 text-label-sm"
                    />
                    <button type="button" onClick={() => void moderateDiary(d.id, 'Approved')} className="px-3 min-h-9 rounded bg-success-soft text-on-success-soft text-label-sm">
                      Approve
                    </button>
                    <button type="button" onClick={() => void moderateDiary(d.id, 'Needs Revision')} className="px-3 min-h-9 rounded bg-warning-soft text-on-warning-soft text-label-sm">
                      Needs Revision
                    </button>
                    <button type="button" onClick={() => void moderateDiary(d.id, 'Deleted')} className="px-3 min-h-9 rounded bg-danger-soft text-on-danger-soft text-label-sm">
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </AdminLayout>
  );
};

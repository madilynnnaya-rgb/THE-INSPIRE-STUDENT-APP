import { GoogleGenAI } from '@google/genai';
import type { BatchId } from '../src/domain/academy';

export type AiActionType =
  | 'MARK_ATTENDANCE'
  | 'RECORD_FEE_PAYMENT'
  | 'ASSIGN_BATCH'
  | 'CREATE_ANNOUNCEMENT'
  | 'APPROVE_TESTIMONIAL'
  | 'ISSUE_CERTIFICATE'
  | 'CREATE_DAILY_TEST'
  | 'READ_ONLY_ANALYSIS';

export interface AiProposalDraft {
  assistantReply: string;
  summary: string;
  actionType: AiActionType;
  targetStudentId?: string;
  targetStudentName?: string;
  targetBatchId?: BatchId;
  beforeValue: string;
  afterValue: string;
  consequences: string;
  whatsappDraft: string;
  sensitive: boolean;
  payload: Record<string, string | number | boolean>;
}

const PROPOSAL_SCHEMA = {
  type: 'object',
  properties: {
    assistantReply: {
      type: 'string',
      description: 'Conversational reply to the signed-in admin explaining what was looked up and prepared.',
    },
    summary: { type: 'string', description: 'Plain-language summary of the proposed academy action or report.' },
    actionType: {
      type: 'string',
      description:
        'One of: MARK_ATTENDANCE, RECORD_FEE_PAYMENT, ASSIGN_BATCH, CREATE_ANNOUNCEMENT, APPROVE_TESTIMONIAL, ISSUE_CERTIFICATE, CREATE_DAILY_TEST, READ_ONLY_ANALYSIS',
    },
    targetStudentId: { type: 'string' },
    targetStudentName: { type: 'string' },
    targetBatchId: { type: 'string' },
    beforeValue: { type: 'string', description: 'Current value/state before applying the proposal.' },
    afterValue: { type: 'string', description: 'Expected value/state after admin approval.' },
    consequences: { type: 'string', description: 'Downstream audit, receipt, or score recalculation impact.' },
    whatsappDraft: {
      type: 'string',
      description: 'Optional manual-send WhatsApp message draft in respectful Pakistani English/Urdu context.',
    },
    sensitive: { type: 'boolean' },
    payload: {
      type: 'object',
      properties: {
        note: { type: 'string' },
        amountPkr: { type: 'number' },
        status: { type: 'string' },
        batchId: { type: 'string' },
        title: { type: 'string' },
        body: { type: 'string' },
        credentialTitle: { type: 'string' },
        testimonialId: { type: 'string' },
        monthLabel: { type: 'string' },
      },
    },
  },
  required: [
    'assistantReply',
    'summary',
    'actionType',
    'beforeValue',
    'afterValue',
    'consequences',
    'whatsappDraft',
    'sensitive',
    'payload',
  ],
};

export async function generateAdminAiProposal(params: {
  instruction: string;
  actorRole: 'super_admin' | 'batch_admin';
  actorBatchScope: BatchId | null;
  contextSnapshot: string;
}): Promise<AiProposalDraft> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a valid GEMINI_API_KEY in Settings > Secrets to run the AI Admin Assistant.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const scopeNotice =
    params.actorRole === 'super_admin'
      ? 'Super Admin (all 4 batches: BATCH_1, BATCH_2, BATCH_3, BATCH_4)'
      : `Batch Admin strictly restricted to ${params.actorBatchScope}`;

  const systemInstruction = [
    'You are the AI Admin Assistant for The Inspire Business Academy Sadiqabad.',
    `Caller Role Scope: ${scopeNotice}. NEVER propose actions outside the caller's authorized batch scope.`,
    'You NEVER mutate data directly; you output a structured proposal preview for human admin approval.',
    'Mark sensitive=true for financial edits (RECORD_FEE_PAYMENT), batch transfers (ASSIGN_BATCH), or certificate issuance (ISSUE_CERTIFICATE).',
    'For Batch Admin callers, NEVER propose ASSIGN_BATCH (batch transfers are Super Admin only).',
    'Never output or request passwords.',
    'Return strict JSON matching the schema.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: `Context:\n${params.contextSnapshot}\n\nAdmin instruction:\n${params.instruction}`,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: PROPOSAL_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI model returned an empty response. Please try again with a clearer instruction.');
  }

  const raw = JSON.parse(text) as Record<string, unknown>;
  const summary = String(raw.summary || 'Prepared proposal');
  return {
    assistantReply: String(raw.assistantReply || summary),
    summary,
    actionType: (raw.actionType as AiActionType) || 'READ_ONLY_ANALYSIS',
    targetStudentId: raw.targetStudentId ? String(raw.targetStudentId) : undefined,
    targetStudentName: raw.targetStudentName ? String(raw.targetStudentName) : undefined,
    targetBatchId: raw.targetBatchId ? (String(raw.targetBatchId) as BatchId) : undefined,
    beforeValue: String(raw.beforeValue || raw.beforeState || 'Current record state'),
    afterValue: String(raw.afterValue || raw.afterState || 'Updated record state'),
    consequences: String(raw.consequences || 'Action logged to immutable audit trail upon approval.'),
    whatsappDraft: String(raw.whatsappDraft || ''),
    sensitive: Boolean(raw.sensitive),
    payload: (raw.payload as Record<string, string | number | boolean>) || {},
  };
}

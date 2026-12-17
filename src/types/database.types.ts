export type AppRole = 'super_admin' | 'batch_admin' | 'student';
export type AccountStatus = 'pending_activation' | 'active' | 'inactive' | 'suspended';
export type BatchGroup = 'girls' | 'boys';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'leave';
export type TypingLanguage = 'en' | 'ur';
export type TypingSessionStatus =
  | 'locked_late_arrival'
  | 'in_progress'
  | 'completed'
  | 'invalidated'
  | 'flagged'
  | 'missed';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type InquiryStatus = 'new' | 'contacted' | 'converted' | 'closed' | 'spam';
export type PortfolioVisibility = 'private' | 'share_link' | 'public_showcase';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'revoked';
export type TestStatus = 'draft' | 'scheduled' | 'active' | 'closed' | 'archived';
export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_finalized' | 'flagged' | 'invalidated';
export type FeeRecordStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'voided';
export type CertificateStatus = 'active' | 'revoked' | 'expired';
export type BadgeKind = 'overall_mastery' | 'typing_level' | 'milestone';
export type PeriodKind = 'weekly' | 'monthly' | 'course_cycle';

export interface Database {
  public: {
    Tables: {
      batches: {
        Row: {
          id: string;
          code: 'BATCH_1' | 'BATCH_2' | 'BATCH_3' | 'BATCH_4';
          group_label: BatchGroup;
          start_time: string;
          end_time: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          role: AppRole;
          account_status: AccountStatus;
          full_name: string;
          student_code: string | null;
          phone: string | null;
          father_name: string | null;
          father_phone: string | null;
          assigned_batch_id: string | null;
          admission_date: string | null;
          course_duration_months: number | null;
          avatar_media_id: string | null;
          created_by: string | null;
          updated_by: string | null;
          must_change_password: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      courses: {
        Row: {
          id: string;
          slug: string;
          name_en: string;
          name_ur: string;
          description_en: string | null;
          description_ur: string | null;
          category: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      course_modules: {
        Row: {
          id: string;
          course_id: string;
          slug: string;
          name_en: string;
          name_ur: string;
          sort_order: number;
          is_active: boolean;
        };
      };
      student_enrollments: {
        Row: {
          id: string;
          student_id: string;
          course_id: string;
          module_id: string | null;
          start_date: string;
          end_date: string | null;
          status: string;
          assigned_by: string | null;
        };
      };
      syllabus_items: {
        Row: {
          id: string;
          course_id: string;
          module_id: string | null;
          title_en: string;
          title_ur: string;
          description_en: string | null;
          sort_order: number;
          status: ContentStatus;
        };
      };
      lectures: {
        Row: {
          id: string;
          batch_id: string;
          course_id: string;
          module_id: string | null;
          instructional_date: string;
          title_en: string;
          title_ur: string;
          body_en: string | null;
          external_video_url: string | null;
          status: ContentStatus;
        };
      };
      attendance_records: {
        Row: {
          id: string;
          student_id: string;
          batch_id: string;
          instructional_date: string;
          status: AttendanceStatus;
          clock_in_at: string | null;
          clock_out_at: string | null;
          late_minutes: number;
          admin_note: string | null;
        };
      };
      academy_holidays: {
        Row: {
          id: string;
          holiday_date: string;
          title_en: string;
          title_ur: string;
          is_active: boolean;
        };
      };
      typing_sessions: {
        Row: {
          id: string;
          student_id: string;
          instructional_date: string;
          language: TypingLanguage;
          slot_start_at: string;
          slot_end_at: string;
          active_seconds: number;
          official_wpm: number | null;
          official_accuracy: number | null;
          status: TypingSessionStatus;
          disconnect_count: number;
          disconnect_total_seconds: number;
          integrity_flags: string[];
        };
      };
      daily_diary_entries: {
        Row: {
          id: string;
          student_id: string;
          instructional_date: string;
          summary: string;
          media_object_id: string;
          status: 'submitted' | 'valid' | 'invalid' | 'deleted';
          moderation_note: string | null;
        };
      };
      daily_tests: {
        Row: {
          id: string;
          batch_id: string;
          course_id: string;
          lecture_id: string;
          scheduled_for_date: string;
          duration_minutes: number;
          question_count: number;
          status: TestStatus;
          answer_release_at: string;
        };
      };
      daily_test_attempts: {
        Row: {
          id: string;
          daily_test_id: string;
          student_id: string;
          started_at: string;
          hard_deadline: string;
          submitted_at: string | null;
          score_percent: number | null;
          correct_count: number | null;
          total_questions: number;
          status: AttemptStatus;
          disconnect_count: number;
          tab_away_count: number;
          integrity_flags: string[];
          rank_eligible: boolean;
        };
      };
      fee_plans: {
        Row: {
          id: string;
          student_id: string;
          currency: 'PKR';
          total_fee: number;
          discount_amount: number;
          adjustment_amount: number;
          status: string;
        };
      };
      fee_installments: {
        Row: {
          id: string;
          fee_plan_id: string;
          sequence_no: number;
          period_label: string;
          due_date: string | null;
          amount_due: number;
          status: FeeRecordStatus;
        };
      };
      fee_payments: {
        Row: {
          id: string;
          fee_plan_id: string;
          student_id: string;
          amount_paid: number;
          currency: 'PKR';
          paid_at: string;
          period_covered: string | null;
          payment_method: string | null;
          receipt_number: string | null;
          status: FeeRecordStatus;
          void_reason: string | null;
        };
      };
      media_objects: {
        Row: {
          id: string;
          owner_id: string | null;
          bucket_scope: 'private' | 'public';
          object_key: string;
          original_filename: string | null;
          mime_type: string;
          file_size_bytes: number;
          purpose: string;
          visibility: string;
        };
      };
      portfolio_items: {
        Row: {
          id: string;
          student_id: string;
          title: string;
          item_type: 'file' | 'external_link';
          media_object_id: string | null;
          external_url: string | null;
          visibility: PortfolioVisibility;
          consent_status: ApprovalStatus;
        };
      };
      certificates: {
        Row: {
          id: string;
          student_id: string;
          credential_title: string;
          issue_date: string;
          signatory_name: string;
          verification_nonce_hash: string;
          status: CertificateStatus;
          revocation_reason: string | null;
        };
      };
      ranking_snapshots: {
        Row: {
          id: string;
          student_id: string;
          batch_id: string;
          period_kind: PeriodKind;
          composite_score: number;
          rank_in_batch: number | null;
          rank_academy: number | null;
        };
      };
      inquiries: {
        Row: {
          id: string;
          full_name: string;
          phone: string;
          course_id: string | null;
          preferred_batch_id: string | null;
          message: string | null;
          status: InquiryStatus;
          internal_notes: string | null;
        };
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_role: AppRole;
          action_type: string;
          entity_table: string;
          batch_id: string | null;
          reason: string | null;
          server_timestamp: string;
          entry_hash: string;
        };
      };
      ai_action_proposals: {
        Row: {
          id: string;
          requested_by: string;
          batch_id: string | null;
          action_type: string;
          tool_name: string;
          target_summary: string;
          status: string;
          expires_at: string;
        };
      };
    };
  };
}

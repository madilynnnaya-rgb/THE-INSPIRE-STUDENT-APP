export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      academy_holidays: {
        Row: {
          created_at: string
          created_by: string | null
          holiday_date: string
          id: string
          is_active: boolean
          notes: string | null
          title_en: string
          title_ur: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          holiday_date: string
          id?: string
          is_active?: boolean
          notes?: string | null
          title_en: string
          title_ur: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          holiday_date?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          title_en?: string
          title_ur?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_holidays_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_activation_tokens: {
        Row: {
          created_at: string
          created_by: string | null
          expected_portal: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expected_portal: string
          expires_at: string
          id?: string
          token_hash: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expected_portal?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_audit_logs: {
        Row: {
          action_type: string
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["app_role"]
          after_state: Json | null
          batch_id: string | null
          before_state: Json | null
          entity_id: string | null
          entity_table: string
          entry_hash: string
          id: string
          previous_hash: string | null
          reason: string | null
          server_timestamp: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          actor_id?: string | null
          actor_role: Database["public"]["Enums"]["app_role"]
          after_state?: Json | null
          batch_id?: string | null
          before_state?: Json | null
          entity_id?: string | null
          entity_table: string
          entry_hash: string
          id?: string
          previous_hash?: string | null
          reason?: string | null
          server_timestamp?: string
        }
        Update: {
          action_type?: string
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["app_role"]
          after_state?: Json | null
          batch_id?: string | null
          before_state?: Json | null
          entity_id?: string | null
          entity_table?: string
          entry_hash?: string
          id?: string
          previous_hash?: string | null
          reason?: string | null
          server_timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_audit_logs_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_action_proposals: {
        Row: {
          action_type: string
          approved_at: string | null
          approved_by: string | null
          batch_id: string | null
          created_at: string
          executed_at: string | null
          execution_result: Json | null
          expires_at: string
          id: string
          preview_after: Json | null
          preview_before: Json | null
          proposed_payload: NonNullable<Json>
          requested_by: string
          status: string
          target_summary: string
          tool_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          approved_at?: string | null
          approved_by?: string | null
          batch_id?: string | null
          created_at?: string
          executed_at?: string | null
          execution_result?: Json | null
          expires_at: string
          id?: string
          preview_after?: Json | null
          preview_before?: Json | null
          proposed_payload: NonNullable<Json>
          requested_by: string
          status?: string
          target_summary: string
          tool_name: string
          updated_at?: string
        }
        Update: {
          action_type?: string
          approved_at?: string | null
          approved_by?: string | null
          batch_id?: string | null
          created_at?: string
          executed_at?: string | null
          execution_result?: Json | null
          expires_at?: string
          id?: string
          preview_after?: Json | null
          preview_before?: Json | null
          proposed_payload?: NonNullable<Json>
          requested_by?: string
          status?: string
          target_summary?: string
          tool_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_action_proposals_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_action_proposals_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_action_proposals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          batch_id: string | null
          body_en: string
          body_ur: string
          created_at: string
          created_by: string | null
          id: string
          publish_at: string | null
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string
          batch_id?: string | null
          body_en: string
          body_ur: string
          created_at?: string
          created_by?: string | null
          id?: string
          publish_at?: string | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          audience?: string
          batch_id?: string | null
          body_en?: string
          body_ur?: string
          created_at?: string
          created_by?: string | null
          id?: string
          publish_at?: string | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title_en?: string
          title_ur?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          admin_note: string | null
          batch_id: string
          clock_in_at: string | null
          clock_out_at: string | null
          created_at: string
          id: string
          instructional_date: string
          late_minutes: number
          marked_by: string | null
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          batch_id: string
          clock_in_at?: string | null
          clock_out_at?: string | null
          created_at?: string
          id?: string
          instructional_date: string
          late_minutes?: number
          marked_by?: string | null
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_note?: string | null
          batch_id?: string
          clock_in_at?: string | null
          clock_out_at?: string | null
          created_at?: string
          id?: string
          instructional_date?: string
          late_minutes?: number
          marked_by?: string | null
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          code: string
          created_at: string
          end_time: string
          group_label: Database["public"]["Enums"]["batch_group"]
          id: string
          is_active: boolean
          sort_order: number
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          end_time: string
          group_label: Database["public"]["Enums"]["batch_group"]
          id?: string
          is_active?: boolean
          sort_order: number
          start_time: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          end_time?: string
          group_label?: Database["public"]["Enums"]["batch_group"]
          id?: string
          is_active?: boolean
          sort_order?: number
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_label: string | null
          body_en: string
          body_ur: string
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          excerpt_en: string | null
          excerpt_ur: string | null
          id: string
          published_at: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          author_label?: string | null
          body_en: string
          body_ur: string
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          excerpt_en?: string | null
          excerpt_ur?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          author_label?: string | null
          body_en?: string
          body_ur?: string
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          excerpt_en?: string | null
          excerpt_ur?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          title_en?: string
          title_ur?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_posts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_posts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          certificate_type: string
          created_at: string
          credential_title: string
          id: string
          issue_date: string
          issued_by: string | null
          pdf_media_id: string | null
          revocation_reason: string | null
          revoked_at: string | null
          signatory_name: string
          signatory_role: string | null
          status: Database["public"]["Enums"]["certificate_status"]
          student_id: string
          updated_at: string
          verification_nonce_hash: string
        }
        ComputedFields: never
        Insert: {
          certificate_type?: string
          created_at?: string
          credential_title: string
          id?: string
          issue_date?: string
          issued_by?: string | null
          pdf_media_id?: string | null
          revocation_reason?: string | null
          revoked_at?: string | null
          signatory_name?: string
          signatory_role?: string | null
          status?: Database["public"]["Enums"]["certificate_status"]
          student_id: string
          updated_at?: string
          verification_nonce_hash: string
        }
        Update: {
          certificate_type?: string
          created_at?: string
          credential_title?: string
          id?: string
          issue_date?: string
          issued_by?: string | null
          pdf_media_id?: string | null
          revocation_reason?: string | null
          revoked_at?: string | null
          signatory_name?: string
          signatory_role?: string | null
          status?: Database["public"]["Enums"]["certificate_status"]
          student_id?: string
          updated_at?: string
          verification_nonce_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_pdf_media_id_fkey"
            columns: ["pdf_media_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          id: string
          is_active: boolean
          name_en: string
          name_ur: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en: string
          name_ur: string
          slug: string
          sort_order: number
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string
          name_ur?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description_en: string | null
          description_ur: string | null
          id: string
          is_active: boolean
          name_en: string
          name_ur: string
          slug: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          is_active?: boolean
          name_en: string
          name_ur: string
          slug: string
          sort_order: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          is_active?: boolean
          name_en?: string
          name_ur?: string
          slug?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_diary_entries: {
        Row: {
          created_at: string
          id: string
          instructional_date: string
          media_object_id: string
          moderation_note: string | null
          reviewed_by: string | null
          status: string
          student_id: string
          submitted_at: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instructional_date: string
          media_object_id: string
          moderation_note?: string | null
          reviewed_by?: string | null
          status?: string
          student_id: string
          submitted_at?: string
          summary: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          instructional_date?: string
          media_object_id?: string
          moderation_note?: string | null
          reviewed_by?: string | null
          status?: string
          student_id?: string
          submitted_at?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_diary_entries_media_object_id_fkey"
            columns: ["media_object_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_diary_entries_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_diary_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_test_answer_keys: {
        Row: {
          correct_option_id: string
          explanation_en: string | null
          explanation_ur: string | null
          question_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          correct_option_id: string
          explanation_en?: string | null
          explanation_ur?: string | null
          question_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          correct_option_id?: string
          explanation_en?: string | null
          explanation_ur?: string | null
          question_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_test_answer_keys_correct_option_id_fkey"
            columns: ["correct_option_id"]
            isOneToOne: false
            referencedRelation: "daily_test_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_test_answer_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "daily_test_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_test_answer_keys_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_test_attempts: {
        Row: {
          correct_count: number | null
          created_at: string
          daily_test_id: string
          disconnect_count: number
          disconnect_total_seconds: number
          hard_deadline: string
          id: string
          integrity_flags: NonNullable<Json>
          rank_eligible: boolean
          score_percent: number | null
          started_at: string
          status: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at: string | null
          tab_away_count: number
          total_questions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_count?: number | null
          created_at?: string
          daily_test_id: string
          disconnect_count?: number
          disconnect_total_seconds?: number
          hard_deadline: string
          id?: string
          integrity_flags?: NonNullable<Json>
          rank_eligible?: boolean
          score_percent?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at?: string | null
          tab_away_count?: number
          total_questions: number
          updated_at?: string
        }
        Update: {
          correct_count?: number | null
          created_at?: string
          daily_test_id?: string
          disconnect_count?: number
          disconnect_total_seconds?: number
          hard_deadline?: string
          id?: string
          integrity_flags?: NonNullable<Json>
          rank_eligible?: boolean
          score_percent?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id?: string
          submitted_at?: string | null
          tab_away_count?: number
          total_questions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_test_attempts_daily_test_id_fkey"
            columns: ["daily_test_id"]
            isOneToOne: false
            referencedRelation: "daily_tests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_test_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_test_options: {
        Row: {
          id: string
          option_key: string
          option_text_en: string
          option_text_ur: string | null
          question_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          option_key: string
          option_text_en: string
          option_text_ur?: string | null
          question_id: string
          sort_order: number
        }
        Update: {
          id?: string
          option_key?: string
          option_text_en?: string
          option_text_ur?: string | null
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_test_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "daily_test_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_test_questions: {
        Row: {
          created_at: string
          daily_test_id: string
          id: string
          points: number
          prompt_en: string
          prompt_ur: string | null
          question_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_test_id: string
          id?: string
          points?: number
          prompt_en: string
          prompt_ur?: string | null
          question_number: number
        }
        Update: {
          created_at?: string
          daily_test_id?: string
          id?: string
          points?: number
          prompt_en?: string
          prompt_ur?: string | null
          question_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_test_questions_daily_test_id_fkey"
            columns: ["daily_test_id"]
            isOneToOne: false
            referencedRelation: "daily_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_test_responses: {
        Row: {
          answered_at: string | null
          attempt_id: string
          awarded_points: number | null
          id: string
          is_correct: boolean | null
          question_id: string
          selected_option_id: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          attempt_id: string
          awarded_points?: number | null
          id?: string
          is_correct?: boolean | null
          question_id: string
          selected_option_id?: string | null
        }
        Update: {
          answered_at?: string | null
          attempt_id?: string
          awarded_points?: number | null
          id?: string
          is_correct?: boolean | null
          question_id?: string
          selected_option_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_test_responses_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "daily_test_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_test_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "daily_test_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_test_responses_selected_option_id_fkey"
            columns: ["selected_option_id"]
            isOneToOne: false
            referencedRelation: "daily_test_options"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_tests: {
        Row: {
          answer_release_at: string
          batch_id: string
          course_id: string
          created_at: string
          created_by: string | null
          duration_minutes: number
          id: string
          lecture_id: string
          module_id: string | null
          question_count: number
          scheduled_for_date: string
          status: Database["public"]["Enums"]["test_status"]
          updated_at: string
          window_end_at: string
          window_start_at: string
        }
        ComputedFields: never
        Insert: {
          answer_release_at: string
          batch_id: string
          course_id: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          lecture_id: string
          module_id?: string | null
          question_count: number
          scheduled_for_date: string
          status?: Database["public"]["Enums"]["test_status"]
          updated_at?: string
          window_end_at: string
          window_start_at: string
        }
        Update: {
          answer_release_at?: string
          batch_id?: string
          course_id?: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          lecture_id?: string
          module_id?: string | null
          question_count?: number
          scheduled_for_date?: string
          status?: Database["public"]["Enums"]["test_status"]
          updated_at?: string
          window_end_at?: string
          window_start_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_tests_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_tests_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_tests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_tests_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_tests_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_installments: {
        Row: {
          amount_due: number
          created_at: string
          due_date: string | null
          fee_plan_id: string
          id: string
          period_label: string
          sequence_no: number
          status: Database["public"]["Enums"]["fee_record_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_due: number
          created_at?: string
          due_date?: string | null
          fee_plan_id: string
          id?: string
          period_label: string
          sequence_no: number
          status?: Database["public"]["Enums"]["fee_record_status"]
          updated_at?: string
        }
        Update: {
          amount_due?: number
          created_at?: string
          due_date?: string | null
          fee_plan_id?: string
          id?: string
          period_label?: string
          sequence_no?: number
          status?: Database["public"]["Enums"]["fee_record_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_installments_fee_plan_id_fkey"
            columns: ["fee_plan_id"]
            isOneToOne: false
            referencedRelation: "fee_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_payments: {
        Row: {
          amount_paid: number
          created_at: string
          currency: string
          fee_plan_id: string
          id: string
          installment_id: string | null
          notes: string | null
          paid_at: string
          payment_method: string | null
          period_covered: string | null
          receipt_media_id: string | null
          receipt_number: string | null
          recorded_by: string | null
          reference: string | null
          status: Database["public"]["Enums"]["fee_record_status"]
          student_id: string
          updated_at: string
          updated_by: string | null
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          created_at?: string
          currency?: string
          fee_plan_id: string
          id?: string
          installment_id?: string | null
          notes?: string | null
          paid_at?: string
          payment_method?: string | null
          period_covered?: string | null
          receipt_media_id?: string | null
          receipt_number?: string | null
          recorded_by?: string | null
          reference?: string | null
          status?: Database["public"]["Enums"]["fee_record_status"]
          student_id: string
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          amount_paid?: number
          created_at?: string
          currency?: string
          fee_plan_id?: string
          id?: string
          installment_id?: string | null
          notes?: string | null
          paid_at?: string
          payment_method?: string | null
          period_covered?: string | null
          receipt_media_id?: string | null
          receipt_number?: string | null
          recorded_by?: string | null
          reference?: string | null
          status?: Database["public"]["Enums"]["fee_record_status"]
          student_id?: string
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fee_payments_fee_plan_id_fkey"
            columns: ["fee_plan_id"]
            isOneToOne: false
            referencedRelation: "fee_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_payments_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "fee_installments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_payments_receipt_media_id_fkey"
            columns: ["receipt_media_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_payments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_plans: {
        Row: {
          adjustment_amount: number
          created_at: string
          created_by: string | null
          currency: string
          discount_amount: number
          effective_from: string
          id: string
          notes: string | null
          status: string
          student_id: string
          total_fee: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          discount_amount?: number
          effective_from?: string
          id?: string
          notes?: string | null
          status?: string
          student_id: string
          total_fee: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          adjustment_amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          discount_amount?: number
          effective_from?: string
          id?: string
          notes?: string | null
          status?: string
          student_id?: string
          total_fee?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fee_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_plans_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          course_id: string | null
          created_at: string
          full_name: string
          handled_by: string | null
          id: string
          internal_notes: string | null
          message: string | null
          module_id: string | null
          phone: string
          preferred_batch_id: string | null
          privacy_consent: boolean
          source_ip_hash: string | null
          status: Database["public"]["Enums"]["inquiry_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          full_name: string
          handled_by?: string | null
          id?: string
          internal_notes?: string | null
          message?: string | null
          module_id?: string | null
          phone: string
          preferred_batch_id?: string | null
          privacy_consent?: boolean
          source_ip_hash?: string | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          full_name?: string
          handled_by?: string | null
          id?: string
          internal_notes?: string | null
          message?: string | null
          module_id?: string | null
          phone?: string
          preferred_batch_id?: string | null
          privacy_consent?: boolean
          source_ip_hash?: string | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_preferred_batch_id_fkey"
            columns: ["preferred_batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      lectures: {
        Row: {
          batch_id: string
          body_en: string | null
          body_ur: string | null
          course_id: string
          created_at: string
          created_by: string | null
          external_video_url: string | null
          id: string
          instructional_date: string
          module_id: string | null
          status: Database["public"]["Enums"]["content_status"]
          syllabus_item_id: string | null
          title_en: string
          title_ur: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          body_en?: string | null
          body_ur?: string | null
          course_id: string
          created_at?: string
          created_by?: string | null
          external_video_url?: string | null
          id?: string
          instructional_date: string
          module_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          syllabus_item_id?: string | null
          title_en: string
          title_ur: string
          updated_at?: string
        }
        Update: {
          batch_id?: string
          body_en?: string | null
          body_ur?: string | null
          course_id?: string
          created_at?: string
          created_by?: string | null
          external_video_url?: string | null
          id?: string
          instructional_date?: string
          module_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          syllabus_item_id?: string | null
          title_en?: string
          title_ur?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lectures_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lectures_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lectures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lectures_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lectures_syllabus_item_id_fkey"
            columns: ["syllabus_item_id"]
            isOneToOne: false
            referencedRelation: "syllabus_items"
            referencedColumns: ["id"]
          },
        ]
      }
      media_objects: {
        Row: {
          bucket_scope: string
          checksum_sha256: string | null
          created_at: string
          deleted_at: string | null
          file_size_bytes: number
          id: string
          mime_type: string
          object_key: string
          original_filename: string | null
          owner_id: string | null
          processing_status: string
          purpose: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          bucket_scope: string
          checksum_sha256?: string | null
          created_at?: string
          deleted_at?: string | null
          file_size_bytes: number
          id?: string
          mime_type: string
          object_key: string
          original_filename?: string | null
          owner_id?: string | null
          processing_status?: string
          purpose: string
          visibility: string
        }
        Update: {
          bucket_scope?: string
          checksum_sha256?: string | null
          created_at?: string
          deleted_at?: string | null
          file_size_bytes?: number
          id?: string
          mime_type?: string
          object_key?: string
          original_filename?: string | null
          owner_id?: string | null
          processing_status?: string
          purpose?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_objects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_items: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          consent_recorded_at: string | null
          consent_status: Database["public"]["Enums"]["approval_status"]
          created_at: string
          description: string | null
          external_url: string | null
          id: string
          item_type: string
          media_object_id: string | null
          share_token_hash: string | null
          status: string
          student_id: string
          title: string
          updated_at: string
          visibility: Database["public"]["Enums"]["portfolio_visibility"]
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          consent_recorded_at?: string | null
          consent_status?: Database["public"]["Enums"]["approval_status"]
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          item_type: string
          media_object_id?: string | null
          share_token_hash?: string | null
          status?: string
          student_id: string
          title: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["portfolio_visibility"]
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          consent_recorded_at?: string | null
          consent_status?: Database["public"]["Enums"]["approval_status"]
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          item_type?: string
          media_object_id?: string | null
          share_token_hash?: string | null
          status?: string
          student_id?: string
          title?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["portfolio_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_items_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolio_items_media_object_id_fkey"
            columns: ["media_object_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolio_items_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          admission_date: string | null
          assigned_batch_id: string | null
          avatar_media_id: string | null
          course_duration_months: number | null
          created_at: string
          created_by: string | null
          father_name: string | null
          father_phone: string | null
          full_name: string
          id: string
          must_change_password: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          student_code: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          admission_date?: string | null
          assigned_batch_id?: string | null
          avatar_media_id?: string | null
          course_duration_months?: number | null
          created_at?: string
          created_by?: string | null
          father_name?: string | null
          father_phone?: string | null
          full_name: string
          id: string
          must_change_password?: boolean
          phone?: string | null
          role: Database["public"]["Enums"]["app_role"]
          student_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          admission_date?: string | null
          assigned_batch_id?: string | null
          avatar_media_id?: string | null
          course_duration_months?: number | null
          created_at?: string
          created_by?: string | null
          father_name?: string | null
          father_phone?: string | null
          full_name?: string
          id?: string
          must_change_password?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          student_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_avatar_media"
            columns: ["avatar_media_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_assigned_batch_id_fkey"
            columns: ["assigned_batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_snapshots: {
        Row: {
          attendance_score: number
          batch_id: string
          composite_score: number
          computed_at: string
          diary_score: number
          english_typing_component: number
          id: string
          period_end: string
          period_kind: Database["public"]["Enums"]["period_kind"]
          period_start: string
          punctuality_score: number
          rank_academy: number | null
          rank_in_batch: number | null
          student_id: string
          tests_score: number
          typing_score: number
          urdu_typing_component: number
        }
        ComputedFields: never
        Insert: {
          attendance_score: number
          batch_id: string
          composite_score: number
          computed_at?: string
          diary_score: number
          english_typing_component: number
          id?: string
          period_end: string
          period_kind: Database["public"]["Enums"]["period_kind"]
          period_start: string
          punctuality_score: number
          rank_academy?: number | null
          rank_in_batch?: number | null
          student_id: string
          tests_score: number
          typing_score: number
          urdu_typing_component: number
        }
        Update: {
          attendance_score?: number
          batch_id?: string
          composite_score?: number
          computed_at?: string
          diary_score?: number
          english_typing_component?: number
          id?: string
          period_end?: string
          period_kind?: Database["public"]["Enums"]["period_kind"]
          period_start?: string
          punctuality_score?: number
          rank_academy?: number | null
          rank_in_batch?: number | null
          student_id?: string
          tests_score?: number
          typing_score?: number
          urdu_typing_component?: number
        }
        Relationships: [
          {
            foreignKeyName: "ranking_snapshots_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_snapshots_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      showcase_awards: {
        Row: {
          approved_by: string | null
          award_type: string
          created_at: string
          id: string
          override_reason: string | null
          period_end: string
          period_start: string
          published_at: string | null
          ranking_snapshot_id: string | null
          status: Database["public"]["Enums"]["approval_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          award_type: string
          created_at?: string
          id?: string
          override_reason?: string | null
          period_end: string
          period_start: string
          published_at?: string | null
          ranking_snapshot_id?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          award_type?: string
          created_at?: string
          id?: string
          override_reason?: string | null
          period_end?: string
          period_start?: string
          published_at?: string | null
          ranking_snapshot_id?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "showcase_awards_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showcase_awards_ranking_snapshot_id_fkey"
            columns: ["ranking_snapshot_id"]
            isOneToOne: false
            referencedRelation: "ranking_snapshots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showcase_awards_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_pages: {
        Row: {
          content_json: NonNullable<Json>
          created_at: string
          id: string
          locale: string
          page_key: string
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content_json?: NonNullable<Json>
          created_at?: string
          id?: string
          locale: string
          page_key: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content_json?: NonNullable<Json>
          created_at?: string
          id?: string
          locale?: string
          page_key?: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "site_pages_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_links: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          platform: string
          sort_order: number
          updated_at: string
          updated_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          platform: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          url: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          platform?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_links_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      source_resources: {
        Row: {
          batch_id: string | null
          course_id: string | null
          created_at: string
          created_by: string | null
          description_en: string | null
          description_ur: string | null
          external_url: string | null
          id: string
          media_object_id: string | null
          module_id: string | null
          published_at: string | null
          resource_type: string
          status: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          external_url?: string | null
          id?: string
          media_object_id?: string | null
          module_id?: string | null
          published_at?: string | null
          resource_type: string
          status?: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          batch_id?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          external_url?: string | null
          id?: string
          media_object_id?: string | null
          module_id?: string | null
          published_at?: string | null
          resource_type?: string
          status?: Database["public"]["Enums"]["content_status"]
          title_en?: string
          title_ur?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "source_resources_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_resources_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_resources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_resources_media_object_id_fkey"
            columns: ["media_object_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_resources_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_resources_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_badges: {
        Row: {
          awarded_at: string
          awarded_by: string | null
          badge_code: string
          badge_kind: Database["public"]["Enums"]["badge_kind"]
          created_at: string
          evidence_json: NonNullable<Json>
          id: string
          level_number: number | null
          period_end: string | null
          period_start: string | null
          student_id: string
          tier: string | null
          title_en: string
          title_ur: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          awarded_by?: string | null
          badge_code: string
          badge_kind: Database["public"]["Enums"]["badge_kind"]
          created_at?: string
          evidence_json?: NonNullable<Json>
          id?: string
          level_number?: number | null
          period_end?: string | null
          period_start?: string | null
          student_id: string
          tier?: string | null
          title_en: string
          title_ur: string
        }
        Update: {
          awarded_at?: string
          awarded_by?: string | null
          badge_code?: string
          badge_kind?: Database["public"]["Enums"]["badge_kind"]
          created_at?: string
          evidence_json?: NonNullable<Json>
          id?: string
          level_number?: number | null
          period_end?: string | null
          period_start?: string | null
          student_id?: string
          tier?: string | null
          title_en?: string
          title_ur?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_badges_awarded_by_fkey"
            columns: ["awarded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_badges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_enrollments: {
        Row: {
          assigned_by: string | null
          course_id: string
          created_at: string
          end_date: string | null
          id: string
          module_id: string | null
          start_date: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          course_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          module_id?: string | null
          start_date?: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          assigned_by?: string | null
          course_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          module_id?: string | null
          start_date?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_enrollments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      syllabus_items: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          description_en: string | null
          description_ur: string | null
          id: string
          item_type: string
          module_id: string | null
          parent_id: string | null
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          item_type?: string
          module_id?: string | null
          parent_id?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title_en: string
          title_ur: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          item_type?: string
          module_id?: string | null
          parent_id?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title_en?: string
          title_ur?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "syllabus_items_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_items_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "syllabus_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          approved_by: string | null
          consent_media_id: string | null
          consent_recorded_at: string | null
          created_at: string
          created_by: string | null
          display_name: string
          id: string
          published_at: string | null
          quote_en: string
          quote_ur: string | null
          status: Database["public"]["Enums"]["approval_status"]
          student_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          consent_media_id?: string | null
          consent_recorded_at?: string | null
          created_at?: string
          created_by?: string | null
          display_name: string
          id?: string
          published_at?: string | null
          quote_en: string
          quote_ur?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          student_id?: string | null
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          consent_media_id?: string | null
          consent_recorded_at?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          published_at?: string | null
          quote_en?: string
          quote_ur?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "testimonials_consent_media_id_fkey"
            columns: ["consent_media_id"]
            isOneToOne: false
            referencedRelation: "media_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "testimonials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "testimonials_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_course_answer_keys: {
        Row: {
          answer_key_json: NonNullable<Json>
          explanation_en: string | null
          explanation_ur: string | null
          question_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          answer_key_json: NonNullable<Json>
          explanation_en?: string | null
          explanation_ur?: string | null
          question_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          answer_key_json?: NonNullable<Json>
          explanation_en?: string | null
          explanation_ur?: string | null
          question_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "typing_course_answer_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "typing_course_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_course_answer_keys_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_course_attempts: {
        Row: {
          created_at: string
          graded_by: string | null
          id: string
          integrity_flags: NonNullable<Json>
          passed: boolean | null
          round_id: string
          score_percent: number | null
          started_at: string
          status: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          graded_by?: string | null
          id?: string
          integrity_flags?: NonNullable<Json>
          passed?: boolean | null
          round_id: string
          score_percent?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          graded_by?: string | null
          id?: string
          integrity_flags?: NonNullable<Json>
          passed?: boolean | null
          round_id?: string
          score_percent?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_course_attempts_graded_by_fkey"
            columns: ["graded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_course_attempts_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "typing_course_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_course_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_course_questions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          options_json: Json | null
          points: number
          prompt_en: string
          prompt_ur: string | null
          question_number: number
          question_type: string
          round_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          options_json?: Json | null
          points?: number
          prompt_en: string
          prompt_ur?: string | null
          question_number: number
          question_type: string
          round_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          options_json?: Json | null
          points?: number
          prompt_en?: string
          prompt_ur?: string | null
          question_number?: number
          question_type?: string
          round_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_course_questions_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "typing_course_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_course_responses: {
        Row: {
          attempt_id: string
          awarded_points: number | null
          graded_at: string | null
          id: string
          is_correct: boolean | null
          question_id: string
          response_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          awarded_points?: number | null
          graded_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id: string
          response_json: NonNullable<Json>
        }
        Update: {
          attempt_id?: string
          awarded_points?: number | null
          graded_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string
          response_json?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "typing_course_responses_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "typing_course_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_course_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "typing_course_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_course_rounds: {
        Row: {
          created_at: string
          created_by: string | null
          description_en: string | null
          description_ur: string | null
          id: string
          is_active: boolean
          pass_percent: number
          round_number: number
          title_en: string
          title_ur: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          is_active?: boolean
          pass_percent?: number
          round_number: number
          title_en: string
          title_ur: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description_en?: string | null
          description_ur?: string | null
          id?: string
          is_active?: boolean
          pass_percent?: number
          round_number?: number
          title_en?: string
          title_ur?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_course_rounds_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_lesson_completions: {
        Row: {
          completed_at: string
          id: string
          lesson_id: string
          official_accuracy: number
          official_wpm: number
          source_typing_session_id: string | null
          student_id: string
          valid_session: boolean
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          lesson_id: string
          official_accuracy: number
          official_wpm: number
          source_typing_session_id?: string | null
          student_id: string
          valid_session?: boolean
        }
        Update: {
          completed_at?: string
          id?: string
          lesson_id?: string
          official_accuracy?: number
          official_wpm?: number
          source_typing_session_id?: string | null
          student_id?: string
          valid_session?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "typing_lesson_completions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "typing_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_lesson_completions_source_typing_session_id_fkey"
            columns: ["source_typing_session_id"]
            isOneToOne: false
            referencedRelation: "typing_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_lesson_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_lessons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          lesson_number: number
          target_accuracy: number | null
          target_wpm: number | null
          title_en: string
          title_ur: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          lesson_number: number
          target_accuracy?: number | null
          target_wpm?: number | null
          title_en: string
          title_ur: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          lesson_number?: number
          target_accuracy?: number | null
          target_wpm?: number | null
          title_en?: string
          title_ur?: string
          updated_at?: string
        }
        Relationships: []
      }
      typing_sessions: {
        Row: {
          active_seconds: number
          completed_at: string | null
          created_at: string
          disconnect_count: number
          disconnect_total_seconds: number
          id: string
          instructional_date: string
          integrity_flags: NonNullable<Json>
          language: Database["public"]["Enums"]["typing_language"]
          official_accuracy: number | null
          official_wpm: number | null
          server_session_nonce_hash: string | null
          slot_end_at: string
          slot_start_at: string
          started_at: string | null
          status: Database["public"]["Enums"]["typing_session_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_seconds?: number
          completed_at?: string | null
          created_at?: string
          disconnect_count?: number
          disconnect_total_seconds?: number
          id?: string
          instructional_date: string
          integrity_flags?: NonNullable<Json>
          language: Database["public"]["Enums"]["typing_language"]
          official_accuracy?: number | null
          official_wpm?: number | null
          server_session_nonce_hash?: string | null
          slot_end_at: string
          slot_start_at: string
          started_at?: string | null
          status: Database["public"]["Enums"]["typing_session_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          active_seconds?: number
          completed_at?: string | null
          created_at?: string
          disconnect_count?: number
          disconnect_total_seconds?: number
          id?: string
          instructional_date?: string
          integrity_flags?: NonNullable<Json>
          language?: Database["public"]["Enums"]["typing_language"]
          official_accuracy?: number | null
          official_wpm?: number | null
          server_session_nonce_hash?: string | null
          slot_end_at?: string
          slot_start_at?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["typing_session_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_telemetry_batches: {
        Row: {
          focus_state_valid: boolean
          id: string
          payload: NonNullable<Json>
          payload_hash: string
          received_at: string
          sequence_no: number
          signature: string
          typing_session_id: string
        }
        ComputedFields: never
        Insert: {
          focus_state_valid?: boolean
          id?: string
          payload: NonNullable<Json>
          payload_hash: string
          received_at?: string
          sequence_no: number
          signature: string
          typing_session_id: string
        }
        Update: {
          focus_state_valid?: boolean
          id?: string
          payload?: NonNullable<Json>
          payload_hash?: string
          received_at?: string
          sequence_no?: number
          signature?: string
          typing_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_telemetry_batches_typing_session_id_fkey"
            columns: ["typing_session_id"]
            isOneToOne: false
            referencedRelation: "typing_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      record_admin_audit: {
        Args: {
          p_action_type: string
          p_actor_id: string
          p_actor_role: Database["public"]["Enums"]["app_role"]
          p_after_state?: Json
          p_batch_id?: string
          p_before_state?: Json
          p_entity_id?: string
          p_entity_table?: string
          p_reason?: string
        }
        Returns: string
      }
    }
    Enums: {
      account_status: "pending_activation" | "active" | "inactive" | "suspended"
      app_role: "super_admin" | "batch_admin" | "student"
      approval_status: "pending" | "approved" | "rejected" | "revoked"
      attempt_status:
        | "in_progress"
        | "submitted"
        | "auto_finalized"
        | "flagged"
        | "invalidated"
      attendance_status: "present" | "late" | "absent" | "leave"
      badge_kind: "overall_mastery" | "typing_level" | "milestone"
      batch_group: "girls" | "boys"
      certificate_status: "active" | "revoked" | "expired"
      content_status: "draft" | "published" | "archived"
      fee_record_status: "pending" | "partial" | "paid" | "overdue" | "voided"
      inquiry_status: "new" | "contacted" | "converted" | "closed" | "spam"
      period_kind: "weekly" | "monthly" | "course_cycle"
      portfolio_visibility: "private" | "share_link" | "public_showcase"
      test_status: "draft" | "scheduled" | "active" | "closed" | "archived"
      typing_language: "en" | "ur"
      typing_session_status:
        | "locked_late_arrival"
        | "in_progress"
        | "completed"
        | "invalidated"
        | "flagged"
        | "missed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["pending_activation", "active", "inactive", "suspended"],
      app_role: ["super_admin", "batch_admin", "student"],
      approval_status: ["pending", "approved", "rejected", "revoked"],
      attempt_status: [
        "in_progress",
        "submitted",
        "auto_finalized",
        "flagged",
        "invalidated",
      ],
      attendance_status: ["present", "late", "absent", "leave"],
      badge_kind: ["overall_mastery", "typing_level", "milestone"],
      batch_group: ["girls", "boys"],
      certificate_status: ["active", "revoked", "expired"],
      content_status: ["draft", "published", "archived"],
      fee_record_status: ["pending", "partial", "paid", "overdue", "voided"],
      inquiry_status: ["new", "contacted", "converted", "closed", "spam"],
      period_kind: ["weekly", "monthly", "course_cycle"],
      portfolio_visibility: ["private", "share_link", "public_showcase"],
      test_status: ["draft", "scheduled", "active", "closed", "archived"],
      typing_language: ["en", "ur"],
      typing_session_status: [
        "locked_late_arrival",
        "in_progress",
        "completed",
        "invalidated",
        "flagged",
        "missed",
      ],
    },
  },
} as const

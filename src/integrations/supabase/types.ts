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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          description: string
          destination: string
          id: string
          kind: string
          project_id: string
          project_name: string
          read_at: string | null
          recipient_id: string
          record_id: string
          source_id: string
          source_kind: string
          source_version: string
          title: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          description: string
          destination: string
          id?: string
          kind: string
          project_id: string
          project_name: string
          read_at?: string | null
          recipient_id: string
          record_id: string
          source_id: string
          source_kind: string
          source_version?: string
          title: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          description?: string
          destination?: string
          id?: string
          kind?: string
          project_id?: string
          project_name?: string
          read_at?: string | null
          recipient_id?: string
          record_id?: string
          source_id?: string
          source_kind?: string
          source_version?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_records: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          kind: string
          project_id: string
          receipt_id: string | null
          recorded_on: string
          submission_id: string | null
          supervisor_id: string
          worker_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          id?: string
          kind: string
          project_id: string
          receipt_id?: string | null
          recorded_on: string
          submission_id?: string | null
          supervisor_id?: string
          worker_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
          project_id?: string
          receipt_id?: string | null
          recorded_on?: string
          submission_id?: string | null
          supervisor_id?: string
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_records_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "work_day_status"
            referencedColumns: ["receipt_id"]
          },
          {
            foreignKeyName: "financial_records_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "work_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          project_id: string
          revoked_at: string | null
          supervisor_id: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          project_id: string
          revoked_at?: string | null
          supervisor_id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          project_id?: string
          revoked_at?: string | null
          supervisor_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_activity: {
        Row: {
          created_at: string
          description: string
          id: string
          project_id: string
          supervisor_id: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          project_id: string
          supervisor_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          project_id?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_activity_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_activity_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_activity_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_workers: {
        Row: {
          created_at: string
          daily_wage: number | null
          project_id: string
          project_role: string | null
          supervisor_id: string
          worker_id: string
        }
        Insert: {
          created_at?: string
          daily_wage?: number | null
          project_id: string
          project_role?: string | null
          supervisor_id?: string
          worker_id: string
        }
        Update: {
          created_at?: string
          daily_wage?: number | null
          project_id?: string
          project_role?: string | null
          supervisor_id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_workers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_workers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_workers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_workers_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_workers_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          break_schedule: string | null
          budget: number | null
          created_at: string
          creation_fingerprint: string | null
          creation_request_id: string | null
          daily_hours: number | null
          daily_wage: number | null
          declared_worker_count: number | null
          description: string | null
          end_date: string | null
          expected_revenue: number | null
          expected_working_days: number | null
          id: string
          instructions: string | null
          location: string
          name: string
          overtime_policy: string | null
          perks: string | null
          projected_other_cost: number | null
          projected_wage_cost: number | null
          start_date: string | null
          status: string
          supervisor_id: string
          worker_category: string | null
        }
        Insert: {
          break_schedule?: string | null
          budget?: number | null
          created_at?: string
          creation_fingerprint?: string | null
          creation_request_id?: string | null
          daily_hours?: number | null
          daily_wage?: number | null
          declared_worker_count?: number | null
          description?: string | null
          end_date?: string | null
          expected_revenue?: number | null
          expected_working_days?: number | null
          id?: string
          instructions?: string | null
          location?: string
          name: string
          overtime_policy?: string | null
          perks?: string | null
          projected_other_cost?: number | null
          projected_wage_cost?: number | null
          start_date?: string | null
          status?: string
          supervisor_id?: string
          worker_category?: string | null
        }
        Update: {
          break_schedule?: string | null
          budget?: number | null
          created_at?: string
          creation_fingerprint?: string | null
          creation_request_id?: string | null
          daily_hours?: number | null
          daily_wage?: number | null
          declared_worker_count?: number | null
          description?: string | null
          end_date?: string | null
          expected_revenue?: number | null
          expected_working_days?: number | null
          id?: string
          instructions?: string | null
          location?: string
          name?: string
          overtime_policy?: string | null
          perks?: string | null
          projected_other_cost?: number | null
          projected_wage_cost?: number | null
          start_date?: string | null
          status?: string
          supervisor_id?: string
          worker_category?: string | null
        }
        Relationships: []
      }
      reconciliation_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kind: string
          party: string
          payload: Json
          reconciliation_id: string
          request_id: string | null
          revision: number
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind: string
          party: string
          payload?: Json
          reconciliation_id: string
          request_id?: string | null
          revision: number
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          party?: string
          payload?: Json
          reconciliation_id?: string
          request_id?: string | null
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "reconciliation_events_reconciliation_id_fkey"
            columns: ["reconciliation_id"]
            isOneToOne: false
            referencedRelation: "reconciliations"
            referencedColumns: ["id"]
          },
        ]
      }
      reconciliation_notifications: {
        Row: {
          created_at: string
          event_id: string
          id: string
          kind: string
          recipient_id: string
          reconciliation_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          kind: string
          recipient_id: string
          reconciliation_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          kind?: string
          recipient_id?: string
          reconciliation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reconciliation_notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "reconciliation_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliation_notifications_reconciliation_id_fkey"
            columns: ["reconciliation_id"]
            isOneToOne: false
            referencedRelation: "reconciliations"
            referencedColumns: ["id"]
          },
        ]
      }
      reconciliations: {
        Row: {
          agreed_conditions: Json
          cancel_supervisor_at: string | null
          cancel_worker_at: string | null
          created_at: string
          differences: Json
          id: string
          project_id: string
          proposal: Json | null
          proposal_version: number
          receipt_id: string | null
          revision: number
          state: string
          supervisor_confirmed_at: string | null
          supervisor_id: string
          supervisor_report_id: string | null
          supervisor_values: Json | null
          updated_at: string
          work_date: string
          worker_account_id: string | null
          worker_confirmed_at: string | null
          worker_id: string
          worker_report_id: string | null
          worker_values: Json | null
        }
        Insert: {
          agreed_conditions: Json
          cancel_supervisor_at?: string | null
          cancel_worker_at?: string | null
          created_at?: string
          differences?: Json
          id?: string
          project_id: string
          proposal?: Json | null
          proposal_version?: number
          receipt_id?: string | null
          revision?: number
          state: string
          supervisor_confirmed_at?: string | null
          supervisor_id: string
          supervisor_report_id?: string | null
          supervisor_values?: Json | null
          updated_at?: string
          work_date: string
          worker_account_id?: string | null
          worker_confirmed_at?: string | null
          worker_id: string
          worker_report_id?: string | null
          worker_values?: Json | null
        }
        Update: {
          agreed_conditions?: Json
          cancel_supervisor_at?: string | null
          cancel_worker_at?: string | null
          created_at?: string
          differences?: Json
          id?: string
          project_id?: string
          proposal?: Json | null
          proposal_version?: number
          receipt_id?: string | null
          revision?: number
          state?: string
          supervisor_confirmed_at?: string | null
          supervisor_id?: string
          supervisor_report_id?: string | null
          supervisor_values?: Json | null
          updated_at?: string
          work_date?: string
          worker_account_id?: string | null
          worker_confirmed_at?: string | null
          worker_id?: string
          worker_report_id?: string | null
          worker_values?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "reconciliations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "work_day_status"
            referencedColumns: ["receipt_id"]
          },
          {
            foreignKeyName: "reconciliations_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "work_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_supervisor_report_id_fkey"
            columns: ["supervisor_report_id"]
            isOneToOne: false
            referencedRelation: "work_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliations_worker_report_id_fkey"
            columns: ["worker_report_id"]
            isOneToOne: false
            referencedRelation: "work_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      supervisor_preferences: {
        Row: {
          preferred_language: string
          supervisor_id: string
        }
        Insert: {
          preferred_language?: string
          supervisor_id?: string
        }
        Update: {
          preferred_language?: string
          supervisor_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      work_receipts: {
        Row: {
          agreed_conditions: Json | null
          attendance: string
          created_at: string
          earned_wages: number
          hours: number
          id: string
          overtime_hours: number | null
          project_id: string
          receipt_number: string | null
          receipt_snapshot: Json | null
          reconciliation_id: string | null
          supervisor_confirmed_at: string
          supervisor_id: string
          supervisor_report_id: string | null
          tasks: string
          wage_calculation: string | null
          work_date: string
          worker_confirmed_at: string
          worker_id: string
          worker_report_id: string | null
        }
        Insert: {
          agreed_conditions?: Json | null
          attendance: string
          created_at?: string
          earned_wages: number
          hours: number
          id?: string
          overtime_hours?: number | null
          project_id: string
          receipt_number?: string | null
          receipt_snapshot?: Json | null
          reconciliation_id?: string | null
          supervisor_confirmed_at: string
          supervisor_id: string
          supervisor_report_id?: string | null
          tasks?: string
          wage_calculation?: string | null
          work_date: string
          worker_confirmed_at: string
          worker_id: string
          worker_report_id?: string | null
        }
        Update: {
          agreed_conditions?: Json | null
          attendance?: string
          created_at?: string
          earned_wages?: number
          hours?: number
          id?: string
          overtime_hours?: number | null
          project_id?: string
          receipt_number?: string | null
          receipt_snapshot?: Json | null
          reconciliation_id?: string | null
          supervisor_confirmed_at?: string
          supervisor_id?: string
          supervisor_report_id?: string | null
          tasks?: string
          wage_calculation?: string | null
          work_date?: string
          worker_confirmed_at?: string
          worker_id?: string
          worker_report_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_receipts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_reconciliation_fk"
            columns: ["reconciliation_id"]
            isOneToOne: false
            referencedRelation: "reconciliations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_supervisor_report_id_fkey"
            columns: ["supervisor_report_id"]
            isOneToOne: false
            referencedRelation: "work_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_receipts_worker_report_id_fkey"
            columns: ["worker_report_id"]
            isOneToOne: false
            referencedRelation: "work_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      work_reports: {
        Row: {
          actor_id: string | null
          agreed_conditions: string
          attendance: string
          created_at: string
          hours: number
          id: string
          overtime_hours: number
          project_id: string
          source: string
          submission_id: string | null
          supervisor_id: string
          tasks: string
          work_date: string
          worker_id: string
        }
        Insert: {
          actor_id?: string | null
          agreed_conditions?: string
          attendance: string
          created_at?: string
          hours: number
          id?: string
          overtime_hours?: number
          project_id: string
          source: string
          submission_id?: string | null
          supervisor_id: string
          tasks?: string
          work_date: string
          worker_id: string
        }
        Update: {
          actor_id?: string | null
          agreed_conditions?: string
          attendance?: string
          created_at?: string
          hours?: number
          id?: string
          overtime_hours?: number
          project_id?: string
          source?: string
          submission_id?: string | null
          supervisor_id?: string
          tasks?: string
          work_date?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "finance_project_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_reports_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_reports_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      workers: {
        Row: {
          created_at: string
          daily_rate: number
          email: string
          full_name: string
          id: string
          phone: string
          preferred_language: string
          supervisor_id: string
          trade: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          daily_rate: number
          email: string
          full_name: string
          id?: string
          phone?: string
          preferred_language?: string
          supervisor_id?: string
          trade?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          daily_rate?: number
          email?: string
          full_name?: string
          id?: string
          phone?: string
          preferred_language?: string
          supervisor_id?: string
          trade?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      finance_project_metrics: {
        Row: {
          actual_result: number | null
          budget: number | null
          earned: number | null
          expected_revenue: number | null
          expected_working_days: number | null
          expenses: number | null
          forecast_source: string | null
          id: string | null
          name: string | null
          other_expense: number | null
          paid: number | null
          pending: number | null
          pending_confirmations: number | null
          pending_reconciliation: number | null
          projected_other_cost: number | null
          projected_result: number | null
          projected_wages: number | null
          receipt_count: number | null
          revenue: number | null
          status: string | null
          supervisor_id: string | null
          utilisation: number | null
          worker_count: number | null
        }
        Relationships: []
      }
      project_summaries: {
        Row: {
          actual_result: number | null
          actual_wage_expense: number | null
          budget: number | null
          confirmed_attendance: number | null
          created_at: string | null
          end_date: string | null
          expected_revenue: number | null
          id: string | null
          location: string | null
          name: string | null
          other_expense: number | null
          pending_confirmations: number | null
          pending_reconciliation: number | null
          pending_wages: number | null
          projected_other_cost: number | null
          projected_result: number | null
          projected_wage_cost: number | null
          revenue: number | null
          start_date: string | null
          status: string | null
          supervisor_id: string | null
          wage_paid: number | null
          worker_count: number | null
        }
        Relationships: []
      }
      work_day_status: {
        Row: {
          earned_wages: number | null
          project_id: string | null
          receipt_id: string | null
          status: string | null
          supervisor_attendance: string | null
          supervisor_hours: number | null
          supervisor_id: string | null
          supervisor_overtime: number | null
          supervisor_tasks: string | null
          work_date: string | null
          worker_attendance: string | null
          worker_hours: number | null
          worker_id: string | null
          worker_overtime: number | null
          worker_tasks: string | null
        }
        Relationships: []
      }
      worker_summaries: {
        Row: {
          access_confirmed: boolean | null
          attendance_date: string | null
          created_at: string | null
          daily_rate: number | null
          earned_wages: number | null
          email: string | null
          full_name: string | null
          id: string | null
          latest_attendance: string | null
          pending_wages: number | null
          preferred_language: string | null
          project_ids: string[] | null
          project_names: string[] | null
          supervisor_id: string | null
          trade: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_app_notification: {
        Args: {
          _description: string
          _kind: string
          _project: string
          _recipient: string
          _record?: string
          _source_id: string
          _source_kind: string
          _title: string
          _version: string
        }
        Returns: undefined
      }
      append_financial_record: {
        Args: { _project_id: string; _record: Json; _request_id: string }
        Returns: Json
      }
      attach_work_reconciliation: {
        Args: { _day: string; _project: string; _worker: string }
        Returns: string
      }
      compare_work_values: {
        Args: { _supervisor: Json; _worker: Json }
        Returns: Json
      }
      create_project_with_roster: {
        Args: { _project: Json; _request_id: string; _token_hash: string }
        Returns: Json
      }
      finance_calculate: {
        Args: {
          budget: number
          earned: number
          expected_revenue: number
          other_expense: number
          paid: number
          projected_other: number
          projected_wages: number
          revenue: number
        }
        Returns: Json
      }
      has_current_worker_assignment: {
        Args: { _project: string; _worker: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_reconciliation_event: {
        Args: {
          _id: string
          _kind: string
          _party: string
          _payload: Json
          _request_id?: string
        }
        Returns: string
      }
      my_worker_ids: { Args: never; Returns: string[] }
      owns_workspace_project: {
        Args: { _project_id: string }
        Returns: boolean
      }
      reconciliation_action: {
        Args: {
          _action: string
          _expected_revision: number
          _id: string
          _payload: Json
          _request_id: string
        }
        Returns: Json
      }
      reconciliation_detail: {
        Args: { _event_page?: number; _id: string }
        Returns: Json
      }
      reconciliation_inbox: { Args: { _page?: number }; Returns: Json }
      reconciliation_list: {
        Args: { _page?: number; _project_id?: string }
        Returns: Json
      }
      reconciliation_party: {
        Args: {
          _record: Database["public"]["Tables"]["reconciliations"]["Row"]
        }
        Returns: string
      }
      refresh_reconciliation_comparison: {
        Args: { _id: string }
        Returns: undefined
      }
      replace_project_invitation: {
        Args: {
          _days: number
          _project_id: string
          _replace: boolean
          _token_hash: string
        }
        Returns: Json
      }
      submit_reconciliation_report: {
        Args: { _report: Json; _request_id: string }
        Returns: Json
      }
      submit_worker_report: {
        Args: {
          _attendance: string
          _hours: number
          _overtime: number
          _project_id: string
          _submission_id: string
          _tasks: string
          _work_date: string
          _worker_id: string
        }
        Returns: Json
      }
      supervisor_finance: {
        Args: { _page?: number; _project_id?: string }
        Returns: Json
      }
      supervisor_totals: { Args: never; Returns: Json }
      validate_reconciliation_values: {
        Args: { _values: Json }
        Returns: undefined
      }
      worker_history: {
        Args: { _kind?: string; _page?: number }
        Returns: Json
      }
      worker_workspace: { Args: { _page?: number }; Returns: Json }
    }
    Enums: {
      app_role: "supervisor" | "worker"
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
      app_role: ["supervisor", "worker"],
    },
  },
} as const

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
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      attendance_records: {
        Row: {
          clock_in: string
          clock_out: string | null
          created_at: string
          id: string
          notes: string | null
          organization_id: string
          updated_at: string
          user_id: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          clock_in: string
          clock_out?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          organization_id: string
          updated_at?: string
          user_id: string
          work_date: string
        }
        Update: {
          clock_in?: string
          clock_out?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string
          user_id?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_approvals: {
        Row: {
          amount: number
          approved_by: string | null
          budget_item_id: string | null
          category: string | null
          description: string | null
          event_id: string
          id: string
          organization_id: string
          rejection_reason: string | null
          requested_at: string
          requested_by: string
          resolved_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          approved_by?: string | null
          budget_item_id?: string | null
          category?: string | null
          description?: string | null
          event_id: string
          id?: string
          organization_id: string
          rejection_reason?: string | null
          requested_at?: string
          requested_by: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_by?: string | null
          budget_item_id?: string | null
          category?: string | null
          description?: string | null
          event_id?: string
          id?: string
          organization_id?: string
          rejection_reason?: string | null
          requested_at?: string
          requested_by?: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_approvals_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_approvals_budget_item_id_fkey"
            columns: ["budget_item_id"]
            isOneToOne: false
            referencedRelation: "event_budget_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_approvals_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "budget_approvals_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_approvals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_approvals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          full_name: string
          id: string
          notes: string | null
          opening_id: string
          organization_id: string
          phone: string | null
          resume_url: string | null
          source: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          opening_id: string
          organization_id: string
          phone?: string | null
          resume_url?: string | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          opening_id?: string
          organization_id?: string
          phone?: string | null
          resume_url?: string | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_opening_id_fkey"
            columns: ["opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_channel_members: {
        Row: {
          channel_id: string
          id: string
          joined_at: string
          organization_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          id?: string
          joined_at?: string
          organization_id: string
          profile_id: string
        }
        Update: {
          channel_id?: string
          id?: string
          joined_at?: string
          organization_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_channel_members_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channel_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channel_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channel_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_channels: {
        Row: {
          archived_at: string | null
          channel_type: string | null
          created_at: string
          created_by: string
          event_id: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          channel_type?: string | null
          created_at?: string
          created_by: string
          event_id?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          channel_type?: string | null
          created_at?: string
          created_by?: string
          event_id?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_channels_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channels_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "chat_channels_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channels_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_channels_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          attachments: Json | null
          body: string
          channel_id: string
          created_at: string | null
          deleted_at: string | null
          edited_at: string | null
          id: string
          organization_id: string
          reply_to_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          body: string
          channel_id: string
          created_at?: string | null
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          organization_id: string
          reply_to_id?: string | null
          sender_id: string
        }
        Update: {
          attachments?: Json | null
          body?: string
          channel_id?: string
          created_at?: string | null
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          organization_id?: string
          reply_to_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_activity_log: {
        Row: {
          action: string
          actor_id: string
          actor_name: string
          created_at: string
          entity_id: string | null
          entity_name: string | null
          entity_type: string
          event_id: string
          id: string
          meta: Json | null
          new_value: Json | null
          old_value: Json | null
          operation_plan_id: string | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          actor_name: string
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          entity_type: string
          event_id: string
          id?: string
          meta?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          operation_plan_id?: string | null
          organization_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          actor_name?: string
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string
          event_id?: string
          id?: string
          meta?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          operation_plan_id?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_activity_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_activity_log_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "event_activity_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_ad_campaigns: {
        Row: {
          campaign_name: string
          created_at: string
          created_by: string | null
          end_date: string | null
          event_id: string
          id: string
          leads_contacted: number
          leads_generated: number
          notes: string | null
          organization_id: string
          paid_registrations: number
          payment_links_sent: number
          platform: string
          spend: number
          start_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_name: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          event_id: string
          id?: string
          leads_contacted?: number
          leads_generated?: number
          notes?: string | null
          organization_id: string
          paid_registrations?: number
          payment_links_sent?: number
          platform: string
          spend?: number
          start_date?: string | null
          updated_at?: string
        }
        Update: {
          campaign_name?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          event_id?: string
          id?: string
          leads_contacted?: number
          leads_generated?: number
          notes?: string | null
          organization_id?: string
          paid_registrations?: number
          payment_links_sent?: number
          platform?: string
          spend?: number
          start_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_ad_campaigns_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_ad_campaigns_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_ad_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_ad_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_attendees: {
        Row: {
          checked_in: boolean
          checked_in_at: string | null
          checked_in_by: string | null
          created_at: string
          email: string | null
          event_id: string
          full_name: string
          id: string
          notes: string | null
          organization_id: string
          phone: string | null
          ticket_code: string | null
          ticket_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checked_in?: boolean
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          email?: string | null
          event_id: string
          full_name: string
          id?: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          ticket_code?: string | null
          ticket_type?: string
          updated_at?: string
        }
        Update: {
          checked_in?: boolean
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          email?: string | null
          event_id?: string
          full_name?: string
          id?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          ticket_code?: string | null
          ticket_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_attendees_checked_in_by_fkey"
            columns: ["checked_in_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_budget_items: {
        Row: {
          actual_amount: number
          approval_status: string | null
          category: Database["public"]["Enums"]["budget_category"]
          created_at: string
          created_by: string | null
          description: string | null
          event_id: string
          gst_rate: number | null
          gst_type: string | null
          hsn_code: string | null
          id: string
          is_reusable: boolean
          label: string
          notes: string | null
          organization_id: string
          planned_amount: number
          qty: number
          receipt_url: string | null
          updated_at: string
          vendor_name: string | null
        }
        ComputedFields: never
        Insert: {
          actual_amount?: number
          approval_status?: string | null
          category: Database["public"]["Enums"]["budget_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_id: string
          gst_rate?: number | null
          gst_type?: string | null
          hsn_code?: string | null
          id?: string
          is_reusable?: boolean
          label: string
          notes?: string | null
          organization_id: string
          planned_amount?: number
          qty?: number
          receipt_url?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          actual_amount?: number
          approval_status?: string | null
          category?: Database["public"]["Enums"]["budget_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_id?: string
          gst_rate?: number | null
          gst_type?: string | null
          hsn_code?: string | null
          id?: string
          is_reusable?: boolean
          label?: string
          notes?: string | null
          organization_id?: string
          planned_amount?: number
          qty?: number
          receipt_url?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_budget_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_budget_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_budget_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_budget_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_budget_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_checklist_items: {
        Row: {
          additional_approved_qty: number
          additional_requested_qty: number
          catalog_item_id: string | null
          category_id: string
          created_at: string
          damaged_qty: number
          dispatched_qty: number
          due_time: string | null
          event_id: string
          id: string
          is_critical: boolean
          item_type: Database["public"]["Enums"]["item_type"]
          last_updated_by: string | null
          lost_qty: number
          name: string
          notes: string | null
          office_status: string
          operation_plan_id: string
          organization_id: string
          packed_qty: number
          photo_urls: string[]
          priority: Database["public"]["Enums"]["priority_level"]
          received_qty: number
          required_qty: number
          reserved_qty: number
          responsible_staff_id: string | null
          returned_qty: number
          status: Database["public"]["Enums"]["item_status"]
          status_note: string | null
          unit: string
          updated_at: string
          venue_status: string
          venue_verified_qty: number
        }
        ComputedFields: never
        Insert: {
          additional_approved_qty?: number
          additional_requested_qty?: number
          catalog_item_id?: string | null
          category_id: string
          created_at?: string
          damaged_qty?: number
          dispatched_qty?: number
          due_time?: string | null
          event_id: string
          id?: string
          is_critical?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          last_updated_by?: string | null
          lost_qty?: number
          name: string
          notes?: string | null
          office_status?: string
          operation_plan_id: string
          organization_id: string
          packed_qty?: number
          photo_urls?: string[]
          priority?: Database["public"]["Enums"]["priority_level"]
          received_qty?: number
          required_qty?: number
          reserved_qty?: number
          responsible_staff_id?: string | null
          returned_qty?: number
          status?: Database["public"]["Enums"]["item_status"]
          status_note?: string | null
          unit?: string
          updated_at?: string
          venue_status?: string
          venue_verified_qty?: number
        }
        Update: {
          additional_approved_qty?: number
          additional_requested_qty?: number
          catalog_item_id?: string | null
          category_id?: string
          created_at?: string
          damaged_qty?: number
          dispatched_qty?: number
          due_time?: string | null
          event_id?: string
          id?: string
          is_critical?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          last_updated_by?: string | null
          lost_qty?: number
          name?: string
          notes?: string | null
          office_status?: string
          operation_plan_id?: string
          organization_id?: string
          packed_qty?: number
          photo_urls?: string[]
          priority?: Database["public"]["Enums"]["priority_level"]
          received_qty?: number
          required_qty?: number
          reserved_qty?: number
          responsible_staff_id?: string | null
          returned_qty?: number
          status?: Database["public"]["Enums"]["item_status"]
          status_note?: string | null
          unit?: string
          updated_at?: string
          venue_status?: string
          venue_verified_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_checklist_items_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "material_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "material_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_checklist_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_last_updated_by_fkey"
            columns: ["last_updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "event_checklist_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_checklist_items_responsible_staff_id_fkey"
            columns: ["responsible_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_documents: {
        Row: {
          category: string | null
          created_at: string | null
          event_id: string
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          mime_type: string | null
          notes: string | null
          organization_id: string
          title: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          event_id: string
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          organization_id: string
          title: string
          uploaded_by: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          event_id?: string
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          organization_id?: string
          title?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_documents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_documents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_operation_plans: {
        Row: {
          budget: number | null
          created_at: string
          created_by: string
          dispatch_deadline: string | null
          event_id: string
          id: string
          instructions: string | null
          manager_approved_at: string | null
          manager_approved_by: string | null
          organization_id: string
          overall_readiness_pct: number
          phase: Database["public"]["Enums"]["event_phase"]
          reporting_time: string | null
          setup_deadline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          created_at?: string
          created_by: string
          dispatch_deadline?: string | null
          event_id: string
          id?: string
          instructions?: string | null
          manager_approved_at?: string | null
          manager_approved_by?: string | null
          organization_id: string
          overall_readiness_pct?: number
          phase?: Database["public"]["Enums"]["event_phase"]
          reporting_time?: string | null
          setup_deadline?: string | null
          updated_at?: string
        }
        Update: {
          budget?: number | null
          created_at?: string
          created_by?: string
          dispatch_deadline?: string | null
          event_id?: string
          id?: string
          instructions?: string | null
          manager_approved_at?: string | null
          manager_approved_by?: string | null
          organization_id?: string
          overall_readiness_pct?: number
          phase?: Database["public"]["Enums"]["event_phase"]
          reporting_time?: string | null
          setup_deadline?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_operation_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_operation_plans_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_operation_plans_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_operation_plans_manager_approved_by_fkey"
            columns: ["manager_approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_operation_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_operation_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_payments: {
        Row: {
          amount: number
          category: string | null
          collected_by: string | null
          created_at: string
          description: string | null
          event_id: string
          id: string
          organization_id: string
          payer_name: string
          payment_date: string
          payment_type: string
          reference_no: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          collected_by?: string | null
          created_at?: string
          description?: string | null
          event_id: string
          id?: string
          organization_id: string
          payer_name: string
          payment_date?: string
          payment_type?: string
          reference_no?: string | null
        }
        Update: {
          amount?: number
          category?: string | null
          collected_by?: string | null
          created_at?: string
          description?: string | null
          event_id?: string
          id?: string
          organization_id?: string
          payer_name?: string
          payment_date?: string
          payment_type?: string
          reference_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_payments_collected_by_fkey"
            columns: ["collected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_payments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_payments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_revenue_adjustments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          label: string
          notes: string | null
          organization_id: string
          type: Database["public"]["Enums"]["revenue_adjustment_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          label: string
          notes?: string | null
          organization_id: string
          type: Database["public"]["Enums"]["revenue_adjustment_type"]
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          label?: string
          notes?: string | null
          organization_id?: string
          type?: Database["public"]["Enums"]["revenue_adjustment_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_revenue_adjustments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_revenue_adjustments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_revenue_adjustments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_revenue_adjustments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_revenue_tiers: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          gst_rate: number | null
          gst_type: string | null
          hsn_code: string | null
          id: string
          notes: string | null
          organization_id: string
          price: number
          seats_available: number
          seats_sold: number
          tier_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          gst_rate?: number | null
          gst_type?: string | null
          hsn_code?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          price?: number
          seats_available?: number
          seats_sold?: number
          tier_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          gst_rate?: number | null
          gst_type?: string | null
          hsn_code?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          price?: number
          seats_available?: number
          seats_sold?: number
          tier_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_revenue_tiers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_revenue_tiers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_revenue_tiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_revenue_tiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_risks: {
        Row: {
          category: string | null
          contingency_plan: string | null
          created_at: string | null
          created_by: string
          description: string | null
          event_id: string
          id: string
          impact: number
          likelihood: number
          mitigation_plan: string | null
          organization_id: string
          owner_id: string | null
          resolved_at: string | null
          risk_score: number | null
          status: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          contingency_plan?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          event_id: string
          id?: string
          impact: number
          likelihood: number
          mitigation_plan?: string | null
          organization_id: string
          owner_id?: string | null
          resolved_at?: string | null
          risk_score?: never
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          contingency_plan?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          event_id?: string
          id?: string
          impact?: number
          likelihood?: number
          mitigation_plan?: string | null
          organization_id?: string
          owner_id?: string | null
          resolved_at?: string | null
          risk_score?: never
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_risks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_risks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_risks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_risks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_risks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_risks_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_runsheet_items: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          category: string | null
          created_at: string | null
          created_by: string
          depends_on_id: string | null
          description: string | null
          event_id: string
          id: string
          is_milestone: boolean | null
          location: string | null
          notes: string | null
          operation_plan_id: string | null
          organization_id: string
          responsible_staff_id: string | null
          scheduled_end: string
          scheduled_start: string
          sort_order: number | null
          status: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          category?: string | null
          created_at?: string | null
          created_by: string
          depends_on_id?: string | null
          description?: string | null
          event_id: string
          id?: string
          is_milestone?: boolean | null
          location?: string | null
          notes?: string | null
          operation_plan_id?: string | null
          organization_id: string
          responsible_staff_id?: string | null
          scheduled_end: string
          scheduled_start: string
          sort_order?: number | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          category?: string | null
          created_at?: string | null
          created_by?: string
          depends_on_id?: string | null
          description?: string | null
          event_id?: string
          id?: string
          is_milestone?: boolean | null
          location?: string | null
          notes?: string | null
          operation_plan_id?: string | null
          organization_id?: string
          responsible_staff_id?: string | null
          scheduled_end?: string
          scheduled_start?: string
          sort_order?: number | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_runsheet_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_depends_on_id_fkey"
            columns: ["depends_on_id"]
            isOneToOne: false
            referencedRelation: "event_runsheet_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_runsheet_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "event_runsheet_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_runsheet_items_responsible_staff_id_fkey"
            columns: ["responsible_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_sponsors: {
        Row: {
          amount_received: number | null
          company_name: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contract_url: string | null
          created_at: string | null
          created_by: string
          event_id: string
          id: string
          logo_url: string | null
          notes: string | null
          organization_id: string
          package_value: number | null
          status: string | null
          tier: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_received?: number | null
          company_name: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_url?: string | null
          created_at?: string | null
          created_by: string
          event_id: string
          id?: string
          logo_url?: string | null
          notes?: string | null
          organization_id: string
          package_value?: number | null
          status?: string | null
          tier?: string | null
          updated_at?: string | null
        }
        Update: {
          amount_received?: number | null
          company_name?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_url?: string | null
          created_at?: string | null
          created_by?: string
          event_id?: string
          id?: string
          logo_url?: string | null
          notes?: string | null
          organization_id?: string
          package_value?: number | null
          status?: string | null
          tier?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_sponsors_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_sponsors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_sponsors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_sponsors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_sponsors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_staff_assignments: {
        Row: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          id: string
          notes: string | null
          operation_plan_id: string
          reporting_time: string | null
          role: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          notes?: string | null
          operation_plan_id: string
          reporting_time?: string | null
          role: string
          staff_id: string
        }
        Update: {
          checked_in_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          notes?: string | null
          operation_plan_id?: string
          reporting_time?: string | null
          role?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_staff_assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_staff_assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_staff_assignments_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_staff_assignments_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "event_staff_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_survey_responses: {
        Row: {
          answers: NonNullable<Json>
          event_id: string
          id: string
          nps_score: number | null
          organization_id: string
          respondent_email: string | null
          respondent_name: string | null
          submitted_at: string | null
          survey_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          event_id: string
          id?: string
          nps_score?: number | null
          organization_id: string
          respondent_email?: string | null
          respondent_name?: string | null
          submitted_at?: string | null
          survey_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          event_id?: string
          id?: string
          nps_score?: number | null
          organization_id?: string
          respondent_email?: string | null
          respondent_name?: string | null
          submitted_at?: string | null
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_survey_responses_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_survey_responses_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_survey_responses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_survey_responses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "event_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      event_surveys: {
        Row: {
          created_at: string | null
          created_by: string
          event_id: string
          id: string
          is_active: boolean | null
          organization_id: string
          questions: NonNullable<Json>
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by: string
          event_id: string
          id?: string
          is_active?: boolean | null
          organization_id: string
          questions?: NonNullable<Json>
          title?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          event_id?: string
          id?: string
          is_active?: boolean | null
          organization_id?: string
          questions?: NonNullable<Json>
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_surveys_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_surveys_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_surveys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_surveys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tasks: {
        Row: {
          assigned_to_id: string | null
          category: string
          category_id: string | null
          close_requirements: Json | null
          completed_at: string | null
          created_at: string
          created_by: string
          custom_field_values: NonNullable<Json>
          deadline: string | null
          delay_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          dependency_task_id: string | null
          description: string | null
          escalation_state: string
          event_id: string | null
          id: string
          notes: string | null
          operation_plan_id: string | null
          organization_id: string
          parent_task_id: string | null
          priority: Database["public"]["Enums"]["priority_level"]
          project_id: string | null
          project_seq: number | null
          project_step_id: string | null
          proof_urls: string[]
          repeated_template_id: string | null
          revised_estimate: string | null
          stage_id: string | null
          start_time: string | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to_id?: string | null
          category?: string
          category_id?: string | null
          close_requirements?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          custom_field_values?: NonNullable<Json>
          deadline?: string | null
          delay_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dependency_task_id?: string | null
          description?: string | null
          escalation_state?: string
          event_id?: string | null
          id?: string
          notes?: string | null
          operation_plan_id?: string | null
          organization_id: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          project_seq?: number | null
          project_step_id?: string | null
          proof_urls?: string[]
          repeated_template_id?: string | null
          revised_estimate?: string | null
          stage_id?: string | null
          start_time?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to_id?: string | null
          category?: string
          category_id?: string | null
          close_requirements?: Json | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          custom_field_values?: NonNullable<Json>
          deadline?: string | null
          delay_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dependency_task_id?: string | null
          description?: string | null
          escalation_state?: string
          event_id?: string | null
          id?: string
          notes?: string | null
          operation_plan_id?: string | null
          organization_id?: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          project_seq?: number | null
          project_step_id?: string | null
          proof_urls?: string[]
          repeated_template_id?: string | null
          revised_estimate?: string | null
          stage_id?: string | null
          start_time?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_tasks_assigned_to_id_fkey"
            columns: ["assigned_to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "task_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_dependency_task_id_fkey"
            columns: ["dependency_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "event_tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_project_step_id_fkey"
            columns: ["project_step_id"]
            isOneToOne: false
            referencedRelation: "project_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_repeated_template_id_fkey"
            columns: ["repeated_template_id"]
            isOneToOne: false
            referencedRelation: "repeated_task_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "task_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tours: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          notes: string | null
          organization_id: string
          program: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          program: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          program?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_tours_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tours_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_upsells: {
        Row: {
          attendee_email: string | null
          attendee_name: string
          attendee_phone: string | null
          created_at: string
          created_by: string | null
          days_between: number | null
          id: string
          notes: string | null
          organization_id: string
          source_amount: number
          source_event_id: string
          target_amount: number
          target_event_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendee_email?: string | null
          attendee_name: string
          attendee_phone?: string | null
          created_at?: string
          created_by?: string | null
          days_between?: number | null
          id?: string
          notes?: string | null
          organization_id: string
          source_amount?: number
          source_event_id: string
          target_amount?: number
          target_event_id: string
          updated_at?: string
        }
        Update: {
          attendee_email?: string | null
          attendee_name?: string
          attendee_phone?: string | null
          created_at?: string
          created_by?: string | null
          days_between?: number | null
          id?: string
          notes?: string | null
          organization_id?: string
          source_amount?: number
          source_event_id?: string
          target_amount?: number
          target_event_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_upsells_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_upsells_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_upsells_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_upsells_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_upsells_target_event_id_fkey"
            columns: ["target_event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_upsells_target_event_id_fkey"
            columns: ["target_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          budget: number | null
          category: string
          created_at: string
          created_by: string
          description: string | null
          end_datetime: string
          event_manager_id: string | null
          expected_attendees: number
          id: string
          location_link: string | null
          office_coordinator_id: string | null
          organization_id: string
          phase: Database["public"]["Enums"]["event_phase"]
          start_datetime: string
          status: string
          title: string
          tour_id: string | null
          updated_at: string
          venue_address: string | null
          venue_name: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          category?: string
          created_at?: string
          created_by: string
          description?: string | null
          end_datetime: string
          event_manager_id?: string | null
          expected_attendees?: number
          id?: string
          location_link?: string | null
          office_coordinator_id?: string | null
          organization_id: string
          phase?: Database["public"]["Enums"]["event_phase"]
          start_datetime: string
          status?: string
          title: string
          tour_id?: string | null
          updated_at?: string
          venue_address?: string | null
          venue_name: string
        }
        Update: {
          budget?: number | null
          category?: string
          created_at?: string
          created_by?: string
          description?: string | null
          end_datetime?: string
          event_manager_id?: string | null
          expected_attendees?: number
          id?: string
          location_link?: string | null
          office_coordinator_id?: string | null
          organization_id?: string
          phase?: Database["public"]["Enums"]["event_phase"]
          start_datetime?: string
          status?: string
          title?: string
          tour_id?: string | null
          updated_at?: string
          venue_address?: string | null
          venue_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_event_manager_id_fkey"
            columns: ["event_manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_office_coordinator_id_fkey"
            columns: ["office_coordinator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "event_tours"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_catalog: {
        Row: {
          category_id: string
          created_at: string
          current_stock: number
          description: string | null
          id: string
          is_active: boolean
          item_type: Database["public"]["Enums"]["item_type"]
          minimum_stock: number
          name: string
          organization_id: string
          reserved_stock: number
          sku: string | null
          storage_location: string | null
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          current_stock?: number
          description?: string | null
          id?: string
          is_active?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          minimum_stock?: number
          name: string
          organization_id: string
          reserved_stock?: number
          sku?: string | null
          storage_location?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          current_stock?: number
          description?: string | null
          id?: string
          is_active?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          minimum_stock?: number
          name?: string
          organization_id?: string
          reserved_stock?: number
          sku?: string | null
          storage_location?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_catalog_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "material_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_catalog_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_catalog_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_stock_movements: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          inventory_item_id: string
          movement_type: string
          notes: string | null
          organization_id: string
          performed_by: string
          quantity: number
          reference_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          inventory_item_id: string
          movement_type: string
          notes?: string | null
          organization_id: string
          performed_by: string
          quantity: number
          reference_id?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          inventory_item_id?: string
          movement_type?: string
          notes?: string | null
          organization_id?: string
          performed_by?: string
          quantity?: number
          reference_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_stock_movements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "inventory_stock_movements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_stock_movements_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_stock_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_stock_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_stock_movements_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_openings: {
        Row: {
          created_at: string
          created_by: string
          department: string | null
          description: string | null
          id: string
          organization_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          department?: string | null
          description?: string | null
          id?: string
          organization_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          department?: string | null
          description?: string | null
          id?: string
          organization_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_openings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_openings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_openings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          created_at: string
          end_date: string
          id: string
          organization_id: string
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          organization_id: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          organization_id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      material_catalog: {
        Row: {
          category_id: string
          created_at: string
          default_quantity: number | null
          description: string | null
          id: string
          is_active: boolean
          item_type: Database["public"]["Enums"]["item_type"]
          name: string
          organization_id: string | null
          sku: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          default_quantity?: number | null
          description?: string | null
          id?: string
          is_active?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          name: string
          organization_id?: string | null
          sku?: string | null
          unit?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          default_quantity?: number | null
          description?: string | null
          id?: string
          is_active?: boolean
          item_type?: Database["public"]["Enums"]["item_type"]
          name?: string
          organization_id?: string | null
          sku?: string | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_catalog_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "material_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_catalog_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_catalog_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      material_categories: {
        Row: {
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id?: string | null
          sort_order?: number
        }
        Update: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "material_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          body: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          is_read: boolean | null
          organization_id: string
          read_at: string | null
          title: string
          type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          body?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean | null
          organization_id: string
          read_at?: string | null
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          action_url?: string | null
          body?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean | null
          organization_id?: string
          read_at?: string | null
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_templates: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          event_category: string
          id: string
          is_system: boolean
          name: string
          organization_id: string | null
          template_data: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          event_category: string
          id?: string
          is_system?: boolean
          name: string
          organization_id?: string | null
          template_data?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          event_category?: string
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string | null
          template_data?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_holidays: {
        Row: {
          created_at: string
          created_by: string
          date: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          date: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          date?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_holidays_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_holidays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_holidays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          settings: NonNullable<Json>
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          settings?: NonNullable<Json>
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          settings?: NonNullable<Json>
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      payroll_runs: {
        Row: {
          created_at: string
          created_by: string
          id: string
          organization_id: string
          period_end: string
          period_start: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          organization_id: string
          period_end: string
          period_start: string
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          organization_id?: string
          period_end?: string
          period_start?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_settings: {
        Row: {
          organization_id: string
          standard_deduction: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          standard_deduction?: number
          updated_at?: string
        }
        Update: {
          organization_id?: string
          standard_deduction?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payslips: {
        Row: {
          created_at: string
          deductions: number
          gross_pay: number
          id: string
          net_pay: number
          notes: string | null
          organization_id: string
          payroll_run_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deductions?: number
          gross_pay?: number
          id?: string
          net_pay?: number
          notes?: string | null
          organization_id: string
          payroll_run_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          deductions?: number
          gross_pay?: number
          id?: string
          net_pay?: number
          notes?: string | null
          organization_id?: string
          payroll_run_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payslips_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_reviews: {
        Row: {
          created_at: string
          id: string
          improvements: string | null
          organization_id: string
          period_label: string
          rating: number | null
          reviewer_id: string
          status: string
          strengths: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          improvements?: string | null
          organization_id: string
          period_label: string
          rating?: number | null
          reviewer_id: string
          status?: string
          strengths?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          improvements?: string | null
          organization_id?: string
          period_label?: string
          rating?: number | null
          reviewer_id?: string
          status?: string
          strengths?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string
          hire_date: string | null
          id: string
          is_active: boolean
          job_title: string | null
          organization_id: string | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          hire_date?: string | null
          id: string
          is_active?: boolean
          job_title?: string | null
          organization_id?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          hire_date?: string | null
          id?: string
          is_active?: boolean
          job_title?: string | null
          organization_id?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      project_channel_reports: {
        Row: {
          created_at: string
          days: number[]
          id: string
          is_enabled: boolean
          last_sent_at: string | null
          notification: string
          notify_assignees: boolean
          organization_id: string
          project_id: string
          report_type: string
          send_at: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number[]
          id?: string
          is_enabled?: boolean
          last_sent_at?: string | null
          notification?: string
          notify_assignees?: boolean
          organization_id: string
          project_id: string
          report_type: string
          send_at?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          days?: number[]
          id?: string
          is_enabled?: boolean
          last_sent_at?: string | null
          notification?: string
          notify_assignees?: boolean
          organization_id?: string
          project_id?: string
          report_type?: string
          send_at?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_channel_reports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_channel_reports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_channel_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_custom_fields: {
        Row: {
          created_at: string
          field_key: string
          field_type: string
          id: string
          is_required: boolean
          label: string
          options: NonNullable<Json>
          organization_id: string
          project_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_key: string
          field_type?: string
          id?: string
          is_required?: boolean
          label: string
          options?: NonNullable<Json>
          organization_id: string
          project_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_key?: string
          field_type?: string
          id?: string
          is_required?: boolean
          label?: string
          options?: NonNullable<Json>
          organization_id?: string
          project_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_custom_fields_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          added_at: string
          id: string
          organization_id: string
          profile_id: string
          project_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          organization_id: string
          profile_id: string
          project_id: string
          role?: string
        }
        Update: {
          added_at?: string
          id?: string
          organization_id?: string
          profile_id?: string
          project_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_step_approvers: {
        Row: {
          approver_id: string
          created_at: string
          id: string
          organization_id: string
          step_id: string
        }
        ComputedFields: never
        Insert: {
          approver_id: string
          created_at?: string
          id?: string
          organization_id: string
          step_id: string
        }
        Update: {
          approver_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_step_approvers_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_step_approvers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_step_approvers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_step_approvers_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "project_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      project_step_validation: {
        Row: {
          allow_multiple_photos: boolean
          camera_only: boolean
          close_attachment: string
          close_comment: string
          close_geo_location: string
          close_image_capture: string
          organization_id: string
          step_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_multiple_photos?: boolean
          camera_only?: boolean
          close_attachment?: string
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id: string
          step_id: string
          updated_at?: string
        }
        Update: {
          allow_multiple_photos?: boolean
          camera_only?: boolean
          close_attachment?: string
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id?: string
          step_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_step_validation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_step_validation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_step_validation_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: true
            referencedRelation: "project_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      project_steps: {
        Row: {
          allow_reopen: boolean
          approval_on_entry: boolean
          color: string
          created_at: string
          id: string
          name: string
          next_step_id: string | null
          organization_id: string
          override_validation: boolean
          owner_id: string | null
          owner_mode: string
          pick_at_runtime: boolean
          project_id: string
          sort_order: number
          time_limit_minutes: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_reopen?: boolean
          approval_on_entry?: boolean
          color?: string
          created_at?: string
          id?: string
          name: string
          next_step_id?: string | null
          organization_id: string
          override_validation?: boolean
          owner_id?: string | null
          owner_mode?: string
          pick_at_runtime?: boolean
          project_id: string
          sort_order?: number
          time_limit_minutes?: number | null
          updated_at?: string
        }
        Update: {
          allow_reopen?: boolean
          approval_on_entry?: boolean
          color?: string
          created_at?: string
          id?: string
          name?: string
          next_step_id?: string | null
          organization_id?: string
          override_validation?: boolean
          owner_id?: string | null
          owner_mode?: string
          pick_at_runtime?: boolean
          project_id?: string
          sort_order?: number
          time_limit_minutes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_steps_next_step_id_fkey"
            columns: ["next_step_id"]
            isOneToOne: false
            referencedRelation: "project_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_steps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_steps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_steps_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_steps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_templates: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string | null
          sort_order: number
          steps: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id?: string | null
          sort_order?: number
          steps?: NonNullable<Json>
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string | null
          sort_order?: number
          steps?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "project_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      project_validation: {
        Row: {
          allow_multiple_photos: boolean
          camera_only: boolean
          close_attachment: string
          close_comment: string
          close_geo_location: string
          close_image_capture: string
          organization_id: string
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_multiple_photos?: boolean
          camera_only?: boolean
          close_attachment?: string
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id: string
          project_id: string
          updated_at?: string
        }
        Update: {
          allow_multiple_photos?: boolean
          camera_only?: boolean
          close_attachment?: string
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id?: string
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_validation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_validation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_validation_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          chat_channel_id: string | null
          chat_enabled: boolean
          code: string
          color: string
          created_at: string
          created_by: string
          description: string | null
          event_id: string | null
          id: string
          name: string
          organization_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          chat_channel_id?: string | null
          chat_enabled?: boolean
          code: string
          color?: string
          created_at?: string
          created_by: string
          description?: string | null
          event_id?: string | null
          id?: string
          name: string
          organization_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          chat_channel_id?: string | null
          chat_enabled?: boolean
          code?: string
          color?: string
          created_at?: string
          created_by?: string
          description?: string | null
          event_id?: string | null
          id?: string
          name?: string
          organization_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_chat_channel_id_fkey"
            columns: ["chat_channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "projects_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      repeated_task_runs: {
        Row: {
          generated_at: string
          generated_task_id: string | null
          id: string
          organization_id: string
          scheduled_for: string
          skipped_reason: string | null
          template_id: string
        }
        ComputedFields: never
        Insert: {
          generated_at?: string
          generated_task_id?: string | null
          id?: string
          organization_id: string
          scheduled_for: string
          skipped_reason?: string | null
          template_id: string
        }
        Update: {
          generated_at?: string
          generated_task_id?: string | null
          id?: string
          organization_id?: string
          scheduled_for?: string
          skipped_reason?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repeated_task_runs_generated_task_id_fkey"
            columns: ["generated_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_runs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "repeated_task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      repeated_task_templates: {
        Row: {
          assigned_to_id: string | null
          category_id: string | null
          create_time: string | null
          created_at: string
          created_by: string
          day_of_month: number | null
          description: string | null
          due_mode: string | null
          due_offset_hours: number | null
          ends_on: string | null
          event_id: string | null
          frequency: string
          id: string
          interval_count: number
          is_archived: boolean
          last_generated_at: string | null
          month_of_year: number | null
          name: string
          next_run_at: string | null
          organization_id: string
          priority: string
          starts_on: string
          updated_at: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          assigned_to_id?: string | null
          category_id?: string | null
          create_time?: string | null
          created_at?: string
          created_by: string
          day_of_month?: number | null
          description?: string | null
          due_mode?: string | null
          due_offset_hours?: number | null
          ends_on?: string | null
          event_id?: string | null
          frequency?: string
          id?: string
          interval_count?: number
          is_archived?: boolean
          last_generated_at?: string | null
          month_of_year?: number | null
          name: string
          next_run_at?: string | null
          organization_id: string
          priority?: string
          starts_on?: string
          updated_at?: string
          weekdays?: number[]
        }
        Update: {
          assigned_to_id?: string | null
          category_id?: string | null
          create_time?: string | null
          created_at?: string
          created_by?: string
          day_of_month?: number | null
          description?: string | null
          due_mode?: string | null
          due_offset_hours?: number | null
          ends_on?: string | null
          event_id?: string | null
          frequency?: string
          id?: string
          interval_count?: number
          is_archived?: boolean
          last_generated_at?: string | null
          month_of_year?: number | null
          name?: string
          next_run_at?: string | null
          organization_id?: string
          priority?: string
          starts_on?: string
          updated_at?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "repeated_task_templates_assigned_to_id_fkey"
            columns: ["assigned_to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_templates_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "task_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_templates_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "repeated_task_templates_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repeated_task_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_structures: {
        Row: {
          basic_pay: number
          created_at: string
          created_by: string
          effective_from: string
          id: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          basic_pay: number
          created_at?: string
          created_by: string
          effective_from: string
          id?: string
          organization_id: string
          user_id: string
        }
        Update: {
          basic_pay?: number
          created_at?: string
          created_by?: string
          effective_from?: string
          id?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_structures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_structures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_structures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_structures_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          created_at: string
          created_by: string
          end_time: string
          id: string
          label: string | null
          organization_id: string
          shift_date: string
          start_time: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          end_time: string
          id?: string
          label?: string | null
          organization_id: string
          shift_date: string
          start_time: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          end_time?: string
          id?: string
          label?: string | null
          organization_id?: string
          shift_date?: string
          start_time?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shortage_request_actions: {
        Row: {
          action_by: string
          action_type: string
          created_at: string
          id: string
          notes: string | null
          qty_change: number | null
          shortage_request_id: string
        }
        ComputedFields: never
        Insert: {
          action_by: string
          action_type: string
          created_at?: string
          id?: string
          notes?: string | null
          qty_change?: number | null
          shortage_request_id: string
        }
        Update: {
          action_by?: string
          action_type?: string
          created_at?: string
          id?: string
          notes?: string | null
          qty_change?: number | null
          shortage_request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shortage_request_actions_action_by_fkey"
            columns: ["action_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_request_actions_shortage_request_id_fkey"
            columns: ["shortage_request_id"]
            isOneToOne: false
            referencedRelation: "shortage_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      shortage_requests: {
        Row: {
          additional_qty_requested: number
          approved_qty: number | null
          assigned_procurement_id: string | null
          attachment_urls: string[]
          checklist_item_id: string
          created_at: string
          current_qty: number
          event_id: string
          id: string
          needed_by: string | null
          notes: string | null
          operation_plan_id: string
          organization_id: string
          priority: Database["public"]["Enums"]["priority_level"]
          reason: string
          requested_by: string
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["shortage_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_qty_requested: number
          approved_qty?: number | null
          assigned_procurement_id?: string | null
          attachment_urls?: string[]
          checklist_item_id: string
          created_at?: string
          current_qty?: number
          event_id: string
          id?: string
          needed_by?: string | null
          notes?: string | null
          operation_plan_id: string
          organization_id: string
          priority?: Database["public"]["Enums"]["priority_level"]
          reason: string
          requested_by: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["shortage_status"]
          updated_at?: string
        }
        Update: {
          additional_qty_requested?: number
          approved_qty?: number | null
          assigned_procurement_id?: string | null
          attachment_urls?: string[]
          checklist_item_id?: string
          created_at?: string
          current_qty?: number
          event_id?: string
          id?: string
          needed_by?: string | null
          notes?: string | null
          operation_plan_id?: string
          organization_id?: string
          priority?: Database["public"]["Enums"]["priority_level"]
          reason?: string
          requested_by?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["shortage_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shortage_requests_assigned_procurement_id_fkey"
            columns: ["assigned_procurement_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_checklist_item_id_fkey"
            columns: ["checklist_item_id"]
            isOneToOne: false
            referencedRelation: "event_checklist_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "shortage_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_operation_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_operation_plan_id_fkey"
            columns: ["operation_plan_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["plan_id"]
          },
          {
            foreignKeyName: "shortage_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shortage_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_deliverables: {
        Row: {
          category: string | null
          completed_at: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          id: string
          notes: string | null
          organization_id: string
          sponsor_id: string
          status: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          sponsor_id: string
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          sponsor_id?: string
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_deliverables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_deliverables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_deliverables_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "event_sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_invites: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          full_name: string
          id: string
          job_title: string | null
          organization_id: string
          phone: string | null
          role: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          full_name: string
          id?: string
          job_title?: string | null
          organization_id: string
          phone?: string | null
          role: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          full_name?: string
          id?: string
          job_title?: string | null
          organization_id?: string
          phone?: string | null
          role?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_attachments: {
        Row: {
          captured_on_close: boolean
          created_at: string
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          mime_type: string | null
          organization_id: string
          task_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          captured_on_close?: boolean
          created_at?: string
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          mime_type?: string | null
          organization_id: string
          task_id: string
          uploaded_by: string
        }
        Update: {
          captured_on_close?: boolean
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          mime_type?: string | null
          organization_id?: string
          task_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_attachments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_categories: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_checklist_items: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          is_done: boolean
          organization_id: string
          sort_order: number
          task_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_done?: boolean
          organization_id: string
          sort_order?: number
          task_id: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_done?: boolean
          organization_id?: string
          sort_order?: number
          task_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_checklist_items_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_checklist_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_checklist_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_checklist_items_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comment_mentions: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          mentioned_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          mentioned_id: string
          organization_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          mentioned_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comment_mentions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "task_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comment_mentions_mentioned_id_fkey"
            columns: ["mentioned_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comment_mentions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comment_mentions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_internal: boolean
          organization_id: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          organization_id: string
          task_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          organization_id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_custom_fields: {
        Row: {
          created_at: string
          field_key: string
          field_type: string
          id: string
          is_required_on_close: boolean
          label: string
          options: NonNullable<Json>
          organization_id: string
          scope: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_key: string
          field_type?: string
          id?: string
          is_required_on_close?: boolean
          label: string
          options?: NonNullable<Json>
          organization_id: string
          scope?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_key?: string
          field_type?: string
          id?: string
          is_required_on_close?: boolean
          label?: string
          options?: NonNullable<Json>
          organization_id?: string
          scope?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_custom_fields_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_followers: {
        Row: {
          created_at: string
          follower_id: string
          id: string
          organization_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          id?: string
          organization_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          id?: string
          organization_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_followers_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_followers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_followers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_followers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_io_logs: {
        Row: {
          created_at: string
          direction: string
          file_name: string | null
          id: string
          info: string | null
          organization_id: string
          performed_by: string
          row_count: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          file_name?: string | null
          id?: string
          info?: string | null
          organization_id: string
          performed_by: string
          row_count?: number | null
          status?: string
        }
        Update: {
          created_at?: string
          direction?: string
          file_name?: string | null
          id?: string
          info?: string | null
          organization_id?: string
          performed_by?: string
          row_count?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_io_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_io_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_io_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_priorities: {
        Row: {
          color: string
          created_at: string
          id: string
          is_system: boolean
          name: string
          organization_id: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_priorities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_priorities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_reminders: {
        Row: {
          channel: string
          created_at: string
          created_by: string
          id: string
          kind: string
          offset_minutes: number | null
          organization_id: string
          recipient_id: string | null
          remind_at: string | null
          sent_at: string | null
          task_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          created_by: string
          id?: string
          kind?: string
          offset_minutes?: number | null
          organization_id: string
          recipient_id?: string | null
          remind_at?: string | null
          sent_at?: string | null
          task_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          offset_minutes?: number | null
          organization_id?: string
          recipient_id?: string | null
          remind_at?: string | null
          sent_at?: string | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_reminders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_reminders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_reminders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_reminders_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_reminders_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_stage_approvers: {
        Row: {
          approver_id: string
          created_at: string
          id: string
          organization_id: string
          stage_id: string
        }
        ComputedFields: never
        Insert: {
          approver_id: string
          created_at?: string
          id?: string
          organization_id: string
          stage_id: string
        }
        Update: {
          approver_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_stage_approvers_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_stage_approvers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_stage_approvers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_stage_approvers_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "task_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      task_stages: {
        Row: {
          category: string
          color: string
          created_at: string
          id: string
          is_system: boolean
          name: string
          organization_id: string
          requires_approval: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          color?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          requires_approval?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          requires_approval?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_stages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_stages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_tag_links: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          tag_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          tag_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          tag_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_tag_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tag_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "task_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tag_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_tags: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_tags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_template_items: {
        Row: {
          category: string
          created_at: string
          days_before_event: number | null
          default_role: string | null
          description: string | null
          id: string
          priority: string
          sort_order: number
          template_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          days_before_event?: number | null
          default_role?: string | null
          description?: string | null
          id?: string
          priority?: string
          sort_order?: number
          template_id: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          days_before_event?: number | null
          default_role?: string | null
          description?: string | null
          id?: string
          priority?: string
          sort_order?: number
          template_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          program: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          program?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          program?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_workspace_settings: {
        Row: {
          allow_reopen_closed: boolean
          close_allow_multiple_photos: boolean
          close_attachment: string
          close_camera_only: boolean
          close_comment: string
          close_geo_location: string
          close_image_capture: string
          organization_id: string
          repeat_due_mode: string
          repeat_fallback: string
          repeat_skip_on_holiday: boolean
          repeat_skip_on_leave: boolean
          repeat_skip_on_week_off: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_reopen_closed?: boolean
          close_allow_multiple_photos?: boolean
          close_attachment?: string
          close_camera_only?: boolean
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id: string
          repeat_due_mode?: string
          repeat_fallback?: string
          repeat_skip_on_holiday?: boolean
          repeat_skip_on_leave?: boolean
          repeat_skip_on_week_off?: boolean
          updated_at?: string
        }
        Update: {
          allow_reopen_closed?: boolean
          close_allow_multiple_photos?: boolean
          close_attachment?: string
          close_camera_only?: boolean
          close_comment?: string
          close_geo_location?: string
          close_image_capture?: string
          organization_id?: string
          repeat_due_mode?: string
          repeat_fallback?: string
          repeat_skip_on_holiday?: boolean
          repeat_skip_on_leave?: boolean
          repeat_skip_on_week_off?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_workspace_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_workspace_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_slabs: {
        Row: {
          created_at: string
          id: string
          max_income: number | null
          min_income: number
          organization_id: string
          rate_percent: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_income?: number | null
          min_income: number
          organization_id: string
          rate_percent: number
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          max_income?: number | null
          min_income?: number
          organization_id?: string
          rate_percent?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "tax_slabs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_slabs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_shared_costs: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          label: string
          notes: string | null
          organization_id: string
          split_method: string
          tour_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          notes?: string | null
          organization_id: string
          split_method?: string
          tour_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          notes?: string | null
          organization_id?: string
          split_method?: string
          tour_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_shared_costs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_shared_costs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_shared_costs_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "event_tours"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_contracts: {
        Row: {
          contract_value: number | null
          created_at: string | null
          created_by: string
          document_url: string | null
          end_date: string | null
          event_id: string | null
          id: string
          notes: string | null
          organization_id: string
          paid_amount: number | null
          payment_terms: string | null
          start_date: string | null
          status: string | null
          title: string
          updated_at: string | null
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          contract_value?: number | null
          created_at?: string | null
          created_by: string
          document_url?: string | null
          end_date?: string | null
          event_id?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          paid_amount?: number | null
          payment_terms?: string | null
          start_date?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
          vendor_id: string
        }
        Update: {
          contract_value?: number | null
          created_at?: string | null
          created_by?: string
          document_url?: string | null
          end_date?: string | null
          event_id?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          paid_amount?: number | null
          payment_terms?: string | null
          start_date?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_contracts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_contracts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "event_readiness_summary"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "vendor_contracts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_contracts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          organization_id: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          phone: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      event_readiness_summary: {
        Row: {
          blocked: number | null
          completed: number | null
          critical_total: number | null
          critical_verified: number | null
          event_id: string | null
          in_progress: number | null
          pending: number | null
          plan_id: string | null
          readiness_pct: number | null
          shortage_items: number | null
          total_items: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      public_organizations: {
        Row: {
          id: string | null
          logo_url: string | null
          name: string | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          logo_url?: string | null
          name?: string | null
          slug?: string | null
        }
        Update: {
          id?: string | null
          logo_url?: string | null
          name?: string | null
          slug?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _activity_log_insert:
        | {
            Args: {
              p_action: string
              p_entity_id: string
              p_entity_name: string
              p_entity_type: string
              p_event_id: string
              p_new_value?: Json
              p_old_value?: Json
              p_org_id: string
              p_plan_id: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_action: string
              p_actor_id: string
              p_entity_id: string
              p_entity_name: string
              p_entity_type: string
              p_event_id: string
              p_new_value?: Json
              p_old_value?: Json
              p_org_id: string
              p_plan_id: string
            }
            Returns: undefined
          }
      get_auth_org_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_auth_role: { Args: Record<PropertyKey, never>; Returns: string }
      is_open_job_opening: {
        Args: { p_opening_id: string; p_organization_id: string }
        Returns: boolean
      }
      log_event_activity: {
        Args: {
          p_action: string
          p_actor_id: string
          p_actor_name: string
          p_entity_id?: string
          p_entity_name?: string
          p_entity_type: string
          p_event_id: string
          p_meta?: Json
          p_new_value?: Json
          p_old_value?: Json
          p_org_id: string
          p_plan_id: string
        }
        Returns: string
      }
      seed_task_workspace_defaults: {
        Args: { p_org: string }
        Returns: undefined
      }
    }
    Enums: {
      budget_category:
        | "ad_spend"
        | "venue_facilities"
        | "travel_stay"
        | "gifts_merchandise"
        | "inventory"
        | "other"
      event_phase:
        | "planning"
        | "preparation"
        | "dispatch"
        | "event_day"
        | "post_event"
        | "closed"
      item_status:
        | "not_started"
        | "in_progress"
        | "prepared"
        | "packed"
        | "dispatched"
        | "delivered"
        | "venue_verified"
        | "completed"
        | "blocked"
        | "shortage"
        | "damaged"
        | "cancelled"
        | "not_applicable"
        | "pending"
        | "at_venue"
        | "done"
        | "issue"
      item_type: "consumable" | "reusable"
      priority_level: "critical" | "high" | "medium" | "low"
      revenue_adjustment_type:
        | "refund"
        | "advance_booking"
        | "gateway_fee"
        | "discount"
        | "other"
      shortage_status:
        | "pending"
        | "under_review"
        | "approved"
        | "rejected"
        | "procurement_assigned"
        | "dispatched"
        | "received"
        | "resolved"
      task_status:
        | "pending"
        | "in_progress"
        | "completed"
        | "overdue"
        | "blocked"
        | "cancelled"
      user_role:
        | "super_admin"
        | "event_manager"
        | "office_staff"
        | "onsite_staff"
        | "procurement_staff"
        | "read_only"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      budget_category: [
        "ad_spend",
        "venue_facilities",
        "travel_stay",
        "gifts_merchandise",
        "inventory",
        "other",
      ],
      event_phase: [
        "planning",
        "preparation",
        "dispatch",
        "event_day",
        "post_event",
        "closed",
      ],
      item_status: [
        "not_started",
        "in_progress",
        "prepared",
        "packed",
        "dispatched",
        "delivered",
        "venue_verified",
        "completed",
        "blocked",
        "shortage",
        "damaged",
        "cancelled",
        "not_applicable",
        "pending",
        "at_venue",
        "done",
        "issue",
      ],
      item_type: ["consumable", "reusable"],
      priority_level: ["critical", "high", "medium", "low"],
      revenue_adjustment_type: [
        "refund",
        "advance_booking",
        "gateway_fee",
        "discount",
        "other",
      ],
      shortage_status: [
        "pending",
        "under_review",
        "approved",
        "rejected",
        "procurement_assigned",
        "dispatched",
        "received",
        "resolved",
      ],
      task_status: [
        "pending",
        "in_progress",
        "completed",
        "overdue",
        "blocked",
        "cancelled",
      ],
      user_role: [
        "super_admin",
        "event_manager",
        "office_staff",
        "onsite_staff",
        "procurement_staff",
        "read_only",
      ],
    },
  },
} as const

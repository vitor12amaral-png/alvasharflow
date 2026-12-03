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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor_id: string | null
          client_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_feedback: {
        Row: {
          client_id: string
          comment: string | null
          created_at: string
          id: string
          nps: number
          submitted_via: string
          video_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          nps: number
          submitted_via?: string
          video_id?: string | null
          workspace_id: string
        }
        Update: {
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          nps?: number
          submitted_via?: string
          video_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_feedback_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_feedback_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_feedback_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_interactions: {
        Row: {
          author_id: string | null
          client_id: string
          created_at: string
          happened_at: string
          id: string
          kind: string
          notes: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          client_id: string
          created_at?: string
          happened_at?: string
          id?: string
          kind?: string
          notes: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          client_id?: string
          created_at?: string
          happened_at?: string
          id?: string
          kind?: string
          notes?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_interactions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_library: {
        Row: {
          category: Database["public"]["Enums"]["library_category"]
          client_id: string
          created_at: string
          id: string
          is_favorite: boolean
          kind: string
          link_category: string | null
          name: string
          notes: string | null
          thumbnail_url: string | null
          updated_at: string
          url: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["library_category"]
          client_id: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          kind?: string
          link_category?: string | null
          name: string
          notes?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          url: string
          workspace_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["library_category"]
          client_id?: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          kind?: string
          link_category?: string | null
          name?: string
          notes?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          url?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_library_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_library_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_packages: {
        Row: {
          client_id: string
          created_at: string
          end_date: string | null
          id: string
          notes: string | null
          payment_day: number | null
          price: number
          price_per_video: number | null
          size: Database["public"]["Enums"]["package_size"]
          start_date: string
          status: Database["public"]["Enums"]["package_status"]
          total_videos: number
          updated_at: string
          videos_used: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          payment_day?: number | null
          price?: number
          price_per_video?: number | null
          size?: Database["public"]["Enums"]["package_size"]
          start_date?: string
          status?: Database["public"]["Enums"]["package_status"]
          total_videos?: number
          updated_at?: string
          videos_used?: number
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          payment_day?: number | null
          price?: number
          price_per_video?: number | null
          size?: Database["public"]["Enums"]["package_size"]
          start_date?: string
          status?: Database["public"]["Enums"]["package_status"]
          total_videos?: number
          updated_at?: string
          videos_used?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_packages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_packages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portal_tokens: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          revoked_at: string | null
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portal_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portal_tokens_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          brand_colors: Json | null
          brand_fonts: Json | null
          brand_references: Json | null
          color: string | null
          company: string | null
          created_at: string
          delivery_link: string | null
          delivery_method: Database["public"]["Enums"]["delivery_method"] | null
          drive_folder_url: string | null
          email: string | null
          id: string
          instagram: string | null
          logo_url: string | null
          name: string
          notes: string | null
          parent_client_id: string | null
          pause_reason: string | null
          pause_until: string | null
          phone: string | null
          price_per_video: number | null
          status: string
          updated_at: string
          user_id: string | null
          whatsapp: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          brand_colors?: Json | null
          brand_fonts?: Json | null
          brand_references?: Json | null
          color?: string | null
          company?: string | null
          created_at?: string
          delivery_link?: string | null
          delivery_method?:
            | Database["public"]["Enums"]["delivery_method"]
            | null
          drive_folder_url?: string | null
          email?: string | null
          id?: string
          instagram?: string | null
          logo_url?: string | null
          name: string
          notes?: string | null
          parent_client_id?: string | null
          pause_reason?: string | null
          pause_until?: string | null
          phone?: string | null
          price_per_video?: number | null
          status?: string
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
          workspace_id: string
        }
        Update: {
          brand_colors?: Json | null
          brand_fonts?: Json | null
          brand_references?: Json | null
          color?: string | null
          company?: string | null
          created_at?: string
          delivery_link?: string | null
          delivery_method?:
            | Database["public"]["Enums"]["delivery_method"]
            | null
          drive_folder_url?: string | null
          email?: string | null
          id?: string
          instagram?: string | null
          logo_url?: string | null
          name?: string
          notes?: string | null
          parent_client_id?: string | null
          pause_reason?: string | null
          pause_until?: string | null
          phone?: string | null
          price_per_video?: number | null
          status?: string
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_parent_client_id_fkey"
            columns: ["parent_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      copilot_memory: {
        Row: {
          author_id: string | null
          content: string
          created_at: string
          id: string
          kind: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          kind?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          kind?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copilot_memory_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_activities: {
        Row: {
          author_id: string | null
          created_at: string
          happened_at: string
          id: string
          kind: string
          lead_id: string
          notes: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          happened_at?: string
          id?: string
          kind?: string
          lead_id: string
          notes?: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          happened_at?: string
          id?: string
          kind?: string
          lead_id?: string
          notes?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_activities_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          color: string | null
          company: string | null
          converted_client_id: string | null
          created_at: string
          created_by: string | null
          email: string | null
          estimated_value: number | null
          id: string
          last_contact_at: string | null
          name: string
          next_follow_up: string | null
          notes: string | null
          phone: string | null
          position: number
          source: string | null
          stage: Database["public"]["Enums"]["lead_stage"]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          company?: string | null
          converted_client_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          estimated_value?: number | null
          id?: string
          last_contact_at?: string | null
          name: string
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          position?: number
          source?: string | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          color?: string | null
          company?: string | null
          converted_client_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          estimated_value?: number | null
          id?: string
          last_contact_at?: string | null
          name?: string
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          position?: number
          source?: string | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_converted_client_id_fkey"
            columns: ["converted_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          budget: number | null
          client_id: string | null
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          name: string
          notes: string | null
          objective: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          name: string
          notes?: string | null
          objective?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          budget?: number | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          name?: string
          notes?: string | null
          objective?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaigns_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_content: {
        Row: {
          client_id: string | null
          content_type: Database["public"]["Enums"]["marketing_content_type"]
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          platform: string | null
          scheduled_for: string | null
          script_id: string | null
          status: Database["public"]["Enums"]["marketing_status"]
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          content_type?: Database["public"]["Enums"]["marketing_content_type"]
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          platform?: string | null
          scheduled_for?: string | null
          script_id?: string | null
          status?: Database["public"]["Enums"]["marketing_status"]
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string | null
          content_type?: Database["public"]["Enums"]["marketing_content_type"]
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          platform?: string | null
          scheduled_for?: string | null
          script_id?: string | null
          status?: Database["public"]["Enums"]["marketing_status"]
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_content_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_content_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "marketing_scripts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_content_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_references: {
        Row: {
          author_id: string | null
          created_at: string
          id: string
          note: string | null
          title: string
          url: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          title: string
          url: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          title?: string
          url?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_references_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_scripts: {
        Row: {
          author_id: string | null
          body: string | null
          channel: Database["public"]["Enums"]["marketing_channel"]
          client_id: string | null
          content_type: Database["public"]["Enums"]["marketing_content_type"]
          created_at: string
          cta: string | null
          development: string | null
          hook: string | null
          id: string
          published_at: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["marketing_status"]
          technical_notes: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string | null
          channel?: Database["public"]["Enums"]["marketing_channel"]
          client_id?: string | null
          content_type?: Database["public"]["Enums"]["marketing_content_type"]
          created_at?: string
          cta?: string | null
          development?: string | null
          hook?: string | null
          id?: string
          published_at?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["marketing_status"]
          technical_notes?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          body?: string | null
          channel?: Database["public"]["Enums"]["marketing_channel"]
          client_id?: string | null
          content_type?: Database["public"]["Enums"]["marketing_content_type"]
          created_at?: string
          cta?: string | null
          development?: string | null
          hook?: string | null
          id?: string
          published_at?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["marketing_status"]
          technical_notes?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_scripts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_scripts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          client_id: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          task_id: string | null
          title: string
          updated_at: string
          user_id: string
          video_id: string | null
          whatsapp_sent_at: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read_at?: string | null
          task_id?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_id?: string | null
          whatsapp_sent_at?: string | null
          workspace_id: string
        }
        Update: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          task_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_id?: string | null
          whatsapp_sent_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_submissions: {
        Row: {
          client_id: string | null
          company: string | null
          created_at: string
          email: string | null
          id: string
          instagram: string | null
          name: string
          payload: NonNullable<Json>
          phone: string | null
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          name: string
          payload?: NonNullable<Json>
          phone?: string | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          name?: string
          payload?: NonNullable<Json>
          phone?: string | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_submissions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_submissions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_tokens: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          revoked_at: string | null
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          revoked_at?: string | null
          token: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          revoked_at?: string | null
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_tokens_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_ai_connections: {
        Row: {
          encrypted_key: string
          provider: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          encrypted_key: string
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          encrypted_key?: string
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_ai_connections_user_id_fkey"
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
          current_workspace_id: string | null
          email: string | null
          full_name: string | null
          id: string
          tour_completed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          current_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          tour_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          current_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          tour_completed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_current_workspace_id_fkey"
            columns: ["current_workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      project_templates: {
        Row: {
          checklist: NonNullable<Json>
          color: string | null
          created_at: string
          created_by: string | null
          default_priority: Database["public"]["Enums"]["video_priority"]
          default_status: Database["public"]["Enums"]["video_status"]
          description: string | null
          due_in_days: number | null
          estimated_hours: number | null
          icon: string | null
          id: string
          name: string
          titles: NonNullable<Json>
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          checklist?: NonNullable<Json>
          color?: string | null
          created_at?: string
          created_by?: string | null
          default_priority?: Database["public"]["Enums"]["video_priority"]
          default_status?: Database["public"]["Enums"]["video_status"]
          description?: string | null
          due_in_days?: number | null
          estimated_hours?: number | null
          icon?: string | null
          id?: string
          name: string
          titles?: NonNullable<Json>
          updated_at?: string
          workspace_id: string
        }
        Update: {
          checklist?: NonNullable<Json>
          color?: string | null
          created_at?: string
          created_by?: string | null
          default_priority?: Database["public"]["Enums"]["video_priority"]
          default_status?: Database["public"]["Enums"]["video_status"]
          description?: string | null
          due_in_days?: number | null
          estimated_hours?: number | null
          icon?: string | null
          id?: string
          name?: string
          titles?: NonNullable<Json>
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_templates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_templates: {
        Row: {
          body: string
          category: string
          created_at: string
          created_by: string | null
          id: string
          position: number
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_templates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          category: Database["public"]["Enums"]["task_category"]
          client_id: string | null
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          due_time: string | null
          id: string
          position: number
          priority: Database["public"]["Enums"]["video_priority"]
          recurrence: Database["public"]["Enums"]["task_recurrence"]
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          category?: Database["public"]["Enums"]["task_category"]
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["video_priority"]
          recurrence?: Database["public"]["Enums"]["task_recurrence"]
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assignee_id?: string | null
          category?: Database["public"]["Enums"]["task_category"]
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          position?: number
          priority?: Database["public"]["Enums"]["video_priority"]
          recurrence?: Database["public"]["Enums"]["task_recurrence"]
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          notes: string | null
          started_at: string
          task_id: string | null
          updated_at: string
          user_id: string
          video_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          task_id?: string | null
          updated_at?: string
          user_id: string
          video_id?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          task_id?: string | null
          updated_at?: string
          user_id?: string
          video_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      video_comments: {
        Row: {
          author_id: string | null
          author_name: string | null
          body: string
          created_at: string
          id: string
          resolved: boolean
          source: string
          timestamp_seconds: number | null
          updated_at: string
          video_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          resolved?: boolean
          source?: string
          timestamp_seconds?: number | null
          updated_at?: string
          video_id: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          resolved?: boolean
          source?: string
          timestamp_seconds?: number | null
          updated_at?: string
          video_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_comments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      video_files: {
        Row: {
          created_at: string
          file_type: string | null
          id: string
          name: string
          size_bytes: number | null
          url: string
          video_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_type?: string | null
          id?: string
          name: string
          size_bytes?: number | null
          url: string
          video_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          file_type?: string | null
          id?: string
          name?: string
          size_bytes?: number | null
          url?: string
          video_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_files_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_files_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          batch_id: string | null
          batch_label: string | null
          block_note: string | null
          block_reason: string | null
          checklist: NonNullable<Json>
          client_id: string
          color: string | null
          competence_month: string
          created_at: string
          description: string | null
          due_date: string | null
          due_time: string | null
          editor_id: string | null
          estimated_hours: number | null
          final_file_link: string | null
          group_color: string | null
          group_name: string | null
          id: string
          package_id: string | null
          position: number
          priority: Database["public"]["Enums"]["video_priority"]
          raw_files_link: string | null
          revision_count: number
          status: Database["public"]["Enums"]["video_status"]
          title: string
          unit_price: number | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          batch_label?: string | null
          block_note?: string | null
          block_reason?: string | null
          checklist?: NonNullable<Json>
          client_id: string
          color?: string | null
          competence_month?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          editor_id?: string | null
          estimated_hours?: number | null
          final_file_link?: string | null
          group_color?: string | null
          group_name?: string | null
          id?: string
          package_id?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["video_priority"]
          raw_files_link?: string | null
          revision_count?: number
          status?: Database["public"]["Enums"]["video_status"]
          title: string
          unit_price?: number | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          batch_id?: string | null
          batch_label?: string | null
          block_note?: string | null
          block_reason?: string | null
          checklist?: NonNullable<Json>
          client_id?: string
          color?: string | null
          competence_month?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          editor_id?: string | null
          estimated_hours?: number | null
          final_file_link?: string | null
          group_color?: string | null
          group_name?: string | null
          id?: string
          package_id?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["video_priority"]
          raw_files_link?: string | null
          revision_count?: number
          status?: Database["public"]["Enums"]["video_status"]
          title?: string
          unit_price?: number | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_editor_id_fkey"
            columns: ["editor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "client_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_alert_prefs: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          on_due_soon: boolean
          on_package_limit: boolean
          on_urgent_task: boolean
          on_video_approved: boolean
          on_video_delivered: boolean
          phone: string | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          on_due_soon?: boolean
          on_package_limit?: boolean
          on_urgent_task?: boolean
          on_video_approved?: boolean
          on_video_delivered?: boolean
          phone?: string | null
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          on_due_soon?: boolean
          on_package_limit?: boolean
          on_urgent_task?: boolean
          on_video_approved?: boolean
          on_video_delivered?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_alert_prefs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_channels: {
        Row: {
          access_token: string | null
          api_base: string | null
          created_at: string
          display_number: string | null
          enabled: boolean
          phone_number_id: string | null
          provider: string
          updated_at: string
          verify_token: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          api_base?: string | null
          created_at?: string
          display_number?: string | null
          enabled?: boolean
          phone_number_id?: string | null
          provider?: string
          updated_at?: string
          verify_token?: string | null
          workspace_id: string
        }
        Update: {
          access_token?: string | null
          api_base?: string | null
          created_at?: string
          display_number?: string | null
          enabled?: boolean
          phone_number_id?: string | null
          provider?: string
          updated_at?: string
          verify_token?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_channels_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversations: {
        Row: {
          client_id: string | null
          contact_name: string | null
          created_at: string
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          lead_id: string | null
          status: string
          unread_count: number
          updated_at: string
          wa_phone: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          lead_id?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
          wa_phone: string
          workspace_id: string
        }
        Update: {
          client_id?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          lead_id?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
          wa_phone?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          author_id: string | null
          body: string | null
          conversation_id: string
          created_at: string
          direction: string
          id: string
          media_type: string | null
          media_url: string | null
          provider_message_id: string | null
          sent_at: string
          status: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          id?: string
          media_type?: string | null
          media_url?: string | null
          provider_message_id?: string | null
          sent_at?: string
          status?: string
          workspace_id: string
        }
        Update: {
          author_id?: string | null
          body?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          id?: string
          media_type?: string | null
          media_url?: string | null
          provider_message_id?: string | null
          sent_at?: string
          status?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          role: Database["public"]["Enums"]["workspace_role"]
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          role?: Database["public"]["Enums"]["workspace_role"]
          token?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          weekly_capacity_hours: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          weekly_capacity_hours?: number
          workspace_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id?: string
          weekly_capacity_hours?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          accent_color: string | null
          brand_name: string
          brand_tagline: string | null
          created_at: string
          drive_folder_template: NonNullable<Json>
          drive_folder_url: string | null
          drive_root_folder_id: string | null
          logo_letter: string | null
          logo_url: string | null
          nps_enabled: boolean
          package_alert_threshold: number
          portal_welcome: string | null
          primary_color: string
          radius: string
          theme: string
          updated_at: string
          whatsapp_number: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          brand_name?: string
          brand_tagline?: string | null
          created_at?: string
          drive_folder_template?: NonNullable<Json>
          drive_folder_url?: string | null
          drive_root_folder_id?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          nps_enabled?: boolean
          package_alert_threshold?: number
          portal_welcome?: string | null
          primary_color?: string
          radius?: string
          theme?: string
          updated_at?: string
          whatsapp_number?: string | null
          workspace_id: string
        }
        Update: {
          accent_color?: string | null
          brand_name?: string
          brand_tagline?: string | null
          created_at?: string
          drive_folder_template?: NonNullable<Json>
          drive_folder_url?: string | null
          drive_root_folder_id?: string | null
          logo_letter?: string | null
          logo_url?: string | null
          nps_enabled?: boolean
          package_alert_threshold?: number
          portal_welcome?: string | null
          primary_color?: string
          radius?: string
          theme?: string
          updated_at?: string
          whatsapp_number?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          plan: Database["public"]["Enums"]["workspace_plan"]
          trial_ends_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          plan?: Database["public"]["Enums"]["workspace_plan"]
          trial_ends_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          plan?: Database["public"]["Enums"]["workspace_plan"]
          trial_ends_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_workspace_invite: { Args: { _token: string }; Returns: string }
      can_team_access_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      client_has_active_portal: {
        Args: { _client_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_workspace_min_role: {
        Args: {
          _min: Database["public"]["Enums"]["workspace_role"]
          _user_id: string
          _workspace_id: string
        }
        Returns: boolean
      }
      has_workspace_role: {
        Args: {
          _role: Database["public"]["Enums"]["workspace_role"]
          _user_id: string
          _workspace_id: string
        }
        Returns: boolean
      }
      invite_info: {
        Args: { _token: string }
        Returns: {
          accepted: boolean
          email: string
          expires_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          workspace_id: string
          workspace_name: string
        }[]
      }
      is_workspace_active: { Args: { _workspace_id: string }; Returns: boolean }
      is_workspace_member: {
        Args: { _user_id: string; _workspace_id: string }
        Returns: boolean
      }
      onboarding_info: {
        Args: { _token: string }
        Returns: {
          brand_name: string
          brand_tagline: string
          logo_url: string
          primary_color: string
          workspace_id: string
        }[]
      }
      onboarding_submit: {
        Args: {
          _company: string
          _email: string
          _instagram: string
          _name: string
          _payload: Json
          _phone: string
          _token: string
        }
        Returns: string
      }
      portal_add_comment: {
        Args: {
          _author: string
          _body: string
          _seconds: number
          _token: string
          _video_id: string
        }
        Returns: string
      }
      portal_add_file: {
        Args: {
          _file_type: string
          _name: string
          _size: number
          _token: string
          _url: string
          _video_id: string
        }
        Returns: string
      }
      portal_approve_video: {
        Args: { _comment: string; _token: string; _video_id: string }
        Returns: undefined
      }
      portal_branding: {
        Args: { _token: string }
        Returns: {
          brand_name: string
          brand_tagline: string
          logo_url: string
          portal_welcome: string
          primary_color: string
          theme: string
        }[]
      }
      portal_list_comments: {
        Args: { _token: string; _video_id: string }
        Returns: {
          author_name: string
          body: string
          created_at: string
          id: string
          resolved: boolean
          source: string
          timestamp_seconds: number
        }[]
      }
      portal_list_files: {
        Args: { _token: string; _video_id: string }
        Returns: {
          created_at: string
          file_type: string
          id: string
          name: string
          size_bytes: number
          url: string
        }[]
      }
      portal_list_videos: {
        Args: { _token: string }
        Returns: {
          description: string
          due_date: string
          final_file_link: string
          id: string
          status: Database["public"]["Enums"]["video_status"]
          title: string
          updated_at: string
        }[]
      }
      portal_request_changes: {
        Args: { _comment: string; _token: string; _video_id: string }
        Returns: undefined
      }
      portal_resolve_token: {
        Args: { _token: string }
        Returns: {
          client_company: string
          client_id: string
          client_name: string
          workspace_id: string
        }[]
      }
      portal_set_due_date: {
        Args: { _due: string; _token: string; _video_id: string }
        Returns: undefined
      }
      portal_submit_feedback: {
        Args: {
          _comment: string
          _nps: number
          _token: string
          _video_id: string
        }
        Returns: string
      }
      reorder_workflow_videos: { Args: { _items: Json }; Returns: undefined }
      safe_uuid: { Args: { _txt: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "client" | "editor"
      campaign_status:
        | "planejada"
        | "em_andamento"
        | "concluida"
        | "pausada"
        | "cancelada"
      delivery_method: "drive" | "dropbox" | "wetransfer" | "upload_interno"
      invoice_status: "pending" | "paid" | "overdue"
      lead_stage:
        | "novo"
        | "conversa"
        | "proposta"
        | "follow_up"
        | "fechando"
        | "fechado"
        | "perdido"
      library_category:
        | "bruto"
        | "exportado"
        | "logo"
        | "fonte"
        | "musica"
        | "lut"
        | "documento"
      marketing_channel:
        | "instagram"
        | "tiktok"
        | "youtube"
        | "linkedin"
        | "outro"
      marketing_content_type:
        | "reels"
        | "post"
        | "story"
        | "carousel"
        | "video_longo"
        | "shorts"
        | "artigo"
        | "outro"
      marketing_status: "ideia" | "roteiro" | "gravado" | "publicado"
      package_size: "p10" | "p20" | "p30" | "custom"
      package_status:
        | "ativo"
        | "expirado"
        | "renovado"
        | "cancelado"
        | "concluido"
        | "arquivado"
      task_category:
        | "financeiro"
        | "atendimento"
        | "marketing"
        | "edicao"
        | "administrativo"
        | "geral"
      task_recurrence: "none" | "daily" | "weekly" | "monthly"
      task_status: "aberta" | "concluida"
      video_priority: "baixa" | "media" | "alta" | "urgente"
      video_status:
        | "recebido"
        | "briefing"
        | "organizacao"
        | "fila"
        | "editando"
        | "revisao"
        | "aguardando_cliente"
        | "alteracoes"
        | "aprovado"
        | "entregue"
      workspace_plan: "trial" | "active" | "suspended"
      workspace_role: "owner" | "admin" | "editor"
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
      app_role: ["admin", "client", "editor"],
      campaign_status: [
        "planejada",
        "em_andamento",
        "concluida",
        "pausada",
        "cancelada",
      ],
      delivery_method: ["drive", "dropbox", "wetransfer", "upload_interno"],
      invoice_status: ["pending", "paid", "overdue"],
      lead_stage: [
        "novo",
        "conversa",
        "proposta",
        "follow_up",
        "fechando",
        "fechado",
        "perdido",
      ],
      library_category: [
        "bruto",
        "exportado",
        "logo",
        "fonte",
        "musica",
        "lut",
        "documento",
      ],
      marketing_channel: [
        "instagram",
        "tiktok",
        "youtube",
        "linkedin",
        "outro",
      ],
      marketing_content_type: [
        "reels",
        "post",
        "story",
        "carousel",
        "video_longo",
        "shorts",
        "artigo",
        "outro",
      ],
      marketing_status: ["ideia", "roteiro", "gravado", "publicado"],
      package_size: ["p10", "p20", "p30", "custom"],
      package_status: [
        "ativo",
        "expirado",
        "renovado",
        "cancelado",
        "concluido",
        "arquivado",
      ],
      task_category: [
        "financeiro",
        "atendimento",
        "marketing",
        "edicao",
        "administrativo",
        "geral",
      ],
      task_recurrence: ["none", "daily", "weekly", "monthly"],
      task_status: ["aberta", "concluida"],
      video_priority: ["baixa", "media", "alta", "urgente"],
      video_status: [
        "recebido",
        "briefing",
        "organizacao",
        "fila",
        "editando",
        "revisao",
        "aguardando_cliente",
        "alteracoes",
        "aprovado",
        "entregue",
      ],
      workspace_plan: ["trial", "active", "suspended"],
      workspace_role: ["owner", "admin", "editor"],
    },
  },
} as const

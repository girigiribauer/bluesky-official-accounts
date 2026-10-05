export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
      account_fields: {
        Row: {
          account_id: string
          classification_id: string | null
          field_id: string
          id: string
        }
        Insert: {
          account_id: string
          classification_id?: string | null
          field_id: string
          id?: string
        }
        Update: {
          account_id?: string
          classification_id?: string | null
          field_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_fields_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_fields_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_fields_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          created_at: string
          display_name: string
          id: string
          submitted_by: string | null
        }
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          submitted_by?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          action: string
          created_at: string
          id: string
          moderator_id: string | null
          payload: Json
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          payload?: Json
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "activities_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
        ]
      }
      classifications: {
        Row: {
          created_at: string
          field_id: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          field_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          field_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "classifications_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
      entries: {
        Row: {
          account_id: string
          approved_at: string | null
          bluesky_did: string
          bluesky_handle: string
          created_at: string
          id: string
          transition_status: string
          twitter_handle: string | null
          updated_at: string
        }
        Insert: {
          account_id: string
          approved_at?: string | null
          bluesky_did: string
          bluesky_handle: string
          created_at?: string
          id?: string
          transition_status: string
          twitter_handle?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          approved_at?: string | null
          bluesky_did?: string
          bluesky_handle?: string
          created_at?: string
          id?: string
          transition_status?: string
          twitter_handle?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_submissions: {
        Row: {
          account_name: string
          bluesky_did: string
          bluesky_handle: string
          classification_id: string | null
          created_at: string
          evidence: string | null
          field_id: string
          id: string
          request_id: string | null
          transition_status: string
          twitter_url: string | null
        }
        Insert: {
          account_name: string
          bluesky_did: string
          bluesky_handle: string
          classification_id?: string | null
          created_at?: string
          evidence?: string | null
          field_id: string
          id?: string
          request_id?: string | null
          transition_status: string
          twitter_url?: string | null
        }
        Update: {
          account_name?: string
          bluesky_did?: string
          bluesky_handle?: string
          classification_id?: string | null
          created_at?: string
          evidence?: string | null
          field_id?: string
          id?: string
          request_id?: string | null
          transition_status?: string
          twitter_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entry_submissions_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_submissions_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_submissions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      evidences: {
        Row: {
          account_id: string
          content: string
          created_at: string
          id: string
          moderator_id: string | null
        }
        Insert: {
          account_id: string
          content: string
          created_at?: string
          id?: string
          moderator_id?: string | null
        }
        Update: {
          account_id?: string
          content?: string
          created_at?: string
          id?: string
          moderator_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evidences_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidences_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
        ]
      }
      field_memberships: {
        Row: {
          field_id: string
          id: string
          joined_at: string
          last_active_at: string
          moderator_id: string
          role: string
        }
        Insert: {
          field_id: string
          id?: string
          joined_at?: string
          last_active_at?: string
          moderator_id: string
          role?: string
        }
        Update: {
          field_id?: string
          id?: string
          joined_at?: string
          last_active_at?: string
          moderator_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_memberships_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_memberships_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
        ]
      }
      fields: {
        Row: {
          id: string
          label: string
          sort_order: number
        }
        Insert: {
          id: string
          label: string
          sort_order: number
        }
        Update: {
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      moderators: {
        Row: {
          avatar: string | null
          created_at: string
          did: string
          display_name: string
          handle: string
          id: string
          is_admin: boolean
          last_active_at: string
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          did: string
          display_name: string
          handle: string
          id?: string
          is_admin?: boolean
          last_active_at?: string
        }
        Update: {
          avatar?: string | null
          created_at?: string
          did?: string
          display_name?: string
          handle?: string
          id?: string
          is_admin?: boolean
          last_active_at?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          created_at: string
          id: string
          published_at: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          published_at: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          published_at?: string
          title?: string
        }
        Relationships: []
      }
      oauth_sessions: {
        Row: {
          did: string
          updated_at: string
          value: Json
        }
        Insert: {
          did: string
          updated_at?: string
          value: Json
        }
        Update: {
          did?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      oauth_states: {
        Row: {
          created_at: string
          key: string
          value: Json
        }
        Insert: {
          created_at?: string
          key: string
          value: Json
        }
        Update: {
          created_at?: string
          key?: string
          value?: Json
        }
        Relationships: []
      }
      proposals: {
        Row: {
          classification_id: string | null
          created_at: string
          field_id: string
          id: string
          kind: string
          name: string | null
          proposer_id: string
          resolved_at: string | null
          resolved_by: string | null
          resolved_reason: string | null
          status: string
        }
        Insert: {
          classification_id?: string | null
          created_at?: string
          field_id: string
          id?: string
          kind: string
          name?: string | null
          proposer_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_reason?: string | null
          status?: string
        }
        Update: {
          classification_id?: string | null
          created_at?: string
          field_id?: string
          id?: string
          kind?: string
          name?: string | null
          proposer_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_proposer_id_fkey"
            columns: ["proposer_id"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "moderators"
            referencedColumns: ["id"]
          },
        ]
      }
      request_submissions: {
        Row: {
          created_at: string
          display_name: string
          field_id: string
          id: string
          twitter_handle: string
        }
        Insert: {
          created_at?: string
          display_name: string
          field_id: string
          id?: string
          twitter_handle: string
        }
        Update: {
          created_at?: string
          display_name?: string
          field_id?: string
          id?: string
          twitter_handle?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_submissions_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          account_id: string
          created_at: string
          field_id: string | null
          id: string
          twitter_handle: string
        }
        Insert: {
          account_id: string
          created_at?: string
          field_id?: string | null
          id?: string
          twitter_handle: string
        }
        Update: {
          account_id?: string
          created_at?: string
          field_id?: string | null
          id?: string
          twitter_handle?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_entry_submission: {
        Args: {
          p_kind: string
          p_moderator_id: string
          p_submission_id: string
          p_twitter_handle?: string
        }
        Returns: undefined
      }
      approve_request_submission: {
        Args: { p_moderator_id: string; p_submission_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
    Enums: {},
  },
} as const


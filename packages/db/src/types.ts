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
      admin_users: {
        Row: {
          created_at: string
          id: string
        }
        Insert: {
          created_at?: string
          id: string
        }
        Update: {
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          thumbnail_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      category_tag_mappings: {
        Row: {
          category_id: string | null
          created_at: string
          is_manual_override: boolean
          tag_id: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          is_manual_override?: boolean
          tag_id: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          is_manual_override?: boolean
          tag_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_tag_mappings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_tag_mappings_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: true
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      classification_runs: {
        Row: {
          error_message: string | null
          finished_at: string | null
          games_classified: number
          games_processed: number
          games_unclassified: number
          id: string
          kind: string
          started_at: string
          status: string
          tags_mapped: number
          tags_processed: number
          tags_skipped: number
          triggered_by: string | null
        }
        Insert: {
          error_message?: string | null
          finished_at?: string | null
          games_classified?: number
          games_processed?: number
          games_unclassified?: number
          id?: string
          kind: string
          started_at?: string
          status?: string
          tags_mapped?: number
          tags_processed?: number
          tags_skipped?: number
          triggered_by?: string | null
        }
        Update: {
          error_message?: string | null
          finished_at?: string | null
          games_classified?: number
          games_processed?: number
          games_unclassified?: number
          id?: string
          kind?: string
          started_at?: string
          status?: string
          tags_mapped?: number
          tags_processed?: number
          tags_skipped?: number
          triggered_by?: string | null
        }
        Relationships: []
      }
      classification_state: {
        Row: {
          categories_count_at_last_mapping: number
          id: number
          last_calculation_run_at: string | null
          last_mapping_generated_at: string | null
          mappings_count_at_last_calc: number
        }
        Insert: {
          categories_count_at_last_mapping?: number
          id?: number
          last_calculation_run_at?: string | null
          last_mapping_generated_at?: string | null
          mappings_count_at_last_calc?: number
        }
        Update: {
          categories_count_at_last_mapping?: number
          id?: number
          last_calculation_run_at?: string | null
          last_mapping_generated_at?: string | null
          mappings_count_at_last_calc?: number
        }
        Relationships: []
      }
      developers: {
        Row: {
          created_at: string
          id: string
          name: string
          provider: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          provider: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          provider?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          game_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_plays: {
        Row: {
          duration_seconds: number | null
          game_id: string
          id: string
          session_id: string
          started_at: string
          user_id: string | null
        }
        Insert: {
          duration_seconds?: number | null
          game_id: string
          id?: string
          session_id: string
          started_at?: string
          user_id?: string | null
        }
        Update: {
          duration_seconds?: number | null
          game_id?: string
          id?: string
          session_id?: string
          started_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_plays_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          desktop_compatible: boolean
          developer_id: string | null
          embed_url: string
          height: number | null
          id: string
          instructions: string | null
          mobile_platforms: string[]
          orientation: string | null
          play_count: number
          provider: string
          provider_game_id: string | null
          provider_payload: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          slug: string
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          width: number | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          desktop_compatible?: boolean
          developer_id?: string | null
          embed_url: string
          height?: number | null
          id?: string
          instructions?: string | null
          mobile_platforms?: string[]
          orientation?: string | null
          play_count?: number
          provider: string
          provider_game_id?: string | null
          provider_payload?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug: string
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          desktop_compatible?: boolean
          developer_id?: string | null
          embed_url?: string
          height?: number | null
          id?: string
          instructions?: string | null
          mobile_platforms?: string[]
          orientation?: string | null
          play_count?: number
          provider?: string
          provider_game_id?: string | null
          provider_payload?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug?: string
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "games_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
        ]
      }
      games_categories: {
        Row: {
          category_id: string
          created_at: string
          game_id: string
          is_manual: boolean
          is_primary: boolean
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          game_id: string
          is_manual?: boolean
          is_primary?: boolean
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          game_id?: string
          is_manual?: boolean
          is_primary?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_categories_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      games_tags: {
        Row: {
          created_at: string
          game_id: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_tags_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      ingest_runs: {
        Row: {
          error_message: string | null
          finished_at: string | null
          games_inserted: number
          games_skipped: number
          games_updated: number
          id: string
          progress: number
          provider: string
          started_at: string
          status: string
          triggered_by: string | null
        }
        Insert: {
          error_message?: string | null
          finished_at?: string | null
          games_inserted?: number
          games_skipped?: number
          games_updated?: number
          id?: string
          progress?: number
          provider: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Update: {
          error_message?: string | null
          finished_at?: string | null
          games_inserted?: number
          games_skipped?: number
          games_updated?: number
          id?: string
          progress?: number
          provider?: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      landing_category_layout_items: {
        Row: {
          category_id: string | null
          content_mode: string
          created_at: string
          fill_strategy: string
          id: string
          position: number
          size: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          content_mode?: string
          created_at?: string
          fill_strategy?: string
          id?: string
          position: number
          size: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          content_mode?: string
          created_at?: string
          fill_strategy?: string
          id?: string
          position?: number
          size?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_category_layout_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_game_layout_items: {
        Row: {
          content_mode: string
          created_at: string
          fill_strategy: string
          game_id: string | null
          id: string
          position: number
          size: string
          updated_at: string
        }
        Insert: {
          content_mode?: string
          created_at?: string
          fill_strategy?: string
          game_id?: string | null
          id?: string
          position: number
          size: string
          updated_at?: string
        }
        Update: {
          content_mode?: string
          created_at?: string
          fill_strategy?: string
          game_id?: string | null
          id?: string
          position?: number
          size?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_game_layout_items_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      classification_mappings_summary: { Args: never; Returns: Json }
      count_games_by_category_ids: {
        Args: { p_category_ids: string[] }
        Returns: {
          category_id: string
          game_count: number
        }[]
      }
      count_games_by_tag_ids: {
        Args: { p_tag_ids: string[] }
        Returns: {
          game_count: number
          tag_id: string
        }[]
      }
      flush_ingest_counters: {
        Args: {
          p_inserted: number
          p_progress: number
          p_run_id: string
          p_skipped: number
          p_updated: number
        }
        Returns: undefined
      }
      get_related_categories: {
        Args: { p_category_id: string; p_limit?: number }
        Returns: {
          games_count: number
          id: string
          name: string
          slug: string
          thumbnail: string
        }[]
      }
      increment_ingest_counter: {
        Args: { p_amount: number; p_col: string; p_run_id: string }
        Returns: undefined
      }
      is_admin: { Args: { uid: string }; Returns: boolean }
      list_categories_by_games: {
        Args: {
          p_ascending: boolean
          p_limit: number
          p_offset: number
          p_search?: string
        }
        Returns: {
          created_at: string
          games_count: number
          id: string
          name: string
          slug: string
          thumbnail_url: string
          updated_at: string
        }[]
      }
      list_developers_with_counts: {
        Args: never
        Returns: {
          games_count: number
          id: string
          name: string
          slug: string
        }[]
      }
      list_tags_by_games: {
        Args: {
          p_ascending: boolean
          p_limit: number
          p_offset: number
          p_search?: string
        }
        Returns: {
          created_at: string
          games_count: number
          id: string
          name: string
          slug: string
          updated_at: string
        }[]
      }
      recalculate_game_categories: { Args: never; Returns: Json }
      reorder_landing_category_layout: {
        Args: { p_ordered_ids: string[] }
        Returns: undefined
      }
      reorder_landing_game_layout: {
        Args: { p_ordered_ids: string[] }
        Returns: undefined
      }
      search_games_trigram: {
        Args: { p_category_id?: string; p_limit?: number; p_query: string }
        Returns: {
          id: string
          score: number
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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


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
      admin_audit_log: {
        Row: {
          id: string
          user_id: string | null
          user_nome: string
          user_email: string
          acao: string
          detalhes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          user_nome: string
          user_email: string
          acao: string
          detalhes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          user_nome?: string
          user_email?: string
          acao?: string
          detalhes?: string | null
          created_at?: string
        }
        Relationships: []
      }
      festivais: {
        Row: {
          categoria: string
          cidade: string
          created_at: string
          data_fim: string
          data_inicio: string
          id: string
          j1: string | null
          j2: string | null
          j3: string | null
          j4: string | null
          j5: string | null
          locked: boolean | null
          nome: string
          observacoes: string | null
          presidente: string | null
          slug: string
          user_id: string
        }
        Insert: {
          categoria: string
          cidade: string
          created_at?: string
          data_fim?: string
          data_inicio?: string
          id?: string
          j1?: string | null
          j2?: string | null
          j3?: string | null
          j4?: string | null
          j5?: string | null
          locked?: boolean | null
          nome: string
          observacoes?: string | null
          presidente?: string | null
          slug: string
          user_id: string
        }
        Update: {
          categoria?: string
          cidade?: string
          created_at?: string
          data_fim?: string
          data_inicio?: string
          id?: string
          j1?: string | null
          j2?: string | null
          j3?: string | null
          j4?: string | null
          j5?: string | null
          locked?: boolean | null
          nome?: string
          observacoes?: string | null
          presidente?: string | null
          slug?: string
          user_id?: string
        }
        Relationships: []
      }
      notas: {
        Row: {
          categoria: string
          created_at: string
          festival_id: string
          grupo: string
          id: string
          jurado: string
          nota: number
          subcategoria: string
        }
        Insert: {
          categoria: string
          created_at?: string
          festival_id: string
          grupo: string
          id?: string
          jurado: string
          nota: number
          subcategoria: string
        }
        Update: {
          categoria?: string
          created_at?: string
          festival_id?: string
          grupo?: string
          id?: string
          jurado?: string
          nota?: number
          subcategoria?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "festivais"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_rpf: {
        Row: {
          avaliador: string
          categoria: string
          created_at: string | null
          festival_id: string
          id: string
          nota: number
          tipo: string
        }
        Insert: {
          avaliador: string
          categoria: string
          created_at?: string | null
          festival_id: string
          id?: string
          nota: number
          tipo: string
        }
        Update: {
          avaliador?: string
          categoria?: string
          created_at?: string | null
          festival_id?: string
          id?: string
          nota?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_rpf_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "festivais"
            referencedColumns: ["id"]
          },
        ]
      }
      penalidades: {
        Row: {
          created_at: string
          destaque_marcador: boolean
          destaque_noivos: boolean
          destaque_rainha: boolean
          festival_id: string
          grupo: string
          id: string
          pontos: number
        }
        Insert: {
          created_at?: string
          destaque_marcador?: boolean
          destaque_noivos?: boolean
          destaque_rainha?: boolean
          festival_id: string
          grupo: string
          id?: string
          pontos?: number
        }
        Update: {
          created_at?: string
          destaque_marcador?: boolean
          destaque_noivos?: boolean
          destaque_rainha?: boolean
          festival_id?: string
          grupo?: string
          id?: string
          pontos?: number
        }
        Relationships: [
          {
            foreignKeyName: "penalidades_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "festivais"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approved: boolean
          created_at: string
          email: string
          id: string
          nome: string
        }
        Insert: {
          approved?: boolean
          created_at?: string
          email: string
          id: string
          nome: string
        }
        Update: {
          approved?: boolean
          created_at?: string
          email?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      quadrilhas: {
        Row: {
          cidade: string
          created_at: string
          data_apresentacao: string
          festival_id: string
          id: string
          nome: string
        }
        Insert: {
          cidade: string
          created_at?: string
          data_apresentacao?: string
          festival_id: string
          id?: string
          nome: string
        }
        Update: {
          cidade?: string
          created_at?: string
          data_apresentacao?: string
          festival_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "quadrilhas_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "festivais"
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
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_approve_user: {
        Args: { _approved: boolean; _target_user_id: string }
        Returns: undefined
      }
      admin_delete_user: {
        Args: { _target_user_id: string }
        Returns: undefined
      }
      admin_list_users: {
        Args: never
        Returns: {
          approved: boolean
          created_at: string
          email: string
          id: string
          is_admin: boolean
          nome: string
        }[]
      }
      admin_set_role: {
        Args: { _make_admin: boolean; _target_user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const

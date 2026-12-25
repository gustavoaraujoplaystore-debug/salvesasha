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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      avisos_cancelamento: {
        Row: { evento: string; reservado_em: string; enviado_em: string | null }
        Insert: { evento: string; reservado_em?: string; enviado_em?: string | null }
        Update: { reservado_em?: string; enviado_em?: string | null }
        Relationships: []
      }
      acessos: {
        Row: {
          created_at: string
          email: string
          id: string
          pedido_id: string | null
          produto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          pedido_id?: string | null
          produto: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          pedido_id?: string | null
          produto?: string
        }
        Relationships: [
          {
            foreignKeyName: "acessos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      envios_ebook: {
        Row: {
          resend_id: string | null
          arquivo: string | null
          versao: string | null
          historico: Json
          created_at: string
          email: string
          enviado_em: string | null
          enviar_em: string
          erro: string | null
          id: string
          nome: string | null
          pago_em: string
          pedido_id: string
          status: string
          tentativas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          resend_id?: string | null
          arquivo?: string | null
          versao?: string | null
          historico?: Json
          created_at?: string
          email: string
          enviado_em?: string | null
          enviar_em: string
          erro?: string | null
          id?: string
          nome?: string | null
          pago_em: string
          pedido_id: string
          status?: string
          tentativas?: number
          updated_at?: string
        }
        Update: {
          resend_id?: string | null
          arquivo?: string | null
          versao?: string | null
          historico?: Json
          created_at?: string
          email?: string
          enviado_em?: string | null
          enviar_em?: string
          erro?: string | null
          id?: string
          nome?: string | null
          pago_em?: string
          pedido_id?: string
          status?: string
          tentativas?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envios_ebook_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          client_ip: string | null
          client_user_agent: string | null
          contribuicao: number
          created_at: string
          email: string
          event_id: string
          fbc: string | null
          fbp: string | null
          gateway_link: string | null
          gateway_session_id: string | null
          id: string
          idempotency_key: string | null
          itens: string[]
          meta_enviado_em: string | null
          metodo: string
          nome: string | null
          pago_em: string | null
          preco_principal: number
          produto: string
          provider_payment_id: string | null
          raw_payload: Json | null
          status: string
          total: number
          updated_at: string
          upsell: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          utmify_enviado_em: string | null
        }
        ComputedFields: never
        Insert: {
          client_ip?: string | null
          client_user_agent?: string | null
          contribuicao?: number
          created_at?: string
          email: string
          event_id?: string
          fbc?: string | null
          fbp?: string | null
          gateway_link?: string | null
          gateway_session_id?: string | null
          id?: string
          idempotency_key?: string | null
          itens?: string[]
          meta_enviado_em?: string | null
          metodo: string
          nome?: string | null
          pago_em?: string | null
          preco_principal: number
          produto: string
          provider_payment_id?: string | null
          raw_payload?: Json | null
          status?: string
          total: number
          updated_at?: string
          upsell?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          utmify_enviado_em?: string | null
        }
        Update: {
          client_ip?: string | null
          client_user_agent?: string | null
          contribuicao?: number
          created_at?: string
          email?: string
          event_id?: string
          fbc?: string | null
          fbp?: string | null
          gateway_link?: string | null
          gateway_session_id?: string | null
          id?: string
          idempotency_key?: string | null
          itens?: string[]
          meta_enviado_em?: string | null
          metodo?: string
          nome?: string | null
          pago_em?: string | null
          preco_principal?: number
          produto?: string
          provider_payment_id?: string | null
          raw_payload?: Json | null
          status?: string
          total?: number
          updated_at?: string
          upsell?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          utmify_enviado_em?: string | null
        }
        Relationships: []
      }
      progresso: {
        Row: {
          created_at: string
          dias: number[]
          id: string
          produto: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias?: number[]
          id?: string
          produto: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          dias?: number[]
          id?: string
          produto?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const

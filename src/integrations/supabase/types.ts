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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bonuses: {
        Row: {
          amount: number
          bonus_type: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          requirements: Json | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          amount: number
          bonus_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          requirements?: Json | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          amount?: number
          bonus_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          requirements?: Json | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      coins: {
        Row: {
          buying_price: number
          created_at: string | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          selling_percentage: number
          symbol: string
          updated_at: string | null
        }
        Insert: {
          buying_price?: number
          created_at?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          selling_percentage?: number
          symbol: string
          updated_at?: string | null
        }
        Update: {
          buying_price?: number
          created_at?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          selling_percentage?: number
          symbol?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      deposit_addresses: {
        Row: {
          address: string
          coin_symbol: string
          created_at: string | null
          id: string
          is_active: boolean | null
          qr_code_url: string | null
        }
        Insert: {
          address: string
          coin_symbol: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          qr_code_url?: string | null
        }
        Update: {
          address?: string
          coin_symbol?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          qr_code_url?: string | null
        }
        Relationships: []
      }
      gift_card_sales: {
        Row: {
          admin_notes: string | null
          card_code: string | null
          card_image_url: string | null
          card_value: number
          created_at: string | null
          gift_card_id: string
          id: string
          payout_amount: number
          status: string | null
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          card_code?: string | null
          card_image_url?: string | null
          card_value: number
          created_at?: string | null
          gift_card_id: string
          id?: string
          payout_amount: number
          status?: string | null
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          card_code?: string | null
          card_image_url?: string | null
          card_value?: number
          created_at?: string | null
          gift_card_id?: string
          id?: string
          payout_amount?: number
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_card_sales_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_cards: {
        Row: {
          brand: string
          countries: string[] | null
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          rate_percentage: number
        }
        Insert: {
          brand: string
          countries?: string[] | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          rate_percentage: number
        }
        Update: {
          brand?: string
          countries?: string[] | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          rate_percentage?: number
        }
        Relationships: []
      }
      investment_pools: {
        Row: {
          created_at: string | null
          description: string | null
          duration_days: number
          id: string
          max_investment: number | null
          min_investment: number
          name: string
          risk_level: string | null
          roi_percentage: number
          status: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_days: number
          id?: string
          max_investment?: number | null
          min_investment: number
          name: string
          risk_level?: string | null
          roi_percentage: number
          status?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_days?: number
          id?: string
          max_investment?: number | null
          min_investment?: number
          name?: string
          risk_level?: string | null
          roi_percentage?: number
          status?: string | null
        }
        Relationships: []
      }
      kyc_forms: {
        Row: {
          created_at: string | null
          description: string | null
          fields: Json
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          fields: Json
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          fields?: Json
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      kyc_submissions: {
        Row: {
          admin_notes: string | null
          created_at: string | null
          form_id: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          submission_data: Json
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string | null
          form_id: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submission_data: Json
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string | null
          form_id?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submission_data?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_submissions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "kyc_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      p2p_offers: {
        Row: {
          coin_symbol: string
          created_at: string | null
          created_by: string
          id: string
          max_amount: number
          min_amount: number
          offer_type: string
          payment_method_id: string | null
          price_per_coin: number
          status: string | null
          terms: string | null
        }
        Insert: {
          coin_symbol: string
          created_at?: string | null
          created_by: string
          id?: string
          max_amount: number
          min_amount: number
          offer_type: string
          payment_method_id?: string | null
          price_per_coin: number
          status?: string | null
          terms?: string | null
        }
        Update: {
          coin_symbol?: string
          created_at?: string | null
          created_by?: string
          id?: string
          max_amount?: number
          min_amount?: number
          offer_type?: string
          payment_method_id?: string | null
          price_per_coin?: number
          status?: string | null
          terms?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "p2p_offers_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      p2p_trades: {
        Row: {
          amount: number
          buyer_id: string
          completed_at: string | null
          created_at: string | null
          id: string
          offer_id: string
          payment_confirmed_at: string | null
          seller_id: string
          status: string | null
          total_price: number
        }
        Insert: {
          amount: number
          buyer_id: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          offer_id: string
          payment_confirmed_at?: string | null
          seller_id: string
          status?: string | null
          total_price: number
        }
        Update: {
          amount?: number
          buyer_id?: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          offer_id?: string
          payment_confirmed_at?: string | null
          seller_id?: string
          status?: string | null
          total_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "p2p_trades_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "p2p_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          code: string
          countries: string[] | null
          created_at: string | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          code: string
          countries?: string[] | null
          created_at?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          code?: string
          countries?: string[] | null
          created_at?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country: string | null
          created_at: string | null
          full_name: string
          id: string
          kyc_status: string | null
          phone: string | null
          two_fa_enabled: boolean | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string | null
          full_name: string
          id: string
          kyc_status?: string | null
          phone?: string | null
          two_fa_enabled?: boolean | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string | null
          full_name?: string
          id?: string
          kyc_status?: string | null
          phone?: string | null
          two_fa_enabled?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          coin_symbol: string
          created_at: string | null
          fee: number | null
          id: string
          notes: string | null
          status: string | null
          transaction_type: string
          txn_hash: string | null
          user_id: string
        }
        Insert: {
          amount: number
          coin_symbol: string
          created_at?: string | null
          fee?: number | null
          id?: string
          notes?: string | null
          status?: string | null
          transaction_type: string
          txn_hash?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          coin_symbol?: string
          created_at?: string | null
          fee?: number | null
          id?: string
          notes?: string | null
          status?: string | null
          transaction_type?: string
          txn_hash?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_bonuses: {
        Row: {
          amount: number
          bonus_id: string
          created_at: string | null
          credited_at: string | null
          id: string
          status: string | null
          user_id: string
        }
        Insert: {
          amount: number
          bonus_id: string
          created_at?: string | null
          credited_at?: string | null
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          bonus_id?: string
          created_at?: string | null
          credited_at?: string | null
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_bonuses_bonus_id_fkey"
            columns: ["bonus_id"]
            isOneToOne: false
            referencedRelation: "bonuses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_investments: {
        Row: {
          amount: number
          created_at: string | null
          expected_return: number
          id: string
          maturity_date: string
          pool_id: string
          status: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          expected_return: number
          id?: string
          maturity_date: string
          pool_id: string
          status?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          expected_return?: number
          id?: string
          maturity_date?: string
          pool_id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_investments_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "investment_pools"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          address: string | null
          balance: number
          coin_symbol: string
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          address?: string | null
          balance?: number
          coin_symbol: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          address?: string | null
          balance?: number
          coin_symbol?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          coin_symbol: string
          created_at: string | null
          id: string
          network: string | null
          processed_at: string | null
          processed_by: string | null
          receiving_address: string
          status: string | null
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          amount: number
          coin_symbol: string
          created_at?: string | null
          id?: string
          network?: string | null
          processed_at?: string | null
          processed_by?: string | null
          receiving_address: string
          status?: string | null
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          coin_symbol?: string
          created_at?: string | null
          id?: string
          network?: string | null
          processed_at?: string | null
          processed_by?: string | null
          receiving_address?: string
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_requirements: {
        Row: {
          created_at: string | null
          daily_limit: number | null
          fee_percentage: number | null
          id: string
          is_active: boolean | null
          min_balance: number | null
          min_kyc_level: string | null
          requirements: Json | null
          requires_2fa: boolean | null
        }
        Insert: {
          created_at?: string | null
          daily_limit?: number | null
          fee_percentage?: number | null
          id?: string
          is_active?: boolean | null
          min_balance?: number | null
          min_kyc_level?: string | null
          requirements?: Json | null
          requires_2fa?: boolean | null
        }
        Update: {
          created_at?: string | null
          daily_limit?: number | null
          fee_percentage?: number | null
          id?: string
          is_active?: boolean | null
          min_balance?: number | null
          min_kyc_level?: string | null
          requirements?: Json | null
          requires_2fa?: boolean | null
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const

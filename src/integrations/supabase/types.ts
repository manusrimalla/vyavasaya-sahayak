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
      profiles: {
        Row: {
          created_at: string
          district: string
          full_name: string
          id: string
          mandal: string
          mobile: string
          updated_at: string
          village: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district?: string
          full_name?: string
          id: string
          mandal?: string
          mobile?: string
          updated_at?: string
          village?: string
        }
        Update: {
          created_at?: string
          district?: string
          full_name?: string
          id?: string
          mandal?: string
          mobile?: string
          updated_at?: string
          village?: string
        }
        Relationships: []
      }
      rbk_centres: {
        Row: {
          created_at: string
          district: string
          id: string
          mandal: string
          name: string
          phone: string
          village: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district?: string
          id?: string
          mandal?: string
          name: string
          phone?: string
          village?: string
        }
        Update: {
          created_at?: string
          district?: string
          id?: string
          mandal?: string
          name?: string
          phone?: string
          village?: string
        }
        Relationships: []
      }
      rbk_staff: {
        Row: {
          centre_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          centre_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          centre_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rbk_staff_centre_id_fkey"
            columns: ["centre_id"]
            isOneToOne: false
            referencedRelation: "rbk_centres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rbk_staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      soil_reports: {
        Row: {
          created_at: string
          ec_ds_m: number | null
          id: string
          nitrogen_kg_ha: number
          organic_carbon_pct: number | null
          ph: number
          phosphorus_kg_ha: number
          potassium_kg_ha: number
          remarks: string
          report_file_path: string | null
          request_id: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ec_ds_m?: number | null
          id?: string
          nitrogen_kg_ha: number
          organic_carbon_pct?: number | null
          ph: number
          phosphorus_kg_ha: number
          potassium_kg_ha: number
          remarks?: string
          report_file_path?: string | null
          request_id: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          ec_ds_m?: number | null
          id?: string
          nitrogen_kg_ha?: number
          organic_carbon_pct?: number | null
          ph?: number
          phosphorus_kg_ha?: number
          potassium_kg_ha?: number
          remarks?: string
          report_file_path?: string | null
          request_id?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soil_reports_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "soil_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      soil_request_updates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string
          request_id: string
          status: Database["public"]["Enums"]["soil_request_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          request_id: string
          status: Database["public"]["Enums"]["soil_request_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          request_id?: string
          status?: Database["public"]["Enums"]["soil_request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "soil_request_updates_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "soil_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      soil_requests: {
        Row: {
          centre_id: string | null
          created_at: string
          current_crop: string
          district: string
          existing_report_path: string | null
          farmer_id: string
          id: string
          irrigation: string
          land_area_acres: number | null
          mandal: string
          notes: string
          request_code: string
          soil_type: string
          staff_note: string
          status: Database["public"]["Enums"]["soil_request_status"]
          survey_number: string
          updated_at: string
          village: string
        }
        ComputedFields: never
        Insert: {
          centre_id?: string | null
          created_at?: string
          current_crop?: string
          district?: string
          existing_report_path?: string | null
          farmer_id?: string
          id?: string
          irrigation?: string
          land_area_acres?: number | null
          mandal?: string
          notes?: string
          request_code?: string
          soil_type?: string
          staff_note?: string
          status?: Database["public"]["Enums"]["soil_request_status"]
          survey_number?: string
          updated_at?: string
          village: string
        }
        Update: {
          centre_id?: string | null
          created_at?: string
          current_crop?: string
          district?: string
          existing_report_path?: string | null
          farmer_id?: string
          id?: string
          irrigation?: string
          land_area_acres?: number | null
          mandal?: string
          notes?: string
          request_code?: string
          soil_type?: string
          staff_note?: string
          status?: Database["public"]["Enums"]["soil_request_status"]
          survey_number?: string
          updated_at?: string
          village?: string
        }
        Relationships: [
          {
            foreignKeyName: "soil_requests_centre_id_fkey"
            columns: ["centre_id"]
            isOneToOne: false
            referencedRelation: "rbk_centres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soil_requests_farmer_id_fkey"
            columns: ["farmer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      my_centre_id: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      app_role: "admin" | "rbk_staff" | "farmer"
      soil_request_status:
        | "submitted"
        | "assigned"
        | "sample_collected"
        | "in_lab"
        | "report_ready"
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
      app_role: ["admin", "rbk_staff", "farmer"],
      soil_request_status: [
        "submitted",
        "assigned",
        "sample_collected",
        "in_lab",
        "report_ready",
      ],
    },
  },
} as const

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      bookings: {
        Row: {
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: Database["public"]["Enums"]["user_role"] | null
          created_at: string
          customer_id: string | null
          ends_at: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          notes: string | null
          service_id: string
          starts_at: string
          status: Database["public"]["Enums"]["booking_status"]
        }
        Insert: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: Database["public"]["Enums"]["user_role"] | null
          created_at?: string
          customer_id?: string | null
          ends_at: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          notes?: string | null
          service_id: string
          starts_at: string
          status?: Database["public"]["Enums"]["booking_status"]
        }
        Update: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: Database["public"]["Enums"]["user_role"] | null
          created_at?: string
          customer_id?: string | null
          ends_at?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          notes?: string | null
          service_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["booking_status"]
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          name: string
          price_cents: number | null
          sort_order: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          duration_minutes: number
          id?: string
          name: string
          price_cents?: number | null
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          name?: string
          price_cents?: number | null
          sort_order?: number
        }
        Relationships: []
      }
      settings: {
        Row: {
          booking_window_days: number
          cancel_notice_minutes: number
          id: boolean
          max_upcoming_per_customer: number
          min_notice_minutes: number
          shop_address: string | null
          shop_name: string
          shop_phone: string | null
          slot_step_minutes: number
          timezone: string
        }
        Insert: {
          booking_window_days?: number
          cancel_notice_minutes?: number
          id?: boolean
          max_upcoming_per_customer?: number
          min_notice_minutes?: number
          shop_address?: string | null
          shop_name?: string
          shop_phone?: string | null
          slot_step_minutes?: number
          timezone?: string
        }
        Update: {
          booking_window_days?: number
          cancel_notice_minutes?: number
          id?: boolean
          max_upcoming_per_customer?: number
          min_notice_minutes?: number
          shop_address?: string | null
          shop_name?: string
          shop_phone?: string | null
          slot_step_minutes?: number
          timezone?: string
        }
        Relationships: []
      }
      time_off: {
        Row: {
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
        }
        Insert: {
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
        }
        Update: {
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
        }
        Relationships: []
      }
      working_hours: {
        Row: {
          end_time: string
          id: string
          start_time: string
          weekday: number
        }
        Insert: {
          end_time: string
          id?: string
          start_time: string
          weekday: number
        }
        Update: {
          end_time?: string
          id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      barber_cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      barber_create_booking: {
        Args: {
          p_customer_id?: string
          p_guest_name?: string
          p_guest_phone?: string
          p_notes?: string
          p_service_id: string
          p_starts_at: string
        }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      barber_move_booking: {
        Args: {
          p_booking_id: string
          p_new_starts_at: string
          p_service_id?: string
        }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      barber_set_no_show: {
        Args: { p_booking_id: string; p_no_show: boolean }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      book_slot: {
        Args: { p_notes?: string; p_service_id: string; p_starts_at: string }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      cancel_booking: {
        Args: { p_booking_id: string }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
      compute_slots: {
        Args: {
          p_exclude_booking?: string
          p_from: string
          p_service_id: string
          p_to: string
        }
        Returns: {
          slot_end: string
          slot_start: string
        }[]
      }
      get_available_slots: {
        Args: { p_from: string; p_service_id: string; p_to: string }
        Returns: {
          slot_end: string
          slot_start: string
        }[]
      }
      is_barber: {
        Args: never
        Returns: boolean
      }
      reschedule_booking: {
        Args: { p_booking_id: string; p_new_starts_at: string }
        Returns: Database["public"]["Tables"]["bookings"]["Row"]
      }
    }
    Enums: {
      booking_status: "booked" | "cancelled" | "completed" | "no_show"
      user_role: "customer" | "barber"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"]

export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"]

export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"]

export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      booking_status: ["booked", "cancelled", "completed", "no_show"],
      user_role: ["customer", "barber"],
    },
  },
} as const

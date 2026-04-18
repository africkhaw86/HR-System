export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          phone: string
          role: 'driver' | 'admin'
          base_salary: number
          per_trip_rate: number
          ic_number: string | null
          bank_name: string | null
          bank_account: string | null
          joined_date: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          phone: string
          role: 'driver' | 'admin'
          base_salary?: number
          per_trip_rate?: number
          ic_number?: string | null
          bank_name?: string | null
          bank_account?: string | null
          joined_date?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          phone?: string
          role?: 'driver' | 'admin'
          base_salary?: number
          per_trip_rate?: number
          ic_number?: string | null
          bank_name?: string | null
          bank_account?: string | null
          joined_date?: string | null
          is_active?: boolean
          created_at?: string
        }
      }
      clock_events: {
        Row: {
          id: string
          user_id: string
          type: 'clock_in' | 'clock_out'
          timestamp: string
          lat: number | null
          lng: number | null
          accuracy: number | null
        }
        Insert: {
          id?: string
          user_id: string
          type: 'clock_in' | 'clock_out'
          timestamp?: string
          lat?: number | null
          lng?: number | null
          accuracy?: number | null
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'clock_in' | 'clock_out'
          timestamp?: string
          lat?: number | null
          lng?: number | null
          accuracy?: number | null
        }
      }
      trips: {
        Row: {
          id: string
          user_id: string
          trip_date: string
          destination: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          trip_date: string
          destination: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          trip_date?: string
          destination?: string
          notes?: string | null
          created_at?: string
        }
      }
      claims: {
        Row: {
          id: string
          user_id: string
          claim_type: 'meal' | 'toll' | 'overnight'
          amount: number
          claim_date: string
          notes: string | null
          receipt_url: string | null
          status: 'pending' | 'approved' | 'rejected'
          reviewed_by: string | null
          reviewed_at: string | null
          rejection_reason: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          claim_type: 'meal' | 'toll' | 'overnight'
          amount: number
          claim_date: string
          notes?: string | null
          receipt_url?: string | null
          status?: 'pending' | 'approved' | 'rejected'
          reviewed_by?: string | null
          reviewed_at?: string | null
          rejection_reason?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          claim_type?: 'meal' | 'toll' | 'overnight'
          amount?: number
          claim_date?: string
          notes?: string | null
          receipt_url?: string | null
          status?: 'pending' | 'approved' | 'rejected'
          reviewed_by?: string | null
          reviewed_at?: string | null
          rejection_reason?: string | null
          created_at?: string
        }
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ClockEvent = Database['public']['Tables']['clock_events']['Row']
export type Trip = Database['public']['Tables']['trips']['Row']
export type Claim = Database['public']['Tables']['claims']['Row']

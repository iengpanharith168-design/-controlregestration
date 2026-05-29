/**
 * Event Registry Type Definitions
 */

export interface Attendee {
  id: string; // UUID or string
  created_at?: string;
  full_name: string;
  email: string;
  phone?: string;
  ticket_type: 'General' | 'VIP' | 'Speaker' | 'Staff';
  rsvp_status: 'Attending' | 'Tentative' | 'Declined';
  checked_in: boolean;
  checked_in_at?: string | null;
  dietary_requirements?: string;
  notes?: string;
}

export interface SupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export type AppTab = 'dashboard' | 'register' | 'attendees' | 'supabase_setup' | 'exported_code';

import React, { useState, useEffect } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Calendar,
  Database,
  Users,
  UserPlus,
  Compass,
  FileCode,
  Sliders,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Clock,
  Menu,
  X,
  QrCode,
  Share2
} from 'lucide-react';

import { Attendee, SupabaseConfig, AppTab } from './types';
import StatsDashboard from './components/StatsDashboard';
import RegistrationForm from './components/RegistrationForm';
import AttendeeList from './components/AttendeeList';
import SupabaseConfigPanel from './components/SupabaseConfigPanel';
import ExportPanel from './components/ExportPanel';

// Toast interface
interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const [config, setConfig] = useState<SupabaseConfig>({
    supabaseUrl: '',
    supabaseAnonKey: ''
  });

  const [supabaseClient, setSupabaseClient] = useState<SupabaseClient | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // 1. Toast notify triggers
  const notify = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 2. Initialize application (retrieve credentials and attendees)
  useEffect(() => {
    const savedUrl = localStorage.getItem('supabase_url');
    const savedKey = localStorage.getItem('supabase_anon_key');
    const savedAttendeesStr = localStorage.getItem('demo_attendees');

    // Bootstrap local database if empty
    let initialAttendees: Attendee[] = [];
    if (savedAttendeesStr) {
      initialAttendees = JSON.parse(savedAttendeesStr);
    } else {
      initialAttendees = [
        {
          id: 'dem-01',
          full_name: 'Olivia Vance',
          email: 'olivia@designco.net',
          phone: '+1 (555) 789-1234',
          ticket_type: 'VIP',
          rsvp_status: 'Attending',
          checked_in: true,
          checked_in_at: new Date(Date.now() - 3600000 * 3).toISOString(),
          dietary_requirements: 'Gluten Free',
          notes: 'Keynote panel guestSpeaker'
        },
        {
          id: 'dem-02',
          full_name: 'Kenji Sato',
          email: 'kenji.sato@tech.co.jp',
          phone: '+81 90 1234 5678',
          ticket_type: 'Speaker',
          rsvp_status: 'Attending',
          checked_in: false,
          checked_in_at: null,
          dietary_requirements: 'Fisherman pescatarian',
          notes: 'Check presentation slides on entry'
        },
        {
          id: 'dem-03',
          full_name: 'Julian Kincaid',
          email: 'julian.k@techcorp.io',
          phone: '+1 (555) 456-7890',
          ticket_type: 'General',
          rsvp_status: 'Attending',
          checked_in: false,
          checked_in_at: null,
          dietary_requirements: 'Nut allergies',
          notes: 'Standard admission pass'
        }
      ];
      localStorage.setItem('demo_attendees', JSON.stringify(initialAttendees));
    }
    setAttendees(initialAttendees);

    if (savedUrl && savedKey) {
      setConfig({ supabaseUrl: savedUrl, supabaseAnonKey: savedKey });
      connectSupabase(savedUrl, savedKey);
    } else {
      setIsDemoMode(true);
      notify('Demo Sandbox initialized. Click on "Setup" to plug your live database!', 'warning');
    }
  }, []);

  // 3. Connect Supabase Client
  const connectSupabase = async (url: string, key: string) => {
    setIsVerifying(true);
    try {
      const client = createClient(url, key);
      // Validate schema and connection by running a light LIMIT query on table (attendees)
      const { data, error } = await client.from('attendees').select('id').limit(1);

      if (error) {
        throw new Error(error.message);
      }

      setSupabaseClient(client);
      setIsDemoMode(false);
      setConfig({ supabaseUrl: url, supabaseAnonKey: key });
      localStorage.setItem('supabase_url', url);
      localStorage.setItem('supabase_anon_key', key);
      notify('Backend established! Connected successfully to live Supabase database.', 'success');
      
      // Trigger table refresh
      syncFromSupabase(client);
    } catch (err: any) {
      console.error(err);
      setIsDemoMode(true);
      setSupabaseClient(null);
      notify(`Integration failed: Table 'attendees' may not exist or keys are invalid. Active offline fallback mode.`, 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  // Sync data
  const syncFromSupabase = async (client: SupabaseClient | null = supabaseClient) => {
    if (!client) return;
    try {
      const { data, error } = await client
        .from('attendees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        setAttendees(data);
      }
    } catch (err: any) {
      console.error(err);
      notify(`Failed to fetch cloud records: ${err.message}`, 'error');
    }
  };

  const handleDisconnect = () => {
    localStorage.removeItem('supabase_url');
    localStorage.removeItem('supabase_anon_key');
    setConfig({ supabaseUrl: '', supabaseAnonKey: '' });
    setSupabaseClient(null);
    setIsDemoMode(true);
    notify('Disconnected cloud server. Returned to offline demo view.', 'warning');

    // Restore locally saved mock list
    const saved = localStorage.getItem('demo_attendees');
    if (saved) {
      setAttendees(JSON.parse(saved));
    }
  };

  // 4. Create New Registrant Ticket
  const handleRegister = async (attendeeData: Omit<Attendee, 'id' | 'created_at'>): Promise<boolean> => {
    // Check local duplicate emails to match unique constraint early
    const emailLower = attendeeData.email.toLowerCase().trim();
    const isDup = attendees.some((a) => a.email.toLowerCase().trim() === emailLower);
    if (isDup) {
      notify(`Registration failed: Individual with email ${attendeeData.email} already exists!`, 'error');
      return false;
    }

    setIsSubmitting(true);
    if (!isDemoMode && supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('attendees')
          .insert([attendeeData])
          .select();

        if (error) throw error;
        notify(`Success! ${attendeeData.full_name} registered into live database.`, 'success');
        syncFromSupabase(supabaseClient);
        return true;
      } catch (err: any) {
        console.error(err);
        notify(`Could not register: ${err.message}`, 'error');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Local Database edit
      const mockId = 'local-' + Math.random().toString(36).substring(2, 9);
      const newReg: Attendee = {
        id: mockId,
        created_at: new Date().toISOString(),
        ...attendeeData
      };

      const nextAttendees = [newReg, ...attendees];
      setAttendees(nextAttendees);
      localStorage.setItem('demo_attendees', JSON.stringify(nextAttendees));
      notify(`Success! ${attendeeData.full_name} added to sandbox registries.`, 'success');
      setIsSubmitting(false);
      return true;
    }
  };

  // 5. Toggle Check-In status
  const handleCheckinToggle = async (id: string, currentCheckedIn: boolean) => {
    const nextStatus = !currentCheckedIn;
    const checkinTime = nextStatus ? new Date().toISOString() : null;

    if (!isDemoMode && supabaseClient) {
      try {
        const { error } = await supabaseClient
          .from('attendees')
          .update({
            checked_in: nextStatus,
            checked_in_at: checkinTime
          })
          .eq('id', id);

        if (error) throw error;
        
        notify(nextStatus ? 'Check-in confirmed successfully!' : 'Check-in canceled.');
        syncFromSupabase(supabaseClient);
      } catch (err: any) {
        console.error(err);
        notify(`Check-in update failed: ${err.message}`, 'error');
      }
    } else {
      const nextAttendees = attendees.map((a) => {
        if (a.id === id) {
          return {
            ...a,
            checked_in: nextStatus,
            checked_in_at: checkinTime
          };
        }
        return a;
      });
      setAttendees(nextAttendees);
      localStorage.setItem('demo_attendees', JSON.stringify(nextAttendees));
      notify(nextStatus ? 'Checked in sandbox participant.' : 'Canceled check-in.');
    }
  };

  // 6. Delete attendee
  const handleDeleteAttendee = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to remove this registration record?')) return;

    if (!isDemoMode && supabaseClient) {
      try {
        const { error } = await supabaseClient.from('attendees').delete().eq('id', id);
        if (error) throw error;
        
        notify('Attendee entry permanently removed from database.');
        syncFromSupabase(supabaseClient);
      } catch (err: any) {
        console.error(err);
        notify(`Removal failed: ${err.message}`, 'error');
      }
    } else {
      const nextAttendees = attendees.filter((a) => a.id !== id);
      setAttendees(nextAttendees);
      localStorage.setItem('demo_attendees', JSON.stringify(nextAttendees));
      notify('Sandbox attendee registration successfully deleted.');
    }
  };

  // 7. Clear all attendees in sandbox (bulk reset)
  const handleClearAll = () => {
    if (isDemoMode) {
      if (window.confirm('Delete all records in local sandbox memory? This is irreversible.')) {
        setAttendees([]);
        localStorage.setItem('demo_attendees', JSON.stringify([]));
        notify('Purged sandbox registers.', 'warning');
      }
    } else {
      notify('Bulk deletion restricted on live servers for integrity. Please truncate tables inside Supabase Console.', 'warning');
    }
  };

  // 8. Seed Sandbox
  const handleSeedMockDataset = () => {
    const samples: Attendee[] = [
      {
        id: 'mock-s1',
        full_name: 'Olivia Vance',
        email: 'olivia@designco.net',
        phone: '+1 (555) 789-1234',
        ticket_type: 'VIP',
        rsvp_status: 'Attending',
        checked_in: true,
        checked_in_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        dietary_requirements: 'Gluten Free',
        notes: 'Session key Speaker'
      },
      {
        id: 'mock-s2',
        full_name: 'Kenji Sato',
        email: 'kenji.sato@tech.co.jp',
        phone: '+81 90 1234 5678',
        ticket_type: 'Speaker',
        rsvp_status: 'Attending',
        checked_in: false,
        checked_in_at: null,
        dietary_requirements: 'Fisherman pescatarian',
        notes: 'Panel moderator'
      },
      {
        id: 'mock-s3',
        full_name: 'Genevieve Dupond',
        email: 'genevieve.d@domain.fr',
        phone: '+33 605 912 345',
        ticket_type: 'VIP',
        rsvp_status: 'Attending',
        checked_in: true,
        checked_in_at: new Date(Date.now() - 3600000 * 3).toISOString(),
        dietary_requirements: 'Vegan, No Gluten'
      },
      {
        id: 'mock-s4',
        full_name: 'Damilola Adebayo',
        email: 'damilola.a@ventures.co.ng',
        phone: '+234 803 123 4567',
        ticket_type: 'General',
        rsvp_status: 'Attending',
        checked_in: true,
        checked_in_at: new Date(Date.now() - 3600000).toISOString(),
        dietary_requirements: 'Halal requested'
      },
      {
        id: 'mock-s5',
        full_name: 'Julian Kincaid',
        email: 'julian.k@techcorp.io',
        phone: '+1 (555) 456-7890',
        ticket_type: 'General',
        rsvp_status: 'Attending',
        checked_in: false,
        checked_in_at: null,
        dietary_requirements: 'Safe from nuts'
      },
      {
        id: 'mock-s6',
        full_name: 'Anya Patel',
        email: 'anya.patel@acme.org',
        phone: '+1 (555) 123-4567',
        ticket_type: 'Speaker',
        rsvp_status: 'Attending',
        checked_in: true,
        checked_in_at: new Date(Date.now() - 3600000).toISOString(),
        dietary_requirements: 'Vegan'
      },
      {
        id: 'mock-s7',
        full_name: 'Marcus Vance',
        email: 'marcus.v@innovate.co',
        phone: '+1 (555) 234-5678',
        ticket_type: 'Staff',
        rsvp_status: 'Tentative',
        checked_in: false,
        checked_in_at: null
      }
    ];

    // Seed uniques by merging
    setAttendees((prev) => {
      const merged = [...samples, ...prev];
      const unique: Attendee[] = [];
      const seen = new Set();
      merged.forEach((item) => {
        if (!seen.has(item.email.toLowerCase())) {
          seen.add(item.email.toLowerCase());
          unique.push(item);
        }
      });
      localStorage.setItem('demo_attendees', JSON.stringify(unique));
      return unique;
    });

    notify('Seeded sandbox with 7 unique demo attendees!', 'success');
  };

  return (
    <div id="application-root" className="bg-slate-50 text-slate-800 font-sans min-h-screen flex flex-col antialiased">
      {/* Top Banner Header */}
      <h2 className="sr-only">Main Workspace</h2>
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 id="app-heading-title" className="font-extrabold text-sm sm:text-base tracking-tight text-slate-800">
              ប្រព័ន្ធគ្រប់គ្រងការចុះឈ្មោះ Apex Event Pro
            </h1>
            <p className="text-[10px] text-slate-400 font-mono hidden sm:block">
              ថ្ងៃទី២៩ ឧសភា ២០២៦ • ការតភ្ជាប់កម្រិតពពកផ្ទាល់
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <div
            id="connection-status-badge"
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-full border transition-all ${
              isVerifying
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : isDemoMode
                ? 'border-slate-200 bg-slate-50 text-slate-600'
                : 'border-green-150 bg-green-50 text-green-700'
            }`}
          >
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                isVerifying ? 'bg-amber-400 animate-pulse' : isDemoMode ? 'bg-slate-400' : 'bg-green-500 animate-pulse'
              }`}
            ></div>
            <span>{isVerifying ? 'កំពុងផ្ទៀងផ្ទាត់...' : isDemoMode ? 'របៀបសាកល្បង Sandbox' : 'បានភ្ជាប់ Supabase ផ្ទាល់'}</span>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">អ្នកគ្រប់គ្រង</p>
              <p className="text-xs font-semibold text-slate-700 truncate max-w-[170px]" title="iengpanharith168@gmail.com">
                iengpanharith168@gmail.com
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-indigo-700 font-bold text-xs shadow-xs">
              AD
            </div>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 sm:hidden bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-605 transition"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Navigation tabs Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-16 z-40 shadow-xs shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Desktop Navigation */}
            <div className="hidden sm:flex space-x-1 py-1 w-full overflow-x-auto select-none">
              <button
                id="tab-btn-dashboard"
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-4 text-xs font-bold border-b-2 transition whitespace-nowrap outline-none ${
                  activeTab === 'dashboard'
                    ? 'border-indigo-600 text-indigo-600 font-extrabold'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                📊 ផ្ដាំងគ្រប់គ្រងសង្ខេប
              </button>

              <button
                id="tab-btn-register"
                onClick={() => setActiveTab('register')}
                className={`px-4 py-4 text-xs font-bold border-b-2 transition whitespace-nowrap outline-none ${
                  activeTab === 'register'
                    ? 'border-indigo-600 text-indigo-600 font-extrabold'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                📝 បន្ថែមការចុះឈ្មោះ
              </button>

              <button
                id="tab-btn-attendees"
                onClick={() => setActiveTab('attendees')}
                className={`px-4 py-4 text-xs font-bold border-b-2 transition whitespace-nowrap outline-none ${
                  activeTab === 'attendees'
                    ? 'border-indigo-600 text-indigo-600 font-extrabold'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                👥 បញ្ជីឈ្មោះអ្នកចូលរួម ({attendees.length})
              </button>

              <button
                id="tab-btn-setup"
                onClick={() => setActiveTab('supabase_setup')}
                className={`px-4 py-4 text-xs font-bold border-b-2 transition whitespace-nowrap outline-none ${
                  activeTab === 'supabase_setup'
                    ? 'border-indigo-600 text-indigo-600 font-extrabold'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                ⚙️ ការកំណត់ការតភ្ជាប់
              </button>

              <button
                id="tab-btn-export"
                onClick={() => setActiveTab('exported_code')}
                className={`px-4 py-4 text-xs font-bold border-b-2 transition whitespace-nowrap outline-none ${
                  activeTab === 'exported_code'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                💾 ទាញយកកូដទោល (Export HTML)
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 py-1 select-none shrink-0">
              <button
                onClick={() => setQrModalOpen(true)}
                className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition select-none cursor-pointer shadow-xs"
              >
                <QrCode className="w-3.5 h-3.5" /> កូដ QR ចុះឈ្មោះ
              </button>

              <button
                onClick={() => {
                  if (!isDemoMode) {
                    syncFromSupabase();
                  } else {
                    notify('បានធ្វើបច្ចុប្បន្នភាពទិន្នន័យ Sandbox រួចរាល់។', 'success');
                  }
                }}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition select-none cursor-pointer shadow-xs"
              >
                🔄 ធ្វើឱ្យស្រស់
              </button>
            </div>
          </div>

          {/* Mobile responsive Dropdown menu */}
          {mobileMenuOpen && (
            <div className="sm:hidden border-t border-slate-100 py-2 space-y-1 select-none">
              <button
                onClick={() => {
                  setActiveTab('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg ${
                  activeTab === 'dashboard' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                📊 ផ្ដាំងគ្រប់គ្រងសង្ខេប
              </button>
              <button
                onClick={() => {
                  setActiveTab('register');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg ${
                  activeTab === 'register' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                📝 បន្ថែមការចុះឈ្មោះ
              </button>
              <button
                onClick={() => {
                  setActiveTab('attendees');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg ${
                  activeTab === 'attendees' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                👥 បញ្ជីឈ្មោះអ្នកចូលរួម ({attendees.length})
              </button>
              <button
                onClick={() => {
                  setActiveTab('supabase_setup');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg ${
                  activeTab === 'supabase_setup' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                ⚙️ ការកំណត់ការតភ្ជាប់
              </button>
              <button
                onClick={() => {
                  setActiveTab('exported_code');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold rounded-lg ${
                  activeTab === 'exported_code' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                💾 ទាញយកកូដទោល
              </button>
              <button
                onClick={() => {
                  setQrModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-bold rounded-lg text-indigo-700 bg-indigo-50/60"
              >
                📷 បង្ហាញ QR កូដចុះឈ្មោះ
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Main Container Viewport */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <StatsDashboard
            attendees={attendees}
            isDemoMode={isDemoMode}
            onCheckinToggle={handleCheckinToggle}
            onSeedDemo={handleSeedMockDataset}
            onAddTabNavigate={() => setActiveTab('register')}
          />
        )}

        {activeTab === 'register' && (
          <RegistrationForm onRegister={handleRegister} isSubmitting={isSubmitting} />
        )}

        {activeTab === 'attendees' && (
          <AttendeeList
            attendees={attendees}
            onCheckinToggle={handleCheckinToggle}
            onDeleteAttendee={handleDeleteAttendee}
            onClearAll={handleClearAll}
          />
        )}

        {activeTab === 'supabase_setup' && (
          <SupabaseConfigPanel
            config={config}
            isConnected={!isDemoMode}
            isVerifying={isVerifying}
            onSave={connectSupabase}
            onReset={handleDisconnect}
          />
        )}

        {activeTab === 'exported_code' && <ExportPanel config={config} />}
      </main>

      {/* ម៉ូដាល់កូដ QR សម្រាប់ចុះឈ្មោះ (Registration QR Code Modal) */}
      {qrModalOpen && (
        <div id="qr-code-overlay" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-w-sm w-full animate-in fade-in zoom-in duration-200 p-6 relative">
            <button
              onClick={() => setQrModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition text-2xl font-bold cursor-pointer"
            >
              &times;
            </button>
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mx-auto">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">QR កូដចុះឈ្មោះចូលរួម</h3>
                <p className="text-xs text-slate-500 mt-1">ស្កេនរូបភាពកូដ QR នេះដើម្បីបើកទម្រង់ចុះឈ្មោះទិន្នន័យដោយផ្ទាល់</p>
              </div>

              {/* QR Code Graphic targeting current absolute URL */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 max-w-[210px] mx-auto shadow-inner">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=4f46e5&data=${encodeURIComponent(window.location.href)}`}
                  alt="Registration Form QR Link"
                  className="w-full h-auto rounded"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="text-[11px] font-mono select-all bg-slate-50 border border-slate-100 p-2 text-slate-600 break-all text-left max-h-[60px] overflow-y-auto">
                {window.location.href}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    notify('បានចម្លងតំណភ្ជាប់ចុះឈ្មោះទៅកាន់ Clipboard!', 'success');
                  }}
                  className="flex-grow py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer select-none"
                >
                  <Share2 className="w-3.5 h-3.5" /> ចម្លងតំណភ្ជាប់
                </button>
                <button
                  onClick={() => setQrModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer select-none"
                >
                  បិទវិញ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Toasts Notification Drawer */}
      <div id="react-toast-container" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl p-4 shadow-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 bg-white border-slate-100 pointer-events-auto transition-transform ${
              t.type === 'error'
                ? 'text-red-850 border-red-100 bg-red-50/50'
                : t.type === 'warning'
                ? 'text-amber-850 border-amber-100 bg-amber-50/50'
                : 'text-indigo-850 border-indigo-100 bg-indigo-50/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <span>{t.type === 'success' ? '✔️' : t.type === 'warning' ? '⚠️' : '❌'}</span>
              <span>{t.message}</span>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-slate-700 font-bold transition ml-auto"
            >
              &times;
            </button>
          </div>
        ))}
      </div>

      {/* Page Footer */}
      <footer className="bg-white border-t border-slate-200 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-xs text-slate-400 select-none">
          <p>ប្រព័ន្ធគ្រប់គ្រងការចុះឈ្មោះបញ្ជីអ្នកចូលរួមព្រឹត្តិការណ៍ Apex Pro។ រៀបចំឡើងដោយបច្ចេកវិទ្យា React និងតភ្ជាប់ប្រព័ន្ធទិន្នន័យផ្សារភ្ជាប់ផ្ទាល់ទៅកាន់ Supabase Postgres ដោយសុវត្ថិភាពខ្ពស់។</p>
        </div>
      </footer>
    </div>
  );
}

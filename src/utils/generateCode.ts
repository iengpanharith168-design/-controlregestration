/**
 * Code generator utility for Supabase PostgreSQL schema and stand-alone index.html
 */

export function generatePostgreSQL(): string {
  return `-- ==========================================================
-- SUPABASE EVENT REGISTRY SQL SCRIPT
-- ==========================================================
-- Run this in your Supabase SQL Editor to create the tables,
-- enable Row Level Security, and configure default policies.

-- 1. Create the Attendees table
create table if not exists public.attendees (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  full_name text not null check (char_length(full_name) >= 2),
  email text not null check (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'),
  phone text,
  ticket_type text not null default 'General' check (ticket_type in ('General', 'VIP', 'Speaker', 'Staff')),
  rsvp_status text not null default 'Attending' check (rsvp_status in ('Attending', 'Tentative', 'Declined')),
  checked_in boolean not null default false,
  checked_in_at timestamp with time zone,
  dietary_requirements text,
  notes text,
  
  -- Prevent double registrations for the same event by email
  constraint unique_event_registration unique (email)
);

-- 2. Enable Row Level Security (RLS)
alter table public.attendees enable row level security;

-- 3. Create permissive public policies for client-side demo execution.
-- (For production, you can lock this down or use Auth users)

-- Policy: Allow anyone to self-register
create policy "Allow public self-registration" 
  on public.attendees for insert 
  with check (true);

-- Policy: Allow general reading for checking lists and state rendering
create policy "Allow public select" 
  on public.attendees for select 
  using (true);

-- Policy: Allow checking-in / updates from the registration panel
create policy "Allow public updates" 
  on public.attendees for update 
  using (true);

-- Policy: Allow deletes from the manager console
create policy "Allow public deletes" 
  on public.attendees for delete 
  using (true);

-- 4. Set up helper indexes to optimize query speed
create index if not exists attendees_email_idx on public.attendees (email);
create index if not exists attendees_checked_in_idx on public.attendees (checked_in);
create index if not exists attendees_ticket_type_idx on public.attendees (ticket_type);

-- 5. Seed some sample attendees to preview the system
insert into public.attendees (full_name, email, phone, ticket_type, rsvp_status, checked_in, checked_in_at, dietary_requirements, notes)
values
  ('Olivia Vance', 'olivia@designco.net', '+1 (555) 789-1234', 'VIP', 'Attending', true, now() - interval '2 hours', 'Gluten Free', 'Keynote speaker accompaniment'),
  ('Julian Kincaid', 'julian.k@techcorp.io', '+1 (555) 456-7890', 'General', 'Attending', false, null, 'Safe from nuts', 'Needs standard parking pass'),
  ('Anya Patel', 'anya.patel@acme.org', '+1 (555) 123-4567', 'Speaker', 'Attending', true, now() - interval '1 hour', 'Vegan', 'Panel session panelist'),
  ('Marcus Vance', 'marcus.v@innovate.co', '+1 (555) 234-5678', 'Staff', 'Tentative', false, null, null, 'Volunteering for registration desk morning slot')
on conflict (email) do nothing;
`;
}

export function generateHTML(supabaseUrl: string = '', supabaseAnonKey: string = ''): string {
  const safeUrl = supabaseUrl || 'YOUR_SUPABASE_URL';
  const safeKey = supabaseAnonKey || 'YOUR_SUPABASE_ANON_KEY';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summit Event Portal - Registry & Check-In</title>
  <!-- Tailwind CSS Play CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Supabase JS Client CDN -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <!-- Inter & JetBrains Mono Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          }
        }
      }
    }
  </script>
  <style>
    /* Clean fluid transitions */
    .tab-content { display: none; }
    .tab-content.active { display: block; }
    .toast-animate { transition: all 0.3s ease-in-out; }
  </style>
</head>
<body class="bg-slate-50 text-slate-800 font-sans min-h-screen flex flex-col antialiased">

  <!-- Header Banner -->
  <header class="bg-slate-900 text-white shadow-xl border-b border-slate-800 shrink-0">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
            ● Live Event Registry
          </span>
          <h1 id="event-title" class="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans">
            Apex Technical Summit 2026
          </h1>
          <p class="text-sm text-slate-400 mt-1 flex items-center gap-2">
            <span>May 29, 2026</span> • <span>Metropolitan Grand Pavilion</span>
          </p>
        </div>
        
        <div class="flex items-center gap-2 w-full sm:w-auto self-stretch sm:self-auto justify-end">
          <div id="connection-badge" class="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border">
            <!-- Populated by JS -->
            <span class="w-2 h-2 rounded-full bg-amber-400"></span> Connecting...
          </div>
          <button onclick="toggleConfigModal()" class="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition" title="Supabase Credentials">
            ⚙️ Setup
          </button>
        </div>
      </div>
    </div>
  </header>

  <!-- Navigation Bar -->
  <nav class="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm shrink-0">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex h-14 justify-between items-center">
        <div class="flex space-x-1 sm:space-x-4 overflow-x-auto py-1 scrollbar-none w-full">
          <button onclick="switchTab('dashboard')" id="btn-tab-dashboard" class="nav-tab px-3 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap active border-indigo-600 text-indigo-600">
            📊 Dashboard
          </button>
          <button onclick="switchTab('register')" id="btn-tab-register" class="nav-tab px-3 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300">
            📝 New Registration
          </button>
          <button onclick="switchTab('attendees')" id="btn-tab-attendees" class="nav-tab px-3 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300">
            👥 Attendees List (<span id="count-tab-badge">0</span>)
          </button>
        </div>
        <div class="shrink-0 flex items-center gap-2 pl-2">
          <button onclick="refreshData()" class="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold transition flex items-center gap-1">
            🔄 <span class="hidden md:inline">Refresh</span>
          </button>
        </div>
      </div>
    </div>
  </nav>

  <!-- Main Work Area -->
  <main class="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
    
    <!-- 1. DASHBOARD TAB -->
    <div id="tab-dashboard" class="tab-content active">
      <!-- Welcome Alert if in simulation -->
      <div id="sim-alert" class="hidden mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div class="flex items-center gap-2">
          <span class="text-xl">⚠️</span>
          <div>
            <strong class="font-semibold">Demo Simulation Mode:</strong> Currently storing registrations in your browser session. Connect to Supabase to save on a cloud backend.
          </div>
        </div>
        <button onclick="toggleConfigModal()" class="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shrink-0 transition">
          Connect Supabase
        </button>
      </div>

      <!-- Live Statistics Grid -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div class="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Registered</p>
          <h3 id="stat-total" class="text-3xl sm:text-4xl font-black text-slate-900 font-mono mt-2">0</h3>
          <p class="text-xs text-slate-500 mt-1">Expected audience</p>
        </div>
        <div class="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Checked In</p>
          <div class="flex items-baseline gap-2">
            <h3 id="stat-checked" class="text-3xl sm:text-4xl font-black text-green-600 font-mono mt-2">0</h3>
            <span id="stat-checked-percent" class="text-xs font-semibold text-slate-500">(0%)</span>
          </div>
          <div class="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
            <div id="stat-progress-bar" class="bg-green-500 h-full rounded-full" style="width: 0%"></div>
          </div>
        </div>
        <div class="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">VIP & Speakers</p>
          <h3 id="stat-vips" class="text-3xl sm:text-4xl font-black text-indigo-600 font-mono mt-2">0</h3>
          <p id="stat-vips-checked" class="text-xs text-slate-500 mt-1">0 Checked-In</p>
        </div>
        <div class="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">RSVP Status</p>
          <div class="flex flex-col gap-1 mt-2">
            <div class="flex items-center justify-between text-xs text-slate-600">
              <span>Attending:</span>
              <strong id="stat-rsvp-yes" class="font-mono">0</strong>
            </div>
            <div class="flex items-center justify-between text-xs text-slate-600">
              <span>Tentative:</span>
              <strong id="stat-rsvp-maybe" class="font-mono">0</strong>
            </div>
            <div class="flex items-center justify-between text-xs text-slate-600">
              <span>Declined:</span>
              <strong id="stat-rsvp-no" class="font-mono">0</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Scan & Action Bar -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Self-Service Check-In search -->
         <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-xs md:col-span-2">
           <h3 class="font-semibold text-base text-slate-900 mb-2">🚀 Desktop & Gate Check-In Desk</h3>
           <p class="text-xs text-slate-500 mb-4">Search registrants by full name or email, and check them in instantly with one tap.</p>
           <div class="relative">
             <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 select-none">
               🔍
             </span>
             <input type="text" id="dashboard-search" oninput="runDashboardSearch()" placeholder="Type registrant name or email..." class="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm transition">
           </div>
           
           <div id="quick-search-results" class="space-y-2 mt-4 max-h-64 overflow-y-auto">
             <!-- Populated dynamically -->
             <div class="text-center py-6 text-slate-400 text-sm">
               Type above to run a search...
             </div>
           </div>
         </div>

         <!-- Add Sample Data & Export -->
         <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
           <div>
             <h3 class="font-semibold text-base text-slate-900 mb-1">📝 Live Seat Planning</h3>
             <p class="text-xs text-slate-500 mb-4">No cloud data yet? Seed instant high-quality event attendees to preview the system dashboards.</p>
             
             <div class="space-y-3">
               <button onclick="seedSampleData()" class="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2">
                 ⚡ Seed Mock Attendees (Sample)
               </button>
               <button onclick="switchTab('register')" class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold text-center transition">
                 ➕ Register New Attendee
               </button>
             </div>
           </div>
           
           <div class="border-t border-slate-100 pt-4 mt-4">
             <div class="flex items-center justify-between text-xs text-slate-400">
               <span>Supabase Schema:</span>
               <a href="javascript:switchTab('attendees')" class="text-indigo-600 hover:underline">View full list →</a>
             </div>
           </div>
         </div>
      </div>
    </div>

    <!-- 2. REGISTER TAB -->
    <div id="tab-register" class="tab-content">
      <div class="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div class="bg-slate-900 text-white px-6 py-4">
          <h3 class="font-semibold text-base">New Attendee Registration Form</h3>
          <p class="text-xs text-slate-400">Register new attendees. Duplicates will be blocked by system-enforced email indexes.</p>
        </div>
        <form id="reg-form" onsubmit="handleRegistration(event)" class="p-6 space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="reg-name">Full Name *</label>
            <input type="text" id="reg-name" required placeholder="Olivia Vance" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="reg-email">Email Address *</label>
              <input type="email" id="reg-email" required placeholder="olivia@design.com" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono">
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" id="label-phone" for="reg-phone">Phone Number</label>
              <input type="tel" id="reg-phone" placeholder="+1 (555) 789-1234" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="reg-ticket">Ticket Category</label>
              <select id="reg-ticket" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                <option value="General">General Admission</option>
                <option value="VIP">VIP Ticket Pass</option>
                <option value="Speaker">Event Speaker</option>
                <option value="Staff">Organizer / Staff</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="reg-rsvp">RSVP Status</label>
              <select id="reg-rsvp" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                <option value="Attending">Attending (Confirmed)</option>
                <option value="Tentative">Tentative (Maybe)</option>
                <option value="Declined">Declined</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="reg-diet">Dietary Requirements</label>
            <input type="text" id="reg-diet" placeholder="Vegan, Gluten Free, Nut Allergies, none..." class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" id="label-notes" for="reg-notes">Internal Notes</label>
            <textarea id="reg-notes" rows="2" placeholder="e.g. VIP transportation requested..." class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"></textarea>
          </div>
          <div class="flex items-center gap-2 pt-2">
            <input type="checkbox" id="reg-checkin" class="w-4 h-4 text-indigo-600 border-slate-200 rounded focus:ring-indigo-500">
            <label for="reg-checkin" class="text-xs text-slate-600 font-semibold select-none">Check-in immediately on registration</label>
          </div>
          <div class="pt-2">
            <button type="submit" class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm transition">
              Submit & Register Attendee
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 3. ATTENDEES TAB -->
    <div id="tab-attendees" class="tab-content">
      <div class="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        
        <!-- Table Search and filter controls -->
        <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div class="relative flex-grow max-w-md">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 select-none">
              🔍
            </span>
            <input type="text" id="filter-search" oninput="renderAttendeesTable()" placeholder="Search names, emails, dietary requirements..." class="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition">
          </div>
          
          <div class="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <select id="filter-ticket" onchange="renderAttendeesTable()" class="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold outline-none focus:ring-1 focus:ring-indigo-500 bg-white">
              <option value="ALL">All Tickets</option>
              <option value="General">General</option>
              <option value="VIP">VIP</option>
              <option value="Speaker">Speaker</option>
              <option value="Staff">Staff</option>
            </select>
            <select id="filter-checked" onchange="renderAttendeesTable()" class="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold outline-none focus:ring-1 focus:ring-indigo-500 bg-white">
              <option value="ALL">All Check-Ins</option>
              <option value="CheckedIn">Checked In</option>
              <option value="NotChecked">Pending</option>
            </select>
            <button onclick="clearAllAttendees()" class="px-3 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition shrink-0 ml-auto sm:ml-0">
              Clear All
            </button>
          </div>
        </div>

        <!-- Table Structure -->
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 text-slate-500 uppercase tracking-wider text-xs font-semibold border-b border-slate-200">
              <tr>
                <th scope="col" class="px-5 py-3">Attendee Name</th>
                <th scope="col" class="px-5 py-3">Ticket / Status</th>
                <th scope="col" class="px-5 py-3">Check-In Status</th>
                <th scope="col" class="px-5 py-3 hidden md:table-cell">Dietary & Phone</th>
                <th scope="col" id="header-actions" class="px-5 py-3 text-right">Gate Actions</th>
              </tr>
            </thead>
            <tbody id="attendees-table-body" class="divide-y divide-slate-100">
              <!-- Dynamically populated -->
            </tbody>
          </table>
        </div>
        
        <div id="no-attendees-fallback" class="hidden text-center py-12 px-4">
          <div class="text-3xl">👥</div>
          <h4 class="font-semibold text-slate-800 text-base mt-2">No Attendees Found</h4>
          <p class="text-xs text-slate-500 mt-1">Try relaxing filters or register a new attendee.</p>
        </div>
      </div>
    </div>
  </main>

  <!-- Supabase Credentials Sidebar Modal -->
  <div id="config-modal" class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 hidden">
    <div class="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden max-w-md w-full animate-in fade-in zoom-in duration-200">
      <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
        <h3 class="font-bold text-sm sm:text-base">⚙️ Supabase Integration Portal</h3>
        <button onclick="toggleConfigModal()" class="text-slate-400 hover:text-white transition text-lg">&times;</button>
      </div>
      <div class="p-5 space-y-4">
        <p class="text-xs text-slate-500 leading-relaxed">
          Input your credentials below to connect this client interface safely to your live database. Secrets are kept fully local in your browser and never transit elsewhere.
        </p>
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="modal-url">Supabase URL</label>
          <input type="text" id="modal-url" placeholder="https://xxxxxxxxxxxxxxxxxxxx.supabase.co" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono outline-none focus:ring-1 focus:ring-indigo-500">
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1" for="modal-key">Supabase Service / Anon API Key</label>
          <input type="password" id="modal-key" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3Mi..." class="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono outline-none focus:ring-1 focus:ring-indigo-500 font-mono">
        </div>
        
        <div class="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-600">
          <strong>Need a backend schema?</strong> Run the accompanying PostgreSQL script inside your Supabase console to wire the system cleanly.
        </div>
      </div>
      <div class="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
        <button onclick="resetCredentialsToDemo()" class="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-semibold transition">
          Use Local Demo DB
        </button>
        <button onclick="saveAndConnectSupabase()" class="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition">
          Apply & Connect Database
        </button>
      </div>
    </div>
  </div>

  <!-- Central Toast Notification Panel -->
  <div id="toast-wrapper" class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full"></div>

  <!-- Footer -->
  <footer class="bg-white border-t border-slate-200 shrink-0">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-xs text-slate-400">
      <p>Summit Event Registration. Hand-crafted responsive interface equipped with local secure offline sandbox and instant Supabase persistence hooks.</p>
    </div>
  </footer>

  <!-- CORE logic script -->
  <script>
    // --- Global Application States ---
    let localDB = [];
    let config = { supabaseUrl: '', supabaseAnonKey: '' };
    let supabaseClient = null;
    let isSupplyingCredentials = false;

    // --- Toast Engine ---
    function showToast(message, type = 'success') {
      const wrapper = document.getElementById('toast-wrapper');
      const toast = document.createElement('div');
      toast.className = \`toast-animate rounded-xl p-4 shadow-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 bg-white border-slate-100 transform translate-y-2 opacity-0 pointer-events-auto shadow-slate-100\`;
      
      let badge = '✔️';
      if (type === 'error') {
        badge = '❌';
        toast.className += ' text-red-800 border-red-50 bg-red-50/50';
      } else if (type === 'warning') {
        badge = '⚠️';
        toast.className += ' text-amber-800 border-amber-50 bg-amber-50/50';
      } else {
        toast.className += ' text-slate-800 border-indigo-50 bg-indigo-50/10';
      }

      toast.innerHTML = \`
        <div class="flex items-center gap-2">
          <span>\${badge}</span>
          <span>\${message}</span>
        </div>
        <button class="text-slate-400 hover:text-slate-800 font-bold ml-auto">&times;</button>
      \`;

      // Set dismiss action
      toast.querySelector('button').onclick = () => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
      };

      wrapper.appendChild(toast);

      // Force reflow
      toast.offsetHeight;

      // Make visible
      toast.classList.remove('opacity-0', 'translate-y-2');

      // Auto dismiss after 4 seconds
      setTimeout(() => {
        if (toast.parentNode) {
          toast.classList.add('opacity-0', 'translate-y-2');
          setTimeout(() => toast.remove(), 300);
        }
      }, 4000);
    }

    // --- State Initialization & Sync ---
    function init() {
      // 1. Recover Credentials from localStorage
      const savedUrl = localStorage.getItem('supabase_url');
      const savedKey = localStorage.getItem('supabase_anon_key');
      
      // Seed starter local registrations if empty
      const savedAttendees = localStorage.getItem('demo_attendees');
      if (savedAttendees) {
        localDB = JSON.parse(savedAttendees);
      } else {
        localDB = [
          {
            id: 'c87893ad-fc31-419b-ab0a-d8c8942b0001',
            full_name: 'Genevieve Dupond',
            email: 'genevieve.d@domain.fr',
            phone: '+33 605 912 345',
            ticket_type: 'VIP',
            rsvp_status: 'Attending',
            checked_in: true,
            checked_in_at: new Date(Date.now() - 3600000 * 3).toISOString(),
            dietary_requirements: 'Vegan, No Gluten',
            notes: 'Media partnership VIP'
          },
          {
            id: 'c87893ad-fc31-419b-ab0a-d8c8942b0002',
            full_name: 'Kenji Sato',
            email: 'kenji.sato@tech.co.jp',
            phone: '+81 90 1234 5678',
            ticket_type: 'Speaker',
            rsvp_status: 'Attending',
            checked_in: false,
            checked_in_at: null,
            dietary_requirements: 'Fisherman pescatarian',
            notes: 'Slot duration 45 mins'
          },
          {
            id: 'c87893ad-fc31-419b-ab0a-d8c8942b0003',
            full_name: 'Damilola Adebayo',
            email: 'damilola.a@ventures.co.ng',
            phone: '+234 803 123 4567',
            ticket_type: 'General',
            rsvp_status: 'Attending',
            checked_in: true,
            checked_in_at: new Date(Date.now() - 3600000).toISOString(),
            dietary_requirements: 'Halal requested',
            notes: 'Standard admission seat'
          }
        ];
        localStorage.setItem('demo_attendees', JSON.stringify(localDB));
      }

      if (savedUrl && savedKey) {
        config.supabaseUrl = savedUrl;
        config.supabaseAnonKey = savedKey;
        
        // Sync config forms
        document.getElementById('modal-url').value = savedUrl;
        document.getElementById('modal-key').value = savedKey;

        initSupabase(savedUrl, savedKey);
      } else {
        setupSimulationMode();
      }

      refreshUI();
    }

    // Initialize Supabase Client
    function initSupabase(url, key) {
      const badge = document.getElementById('connection-badge');
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-400"></span> Connecting...';
      badge.className = "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border border-amber-200 bg-amber-50/50 text-amber-700";

      try {
        if (!url || !key) throw new Error("Credentials missing");

        // Create actual instance
        supabaseClient = supabase.createClient(url, key);
        isSupplyingCredentials = true;

        // Verify connection by drawing high level count
        fetchLiveSupabaseCount();
      } catch (err) {
        console.error(err);
        setupSimulationMode();
        showToast("Supabase connection failed. Reverted to Local Sandbox Storage.", "warning");
      }
    }

    async function fetchLiveSupabaseCount() {
      const badge = document.getElementById('connection-badge');
      try {
        const { data, error, status } = await supabaseClient
          .from('attendees')
          .select('id')
          .limit(1);

        if (error) throw error;

        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-green-500"></span> Supabase Connected';
        badge.className = "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border border-green-200 bg-green-50/50 text-green-700";
        document.getElementById('sim-alert').classList.add('hidden');
        
        // Trigger refreshing data from Supabase live tables
        refreshData();
      } catch (err) {
        console.warn("Supabase check error:", err);
        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-red-500"></span> Invalid Schema / Access Denied';
        badge.className = "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border border-red-200 bg-red-50/50 text-red-700";
        showToast("Supabase authentication verified, but 'attendees' table is missing. Check your SQL script!", "warning");
        setupSimulationMode(true);
      }
    }

    function setupSimulationMode(keepBadgeUnconnected = false) {
      supabaseClient = null;
      isSupplyingCredentials = false;
      document.getElementById('sim-alert').classList.remove('hidden');

      if (!keepBadgeUnconnected) {
        const badge = document.getElementById('connection-badge');
        badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-slate-400"></span> Offline Sandbox (Local)';
        badge.className = "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border border-slate-200 bg-slate-50 text-slate-600";
      }
    }

    // --- UI Switcher Tab ---
    function switchTab(tabId) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.nav-tab').forEach(el => {
        el.className = "nav-tab px-3 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300";
      });

      const element = document.getElementById(\`tab-\${tabId}\`);
      if (element) {
        element.classList.add('active');
        const activeTabBtn = document.getElementById(\`btn-tab-\${tabId}\`);
        if (activeTabBtn) {
          activeTabBtn.className = "nav-tab px-3 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap active border-indigo-600 text-indigo-600";
        }
      }
    }

    // --- Database Fetch and Sync Functions ---
    async function refreshData() {
      if (isSupplyingCredentials && supabaseClient) {
        // Fetch from Supabase
        const badge = document.getElementById('connection-badge');
        badge.classList.add('animate-pulse');
        try {
          const { data, error } = await supabaseClient
            .from('attendees')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) throw error;
          localDB = data || [];
          showToast("Live data synced from Supabase database.", "success");
        } catch (err) {
          console.error(err);
          showToast("Failed to fetch live data: " + err.message, "error");
        } finally {
          badge.classList.remove('animate-pulse');
        }
      } else {
        // Recover from local storage
        const savedAttendees = localStorage.getItem('demo_attendees');
        if (savedAttendees) {
          localDB = JSON.parse(savedAttendees);
        }
        showToast("Sandbox database re-indexed.", "success");
      }
      refreshUI();
    }

    // --- Render Dashboard Stat Cards & Tables ---
    function refreshUI() {
      // 1. Calculate stats from loaded dataset
      const total = localDB.length;
      const checkedInArr = localDB.filter(a => a.checked_in);
      const checkedCount = checkedInArr.length;
      const pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
      
      const vipsCount = localDB.filter(a => a.ticket_type === 'VIP' || a.ticket_type === 'Speaker').length;
      const vipsChecked = localDB.filter(a => (a.ticket_type === 'VIP' || a.ticket_type === 'Speaker') && a.checked_in).length;

      const Attending = localDB.filter(a => a.rsvp_status === 'Attending').length;
      const Tentative = localDB.filter(a => a.rsvp_status === 'Tentative').length;
      const Declined = localDB.filter(a => a.rsvp_status === 'Declined').length;

      // 2. Map values to cards
      document.getElementById('stat-total').innerText = total;
      document.getElementById('stat-checked').innerText = checkedCount;
      document.getElementById('stat-checked-percent').innerText = \`(\${pct}%)\`;
      document.getElementById('stat-progress-bar').style.width = \`\${pct}%\`;
      document.getElementById('stat-vips').innerText = vipsCount;
      document.getElementById('stat-vips-checked').innerText = \`\${vipsChecked} Checked-In\`;
      document.getElementById('stat-rsvp-yes').innerText = Attending;
      document.getElementById('stat-rsvp-maybe').innerText = Tentative;
      document.getElementById('stat-rsvp-no').innerText = Declined;

      document.getElementById('count-tab-badge').innerText = total;

      // 3. Render Attendees list and Quick Gate results
      renderAttendeesTable();
      runDashboardSearch();
    }

    // Render principal searchable table on List Tab
    function renderAttendeesTable() {
      const parent = document.getElementById('attendees-table-body');
      const fallback = document.getElementById('no-attendees-fallback');
      parent.innerHTML = '';

      const query = document.getElementById('filter-search').value.toLowerCase();
      const ticketVal = document.getElementById('filter-ticket').value;
      const checkinVal = document.getElementById('filter-checked').value;

      // Filter local DB
      const result = localDB.filter(a => {
        const matchesQuery = !query || 
          a.full_name.toLowerCase().includes(query) || 
          a.email.toLowerCase().includes(query) || 
          (a.dietary_requirements && a.dietary_requirements.toLowerCase().includes(query));

        const matchesTicket = ticketVal === 'ALL' || a.ticket_type === ticketVal;
        
        let matchesCheck = true;
        if (checkinVal === 'CheckedIn') matchesCheck = a.checked_in === true;
        if (checkinVal === 'NotChecked') matchesCheck = a.checked_in === false;

        return matchesQuery && matchesTicket && matchesCheck;
      });

      if (result.length === 0) {
        fallback.classList.remove('hidden');
        return;
      }
      fallback.classList.add('hidden');

      result.forEach(a => {
        const row = document.createElement('tr');
        row.className = "hover:bg-slate-50/50 transition group";

        // Generate badge for tickets
        let tBg = 'bg-slate-100 text-slate-700 border-slate-200';
        if (a.ticket_type === 'VIP') tBg = 'bg-purple-100 text-purple-700 border-purple-200';
        if (a.ticket_type === 'Speaker') tBg = 'bg-indigo-100 text-indigo-700 border-indigo-200';
        if (a.ticket_type === 'Staff') tBg = 'bg-emerald-100 text-emerald-700 border-emerald-200';

        // RSVP status badges
        let rBg = 'bg-green-100 text-green-700';
        if (a.rsvp_status === 'Tentative') rBg = 'bg-amber-100 text-amber-700';
        if (a.rsvp_status === 'Declined') rBg = 'bg-red-100 text-red-700';

        // Checkin UI status
        const checkingButtonLabel = a.checked_in ? 'Undo Check-In' : 'Confirm Check-In';
        const buttonClass = a.checked_in 
          ? 'px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold select-none' 
          : 'px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold select-none shadow-xs';

        row.innerHTML = \`
          <td class="px-5 py-4">
            <div class="font-semibold text-slate-900">\${escapeHTML(a.full_name)}</div>
            <div class="text-xs text-slate-400 font-mono">\${escapeHTML(a.email)}</div>
          </td>
          <td class="px-5 py-4">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="inline-flex px-2 py-0.5 border text-[11px] font-bold rounded-md \${tBg}">\${a.ticket_type}</span>
              <span class="inline-flex px-1.5 py-0.5 text-[10px] font-medium rounded \${rBg}">\${a.rsvp_status}</span>
            </div>
          </td>
          <td class="px-5 py-4">
            <div class="flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full \${a.checked_in ? 'bg-green-500' : 'bg-slate-300'}"></span>
              <span class="text-xs font-medium text-slate-700">\${a.checked_in ? 'Checked In' : 'Pending'}</span>
              \${a.checked_in_at ? \`<span class="text-[10px] text-slate-400 font-mono hidden sm:inline">(@ \${formatTime(a.checked_in_at)})</span>\` : ''}
            </div>
          </td>
          <td class="px-5 py-4 hidden md:table-cell">
            <div class="text-xs text-slate-500">\${escapeHTML(a.phone) || '<span class="text-slate-300 italic">No phone</span>'}</div>
            <div class="text-xs text-slate-400 mt-0.5 truncate max-w-xs" title="\${escapeHTML(a.dietary_requirements) || ''}">
              🥦 \${escapeHTML(a.dietary_requirements) || '<span class="text-slate-300">Standard diet</span>'}
            </div>
          </td>
          <td class="px-5 py-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button onclick="toggleAttendeeCheckin('\${a.id}', \${a.checked_in})" class="\${buttonClass}">
                \${checkingButtonLabel}
              </button>
              <button onclick="deleteAttendee('\${a.id}')" class="p-1.5 text-slate-400 hover:text-red-500 rounded transition opacity-0 group-hover:opacity-100" title="Delete record">
                🗑️
              </button>
            </div>
          </td>
        \`;
        parent.appendChild(row);
      });
    }

    // Mini quick search result lists in Gate desk
    function runDashboardSearch() {
      const parent = document.getElementById('quick-search-results');
      const query = document.getElementById('dashboard-search').value.toLowerCase().trim();

      if (!query) {
        // Return 6 latest attendees instead of blank
        const latest = localDB.slice(0, 5);
        parent.innerHTML = '<div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1 px-1">Latest Registrants</div>';
        if (latest.length === 0) {
          parent.innerHTML += '<div class="text-center py-4 text-xs text-slate-400">Database is empty. Register some seats!</div>';
          return;
        }

        latest.forEach(a => parent.appendChild(createGateSearchCard(a)));
        return;
      }

      parent.innerHTML = '';
      const matched = localDB.filter(a => 
        a.full_name.toLowerCase().includes(query) || 
        a.email.toLowerCase().includes(query)
      );

      if (matched.length === 0) {
        parent.innerHTML = '<div class="text-center py-6 text-xs text-slate-400">No matches found... Try another name</div>';
        return;
      }

      matched.forEach(a => parent.appendChild(createGateSearchCard(a)));
    }

    function createGateSearchCard(a) {
      const div = document.createElement('div');
      div.className = "flex items-center justify-between border border-slate-100 bg-slate-50/50 rounded-xl p-3 hover:border-indigo-100 hover:bg-indigo-50/10 transition";
      const isChecked = a.checked_in;

      div.innerHTML = \`
        <div>
          <div class="font-semibold text-xs sm:text-sm text-slate-900 flex items-center gap-2">
            \${escapeHTML(a.full_name)} 
            <span class="text-[10px] uppercase font-bold border px-1 rounded bg-slate-100 text-slate-500">\${a.ticket_type}</span>
          </div>
          <div class="text-slate-400 text-[11px] font-mono">\${escapeHTML(a.email)}</div>
        </div>
        <button onclick="toggleAttendeeCheckin('\${a.id}', \${isChecked})" class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs \${
          isChecked 
            ? 'bg-green-100 hover:bg-green-200 text-green-700' 
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
        }">
          \${isChecked ? '✓ Checked In' : '👉 Check-In'}
        </button>
      \`;
      return div;
    }

    // --- Active Actions & State Writers ---

    // Submit a formal Registration
    async function handleRegistration(e) {
      e.preventDefault();

      const name = document.getElementById('reg-name').value;
      const email = document.getElementById('reg-email').value;
      const phone = document.getElementById('reg-phone').value;
      const ticket_type = document.getElementById('reg-ticket').value;
      const rsvp_status = document.getElementById('reg-rsvp').value;
      const dietary_requirements = document.getElementById('reg-diet').value;
      const notes = document.getElementById('reg-notes').value;
      const forceCheckin = document.getElementById('reg-checkin').checked;

      const newAttendee = {
        full_name: name,
        email: email,
        phone: phone || null,
        ticket_type: ticket_type,
        rsvp_status: rsvp_status,
        checked_in: forceCheckin,
        checked_in_at: forceCheckin ? new Date().toISOString() : null,
        dietary_requirements: dietary_requirements || null,
        notes: notes || null
      };

      // Check unique constraint in localDB to avoid duplicates
      const isDuplicated = localDB.some(x => x.email.toLowerCase() === email.toLowerCase());
      if (isDuplicated) {
        showToast("An attendee with this email is already registered!", "error");
        return;
      }

      if (isSupplyingCredentials && supabaseClient) {
        try {
          const { data, error } = await supabaseClient
            .from('attendees')
            .insert([newAttendee])
            .select();

          if (error) throw error;
          
          showToast(\`Successfully registered \${name} via Supabase!\`, "success");
        } catch (err) {
          console.error(err);
          showToast("Cloud insert failed: " + err.message, "error");
          return;
        }
      } else {
        // Create full object with mock UUID
        const attendeeWithId = {
          id: self.crypto.randomUUID ? crypto.randomUUID() : 'rand-' + Math.random().toString(36).substr(2, 9),
          created_at: new Date().toISOString(),
          ...newAttendee
        };

        localDB.unshift(attendeeWithId);
        localStorage.setItem('demo_attendees', JSON.stringify(localDB));
        showToast(\`Registered \${name} to Local Sandbox Registry.\`, "success");
      }

      // Reset form & go back to dashboard/attendees list
      document.getElementById('reg-form').reset();
      refreshData();
      switchTab('attendees');
    }

    // Toggle Check-in status
    async function toggleAttendeeCheckin(id, currentCheckedIn) {
      const nextChecked = !currentCheckedIn;
      const checkinTime = nextChecked ? new Date().toISOString() : null;

      if (isSupplyingCredentials && supabaseClient) {
        try {
          const { error } = await supabaseClient
            .from('attendees')
            .update({ 
              checked_in: nextChecked,
              checked_in_at: checkinTime
            })
            .eq('id', id);

          if (error) throw error;
          showToast(nextChecked ? "Attendee successfully checked-in!" : "Check-in undone successfully!");
        } catch (err) {
          console.error(err);
          showToast("Failed to write check-in state: " + err.message, "error");
        }
      } else {
        // Safe edit local index
        const index = localDB.findIndex(a => a.id === id);
        if (index > -1) {
          localDB[index].checked_in = nextChecked;
          localDB[index].checked_in_at = checkinTime;
          localStorage.setItem('demo_attendees', JSON.stringify(localDB));
          showToast(nextChecked ? "Attendee checked-in!" : "Check-in undone.");
        }
      }
      refreshUI();
    }

    // Delete attendee record
    async function deleteAttendee(id) {
      if (!confirm("Are you sure you want to remove this attendee's registration?")) return;

      if (isSupplyingCredentials && supabaseClient) {
        try {
          const { error } = await supabaseClient
            .from('attendees')
            .delete()
            .eq('id', id);

          if (error) throw error;
          showToast("Attendee record permanently purged from database.");
        } catch (err) {
          console.error(err);
          showToast("Failed to purge attendee: " + err.message, "error");
        }
      } else {
        localDB = localDB.filter(a => a.id !== id);
        localStorage.setItem('demo_attendees', JSON.stringify(localDB));
        showToast("Registration removed from local storage.");
      }
      refreshUI();
    }

    // Clear whole list
    function clearAllAttendees() {
      if (!confirm("CRITICAL WARNING: This will purge ALL attendees inside your live view. Are you absolutely sure?")) return;

      if (isSupplyingCredentials && supabaseClient) {
        showToast("Bulk delete restricted in public clients. Clean table manually in Supabase editor.", "warning");
      } else {
        localDB = [];
        localStorage.setItem('demo_attendees', JSON.stringify([]));
        showToast("Cleared sandbox attendee lists.");
        refreshUI();
      }
    }

    // Direct seed button
    function seedSampleData() {
      const samples = [
        {
          id: 's-' + Math.random().toString(36).substr(2, 9),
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
          id: 's-' + Math.random().toString(36).substr(2, 9),
          full_name: 'Kenji Sato',
          email: 'kenji.sato@tech.co.jp',
          phone: '+81 90 1234 5678',
          ticket_type: 'Speaker',
          rsvp_status: 'Attending',
          checked_in: false,
          checked_in_at: null,
          dietary_requirements: 'Fisherman pescatarian'
        },
        {
          id: 's-' + Math.random().toString(36).substr(2, 9),
          full_name: 'Olivia Vance',
          email: 'olivia@designco.net',
          phone: '+1 (555) 789-1234',
          ticket_type: 'VIP',
          rsvp_status: 'Attending',
          checked_in: true,
          checked_in_at: new Date(Date.now() - 3600000 * 2).toISOString(),
          dietary_requirements: 'Gluten Free'
        },
        {
          id: 's-' + Math.random().toString(36).substr(2, 9),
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
          id: 's-' + Math.random().toString(36).substr(2, 9),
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
          id: 's-' + Math.random().toString(36).substr(2, 9),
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
          id: 's-' + Math.random().toString(36).substr(2, 9),
          full_name: 'Marcus Vance',
          email: 'marcus.v@innovate.co',
          phone: '+1 (555) 234-5678',
          ticket_type: 'Staff',
          rsvp_status: 'Tentative',
          checked_in: false,
          checked_in_at: null,
          dietary_requirements: null
        }
      ];

      if (isSupplyingCredentials && supabaseClient) {
        showToast("Seeding multiple items directly is safer through the Supabase Editor. Seeded SQL commands is available in settings.", "warning");
      } else {
        localDB = [...samples, ...localDB];
        // Ensure email uniqueness
        const unique = [];
        const seen = new Set();
        localDB.forEach(item => {
          if (!seen.has(item.email)) {
            seen.add(item.email);
            unique.push(item);
          }
        });
        localDB = unique;
        localStorage.setItem('demo_attendees', JSON.stringify(localDB));
        showToast("Seeded 6 unique demo attendee records to sandbox!");
        refreshUI();
      }
    }

    // --- Side Credentials Panel handlers ---

    function toggleConfigModal() {
      const modal = document.getElementById('config-modal');
      modal.classList.toggle('hidden');
    }

    function saveAndConnectSupabase() {
      const url = document.getElementById('modal-url').value.trim();
      const key = document.getElementById('modal-key').value.trim();

      if (!url || !key) {
        showToast("Both fields must be populated to interface with a cloud server.", "error");
        return;
      }

      localStorage.setItem('supabase_url', url);
      localStorage.setItem('supabase_anon_key', key);

      config.supabaseUrl = url;
      config.supabaseAnonKey = key;

      toggleConfigModal();
      initSupabase(url, key);
    }

    function resetCredentialsToDemo() {
      localStorage.removeItem('supabase_url');
      localStorage.removeItem('supabase_anon_key');
      
      document.getElementById('modal-url').value = '';
      document.getElementById('modal-key').value = '';

      config.supabaseUrl = '';
      config.supabaseAnonKey = '';

      toggleConfigModal();
      setupSimulationMode();
      refreshData();
      showToast("Returned to Local Sandbox mode.");
    }

    // --- Format helper tools ---
    function formatTime(isoStr) {
      if (!isoStr) return '';
      try {
        const date = new Date(isoStr);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch (err) {
        return '';
      }
    }

    function escapeHTML(str) {
      if (!str) return '';
      return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    // Bootstrap app
    window.onload = init;
  </script>
</body>
</html>`;
}

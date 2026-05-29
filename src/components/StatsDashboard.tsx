import React, { useState } from 'react';
import { Users, UserCheck, Star, Sparkles, Check, Search, Calendar, ChevronRight } from 'lucide-react';
import { Attendee } from '../types';

interface StatsDashboardProps {
  attendees: Attendee[];
  isDemoMode: boolean;
  onCheckinToggle: (id: string, current: boolean) => void;
  onSeedDemo: () => void;
  onAddTabNavigate: () => void;
}

export default function StatsDashboard({
  attendees,
  isDemoMode,
  onCheckinToggle,
  onSeedDemo,
  onAddTabNavigate
}: StatsDashboardProps) {
  const [deskSearch, setDeskSearch] = useState('');

  // 1. Math Statistics
  const total = attendees.length;
  const checkedInCount = attendees.filter((a) => a.checked_in).length;
  const checkedInPercent = total > 0 ? Math.round((checkedInCount / total) * 100) : 0;

  const vips = attendees.filter((a) => a.ticket_type === 'VIP' || a.ticket_type === 'Speaker');
  const vipsCount = vips.length;
  const vipsChecked = vips.filter((a) => a.checked_in).length;

  const attendingCount = attendees.filter((a) => a.rsvp_status === 'Attending').length;
  const tentativeCount = attendees.filter((a) => a.rsvp_status === 'Tentative').length;
  const declinedCount = attendees.filter((a) => a.rsvp_status === 'Declined').length;

  // Filter Search for Gate Check-InDesk
  const matchedDesk = deskSearch.trim()
    ? attendees.filter(
        (a) =>
          a.full_name.toLowerCase().includes(deskSearch.toLowerCase()) ||
          a.email.toLowerCase().includes(deskSearch.toLowerCase())
      )
    : attendees.slice(0, 5); // Default to latest 5 attendees if search is empty

  // Pending attendees for bottom quick tracker assistant
  const pendingAttendees = attendees.filter((a) => !a.checked_in);

  return (
    <div id="stats-dashboard-container" className="space-y-8 font-sans">
      {/* Warning alert if offline */}
      {isDemoMode && (
        <div id="demo-mode-alert" className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-850 text-xs sm:text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="text-lg">⚠️</span>
            <div>
              <strong className="font-bold">របៀបសាកល្បងលក្ខណៈ Sandbox ក្នុងកុំព្យូទ័រ៖</strong> រាល់ការកែប្រែត្រូវបានរក្សាទុកតែនៅក្នុងកម្មវិធីរុករករបស់អ្នកប៉ុណ្ណោះ។ បំពេញព័ត៌មានសម្ងាត់ Supabase ក្នុងផ្ទាំង <strong>ការកំណត់ការតភ្ជាប់</strong> ដើម្បីរក្សាទុកក្នុងប្រព័ន្ធពពក។
            </div>
          </div>
          <button
            onClick={onSeedDemo}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold select-none shadow-sm shrink-0 transition duration-150 cursor-pointer"
          >
            ⚡ បង្កើតទិន្នន័យគំរូ
          </button>
        </div>
      )}

      {/* Grid Stats */}
      <div id="stats-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card: Total Registered */}
        <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs flex flex-col justify-between transition hover:shadow-md duration-200">
          <div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">ចំនួនចុះឈ្មោះសរុប</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <h3 id="stat-val-total" className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight mt-3">{total}</h3>
          </div>
          <p className="text-xs text-slate-500 mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span>ចំនួនកៅអីរំពឹងទុក</span>
            <span className="font-semibold text-slate-700">កម្រិតលីមីត ១០០%</span>
          </p>
        </div>

        {/* Card: Checked In */}
        <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs flex flex-col justify-between transition hover:shadow-md duration-200">
          <div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">បានបញ្ជាក់វត្តមាន (Checked In)</span>
              <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-3">
              <h3 id="stat-val-checked" className="text-3xl sm:text-4xl font-extrabold text-green-600 tracking-tight">{checkedInCount}</h3>
              <span id="stat-val-pct" className="text-sm font-semibold text-slate-500">/ {total} <span className="text-xs font-normal text-slate-400">({checkedInPercent}%)</span></span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                id="stat-pct-bar"
                className="bg-green-500 h-full rounded-full transition-all duration-500 animate-pulse"
                style={{ width: `${checkedInPercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Card: VIPs & Speakers */}
        <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs flex flex-col justify-between transition hover:shadow-md duration-200">
          <div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">ភ្ញៀវកិត្តិយស និង វាគ្មិន</span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                <Star className="w-4 h-4" />
              </div>
            </div>
            <h3 id="stat-val-vip" className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight mt-3">{vipsCount}</h3>
          </div>
          <p className="text-xs text-slate-500 mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span>បានវត្តមានរួចរាល់៖</span>
            <span className="font-semibold text-purple-700">{vipsChecked} / {vipsCount} នាក់</span>
          </p>
        </div>

        {/* Card: RSVP booking */}
        <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-xs transition hover:shadow-md duration-200">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-3">ស្ថានភាពការឆ្លើយតប (RSVP Status)</span>
          <div className="space-y-2 mt-1">
            <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-50">
              <span className="text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> បានបញ្ជាក់ (Confirmed):
              </span>
              <strong id="stat-val-rsvp-yes" className="text-slate-800 font-bold font-mono">{attendingCount}</strong>
            </div>
            <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-50">
              <span className="text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> នៅស្ទាក់ស្ទើរ (Tentative):
              </span>
              <strong id="stat-val-rsvp-maybe" className="text-slate-800 font-bold font-mono">{tentativeCount}</strong>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span> បានបដិសេធ (Declined):
              </span>
              <strong id="stat-val-rsvp-no" className="text-slate-800 font-bold font-mono">{declinedCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Main Core split actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live gate seat list */}
        <div id="desk-check-box" className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs lg:col-span-2">
          <h4 className="font-bold text-slate-900 text-base sm:text-lg mb-1 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" /> 🚀 បញ្ជរកត់ត្រាវត្តមានរហ័ស (Gate Check-In)
          </h4>
          <p className="text-xs text-slate-500 mb-5">
            ស្វែងរកឈ្មោះ ឬអ៊ីមែលអ្នកចូលរួមខាងក្រោម ដើម្បីបញ្ជាក់វត្តមានចូលរួមកម្មវិធីបានភ្លាមៗ។
          </p>
          <div className="relative">
            <input
              id="desk-search"
              type="text"
              value={deskSearch}
              onChange={(e) => setDeskSearch(e.target.value)}
              placeholder="វាយបញ្ចូលឈ្មោះ ឬអ៊ីមែលអ្នកចូលរួមនៅទីនេះ..."
              className="w-full pl-10 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
            />
            <Search className="absolute left-3.5 top-3.5 text-slate-400 w-4 h-4" />
          </div>

          <div id="desk-results" className="mt-6 space-y-3 max-h-[320px] overflow-y-auto pr-1">
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">
              {deskSearch.trim() ? `លទ្ធផលនៃការស្វែងរក (${matchedDesk.length})` : 'អ្នកចុះឈ្មោះថ្មីៗ'}
            </div>

            {matchedDesk.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs sm:text-sm border border-dashed border-slate-150 rounded-xl bg-slate-50/50">
                គ្មានទិន្នន័យដែលត្រូវគ្នានោះឡើយ។ សូមចុះឈ្មោះអ្នកចូលរួមថ្មីដើម្បីចាប់ផ្តើម!
              </div>
            ) : (
              matchedDesk.map((a) => {
                let badgeClass = 'bg-slate-100 text-slate-600';
                if (a.ticket_type === 'VIP') badgeClass = 'bg-purple-150 text-purple-750 border-purple-250';
                if (a.ticket_type === 'Speaker') badgeClass = 'bg-indigo-150 text-indigo-850';
                if (a.ticket_type === 'Staff') badgeClass = 'bg-emerald-100 text-emerald-700';

                return (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between border border-slate-100 bg-slate-50/40 rounded-xl p-3.5 hover:border-indigo-100 transition-all gap-4 animate-in fade-in duration-100"
                  >
                    <div>
                      <div className="font-semibold text-xs sm:text-sm text-slate-900 flex items-center gap-2">
                        {a.full_name}
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border border-transparent ${badgeClass}`}>
                          {a.ticket_type === 'General' ? 'ទូទៅ / General' : a.ticket_type === 'VIP' ? 'កិត្តិយស / VIP' : a.ticket_type === 'Speaker' ? 'វាគ្មិន / Speaker' : 'បុគ្គលិក / Staff'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">{a.email}</div>
                    </div>

                    <button
                      onClick={() => onCheckinToggle(a.id, a.checked_in)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all select-none shadow-xs cursor-pointer ${
                        a.checked_in
                          ? 'bg-green-100 hover:bg-green-200 text-green-700'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md'
                      }`}
                    >
                      {a.checked_in ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> បានបញ្ចូលវត្តមាន
                        </>
                      ) : (
                        <>
                          បញ្ជាក់វត្តមានចូលរួុម <ChevronRight className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Beautiful Cobalt Blue / Indigo Action Card matching 'Registration Desk' style */}
        <div className="bg-indigo-900 rounded-xl p-6 text-white shadow-lg flex flex-col justify-between relative overflow-hidden transition hover:shadow-xl duration-200 min-h-[320px]">
          <div className="relative z-10 space-y-4">
            <h4 className="font-bold text-base sm:text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-300" /> 📋 បញ្ជរចុះឈ្មោះកម្មវិធី
            </h4>
            <p className="text-xs text-indigo-100 leading-relaxed md:leading-loose">
              ផ្ទាំងគ្រប់គ្រងរដ្ឋបាលនេះត្រូវបានបង្កើតឡើងសម្រាប់សម្រួលដល់ប្រតិបត្តិការត្រួតពិនិត្យវត្តមាន ចែកជើងសំបុត្រ និងផ្ទៀងផ្ទាត់ទិន្នន័យដោយផ្ទាល់ក្នុងល្បឿនលឿន។
            </p>

            <ul className="text-[11px] text-indigo-200 space-y-2.5 list-none pl-0">
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 text-xs">✦</span>
                <span>ប្រព័ន្ធដំណើរការលឿនរហ័ស ទប់ទល់ការសម្រុកចូល (Check-In) បានយ៉ាងរលូន។</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 text-xs">✦</span>
                <span>មូលដ្ឋានទិន្នន័យមានសុវត្ថិភាពខ្ពស់ ការពារការចុះឈ្មោះអ៊ីមែលជាន់គ្នា។</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 flex flex-col gap-2.5 pt-6 border-t border-indigo-850">
            {isDemoMode && (
              <button
                onClick={onSeedDemo}
                className="w-full py-2.5 bg-indigo-805 hover:bg-indigo-800 text-indigo-100 hover:text-white rounded-lg text-xs font-bold transition duration-150 border border-indigo-750 cursor-pointer"
              >
                🔌 ទាញទិន្នន័យគំរូមកសាកល្បង
              </button>
            )}
            <button
              onClick={onAddTabNavigate}
              className="w-full py-2.5 bg-white text-indigo-950 hover:bg-indigo-50 rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              ➕ ចុះឈ្មោះកៅអីថ្មីនៅទីនេះ
            </button>
          </div>

          {/* Decorative design elements */}
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-indigo-850 rounded-full opacity-20"></div>
          <div className="absolute -top-12 -left-12 w-28 h-28 bg-indigo-850 rounded-full opacity-10"></div>
        </div>
      </div>

      {/* របារយល់ព្រមវត្តមានរហ័សនៅផ្នែកខាងក្រោម (Bottom Attendance Quick-Approval Panel) */}
      <div id="bottom-quick-approval-panel" className="bg-white border-2 border-indigo-100 rounded-2xl p-6 shadow-xs space-y-4 transition duration-150">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-50 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">
              ជំនួយការបញ្ជាក់វត្តមានរហ័សផ្នែកខាងក្រោម (Quick Attendance Tracker Assistant)
            </h4>
          </div>
          <p className="text-xs text-indigo-700 font-bold bg-indigo-50 px-3 py-1.5 rounded-full">
            មាន {pendingAttendees.length} នាក់ទៀតមិនទាន់បញ្ជាក់វត្តមាន (Pending)
          </p>
        </div>

        {pendingAttendees.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs sm:text-sm border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            🎉 អបអរសាទរ! អ្នកចូលរួមទាំងអស់ទទួលបានការកត់ត្រាវត្តមានរួចរាល់ហើយ។ (All attendees have checked in!)
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingAttendees.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-150 rounded-xl hover:border-indigo-200 hover:bg-slate-100/50 transition-all duration-150"
              >
                <div>
                  <div className="font-bold text-xs sm:text-sm text-slate-800">{a.full_name}</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">{a.email}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-100 rounded font-bold uppercase">
                      {a.ticket_type === 'General' ? 'សំបុត្រធម្មតា' : a.ticket_type === 'VIP' ? 'សំបុត្រ VIP' : a.ticket_type === 'Speaker' ? 'វាគ្មិន' : 'បុគ្គលិក'}
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] bg-slate-100 text-slate-500 rounded font-bold">
                      {a.rsvp_status === 'Attending' ? 'ចូលរួម' : a.rsvp_status === 'Tentative' ? 'ប្រហែល' : 'បដិសេធ'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onCheckinToggle(a.id, false)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-lg shadow-sm transition duration-150 flex items-center gap-1 cursor-pointer select-none"
                >
                  <Check className="w-4 h-4" /> យល់ព្រមវត្តមាន
                </button>
              </div>
            ))}
            {pendingAttendees.length > 4 && (
              <div className="md:col-span-2 text-center text-xs text-slate-400 pt-2 font-medium">
                ... និងមាន {pendingAttendees.length - 4} នាក់ផ្សេងទៀត។ សូមប្រើបញ្ជរកត់ត្រាវត្តមានរហ័សខាងលើ ឬ បញ្ជីឈ្មោះដើម្បីបញ្ជាក់វត្តមានបន្ថែម!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Trash2, AlertCircle, Filter, Check, X, ClipboardCheck, Search, Users } from 'lucide-react';
import { Attendee } from '../types';

interface AttendeeListProps {
  attendees: Attendee[];
  onCheckinToggle: (id: string, current: boolean) => void;
  onDeleteAttendee: (id: string) => void;
  onClearAll: () => void;
}

export default function AttendeeList({
  attendees,
  onCheckinToggle,
  onDeleteAttendee,
  onClearAll
}: AttendeeListProps) {
  const [search, setSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState<'ALL' | Attendee['ticket_type']>('ALL');
  const [checkedFilter, setCheckedFilter] = useState<'ALL' | 'CheckedIn' | 'Pending'>('ALL');

  // Filter attendees
  const filtered = attendees.filter((a) => {
    const matchesSearch =
      !search.trim() ||
      a.full_name.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase()) ||
      (a.dietary_requirements && a.dietary_requirements.toLowerCase().includes(search.toLowerCase())) ||
      (a.phone && a.phone.toLowerCase().includes(search.toLowerCase()));

    const matchesTicket = ticketFilter === 'ALL' || a.ticket_type === ticketFilter;

    let matchesChecked = true;
    if (checkedFilter === 'CheckedIn') matchesChecked = a.checked_in;
    if (checkedFilter === 'Pending') matchesChecked = !a.checked_in;

    return matchesSearch && matchesTicket && matchesChecked;
  });

  const formatCheckinTime = (isoStr?: string | null) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div id="attendee-list-card" className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs font-sans">
      {/* Search and Filters Strip */}
      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white text-slate-700">
        <div className="relative flex-grow max-w-md">
          <input
            id="attendees-table-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះពេញ, អ៊ីមែល, របបអាហារ ឬលេខទូរស័ព្ទ..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
          <Search className="absolute left-3.5 top-3.5 text-slate-400 w-4 h-4" />
        </div>

        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 rounded-xl text-slate-700 shadow-xs">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              id="select-filter-ticket"
              value={ticketFilter}
              onChange={(e) => setTicketFilter(e.target.value as any)}
              className="text-xs font-semibold outline-none bg-transparent cursor-pointer text-slate-700 font-sans"
            >
              <option value="ALL">ប្រភេទសំបុត្រទាំងអស់</option>
              <option value="General">សំបុត្រធម្មតា</option>
              <option value="VIP">សំបុត្រ VIP</option>
              <option value="Speaker">វាគ្មិនកម្មវិធី</option>
              <option value="Staff">អ្នករៀបចំ / Staff</option>
            </select>
          </div>

          <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 rounded-xl text-slate-700 shadow-xs">
            <ClipboardCheck className="w-4 h-4 text-slate-400" />
            <select
              id="select-filter-checkin"
              value={checkedFilter}
              onChange={(e) => setCheckedFilter(e.target.value as any)}
              className="text-xs font-semibold outline-none bg-transparent cursor-pointer text-slate-700 font-sans"
            >
              <option value="ALL">ស្ថានភាពវត្តមានទាំងអស់</option>
              <option value="CheckedIn">បានបញ្ជាក់វត្តមាន</option>
              <option value="Pending">មិនទាន់បញ្ជាក់</option>
            </select>
          </div>

          <button
            onClick={onClearAll}
            className="px-4 py-2 border border-red-200 text-red-650 hover:bg-red-50 rounded-xl text-xs font-bold transition shrink-0 ml-auto sm:ml-0 shadow-xs cursor-pointer select-none"
          >
            សម្អាតទាំងអស់
          </button>
        </div>
      </div>

      {/* Table block */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 sticky top-0 select-none">
            <tr>
              <th scope="col" className="px-6 py-4">ឈ្មោះពេញរបស់អ្នកចូលរួម</th>
              <th scope="col" className="px-6 py-4">ប្រភេទសំបុត្រ & ស្ថានភាពឆ្លើយតប</th>
              <th scope="col" className="px-6 py-4">ស្ថានភាពវត្តមានចូលរួម</th>
              <th scope="col" className="px-6 py-4 hidden md:table-cell">ទំនាក់ទំនង និងរបបអាហារ</th>
              <th scope="col" className="px-6 py-4 text-right">សកម្មភាព</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-16 px-4">
                  <div className="flex flex-col items-center justify-center text-slate-400 gap-3">
                    <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 border border-slate-100">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-700">រកមិនឃើញទិន្នន័យនៃការចុះឈ្មោះឡើយ</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">សូមព្យាយាមវាយអក្សរស្វែងរក ឬប្តូរការចម្រោះផ្សេងទៀត។</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((a) => {
                let ticketStyle = 'bg-slate-100 text-slate-600 border-slate-200';
                if (a.ticket_type === 'VIP') {
                  ticketStyle = 'bg-indigo-50 text-indigo-700 border-indigo-100 text-[10px] font-bold uppercase tracking-tighter';
                } else if (a.ticket_type === 'Speaker') {
                  ticketStyle = 'bg-purple-100 text-purple-700 border-purple-200 text-[10px] font-bold uppercase tracking-tighter';
                } else {
                  ticketStyle = 'bg-slate-100 text-slate-600 border-slate-200 text-[10px] font-bold uppercase tracking-tighter';
                }

                let rsvpStyle = 'bg-green-150 text-green-700';
                if (a.rsvp_status === 'Tentative') rsvpStyle = 'bg-amber-100 text-amber-700';
                if (a.rsvp_status === 'Declined') rsvpStyle = 'bg-red-105 bg-red-50 text-red-700';

                return (
                  <tr key={a.id} className="hover:bg-slate-50/50 transition-colors group">
                    {/* Name block */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs uppercase shadow-xs shrink-0">
                          {a.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 text-xs sm:text-sm">{a.full_name}</div>
                          <div className="text-[10px] sm:text-xs text-slate-400 font-mono mt-0.5">{a.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Ticket tags */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex px-2 py-0.5 border rounded-md ${ticketStyle}`}>
                          {a.ticket_type === 'General' ? 'សំបុត្រធម្មតា' : a.ticket_type === 'VIP' ? 'សំបុត្រ VIP' : a.ticket_type === 'Speaker' ? 'វាគ្មិន' : 'បុគ្គលិក'}
                        </span>
                        <span className={`inline-flex px-1.5 py-0.5 text-[9px] font-semibold rounded ${rsvpStyle}`}>
                          {a.rsvp_status === 'Attending' ? 'ចូលរួម' : a.rsvp_status === 'Tentative' ? 'ប្រហែល' : 'បដិសេធ'}
                        </span>
                      </div>
                    </td>

                    {/* Check-In */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${a.checked_in ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        <span className="text-xs font-semibold text-slate-700">{a.checked_in ? 'បានមកដល់ចូលរួម' : 'កំពុងរង់ចាំ'}</span>
                        {a.checked_in && a.checked_in_at && (
                          <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                            (@ {formatCheckinTime(a.checked_in_at)})
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Contact & Dietary preferences */}
                    <td className="px-6 py-4 hidden md:table-cell">
                      <div className="text-xs text-slate-650 font-medium">{a.phone || <span className="text-slate-350">ไม่มีเบอร์โทร</span>}</div>
                      <div className="text-xs text-slate-400 font-sans mt-0.5 truncate max-w-[200px]" title={a.dietary_requirements}>
                        🥦 {a.dietary_requirements || <span className="text-slate-300 italic text-[11px]">របបអាហារធម្មតា</span>}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => onCheckinToggle(a.id, a.checked_in)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold select-none transition-all duration-150 cursor-pointer ${
                            a.checked_in
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs hover:shadow-sm'
                          }`}
                        >
                          {a.checked_in ? 'បដិសេធវត្តមានវិញ' : 'បញ្ជាក់វត្តមាន'}
                        </button>
                        <button
                          onClick={() => onDeleteAttendee(a.id)}
                          className="p-1.5 text-slate-450 hover:text-red-500 hover:bg-red-50 rounded-lg transition sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                          title=" Purge "
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <footer className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 font-medium select-none">
        <div>កំពុងបង្ហាញ {filtered.length} នាក់ ក្នុងចំណោមសរុប {attendees.length} នាក់ (Show Entries)</div>
        <div className="text-[10px] text-slate-400">Summit Event Registry Companion</div>
      </footer>
    </div>
  );
}

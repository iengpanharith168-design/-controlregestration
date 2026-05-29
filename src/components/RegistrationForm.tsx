import React, { useState } from 'react';
import { UserPlus, User, Mail, Phone, Ticket, CalendarCheck, HelpCircle, FileText, ArrowRight } from 'lucide-react';
import { Attendee } from '../types';

interface RegistrationFormProps {
  onRegister: (attendee: Omit<Attendee, 'id' | 'created_at'>) => Promise<boolean>;
  isSubmitting: boolean;
}

export default function RegistrationForm({ onRegister, isSubmitting }: RegistrationFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [ticketType, setTicketType] = useState<Attendee['ticket_type']>('General');
  const [rsvpStatus, setRsvpStatus] = useState<Attendee['rsvp_status']>('Attending');
  const [dietaryRequirements, setDietaryRequirements] = useState('');
  const [notes, setNotes] = useState('');
  const [checkedIn, setCheckedIn] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    const data: Omit<Attendee, 'id' | 'created_at'> = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      ticket_type: ticketType,
      rsvp_status: rsvpStatus,
      checked_in: checkedIn,
      checked_in_at: checkedIn ? new Date().toISOString() : null,
      dietary_requirements: dietaryRequirements.trim() || undefined,
      notes: notes.trim() || undefined
    };

    const success = await onRegister(data);
    if (success) {
      // Reset variables on success
      setFullName('');
      setEmail('');
      setPhone('');
      setTicketType('General');
      setRsvpStatus('Attending');
      setDietaryRequirements('');
      setNotes('');
      setCheckedIn(false);
    }
  };

  return (
    <div id="new-reg-card" className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden max-w-xl mx-auto font-sans">
      <div className="px-6 py-6 border-b border-slate-150 bg-slate-50 text-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 shadow-xs">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 id="new-reg-title" className="font-extrabold text-slate-800 text-base sm:text-lg">ទម្រង់ចុះឈ្មោះចូលរួមព្រឹត្តិការណ៍</h3>
            <p className="text-xs text-slate-500">ចុះឈ្មោះសមាជិកថ្មី និងបញ្ជាក់វត្តមានរហ័សភ្លាមៗ</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label htmlFor="form-fullName" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
            <User className="w-4 h-4 text-slate-400" /> គោត្តនាម និង នាមខ្លួន (ឈ្មោះពេញ) *
          </label>
          <input
            id="form-fullName"
            type="text"
            required
            placeholder="ឧទាហរណ៍៖ សុខ ជា"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
        </div>

        {/* Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="form-email" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
              <Mail className="w-4 h-4 text-slate-400" /> អាសយដ្ឋានអ៊ីមែល *
            </label>
            <input
              id="form-email"
              type="email"
              required
              placeholder="sok.chea@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 font-mono shadow-inner"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="form-phone" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
              <Phone className="w-4 h-4 text-slate-400" /> លេខទូរស័ព្ទទំនាក់ទំនង
            </label>
            <input
              id="form-phone"
              type="tel"
              placeholder="+855 12 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
            />
          </div>
        </div>

        {/* Ticket Type & RSVP status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="form-ticket" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
              <Ticket className="w-4 h-4 text-slate-400" /> ប្រភេទសំបុត្រ
            </label>
            <select
              id="form-ticket"
              value={ticketType}
              onChange={(e) => setTicketType(e.target.value as Attendee['ticket_type'])}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 text-slate-700 cursor-pointer font-sans"
            >
              <option value="General">សំបុត្រធម្មតា (General Admission)</option>
              <option value="VIP">សំបុត្រ VIP (ភ្ញៀវកិត្តិយស)</option>
              <option value="Speaker">វាគ្មិនកម្មវិធី (Event Speaker)</option>
              <option value="Staff">អ្នករៀបចំ / បុគ្គលិក (Staff/Organizer)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="form-rsvp" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
              <CalendarCheck className="w-4 h-4 text-slate-400" /> ស្ថានភាពឆ្លើយតបវត្តមាន
            </label>
            <select
              id="form-rsvp"
              value={rsvpStatus}
              onChange={(e) => setRsvpStatus(e.target.value as Attendee['rsvp_status'])}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 text-slate-700 cursor-pointer font-sans"
            >
              <option value="Attending">ចូលរួមច្បាស់លាស់ (Attending)</option>
              <option value="Tentative">ប្រហែលជាចូលរួម (Tentative)</option>
              <option value="Declined">បដិសេធ / មិនចូលរួម (Declined)</option>
            </select>
          </div>
        </div>

        {/* Dietary requirements */}
        <div className="space-y-1.5">
          <label htmlFor="form-diet" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
            <HelpCircle className="w-4 h-4 text-slate-400" /> តម្រូវការអាហារពិសេស (បើមាន)
          </label>
          <input
            id="form-diet"
            type="text"
            placeholder="ឧទាហរណ៍៖ អាហារបួស, អាឡែស៊ីសណ្តែកដី..."
            value={dietaryRequirements}
            onChange={(e) => setDietaryRequirements(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label htmlFor="form-notes" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
            <FileText className="w-4 h-4 text-slate-400" /> កំណត់ចំណាំរដ្ឋបាលបន្ថែម
          </label>
          <textarea
            id="form-notes"
            rows={2}
            placeholder="ព័ត៌មានបន្ថែមសម្រាប់អ្នកដឹកនាំកម្មវិធី កន្លែងអង្គុយពិសេស ពេលវេលាមកដល់..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
        </div>

        {/* Gate Check-in Toggler */}
        <div className="flex items-center gap-2.5 pt-2 select-none">
          <input
            id="form-checkedIn"
            type="checkbox"
            checked={checkedIn}
            onChange={(e) => setCheckedIn(e.target.checked)}
            className="w-4.5 h-4.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500 cursor-pointer"
          />
          <label htmlFor="form-checkedIn" className="text-xs sm:text-sm text-slate-600 font-bold select-none cursor-pointer">
            បញ្ជាក់វត្តមានភ្លាមៗនៅច្រកទ្វារក្រោយពេលចុះឈ្មោះរួច (Auto Check-In)
          </label>
        </div>

        {/* Submit */}
        <div className="pt-3">
          <button
            id="btn-form-submit"
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-sm hover:shadow-md hover:scale-[1.005] active:scale-[0.995] transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? 'កំពុងចុះឈ្មោះកក់កៅអី...' : 'យល់ព្រមចុះឈ្មោះចូលរួម'} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

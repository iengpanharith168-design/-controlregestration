import React, { useState } from 'react';
import { Database, Link2, LogOut, Info, Lock } from 'lucide-react';
import { SupabaseConfig } from '../types';

interface SupabaseConfigPanelProps {
  config: SupabaseConfig;
  isConnected: boolean;
  isVerifying: boolean;
  onSave: (url: string, key: string) => void;
  onReset: () => void;
}

export default function SupabaseConfigPanel({
  config,
  isConnected,
  isVerifying,
  onSave,
  onReset
}: SupabaseConfigPanelProps) {
  const [url, setUrl] = useState(config.supabaseUrl);
  const [key, setKey] = useState(config.supabaseAnonKey);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && key.trim()) {
      onSave(url.trim(), key.trim());
    }
  };

  return (
    <div id="supa-config-card" className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden max-w-xl mx-auto font-sans">
      <div className="px-6 py-6 border-b border-slate-150 bg-slate-50 text-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 shadow-xs">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 id="supa-card-title" className="font-extrabold text-slate-800 text-base sm:text-lg">ការតភ្ជាប់ប្រព័ន្ធទិន្នន័យ Supabase Pro</h3>
            <p className="text-xs text-slate-500">តភ្ជាប់ទៅកាន់ប្រព័ន្ធមូលដ្ឋានទិន្នន័យ PostgreSQL ពពកផ្ទាល់</p>
          </div>
        </div>

        <div>
          {isVerifying ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
              កំពុងផ្ទៀងផ្ទាត់ Schema...
            </span>
          ) : isConnected ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-700 rounded-full text-[11px] font-bold border border-green-200 shadow-xs">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span> បានភ្ជាប់ធម្មតា
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
              សាកល្បងលក្ខណៈ Sandbox ក្នុងកុំព្យូទ័រ
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="bg-indigo-50/50 border border-indigo-100 text-indigo-950 px-4 py-3.5 rounded-xl text-xs flex gap-2 w-full leading-relaxed shadow-xs">
          <Lock className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold text-indigo-900 block mb-0.5">ធានាសុវត្ថិភាពទិន្នន័យជាចម្បង</strong>
            ព័ត៌មានសម្ងាត់ Supabase URL និង API Key របស់អ្នកត្រូវបានរក្សាទុកតែនៅក្នុង LocalStorage នៃកម្មវិធីរុករករបស់អ្នកដោយសុវត្ថិភាពបំផុត។ គ្មានការបញ្ជូនទិន្នន័យចេញក្រៅឡើយ។
          </div>
        </div>

        {/* URL field */}
        <div className="space-y-1.5">
          <label htmlFor="supa-url" className="block text-[11px] font-bold text-slate-400 tracking-wider select-none uppercase">
            តំណភ្ជាប់គម្រោង Supabase Project URL
          </label>
          <input
            id="supa-url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isVerifying}
            placeholder="https://xxxxxxxxxxxxxxxxxxxx.supabase.co"
            className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
        </div>

        {/* API Key field */}
        <div className="space-y-1.5">
          <label htmlFor="supa-key" className="block text-[11px] font-bold text-slate-400 tracking-wider select-none uppercase">
            កូដសម្ងាត់គម្រោង Supabase Public Anon/Service Key
          </label>
          <input
            id="supa-key"
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            disabled={isVerifying}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3Mi..."
            className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all duration-150 shadow-inner"
          />
        </div>

        {/* Actions bar */}
        <div className="pt-3 flex flex-col sm:flex-row gap-3">
          {isConnected && (
            <button
              id="btn-supa-disconnect"
              type="button"
              onClick={() => {
                onReset();
                setUrl('');
                setKey('');
              }}
              className="px-4 py-2.5 border border-red-200 hover:bg-red-50 text-red-600 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 select-none"
            >
              <LogOut className="w-4 h-4 text-red-500" /> ផ្តាច់ការតភ្ជាប់
            </button>
          )}

          <button
            id="btn-supa-connect"
            type="submit"
            disabled={isVerifying || !url.trim() || !key.trim()}
            className="flex-grow px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
          >
            <Link2 className="w-4 h-4" />
            {isVerifying ? 'កំពុងផ្ទៀងផ្ទាត់តភ្ជាប់...' : 'បញ្ជាក់ការភ្ជាប់ទៅប្រព័ន្ធទិន្នន័យផ្ទាល់'}
          </button>
        </div>

        <div className="border-t border-slate-100 pt-5 mt-5 space-y-3">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
            <Info className="w-4 h-4 text-indigo-500" /> របៀបស្វែងរក និងទាញយកព័ត៌មានសម្ងាត់ API ពី Supabase៖
          </h4>
          <ol className="text-xs text-slate-500 list-decimal pl-4.5 space-y-1.5 leading-relaxed font-medium">
            <li>សូមចូលទៅកាន់គណនី <strong className="text-slate-700 font-bold">Supabase Workspace</strong> របស់អ្នក។</li>
            <li>ចុចលើប៊ូតុង <strong className="text-slate-700 font-bold">Settings (រូបសញ្ញាកង់ធ្មេញ)</strong> នៅផ្នែកខាងក្រោមនៃរបារចំហៀងខាងឆ្វេង។</li>
            <li>ជ្រើសរើសយកម៉ឺនុយ <strong className="text-slate-700 font-bold">API Page</strong> ក្រោមការកំណត់គម្រោង។</li>
            <li>ចម្លងយក <strong className="text-slate-700 font-bold">Project URL</strong> និង <strong className="text-slate-700 font-bold">anon public key</strong> រួចយកមកបិទភ្ជាប់ក្នុងទម្រង់ខាងលើជាការស្រេច។</li>
          </ol>
        </div>
      </form>
    </div>
  );
}

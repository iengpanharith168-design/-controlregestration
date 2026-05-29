import React, { useState } from 'react';
import { FileCode, Download, Clipboard, Check, Database, Copy, ArrowRight } from 'lucide-react';
import { generatePostgreSQL, generateHTML } from '../utils/generateCode';
import { SupabaseConfig } from '../types';

interface ExportPanelProps {
  config: SupabaseConfig;
}

export default function ExportPanel({ config }: ExportPanelProps) {
  const [copiedPostgres, setCopiedPostgres] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  const postgresCode = generatePostgreSQL();
  const htmlCode = generateHTML(config.supabaseUrl, config.supabaseAnonKey);

  const handleCopyPostgres = () => {
    navigator.clipboard.writeText(postgresCode);
    setCopiedPostgres(true);
    setTimeout(() => setCopiedPostgres(false), 2000);
  };

  const handleCopyHtml = () => {
    navigator.clipboard.writeText(htmlCode);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2000);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlCode], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'index.html');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="export-panel-cards" className="grid grid-cols-1 lg:grid-cols-2 gap-8 font-sans">
      {/* 1. POSTGRES SQL BLOCK */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between transition hover:shadow-sm duration-200">
        <div>
          <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between animate-none">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              <span className="font-extrabold text-xs sm:text-sm tracking-tight">១. ស្គ្រីបបង្កើតតារាងមូលដ្ឋានទិន្នន័យ (SQL Script)</span>
            </div>
            <button
              onClick={handleCopyPostgres}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 rounded-lg border border-slate-750 transition flex items-center gap-1.5 cursor-pointer shadow-xs select-none"
            >
              {copiedPostgres ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-400" /> បានចម្លង!
                </>
              ) : (
                <>
                  <Clipboard className="w-3.5 h-3.5" /> ចម្លង SQL
                </>
              )}
            </button>
          </div>
          <div className="p-4.5 bg-slate-50 border-b border-slate-100 text-xs text-slate-500 leading-relaxed font-semibold">
            សូមដំណើរការស្គ្រីបនេះនៅក្នុង <strong className="text-slate-800">Supabase SQL Editor</strong> របស់អ្នក ដើម្បីបង្កើតតារាងសម្រាប់ការកត់ត្រា និងកំណត់ច្បាប់សុវត្ថិភាព RLS ភ្លាមៗ។
          </div>
          <div className="p-4 overflow-x-auto max-h-[350px] bg-slate-950 text-slate-350 font-mono text-[11.5px] select-all leading-relaxed whitespace-pre scrollbar-thin rounded-b-lg border-t border-slate-900">
            {postgresCode}
          </div>
        </div>
        <div className="p-4.5 bg-slate-50 border-t border-slate-150 text-xs text-slate-400 font-semibold">
          ● រួមបញ្ចូលទាំងការបង្កើតតារាង, UNIQUE constraint, និងច្បាប់សុវត្ថិភាពទិន្នន័យ (Row Level Security - RLS)។
        </div>
      </div>

      {/* 2. STANDALONE HTML CARD */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between transition hover:shadow-sm duration-200">
        <div>
          <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <span className="font-extrabold text-xs sm:text-sm tracking-tight">២. កូដសម្រាប់ទំព័រឯកត្តកម្មវិធី (Single HTML File)</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyHtml}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 rounded-lg border border-slate-755 transition flex items-center gap-1.5 cursor-pointer shadow-xs select-none"
              >
                {copiedHtml ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-400" /> បានចម្លង!
                  </>
                ) : (
                  <>
                    <Clipboard className="w-3.5 h-3.5" /> ចម្លងកូដទាំងមូល
                  </>
                )}
              </button>
              <button
                onClick={handleDownloadHtml}
                className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg border border-indigo-500 hover:shadow-sm transition cursor-pointer"
                title="ទាញយកឯកសារ index.html ដោយផ្ទាល់"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="p-4.5 bg-slate-50 border-b border-slate-100 text-xs text-slate-500 leading-relaxed font-semibold">
            ទម្រង់កូដមួយឯកសាររួមបញ្ចូលគ្នាតែមួយ (Single-file html) ដោយប្រើប្រាស់ Tailwind CSS CDN និង Supabase Client SDK។
            {config.supabaseUrl && config.supabaseAnonKey ? (
              <span className="text-green-600 font-extrabold block mt-2">
                ✦ ព័ត៌មានសម្ងាត់ Supabase របស់អ្នកត្រូវបានបំពេញបន្ថែមនៅក្នុងកូដនេះដោយស្វ័យប្រវត្តរួចរាល់! អ្នកអាចយកទៅប្រើប្រាស់បានភ្លាម។
              </span>
            ) : (
              <span className="text-amber-600 font-bold block mt-2">
                ⚠️ សូមបំពេញការតភ្ជាប់ Supabase នៅក្នុងម៉ឺនុយការកំណត់ជាមុនសិន ដើម្បីទទួលបានកូដដែលរួមបញ្ចូលទាំងគណនីរបស់អ្នកស្រេច។
              </span>
            )}
          </div>
          <div className="p-4 overflow-x-auto max-h-[350px] bg-slate-950 text-slate-400 font-mono text-[11.5px] select-all leading-relaxed whitespace-pre scrollbar-thin rounded-b-lg border-t border-slate-900">
            {htmlCode}
          </div>
        </div>
        <div className="p-4.5 bg-slate-50 border-t border-slate-150 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400 font-bold">ឯកសារទោល • Tailwind CDN • SupabaseJS Client</span>
          <button
            onClick={handleDownloadHtml}
            className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold shadow-xs hover:shadow-md hover:scale-[1.01] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-indigo-300" /> ទាញយកឯកសារ index.html
          </button>
        </div>
      </div>
    </div>
  );
}

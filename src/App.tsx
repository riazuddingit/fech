/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Search, Loader2, Code, FileText, LayoutTemplate, AlertCircle } from 'lucide-react';

export default function App() {
  const [url, setUrl] = useState('');
  const [format, setFormat] = useState<'html' | 'json' | 'text'>('html');
  const [removeScripts, setRemoveScripts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClean = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const apiUrl = `/api/v1/clean?url=${encodeURIComponent(url)}&format=${format}&remove_scripts=${removeScripts}`;
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || `Error: ${response.status} ${response.statusText}`);
      }

      if (format === 'json') {
        const data = await response.json();
        setResult(data);
      } else {
        const text = await response.text();
        setResult(text);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to process URL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <Shield size={20} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              AI Content Sanitizer
            </h1>
          </div>
          <div className="text-sm font-medium text-slate-500">
            Proxy Service v1.0
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Input Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
          <form onSubmit={handleClean} className="space-y-6">
            <div>
              <label htmlFor="url" className="block text-sm font-medium text-slate-700 mb-2">
                Target URL
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="url"
                  id="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-base"
                  placeholder="https://example.com/article"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 items-center">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Response Format</label>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFormat('html')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      format === 'html' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutTemplate size={16} />
                    HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('json')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      format === 'json' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Code size={16} />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('text')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      format === 'text' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText size={16} />
                    Text
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Options</label>
                <label className="flex items-center gap-2 cursor-pointer mt-2">
                  <input
                    type="checkbox"
                    checked={removeScripts}
                    onChange={(e) => setRemoveScripts(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                  />
                  <span className="text-sm text-slate-600">Remove Scripts (Security)</span>
                </label>
              </div>

              <div className="ml-auto mt-auto">
                <button
                  type="submit"
                  disabled={loading || !url}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Shield size={18} />
                      Clean Content
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-8 flex items-start gap-3 text-red-800">
            <AlertCircle className="shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-medium">Processing Failed</h3>
              <p className="text-sm mt-1 text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[600px]">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <h2 className="font-medium text-slate-800 flex items-center gap-2">
                <Code size={18} className="text-slate-500" />
                Sanitized Output
              </h2>
              {format === 'json' && result?.removed && (
                <div className="flex gap-3 text-xs font-medium">
                  <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md">
                    {result.removed.ads || 0} Ads Removed
                  </span>
                  <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md">
                    {result.removed.popups || 0} Popups Removed
                  </span>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-900 text-slate-300 font-mono text-sm">
              <pre className="whitespace-pre-wrap break-words">
                {typeof result === 'string' ? result : JSON.stringify(result, null, 2)}
              </pre>
            </div>
          </section>
        )}
        
        {/* Empty State */}
        {!result && !loading && !error && (
          <div className="text-center py-20 text-slate-500">
            <Shield size={48} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Ready to Sanitize</h3>
            <p className="max-w-md mx-auto">
              Enter a URL above to fetch, analyze, and clean web content using AI. 
              Intrusive elements like ads and popups will be automatically removed.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import ConversationTable from '@/components/ConversationTable';
import { ConversationSummary, Conversation, Lead, Message } from '@/types';

// ─── Login Form ────────────────────────────────────────────────────────────────

function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        onLogin();
      } else {
        setError('Invalid password');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-3">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-white">
              <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Enter your password to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Password <span className="text-gray-400 font-normal">(hint: password)</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 text-white py-2.5 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Checking…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Conversation Detail Slide-in Panel ───────────────────────────────────────

interface DetailPanelProps {
  conversationId: string;
  onClose: () => void;
}

function DetailPanel({ conversationId, onClose }: DetailPanelProps) {
  const [data, setData] = useState<{ conversation: Conversation; lead: Lead | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/admin/conversation/${conversationId}`);
        if (res.ok) {
          const json = await res.json() as { conversation: Conversation; lead: Lead | null };
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [conversationId]);

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-lg bg-white shadow-2xl flex flex-col h-full overflow-hidden">
        {/* Panel header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Conversation Detail</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {loading && (
          <div className="flex-1 flex items-center justify-center text-gray-400">Loading…</div>
        )}

        {data && (
          <div className="flex-1 overflow-y-auto">
            {/* Lead summary */}
            {data.lead && (
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">Name</span>
                    <p className="font-medium text-gray-900">{data.lead.name ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Email</span>
                    <p className="font-medium text-gray-900">{data.lead.email ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Company</span>
                    <p className="font-medium text-gray-900">{data.lead.company ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Budget</span>
                    <p className="font-medium text-gray-900">{data.lead.budget_range ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Timeline</span>
                    <p className="font-medium text-gray-900">{data.lead.timeline ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Lead Score</span>
                    <p className={`font-bold text-lg ${(data.lead.score ?? 0) >= 60 ? 'text-green-600' : 'text-yellow-600'}`}>
                      {data.lead.score ?? '—'}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-500">CRM Synced</span>
                    <p className="font-medium text-gray-900">{data.lead.sent_to_crm ? '✅ Yes' : '⏳ Pending'}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-500">AI Cost (kie.ai)</span>
                    <p className="font-medium text-gray-900 font-mono">
                      {data.conversation.cost_usd
                        ? (data.conversation.cost_usd < 0.01
                            ? `$${Number(data.conversation.cost_usd).toFixed(4)}`
                            : `$${Number(data.conversation.cost_usd).toFixed(3)}`)
                        : '—'}
                      {(data.conversation.input_tokens || data.conversation.output_tokens) && (
                        <span className="text-gray-400 text-xs ml-2 font-sans">
                          ({(data.conversation.input_tokens ?? 0).toLocaleString()} in / {(data.conversation.output_tokens ?? 0).toLocaleString()} out tokens)
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-500">Project</span>
                    <p className="font-medium text-gray-900">{data.lead.project_description ?? '—'}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Chat transcript */}
            <div className="px-6 py-4 flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Chat Transcript</h3>
              {(data.conversation.messages as Message[])
                .filter((m) => m.role !== 'system')
                .map((msg, i) => {
                  // Strip QUALIFICATION_COMPLETE from display
                  const marker = msg.content.indexOf('QUALIFICATION_COMPLETE');
                  const displayContent = marker !== -1 ? msg.content.slice(0, marker).trim() : msg.content;
                  if (!displayContent) return null;

                  return (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {displayContent}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Admin Dashboard ─────────────────────────────────────────────────────

export default function AdminPage() {
  const [isAuthed, setIsAuthed] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState({ minScore: '', maxScore: '', from: '', to: '' });

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.minScore) params.set('minScore', filters.minScore);
      if (filters.maxScore) params.set('maxScore', filters.maxScore);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);

      const res = await fetch(`/api/admin/conversations?${params.toString()}`);
      if (res.ok) {
        const data = await res.json() as { conversations: ConversationSummary[] };
        setConversations(data.conversations);
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (isAuthed) {
      fetchConversations();
    }
  }, [isAuthed, fetchConversations]);

  if (!isAuthed) {
    return <LoginForm onLogin={() => setIsAuthed(true)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Lead Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">{conversations.length} conversations</p>
          </div>
          <a href="/" className="text-sm text-blue-600 hover:underline">← Back to chat</a>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Min Score</label>
              <input
                type="number"
                min="0"
                max="100"
                value={filters.minScore}
                onChange={(e) => setFilters((f) => ({ ...f, minScore: e.target.value }))}
                placeholder="0"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Max Score</label>
              <input
                type="number"
                min="0"
                max="100"
                value={filters.maxScore}
                onChange={(e) => setFilters((f) => ({ ...f, maxScore: e.target.value }))}
                placeholder="100"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From Date</label>
              <input
                type="date"
                value={filters.from}
                onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To Date</label>
              <input
                type="date"
                value={filters.to}
                onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={fetchConversations}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Apply Filters
            </button>
            <button
              onClick={() => setFilters({ minScore: '', maxScore: '', from: '', to: '' })}
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading conversations…</div>
        ) : (
          <ConversationTable conversations={conversations} onRowClick={setSelectedId} />
        )}
      </div>

      {/* Detail panel */}
      {selectedId && (
        <DetailPanel conversationId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

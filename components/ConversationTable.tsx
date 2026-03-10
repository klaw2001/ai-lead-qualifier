'use client';

import { useState } from 'react';
import { ConversationSummary } from '@/types';

interface ConversationTableProps {
  conversations: ConversationSummary[];
  onRowClick: (id: string) => void;
}

type SortKey = 'created_at' | 'lead_name' | 'lead_email' | 'score' | 'status' | 'cost_usd';

function formatCost(cost: number | null): string {
  if (!cost || cost === 0) return '—';
  return cost < 0.01 ? `$${cost.toFixed(4)}` : `$${cost.toFixed(3)}`;
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-gray-400">—</span>;

  const color =
    score >= 60
      ? 'bg-green-100 text-green-800'
      : score >= 30
      ? 'bg-yellow-100 text-yellow-800'
      : 'bg-red-100 text-red-800';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${color}`}>
      {score}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'qualified'
      ? 'bg-green-100 text-green-700'
      : status === 'in_progress'
      ? 'bg-blue-100 text-blue-700'
      : 'bg-gray-100 text-gray-600';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${color}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

export default function ConversationTable({ conversations, onRowClick }: ConversationTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortAsc, setSortAsc] = useState(false);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  const sorted = [...conversations].sort((a, b) => {
    let aVal: string | number | null = a[sortKey] ?? '';
    let bVal: string | number | null = b[sortKey] ?? '';

    if (sortKey === 'score') {
      aVal = a.score ?? -1;
      bVal = b.score ?? -1;
    }
    if (sortKey === 'cost_usd') {
      aVal = a.cost_usd ?? -1;
      bVal = b.cost_usd ?? -1;
    }

    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortAsc ? cmp : -cmp;
  });

  const headers: { key: SortKey; label: string }[] = [
    { key: 'created_at', label: 'Date' },
    { key: 'lead_name', label: 'Name' },
    { key: 'lead_email', label: 'Email' },
    { key: 'score', label: 'Score' },
    { key: 'status', label: 'Status' },
    { key: 'cost_usd', label: 'Cost' },
  ];

  if (conversations.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-lg">No conversations yet</p>
        <p className="text-sm mt-1">Leads will appear here once users start chatting</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {headers.map(({ key, label }) => (
              <th
                key={key}
                onClick={() => handleSort(key)}
                className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-900 select-none"
              >
                <span className="flex items-center gap-1">
                  {label}
                  {sortKey === key ? (
                    <span className="text-blue-500">{sortAsc ? '↑' : '↓'}</span>
                  ) : (
                    <span className="text-gray-300">↕</span>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {sorted.map((conv) => (
            <tr
              key={conv.id}
              onClick={() => onRowClick(conv.id)}
              className="hover:bg-blue-50 cursor-pointer transition-colors duration-100"
            >
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                {new Date(conv.created_at).toLocaleString()}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {conv.lead_name ?? <span className="text-gray-400 italic">Unknown</span>}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                {conv.lead_email ?? <span className="text-gray-400 italic">—</span>}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <ScoreBadge score={conv.score} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <StatusBadge status={conv.status} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                {formatCost(conv.cost_usd)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

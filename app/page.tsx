'use client';

import { useState, useEffect, useRef } from 'react';
import ChatMessage, { TypingIndicator } from '@/components/ChatMessage';
import ChatInput from '@/components/ChatInput';
import { Message, ChatResponse, LeadData } from '@/types';

const GREETING: Message = {
  role: 'assistant',
  content:
    "Hi there! 👋 I'm here to help you get started. I'll ask a few quick questions to understand your needs so we can connect you with the right person.\n\nTo kick things off — what can we help you with today?",
};

interface QualificationResult {
  leadData: LeadData;
  score: number;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [qualificationResult, setQualificationResult] = useState<QualificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  async function handleSend(text: string) {
    if (isLoading || qualificationResult) return;

    const userMessage: Message = { role: 'user', content: text };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);
    setError(null);

    try {
      // Only send user/assistant messages (system handled server-side)
      const apiMessages = updatedMessages.filter((m) => m.role !== 'system');

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          messages: apiMessages,
        }),
      });

      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? 'Request failed');
      }

      const data = (await res.json()) as ChatResponse;

      setConversationId(data.conversationId);

      const aiMessage: Message = { role: 'assistant', content: data.reply };
      setMessages((prev) => [...prev, aiMessage]);

      if (data.qualificationComplete && data.leadData && data.score !== undefined) {
        setQualificationResult({ leadData: data.leadData, score: data.score });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="flex-shrink-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223zM8.25 10.875a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25zM10.875 12a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875-1.125a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h1 className="font-semibold text-base">AI Lead Qualifier</h1>
            <p className="text-blue-100 text-xs">Powered by GPT-4o</p>
          </div>
          <a
            href="/admin"
            className="ml-auto text-xs text-blue-100 hover:text-white border border-white/30 hover:border-white/60 rounded-lg px-3 py-1.5 transition-colors"
          >
            Admin
          </a>
        </div>
      </header>

      {/* Chat messages area */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-3">
          {messages.map((msg, i) => (
            <ChatMessage key={i} message={msg} />
          ))}

          {isLoading && <TypingIndicator />}

          {error && (
            <div className="text-center">
              <p className="text-sm text-red-500 bg-red-50 rounded-lg px-4 py-2 inline-block">
                {error}
              </p>
            </div>
          )}

          {/* Scroll anchor */}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Qualification result card */}
      {qualificationResult && (
        <div className="flex-shrink-0 border-t border-gray-200 bg-white">
          <div className="max-w-2xl mx-auto px-4 py-5">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-white">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-green-800 text-sm">Thank you!</p>
                  <p className="text-green-700 text-xs mt-0.5">
                    Thanks, {qualificationResult.leadData.name?.split(' ')[0] || 'there'}! We&apos;ll review your details and be in touch at{' '}
                    <strong>{qualificationResult.leadData.email}</strong> shortly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Input area — hidden after qualification */}
      {!qualificationResult && (
        <div className="flex-shrink-0 max-w-2xl w-full mx-auto">
          <ChatInput onSend={handleSend} disabled={isLoading} />
        </div>
      )}
    </div>
  );
}

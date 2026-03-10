'use client';

import { Message } from '@/types';

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  // Strip the QUALIFICATION_COMPLETE marker and JSON from displayed AI messages
  let displayContent = message.content;
  const markerIndex = displayContent.indexOf('QUALIFICATION_COMPLETE');
  if (markerIndex !== -1) {
    displayContent = displayContent.slice(0, markerIndex).trim();
    // If the AI adds a closing sentence after JSON, this handles it
    if (!displayContent) {
      displayContent = 'Great, I have everything I need! Your information has been saved. ✓';
    }
  }

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`
          max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed break-words
          ${isUser
            ? 'bg-blue-600 text-white rounded-br-sm'
            : 'bg-gray-100 text-gray-900 rounded-bl-sm'
          }
        `}
      >
        {/* Preserve newlines from AI responses */}
        {displayContent.split('\n').map((line, i) => (
          <span key={i}>
            {line}
            {i < displayContent.split('\n').length - 1 && <br />}
          </span>
        ))}
      </div>
    </div>
  );
}

// Animated typing indicator shown while AI is generating
export function TypingIndicator() {
  return (
    <div className="flex w-full justify-start">
      <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

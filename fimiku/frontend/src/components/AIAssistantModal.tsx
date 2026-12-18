
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send } from 'lucide-react';
import { api } from '@/lib/api';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Message = {
  sender: 'user' | 'ai';
  text: string;
};

export default function AIAssistantModal({
  isOpen,
  onClose,
}: AIAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: "Hello, welcome to Fimiku! I'm your AI assistant. You can ask me about Fimiku products, technology, education, science, coding, general knowledge or almost anything else. How can I help you today?",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'What is best for a 4-month teething baby?',
    'Explain artificial intelligence simply.',
    'Can Fimiku silicone products be boiled?',
  ];

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: 'smooth',
      });
    }
  }, [messages, isOpen, loading]);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const userText = (textToSend ?? prompt).trim();

    if (!userText || loading) return;

    const previousHistory = messages
      .slice(-10)
      .map((message) => ({
        role: message.sender === 'user' ? 'user' : 'assistant',
        content: message.text,
      }));

    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: userText },
    ]);

    setPrompt('');
    setLoading(true);

    try {
      const res = await api.post(
        '/ai/assistant/',
        {
          prompt: userText,
          history: previousHistory,
        },
        {
          timeout: 30000,
        }
      );

      const reply = res.data?.reply;

      if (typeof reply !== 'string' || !reply.trim()) {
        throw new Error('The AI returned an empty response.');
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: reply.trim(),
        },
      ]);
    } catch (error: unknown) {
      console.error('Fimiku AI request failed:', error);

      let errorMessage =
        'Fimiku AI is temporarily unavailable. Please try again in a moment.';

      if (
        typeof error === 'object' &&
        error !== null &&
        'response' in error
      ) {
        const response = (
          error as {
            response?: {
              data?: {
                error?: string;
                detail?: string;
              };
            };
          }
        ).response;

        errorMessage =
          response?.data?.error ||
          response?.data?.detail ||
          errorMessage;
      } else if (
        error instanceof Error &&
        error.message.toLowerCase().includes('timeout')
      ) {
        errorMessage =
          'The AI is taking longer than expected. Please try again.';
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: errorMessage,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 animate-fade-in">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-xl shadow-floating flex flex-col h-[85vh] sm:h-[600px] overflow-hidden border border-fimiku-lightBorder pb-safe sm:pb-0">

        {/* Header */}
        <div className="p-4 sm:p-5 bg-fimiku-softLavender flex justify-between items-center border-b border-fimiku-lightBorder">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-fimiku-veryLightLavender rounded-2xl text-fimiku-cta border border-fimiku-lightPurple/40">
              <Sparkles className="w-5 h-5" />
            </div>

            <div>
              <h3 className="font-bold text-sm sm:text-base text-fimiku-darkText flex items-center gap-1.5">
                Fimiku AI Advisor
                <span className="bg-fimiku-cta text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  LIVE
                </span>
              </h3>

              <p className="text-[11px] text-fimiku-grayText">
                Your AI assistant for questions and Fimiku products
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-fimiku-grayText hover:text-fimiku-darkText rounded-full hover:bg-fimiku-veryLightLavender transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-fimiku-softLavender/60 text-sm">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.sender === 'user'
                  ? 'justify-end'
                  : 'justify-start'
              } animate-fade-in`}
            >
              <div
                className={`p-3.5 sm:p-4 rounded-2xl max-w-[85%] text-xs sm:text-sm whitespace-pre-line leading-relaxed ${
                  message.sender === 'user'
                    ? 'bg-fimiku-cta text-white rounded-tr-none shadow-sm'
                    : 'bg-white text-fimiku-darkText shadow-sm border border-fimiku-lightBorder rounded-tl-none'
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="p-3 bg-white rounded-2xl border border-fimiku-lightBorder text-xs text-fimiku-cta flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                Thinking of an answer...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2.5 bg-white border-t border-fimiku-lightBorder flex items-center gap-2 overflow-x-auto no-scrollbar">
          {quickPrompts.map((quickPrompt, index) => (
            <button
              key={index}
              onClick={() => handleSend(quickPrompt)}
              disabled={loading}
              className="px-3 py-1.5 bg-fimiku-veryLightLavender hover:bg-fimiku-lavenderCard text-fimiku-cta text-[11px] font-medium rounded-full border border-fimiku-lightPurple/40 whitespace-nowrap transition disabled:opacity-40"
            >
              {quickPrompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-fimiku-lightBorder flex items-center gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask me anything..."
            disabled={loading}
            className="flex-1 px-4 py-2.5 bg-fimiku-softLavender border border-fimiku-lightBorder rounded-full text-xs text-fimiku-darkText focus:outline-none focus:border-fimiku-primary"
          />

          <button
            onClick={() => handleSend()}
            disabled={loading || !prompt.trim()}
            aria-label="Send message"
            className="p-2.5 bg-fimiku-cta hover:bg-fimiku-primary text-white rounded-full transition disabled:opacity-40 shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

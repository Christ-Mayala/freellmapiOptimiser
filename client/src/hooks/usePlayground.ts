import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { ChatMessage, Conversation } from '@/types';
import type { UploadedFile } from '@/types';

export interface FallbackEntry {
  modelDbId: string;
  priority: number;
  enabled: boolean;
  platform: string;
  modelId: string;
  displayName: string;
  sizeLabel: string;
  keyCount: number;
}

export function usePlayground() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('auto');
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesStartRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations'],
    queryFn: () => apiFetch('/api/conversations').then(data => Array.isArray(data) ? data : []),
  });

  const { data: fallbackEntries = [] } = useQuery<FallbackEntry[]>({
    queryKey: ['fallback'],
    queryFn: () => apiFetch('/api/fallback').then(data => Array.isArray(data) ? data : []),
  });

  const availableModels = fallbackEntries.filter(e => e.keyCount > 0 && e.enabled);

  const loadMessages = async (convId: string) => {
    try {
      const msgs = await apiFetch<ChatMessage[]>(`/api/conversations/${convId}/messages`);
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch (e) {
      console.error(e);
      setMessages([]);
    }
    setUploadedFiles([]);
  };

  return {
    messages,
    setMessages,
    input,
    setInput,
    loading,
    setLoading,
    selectedModel,
    setSelectedModel,
    selectedMode,
    setSelectedMode,
    selectedPrompt,
    setSelectedPrompt,
    uploadedFiles,
    setUploadedFiles,
    messagesEndRef,
    messagesStartRef,
    scrollContainerRef,
    inputRef,
    abortControllerRef,
    conversations,
    fallbackEntries,
    availableModels,
    loadMessages,
  };
}

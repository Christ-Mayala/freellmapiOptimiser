import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { buildApiUrl } from '@/lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles } from 'lucide-react';
import ChatForm from '@/components/ChatForm';
import MessageList from '@/components/MessageList';
import { usePlayground } from '@/hooks/usePlayground';
import type { ChatMessage, UploadedFile } from '@/types';

export default function PlaygroundPage() {
  const { id } = useParams();
  const {
    messages, setMessages, input, setInput, loading, setLoading,
    selectedModel, setSelectedModel, messagesEndRef, messagesStartRef,
    inputRef, abortControllerRef, uploadedFiles, setUploadedFiles,
    availableModels, loadMessages, scrollContainerRef,
  } = usePlayground();

  useEffect(() => {
    setMessages([]);
    if (!id || id === 'new') {
      setUploadedFiles([]);
      setInput('');
    } else {
      loadMessages(id);
    }
  }, [id, loadMessages, setInput, setMessages, setUploadedFiles]);

  useEffect(() => {
    messagesEndRef?.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, messagesEndRef]);

  const handleSend = async () => {
    if (!input.trim() && uploadedFiles.length === 0) return;
    setLoading(true);
    const newMsg: ChatMessage = { role: 'user', content: input, files: uploadedFiles };
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setUploadedFiles([]);
    try {
      const res = await fetch(buildApiUrl('/v1/chat/completions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, newMsg].map((m: ChatMessage) => ({ role: m.role, content: m.content })) }),
      });
      const data = await res.json();
      const assistantMsg: ChatMessage = { role: 'assistant', content: data.choices?.[0]?.message?.content || 'Pas de réponse' };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStop = () => {
    abortControllerRef?.current?.abort();
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text');
    if (text.length > 500) {
      e.preventDefault();
      const file: UploadedFile = { id: crypto.randomUUID(), name: 'texte.md', type: 'text/markdown', size: new Blob([text]).size, text };
      setUploadedFiles(prev => [...prev, file]);
    }
  };

  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const fileId = crypto.randomUUID();
      const textTypes = ['text/plain', 'text/javascript', 'application/javascript', 'text/html', 'text/css', 'application/json', 'text/markdown', 'text/x-python', 'application/x-python', 'text/x-typescript', 'application/x-typescript'];
      const isTextFile = textTypes.includes(file.type) || /\.(txt|js|ts|jsx|tsx|py|html|css|json|md|csv|xml|yaml|yml)$/i.test(file.name);
      const isPDFFile = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

      if (isPDFFile) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target?.result as string,
            text: '[Extraction PDF désactivée]'
          }]);
        };
        reader.readAsDataURL(file);
      } else if (isTextFile) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            text: event.target?.result as string
          }]);
        };
        reader.readAsText(file);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target?.result as string
          }]);
        };
        reader.readAsDataURL(file);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="flex-1 flex flex-col w-full h-full bg-background relative overflow-hidden">
      <div className="flex items-center pl-14 pr-4 md:pr-6 py-2.5 bg-background/80 backdrop-blur-md border-b border-border/30 z-10 sticky top-0">
        <Select value={selectedModel} onValueChange={(v) => setSelectedModel(v ?? 'auto')}>
          <SelectTrigger className="w-[200px] md:w-[260px] bg-transparent border-0 shadow-none hover:bg-accent/40 transition-colors font-semibold text-sm rounded-xl h-9 px-3 gap-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover/95 backdrop-blur rounded-xl border-border/60 shadow-xl">
            <SelectItem value="auto">Automatique (secours)</SelectItem>
            {availableModels.map(m => (
              <SelectItem key={m.modelDbId} value={m.modelId}>
                <span className="flex items-center justify-between w-full gap-4">
                  <span className="font-semibold text-sm">{m.displayName}</span>
                  <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded bg-muted uppercase tracking-wider">{m.platform}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth pb-[160px]">
        <div ref={messagesStartRef} className="sr-only" />
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-primary/5 rounded-full blur-2xl scale-150" />
              <Sparkles className="size-10 text-primary/30 relative" />
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold mb-2 tracking-tight">Comment puis-je vous aider ?</h2>
            <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
              Commencez une nouvelle conversation.
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto w-full pt-6 px-4 md:px-6 flex flex-col gap-6 pb-8">
            <MessageList messages={messages} />
            {loading && (
              <div className="flex justify-start animate-fade-in w-full">
                <div className="flex gap-1.5 items-center h-5 px-1">
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} className="h-px" />
      </div>

      <ChatForm
        input={input}
        setInput={setInput}
        loading={loading}
        uploadedFiles={uploadedFiles}
        onSend={handleSend}
        onStop={handleStop}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        inputRef={inputRef}
        removeFile={removeFile}
        onFileUpload={handleFileUpload}
      />
    </div>
  );
}

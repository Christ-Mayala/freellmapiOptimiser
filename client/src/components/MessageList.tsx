import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Copy, Check, Pencil, User, Sparkles, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ErrorBoundary from '@/components/ErrorBoundary';
import MarkdownRenderer from './MarkdownRenderer';
import type { ChatMessage, ChatMessageContentPartText, ChatMessageContentPartImage } from '@/types';

type MessageContentPart = ChatMessageContentPartText | ChatMessageContentPartImage;

const getCopyText = (msg: ChatMessage): string => {
  if (typeof msg.content === 'string') return msg.content;
  if (Array.isArray(msg.content)) {
    return msg.content
      .filter((p): p is ChatMessageContentPartText => p.type === 'text')
      .map(p => p.text)
      .join('\n');
  }
  return '';
};

interface MessageContentProps {
  msg: ChatMessage;
}

const MessageContent = React.memo(({ msg }: MessageContentProps) => {
  const renderPart = (part: MessageContentPart, idx: number) => {
    if (part.type === 'text') {
      return (
        <div key={idx}>
          <MarkdownRenderer content={part.text} />
        </div>
      );
    }
    return (
      <div key={idx} className="mt-3 max-w-full overflow-hidden rounded-2xl border border-border/40 shadow-md bg-white dark:bg-card">
        <img src={part.image_url.url} alt="Image jointe" className="w-full h-auto max-h-[500px] object-contain" />
      </div>
    );
  };

  if (Array.isArray(msg.content)) {
    return (
      <div className="space-y-2">
        {msg.content.map((part, idx) => renderPart(part, idx))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {msg.files && msg.files.length > 0 && (
        <div className="flex flex-col gap-3 mb-3">
          {msg.files.map((file, fileIdx) => {
            if (!file) return null;
            try {
              if (file.type.startsWith('image/') && 'data' in file && file.data) {
                return (
                  <div key={file.id ?? fileIdx} className="w-full overflow-hidden rounded-2xl border border-border/40 shadow-md bg-white dark:bg-card">
                    <img
                      src={file.data}
                      alt={file.name || 'Image'}
                      className="w-full h-auto max-h-[500px] object-contain"
                    />
                  </div>
                );
              }
              return (
                <div key={file.id ?? fileIdx} className="w-full flex items-center gap-3 bg-white dark:bg-card border border-border/40 rounded-2xl p-4 shadow-sm">
                  <div className="flex-shrink-0">
                    {file.type === 'application/pdf' ? (
                      <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M 9 12 h 6 m -6 4 h 6 m 2 5 H 7 a 2 2 0 0 1 -2 -2 V 5 a 2 2 0 0 1 2 -2 h 5.586 a 1 1 0 0 1 0.707 0.293 l 5.414 5.414 a 1 1 0 0 1 0.293 0.707 V 19 a 2 2 0 0 1 -2 2 z" />
                        </svg>
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M 9 12 h 6 m -6 4 h 6 m 2 5 H 7 a 2 2 0 0 1 -2 -2 V 5 a 2 2 0 0 1 2 -2 h 5.586 a 1 1 0 0 1 0.707 0.293 l 5.414 5.414 a 1 1 0 0 1 0.293 0.707 V 19 a 2 2 0 0 1 -2 2 z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{file.name || 'Fichier'}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.size ? `${(file.size / 1024).toFixed(1)} KB` : ''}
                    </p>
                  </div>
                </div>
              );
            } catch (e) {
              console.error('Erreur affichage fichier:', e);
              return null;
            }
          })}
        </div>
      )}
      <MarkdownRenderer content={getCopyText(msg)} />
    </div>
  );
});

const MessageFooter = React.memo(({ msg }: { msg: ChatMessage }) => {
  const [copied, setCopied] = useState(false);
  const text = getCopyText(msg);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center flex-wrap gap-2 mt-2.5">
      <button
        onClick={handleCopy}
        title="Copier"
        className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground/70 hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/70"
      >
        {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
        <span>{copied ? 'Copié' : 'Copier'}</span>
      </button>
      {msg.meta && (
        <div className="flex items-center flex-wrap gap-1.5 text-[10px] font-medium text-muted-foreground/80">
          {msg.meta.platform && (
            <span className="px-1.5 py-0.5 rounded-md bg-muted/70 uppercase font-semibold tracking-wider text-[9.5px]">
              {msg.meta.platform}
            </span>
          )}
          {msg.meta.model && <span className="truncate max-w-[220px]">{msg.meta.model}</span>}
          {msg.meta.latency != null && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/70 font-semibold tabular-nums text-foreground/70">
              <Timer className="size-3" />
              {msg.meta.latency} ms
            </span>
          )}
          {msg.meta.fallbackAttempts != null && msg.meta.fallbackAttempts > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-500 font-semibold">
              {msg.meta.fallbackAttempts} secours
            </span>
          )}
        </div>
      )}
    </div>
  );
});

const UserMessageBubble = React.memo(({
  msg,
  onEdit,
}: {
  msg: ChatMessage
  onEdit: (text: string) => void
}): React.ReactNode => {
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const editRef = useRef<HTMLTextAreaElement>(null)

  let textContent = typeof msg.content === 'string'
    ? msg.content
    : Array.isArray(msg.content)
      ? ((msg.content).find((p) => p.type === "text")?.text ?? '')
      : ''

  // Hide injected file contents from the UI, as they are already represented by the file attachment icon
  const fileInjectionIndex = textContent.indexOf('\n\n--- File: ');
  if (fileInjectionIndex !== -1) {
    textContent = textContent.substring(0, fileInjectionIndex);
  }

  // For display purposes, truncate long user-typed text
  const CHARACTER_LIMIT = 600;
  const isLongMessage = textContent.length > CHARACTER_LIMIT || textContent.split('\n').length > 15;

  const displayContent = (isLongMessage && !isExpanded)
    ? textContent.substring(0, CHARACTER_LIMIT) + (textContent.length > CHARACTER_LIMIT ? '...' : '')
    : textContent;

  const handleCopy = () => {
    navigator.clipboard.writeText(textContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const startEdit = () => {
    setEditText(textContent)
    setEditing(true)
    setTimeout(() => {
      if (editRef.current) {
        editRef.current.focus()
        editRef.current.style.height = 'auto'
        editRef.current.style.height = editRef.current.scrollHeight + 'px'
      }
    }, 0)
  }

  const submitEdit = () => {
    if (editText.trim()) {
      onEdit(editText.trim())
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="w-full flex flex-col items-end gap-2">
        <textarea
          ref={editRef}
          value={editText}
          onChange={e => {
            setEditText(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = Math.min(e.target.scrollHeight, 300) + 'px'
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitEdit() }
            if (e.key === 'Escape') setEditing(false)
          }}
          className="w-full rounded-[1.25rem] px-4 py-3 text-[15px] leading-relaxed bg-primary text-primary-foreground font-medium resize-none border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
          style={{ minHeight: '48px', overflow: 'hidden' }}
        />
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="text-xs h-7 px-3">Annuler</Button>
          <Button size="sm" onClick={submitEdit} className="text-xs h-7 px-3">Envoyer</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="group relative flex flex-col items-end gap-1 max-w-full">
      <div className="max-w-full rounded-[1.25rem] rounded-tr-md px-4 py-3 text-[15px] leading-relaxed bg-primary text-primary-foreground font-medium whitespace-pre-wrap break-words">
        {msg.files && msg.files.length > 0 && (
          <div className="flex flex-col gap-3 mb-3">
            {msg.files.map((file) => {
              if (!file) return null
              try {
                if (file.type?.startsWith('image/') && 'data' in file && file.data) {
                  return (
                    <div key={file.id} className="w-full overflow-hidden rounded-2xl border border-white/20 shadow-md bg-white/95">
                      <img
                        src={file.data}
                        alt={file.name}
                        className="w-full h-auto max-h-[500px] object-contain"
                      />
                    </div>
                  )
                }
                return (
                  <div key={file.id} className="group relative w-full flex items-center gap-3 bg-white/95 border border-white/20 rounded-2xl p-4 shadow-sm">
                  <div className="flex-shrink-0">
                    {file.type === 'application/pdf' ? (
                      file.data ? (
                        <iframe src={file.data} title={file.name} className="w-full h-96 border border-border/40 rounded" />
                      ) : (
                        <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                          <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M 9 12 h 6 m -6 4 h 6 m 2 5 H 7 a 2 2 0 0 1 -2 -2 V 5 a 2 2 0 0 1 2 -2 h 5.586 a 1 1 0 0 1 0.707 0.293 l 5.414 5.414 a 1 1 0 0 1 0.293 0.707 V 19 a 2 2 0 0 1 -2 2 z" />
                          </svg>
                        </div>
                      )
                    ) : (
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                    <p className="text-xs text-gray-600">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                )
              } catch (e) {
                console.error('Erreur affichage fichier user:', e)
                return null
              }
            })}
          </div>
        )}
        <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={{
                  p: ({ children }) => <span className="font-medium [&:not(:first-child)]:block">{children}</span>,
                  pre: ({ children }) => <div className="bg-background/20 rounded-lg p-3 my-2 overflow-x-auto text-sm">{children}</div>,
                  code: ({ className, children, ...props }) => {
                    const isInline = !className && typeof children === 'string' && !children.includes('\n');
                    if (isInline) {
                      return <code className="bg-background/20 px-1.5 py-0.5 rounded text-xs font-mono" {...props}>{children}</code>;
                    }
                    return <code className="block text-xs font-mono whitespace-pre-wrap" {...props}>{children}</code>;
                  },
                }}
              >
                {displayContent}
              </ReactMarkdown>
        {isLongMessage && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="block mt-2 text-xs font-semibold underline opacity-80 hover:opacity-100 transition-opacity"
          >
            {isExpanded ? 'Voir moins' : 'Voir plus'}
          </button>
        )}
      </div>
      {/* Action buttons shown on hover */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 pr-1">
        <button
          onClick={handleCopy}
          title="Copier"
          className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/70"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
        <button
          onClick={startEdit}
          title="Modifier"
          className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/70"
        >
          <Pencil className="size-3.5" />
          <span>Modifier</span>
        </button>
      </div>
    </div>
  )
});

interface MessageListProps {
  messages: ChatMessage[];
  onEditMessage?: (index: number, newText: string) => void;
}

const MessageList = React.memo(({ messages, onEditMessage }: MessageListProps) => {
  return (
    <div className="max-w-3xl mx-auto w-full pt-8 px-4 md:px-6 flex flex-col gap-8 pb-8">
      {messages.map((msg, i) => (
        msg.role === 'user' ? (
          <div key={`${i}`} className="flex w-full justify-end items-start gap-3 animate-fade-in">
            <div className="flex flex-col items-end min-w-0 max-w-[85%] sm:max-w-[75%]">
              <UserMessageBubble
                msg={msg}
                onEdit={(newText) => onEditMessage?.(i, newText)}
              />
            </div>
            <div className="shrink-0 size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center mt-0.5" aria-hidden="true">
              <User className="size-4" />
            </div>
          </div>
        ) : (
          <div key={`${i}`} className="group flex w-full justify-start items-start gap-3 animate-fade-in">
            <div className="shrink-0 size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center mt-0.5" aria-hidden="true">
              <Sparkles className="size-4" />
            </div>
            <div className="flex-1 min-w-0 pt-1 text-[15px] leading-relaxed text-foreground">
              <ErrorBoundary fallback={<div className="p-4 bg-destructive/10 text-destructive rounded">Erreur d'affichage du message.</div>}>
                <MessageContent msg={msg} />
              </ErrorBoundary>
              <MessageFooter msg={msg} />
            </div>
          </div>
        )
      ))}
    </div>
  );
});

export default MessageList;

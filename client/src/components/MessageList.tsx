import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import type { ChatMessage } from '@/types';
import { preprocessMarkdown } from '@/lib/markdown';
import CodeBlock from './CodeBlock';
import ErrorBoundary from '@/components/ErrorBoundary';

const MessageContent = React.memo(({ msg }: { msg: ChatMessage }) => {
  const rawContent = typeof msg.content === 'string' ? msg.content : '';
  const processedContent = preprocessMarkdown(rawContent);

  return (
    <ErrorBoundary fallback={<div className="p-4 text-muted-foreground text-sm">Erreur d'affichage</div>}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          pre: ({ children }) => <div className="markdown-pre-wrapper">{children}</div>,
          code(props: unknown) {
            const { children, className } = props as { children: React.ReactNode; className?: string };
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            if (isInline) {
              return (
                <code className="bg-muted/50 px-1.5 py-0.5 rounded text-xs text-primary font-mono border border-border/20">
                  {children}
                </code>
              );
            }
            return <CodeBlock className={className}>{children}</CodeBlock>;
          }
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </ErrorBoundary>
  );
});

const UserMessageBubble = React.memo(({ msg }: { msg: ChatMessage }) => {
  const textContent = typeof msg.content === 'string' ? msg.content : '';
  const charLimit = 600;
  const isLongMessage = textContent.length > charLimit || textContent.split('\n').length > 15;
  const displayContent = isLongMessage
    ? (msg.meta?.isExpanded ? textContent : textContent.slice(0, 200) + '…')
    : textContent;

  return (
    <div className="flex items-start gap-3">
      <div className="bg-primary/10 text-primary rounded-lg p-3 max-w-[80%]">
        {displayContent}
      </div>
    </div>
  );
});

const MessageList = ({ messages }: { messages: ChatMessage[] }) => {
  return (
    <div className="space-y-4">
      {messages.map((msg, idx) => {
        if (msg.role === 'user') {
          return <UserMessageBubble key={idx} msg={msg} />;
        }
        return <MessageContent key={idx} msg={msg} />;
      })}
    </div>
  );
};

export default MessageList;

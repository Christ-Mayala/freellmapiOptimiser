import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import CodeBlock from './CodeBlock';
import ErrorBoundary from '@/components/ErrorBoundary';
import { preprocessMarkdown } from '@/lib/markdown';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer = React.memo(({ content }: MarkdownRendererProps) => {
  const processedContent = preprocessMarkdown(content);

  return (
    <div className="markdown-content">
      <ErrorBoundary fallback={<div className="p-4 text-muted-foreground text-sm">Erreur d'affichage du contenu</div>}>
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
            },
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </ErrorBoundary>
    </div>
  );
});

export default MarkdownRenderer;

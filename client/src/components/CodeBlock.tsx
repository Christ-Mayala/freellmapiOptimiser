import React, { useState, useRef, useEffect } from 'react';
import mermaid from 'mermaid';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import { Copy, Check } from 'lucide-react';
import { fixSvgPaths } from '@/lib/markdown';

interface CodeBlockProps {
  className?: string;
  children: React.ReactNode;
}

const SvgErrorBoundary = class extends React.Component<{ svg: string; fallback: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { svg: string; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return (
      <div
        className="mermaid-diagram"
        dangerouslySetInnerHTML={{ __html: this.props.svg }}
      />
    );
  }
};

const CodeBlock = React.memo(({ className, children }: CodeBlockProps): React.ReactNode => {
  const [copied, setCopied] = useState(false);
  const [mermaidError, setMermaidError] = useState<string | null>(null);
  const [showDiagram, setShowDiagram] = useState(true);
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const codeRef = useRef<HTMLElement>(null);
  const codeString = String(children).replace(/\n$/, '');
  const match = /language-(\w+)/.exec(className || '');
  const lang = match ? match[1] : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose'
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    setMermaidError(null);
    setSvgContent(null);

    if (lang === 'mermaid' && showDiagram) {
      const diagram = codeString.trim();

      mermaid.render('mermaid-diagram', diagram)
        .then((result: { svg: string }) => {
          if (isMounted) {
            let fixedSvg = fixSvgPaths(result.svg);
            fixedSvg = DOMPurify.sanitize(fixedSvg, {
              USE_PROFILES: { svg: true },
              FORCE_BODY: false
            });
            setSvgContent(fixedSvg);
          }
        })
        .catch((err: unknown) => {
          console.error('Mermaid rendering error:', err);
          if (isMounted) {
            setMermaidError(err instanceof Error ? err.message : 'Erreur de syntaxe Mermaid');
          }
        });
    }

    return () => { isMounted = false; };
  }, [codeString, lang, showDiagram]);

  React.useLayoutEffect(() => {
    if (codeRef.current && codeString.length < 50000) {
      if (lang && hljs.getLanguage(lang)) {
        codeRef.current.innerHTML = hljs.highlight(codeString, { language: lang }).value;
      } else {
        codeRef.current.innerHTML = hljs.highlightAuto(codeString).value;
      }
    }
  }, [codeString, lang]);

  if (lang === 'mermaid') {
    return (
      <div className="code-block relative group my-3 rounded-xl overflow-hidden border border-border/60 shadow-sm bg-card">
        <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/10 text-xs text-[#8b949e] font-mono">
          <span className="uppercase tracking-wider font-semibold text-[10px] text-[#79c0ff]">mermaid</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDiagram(!showDiagram)}
              className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-[10px] px-2 py-0.5 rounded bg-accent/50 hover:bg-accent"
            >
              {showDiagram ? 'Code' : 'Diagramme'}
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
            >
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>
        </div>
        {showDiagram ? (
          mermaidError ? (
            <div className="p-4 text-destructive bg-destructive/10 text-sm">
              <p className="font-semibold mb-2">Erreur de syntaxe Mermaid</p>
              <pre className="text-xs whitespace-pre-wrap mb-2">{mermaidError}</pre>
              <details className="mt-2">
                <summary className="text-xs text-muted-foreground cursor-pointer">Voir le code</summary>
                <pre className="mt-2 p-3 bg-[#0d1117] rounded text-xs whitespace-pre-wrap text-muted-foreground">{codeString}</pre>
              </details>
            </div>
          ) : svgContent ? (
            <SvgErrorBoundary
              svg={svgContent}
              fallback={<div className="p-4 text-muted-foreground text-sm">Impossible d'afficher le diagramme (erreur SVG)</div>}
            />
          ) : null
        ) : (
          <pre className="overflow-x-auto p-4 bg-transparent text-[13px] leading-relaxed font-mono text-[#e6edf3]">
            <code className="hljs">{codeString}</code>
          </pre>
        )}
      </div>
    );
  }

  return (
    <div className="code-block relative group my-3 rounded-xl overflow-hidden border border-border/60 shadow-sm bg-[#0d1117]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/10 text-xs text-[#8b949e] font-mono">
        <span className="uppercase tracking-wider font-semibold text-[10px] text-[#79c0ff]">{lang || 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] hover:text-[#e6edf3] transition-colors cursor-pointer"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 bg-transparent text-[13px] leading-relaxed font-mono text-[#e6edf3]">
        <code className="hljs" ref={codeRef} />
      </pre>
    </div>
  );
});

export default CodeBlock;

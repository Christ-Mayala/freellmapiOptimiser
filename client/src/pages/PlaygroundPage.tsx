import React, { useState, useRef, useEffect, useCallback } from 'react'
import { PROMPT_TEMPLATES } from '@/lib/prompts'
import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, buildApiUrl } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Paperclip, Send, X, Copy, Check, Sparkles, Pencil, ChevronUp, ChevronDown, Square } from 'lucide-react'
import type { Conversation } from '../types'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw' 
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'
import ErrorBoundary from '@/components/ErrorBoundary'
import mermaid from 'mermaid'
import DOMPurify from 'dompurify'

interface FallbackEntry {
  modelDbId: string
  priority: number
  enabled: boolean
  platform: string
  modelId: string
  displayName: string
  sizeLabel: string
  keyCount: number
}

interface UploadedFile {
  id: string
  name: string
  type: string
  size: number
  data?: string // base64 pour les images
  text?: string // texte pour les fichiers texte
  url?: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string | any[]
  files?: UploadedFile[]
  meta?: {
    platform?: string
    model?: string
    latency?: number
    fallbackAttempts?: number
  }
}

// CORRECTION MARKDOWN ULTRA-RENFORCÉE : gère TOUS les cas, y compris tout en une ligne !
function preprocessMarkdown(content: string): string {

// Sanitization côté client — aligné sur le backend
// Nettoie les placeholders PII qui pourraient être échoés par le modèle
function sanitizeResponseContent(content: string): string {
  return content
    .replace(/\[CONTACT\]/gi, '[UTILISATEUR]')
    .replace(/\[NUMÉRO\]/gi, '[NUMÉRO]')
    .replace(/\[EMAIL\]/gi, '[EMAIL]')
    .replace(/\[COMPTE\]/gi, '[COMPTE]');
}

// CORRECTION MARKDOWN ULTRA-RENFORCÉE : gère TOUS les cas, y compris tout en une ligne !
function preprocessMarkdown(content: string): string {
  let result = content;
  
  // 0. D'abord, normaliser TOUS les retours à la ligne et les caractères de contrôle
  result = result.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  // 1. CORRECTION DES TITRES (le plus important)
  // a) Ajouter un espace après les dièses si manquant (##Titre → ## Titre)
  result = result.replace(/(#{1,6})([^\s#])/g, '$1 $2');
  // b) Ajouter DEUX retours à la ligne AVANT chaque titre (sauf si début de chaîne)
  result = result.replace(/(^|\n)(#{1,6} [^\n]+)/g, '$1\n$2');
  // c) Ajouter DEUX retours à la ligne APRÈS chaque titre
  result = result.replace(/(#{1,6} [^\n]+)($|\n)/g, '$1\n\n');

  // 2. CORRECTION DES LISTES (à puces et numérotées)
  // a) Ajouter un retour à la ligne avant chaque item de liste (s'il suit du texte)
  result = result.replace(/([^\n])([*+-] [^\n]+)/g, '$1\n$2');
  result = result.replace(/([^\n])(\d+\. [^\n]+)/g, '$1\n$2');
  // b) Ajouter un retour à la ligne après chaque item de liste
  result = result.replace(/([*+-] [^\n]+)($|\n)/g, '$1\n');
  result = result.replace(/(\d+\. [^\n]+)($|\n)/g, '$1\n');

  // 3. CORRECTION DES PARAGRAPHES (si tout en une ligne)
  // Insérer un retour à la ligne entre : point/interrogation/exclamation + espace + majuscule
  result = result.replace(/([.!?])\s+([A-ZÀ-ÖØ-Þ])/g, '$1\n\n$2');

  // 4. CORRECTION DES BLOCS DE CODE
  result = result.replace(/([^\n])(```)/g, '$1\n\n$2');
  result = result.replace(/(```)([^\n])/g, '$1\n$2');

  // 5. CORRECTION DU GRAS/ITALIQUE
  result = result.replace(/\*\*\s*([^*]+?)\s*\*\*/g, '**$1**');
  result = result.replace(/\*\s*([^*]+?)\s*\*/g, '*$1*');

  // 6. NETTOYAGE FINAL
  // a) Retirer les retours à la ligne multiples consécutifs (max 2)
  result = result.replace(/\n{3,}/g, '\n\n');
  // b) Retirer les espaces en fin de ligne
  result = result.replace(/[ \t]+$/gm, '');
  // c) Trim final
  result = result.trim();

  // 7. DÉTECTION D'URGENCE : si AUCUN retour à la ligne, on force des ruptures
  if (!result.includes('\n') && result.length > 200) {
    // Essayer de couper aux titres
    let tempResult = result.replace(/(#{1,6} [^\s]+)/g, '\n\n$1\n\n');
    // Puis couper aux listes
    tempResult = tempResult.replace(/([*+-] [^\s]+)/g, '\n$1');
    // Puis couper aux points
    tempResult = tempResult.replace(/([.!?])\s+/g, '$1\n\n');
    // Si ça marche, utiliser ça
    if (tempResult.includes('\n')) {
      result = tempResult;
    }
  }

  return result;
}

// Fonction pour corriger les paths SVG générés par Mermaid (erreur arc flag)
function fixSvgPaths(svg: string): string {
  return svg
    // Corriger les flags d'arc collés (ex: a2 0 01-2 2 → a 2 0 0 1 -2 2)
    .replace(/([aAcChHvV])(\d)/g, '$1 $2')
    .replace(/(\d)([aAcChHvV])/g, '$1 $2')
    // Corriger les flags d'arc (0 ou 1) collés aux coordonnées
    .replace(/([0-9])([01])(-?[0-9])/g, '$1 $2 $3')
    .replace(/([0-9])([01])([aAcChHvV])/g, '$1 $2 $3');
}

// Composant ErrorBoundary pour le rendu SVG
class SvgErrorBoundary extends React.Component<
  { svg: string; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { svg: string; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('SvgErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return (
      <div 
        className="mermaid p-4 flex justify-center" 
        dangerouslySetInnerHTML={{ __html: this.props.svg }} 
      />
    );
  }
}

const CodeBlock = React.memo(({ className, children }: { className?: string; children: React.ReactNode }): React.ReactNode => {
  const [copied, setCopied] = useState(false);
  const [mermaidError, setMermaidError] = useState<string | null>(null);
  const [showDiagram, setShowDiagram] = useState(true);
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const codeRef = useRef<HTMLElement>(null); // Ajout d'une référence pour le code
  const codeString = String(children).replace(/\n$/, '');
  const match = /language-(\w+)/.exec(className || '');
  const lang = match ? match[1] : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Initialize mermaid once with dark theme support
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose'
    });
  }, []);

  // Render mermaid diagram when codeString or showDiagram changes
  useEffect(() => {
    let isMounted = true;
    setMermaidError(null);
    setSvgContent(null);
    
    if (lang === 'mermaid' && showDiagram) {
      const diagram = codeString.trim();
      console.log('Rendering Mermaid diagram:', diagram);
      
      mermaid.render('mermaid-' + Math.random().toString(36).substr(2, 9), diagram)
        .then((result: { svg: string }) => {
          console.log('Mermaid SVG generated:', result.svg.length);
          if (isMounted) {
            // Corriger le SVG et le nettoyer avec DOMPurify
            let fixedSvg = fixSvgPaths(result.svg);
            // Nettoyer le SVG pour éviter les erreurs de rendu
            fixedSvg = DOMPurify.sanitize(fixedSvg, {
              USE_PROFILES: { svg: true },
              FORCE_BODY: false
            });
            setSvgContent(fixedSvg);
          }
        })
        .catch((err: any) => {
          console.error('Mermaid rendering error:', err);
          if (isMounted) {
            setMermaidError(err?.message || 'Erreur de syntaxe Mermaid');
          }
        });
    }
    
    return () => { isMounted = false; };
  }, [codeString, lang, showDiagram]);

  // Highlight code when codeString or lang changes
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
      <div className="relative group my-3 rounded-lg overflow-hidden border border-border/40 shadow-sm">
        <div className="flex items-center justify-between px-4 py-1.5 bg-[#161b22] border-b border-border/20 text-xs text-muted-foreground font-mono">
          <span className="uppercase tracking-wider font-semibold text-[10px] text-primary">mermaid</span>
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
          <pre className="overflow-x-auto p-4 bg-[#0d1117] text-sm leading-relaxed font-mono">
            <code className="hljs">{codeString}</code>
          </pre>
        )}
      </div>
    );
  }

  return (
    <div className="relative group my-3 rounded-lg overflow-hidden border border-border/40 shadow-sm">
      <div className="flex items-center justify-between px-4 py-1.5 bg-[#161b22] border-b border-border/20 text-xs text-muted-foreground font-mono">
        <span className="uppercase tracking-wider font-semibold text-[10px] text-primary">{lang || 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 bg-[#0d1117] text-sm leading-relaxed font-mono">
        <code className="hljs" ref={codeRef} />
      </pre>
    </div>
  );
});

const MessageContent = React.memo(({ msg }: { msg: ChatMessage }): React.ReactNode => {
  const [copied, setCopied] = useState(false)
  
  const rawContent = typeof msg.content === 'string' ? msg.content : ''
  const processedContent = preprocessMarkdown(rawContent)
  
  const handleCopy = () => {
    navigator.clipboard.writeText(rawContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const renderPart = (part: any, idx: number) => {
    if (part.type === 'text') {
      return (
        <div key={idx}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={{
              pre: ({ children }) => <div className="markdown-pre-wrapper">{children}</div>,
              code(props) {
                const { children, className } = props
                const match = /language-(\w+)/.exec(className || '')
                const isInline = !match && !String(children).includes('\n')
                if (isInline) {
                  return (
                    <code className="bg-muted/50 px-1.5 py-0.5 rounded text-xs text-primary font-mono border border-border/20">
                      {children}
                    </code>
                  )
                }
                return <CodeBlock className={className}>{children}</CodeBlock>
              }
            }}
          >
            {part.text}
          </ReactMarkdown>
        </div>
      )
    }
    if (part.type === 'image_url') {
      return (
        <div key={idx} className="mt-3 max-w-full overflow-hidden rounded-2xl border border-border/40 shadow-md bg-white dark:bg-card">
          <img src={part.image_url.url} alt="Image jointe" className="w-full h-auto max-h-[500px] object-contain" />
        </div>
      )
    }
    return null
  }

  if (Array.isArray(msg.content)) {
    return (
      <div className="space-y-2">
        {msg.content.map((part, idx) => renderPart(part, idx))}
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/60"
          >
            {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
            <span>{copied ? 'Copié' : 'Copier'}</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {msg.files && msg.files.length > 0 && (
        <div className="flex flex-col gap-3 mb-3">
          {msg.files.map(file => {
            if (!file) return null
            try {
              if (file.type?.startsWith('image/') && 'data' in file && file.data) {
                return (
                  <div key={file.id || Math.random()} className="w-full overflow-hidden rounded-2xl border border-border/40 shadow-md bg-white dark:bg-card">
                    <img
                      src={file.data}
                      alt={file.name || 'Image'}
                      className="w-full h-auto max-h-[500px] object-contain"
                    />
                  </div>
                )
              }
              return (
                <div key={file.id || Math.random()} className="w-full flex items-center gap-3 bg-white dark:bg-card border border-border/40 rounded-2xl p-4 shadow-sm">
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
              )
            } catch (e) {
              console.error('Erreur affichage fichier:', e)
              return null
            }
          })}
        </div>
      )}
      <div className="markdown-content">
        <ErrorBoundary fallback={<div className="p-4 text-muted-foreground text-sm">Erreur d'affichage du contenu</div>}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={{
              pre: ({ children }) => <div className="markdown-pre-wrapper">{children}</div>,
              code(props) {
                const { children, className } = props
                const match = /language-(\w+)/.exec(className || '')
                const isInline = !match && !String(children).includes('\n')
                if (isInline) {
                  return (
                    <code className="bg-muted/50 px-1.5 py-0.5 rounded text-xs text-primary font-mono border border-border/20">
                      {children}
                    </code>
                  )
                }
                return <CodeBlock className={className}>{children}</CodeBlock>
              }
            }}
          >
            {processedContent}
          </ReactMarkdown>
        </ErrorBoundary>
      </div>
      <div className="flex items-center gap-2 pt-2">
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/60"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>
    </div>
  )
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
      ? (msg.content.find((p: any) => p.type === 'text')?.text ?? '')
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
          className="w-full max-w-[85%] sm:max-w-[75%] rounded-[1.25rem] px-5 py-3.5 text-[15px] leading-relaxed bg-primary text-primary-foreground font-medium resize-none border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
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
    <div className="group relative flex flex-col items-end gap-1">
      <div className="max-w-[85%] sm:max-w-[75%] w-full rounded-[1.25rem] rounded-tr-sm px-5 py-3.5 text-[15px] leading-relaxed bg-primary text-primary-foreground font-medium whitespace-pre-wrap">
        {msg.files && msg.files.length > 0 && (
          <div className="flex flex-col gap-3 mb-3">
            {msg.files.map((file, idx) => {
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
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 0 01-2 2z" />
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
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-1">
        <button
          onClick={handleCopy}
          title="Copier"
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/60"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
        <button
          onClick={startEdit}
          title="Modifier"
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent/60"
        >
          <Pencil className="size-3.5" />
          <span>Modifier</span>
        </button>
      </div>
    </div>
  )
});

const MIN_TEXTAREA_HEIGHT = 44
const MAX_TEXTAREA_HEIGHT = 200
const LONG_TEXT_THRESHOLD = 500

export default function PlaygroundPage() {
  const queryClient = useQueryClient();
  const { id } = useParams();
  const navigate = useNavigate();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState<string>('auto')
  const [selectedMode, setSelectedMode] = useState<string | null>(null) // New state for selected mode
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null) // New state for selected prompt
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesStartRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  
  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations'],
    queryFn: () => apiFetch('/api/conversations').then(data => Array.isArray(data) ? data : []),
  })

  const resizeTextarea = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    const newHeight = Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)
    el.style.height = newHeight + 'px'
    el.style.overflowY = el.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden'
  }, [])

  const resetTextarea = useCallback(() => {
    if (!inputRef.current) return
    inputRef.current.style.height = MIN_TEXTAREA_HEIGHT + 'px'
    inputRef.current.style.overflowY = 'hidden'
  }, [])

  useQuery<{ apiKey: string }>({
    queryKey: ['unified-key'],
    queryFn: () => apiFetch('/api/settings/api-key'),
  })

  const { data: fallbackEntries = [] } = useQuery<FallbackEntry[]>({
    queryKey: ['fallback'],
    queryFn: () => apiFetch('/api/fallback').then(data => Array.isArray(data) ? data : []),
  })

  const loadMessages = async (convId: string) => {
    try {
      const msgs = await apiFetch<ChatMessage[]>(`/api/conversations/${convId}/messages`)
      setMessages(Array.isArray(msgs) ? msgs : [])
    } catch (e) {
      console.error(e)
      setMessages([])
    }
    setUploadedFiles([])
  }

  useEffect(() => {
    setMessages([])
    if (!id || id === 'new') {
      setUploadedFiles([])
      setInput('')
    } else {
      loadMessages(id)
    }
  }, [id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const availableModels = fallbackEntries.filter(e => e.keyCount > 0 && e.enabled)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    for (const file of files) {
      const fileId = Date.now().toString() + Math.random().toString(36).substring(2, 9)
      const textTypes = ['text/plain', 'text/javascript', 'application/javascript', 'text/html', 'text/css', 'application/json', 'text/markdown', 'text/x-python', 'application/x-python', 'text/x-typescript', 'application/x-typescript']
      const isTextFile = textTypes.includes(file.type) || /\.(txt|js|ts|jsx|tsx|py|html|css|json|md|csv|xml|yaml|yml)$/i.test(file.name)
      const isPDFFile = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

      if (isPDFFile) {
        console.log('📄 Fichier PDF uploadé:', file.name)
        const reader = new FileReader()
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target?.result as string,
            text: '[Extraction PDF désactivée - copie-colle le texte du PDF]'
          }])
        }
        reader.readAsDataURL(file)
      } else if (isTextFile) {
        const reader = new FileReader()
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            text: event.target?.result as string
          }])
        }
        reader.readAsText(file)
      } else {
        const reader = new FileReader()
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target?.result as string
          }])
        }
        reader.readAsDataURL(file)
      }
    }
    e.target.value = ''
  }

  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId))
  }

  const convertTextToFile = useCallback((text: string) => {
    const fileId = Date.now().toString() + Math.random().toString(36).substring(2, 9)
    const fileName = `texte-${new Date().toLocaleDateString('fr-FR').replace(/\//g, '-')}.md`
    return {
      id: fileId,
      name: fileName,
      type: 'text/markdown',
      size: new Blob([text]).size,
      text: text
    }
  }, [])

  // Core send function — can be called with overrides for the edit-message flow
  const sendMessage = async (overrideText?: string, overrideHistory?: ChatMessage[]) => {
    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    const controller = new AbortController()
    abortControllerRef.current = controller

    const text = (overrideText ?? input).trim()
    const currentHistory = overrideHistory ?? messages
    if (!text && uploadedFiles.length === 0) return
    if (loading) return

    console.log('📤 sendMessage - uploadedFiles:', uploadedFiles)
    let fullText = text;
    for (const file of uploadedFiles) {
      console.log('📄 Traitement du fichier:', file.name, 'has text:', !!('text' in file && file.text))
      if ('text' in file && file.text) {
        fullText += `\n\n--- File: ${file.name} ---\n${file.text}`;
      }
    }
    console.log('📤 fullText:', fullText)

    let uiContent: string | any[]
    let apiContent: string | any[]
    let hasImages = false;

    if (uploadedFiles.length === 0) {
      uiContent = fullText;
      apiContent = fullText;
    } else {
      uiContent = text;
      apiContent = [];
      if (fullText) {
        apiContent.push({ type: 'text', text: fullText });
      }
      for (const file of uploadedFiles) {
        if (file.type.startsWith('image/') && 'data' in file && file.data) {
          hasImages = true;
          apiContent.push({
            type: 'image_url',
            image_url: { url: file.data }
          });
        }
      }
      if (!hasImages) {
        apiContent = fullText;
      }
    }

    const userMsg: ChatMessage = {
      role: 'user',
      content: uploadedFiles.length > 0 ? apiContent : uiContent,
      files: [...uploadedFiles]
    }

    // Add instantly to UI to feel fast
    const currentMessages = [...currentHistory, userMsg]
    setMessages(currentMessages)
    setInput('')
    setUploadedFiles([])
    setLoading(true)
    resetTextarea()
    inputRef.current?.focus()

    try {
      let currentConvId = id === 'new' ? null : id

      if (!currentConvId) {
        // Create new conversation
        let title = `Conversation ${new Date().toLocaleString()}`
        if (typeof apiContent === 'string') {
          title = apiContent.slice(0, 50) + (apiContent.length > 50 ? '…' : '')
        } else if (Array.isArray(apiContent)) {
          const textPart = apiContent.find(p => p.type === 'text')
          if (textPart) {
            title = textPart.text.slice(0, 50) + (textPart.text.length > 50 ? '…' : '')
          }
        }

        const newConv = await apiFetch<Conversation>('/api/conversations', {
          method: 'POST',
          body: JSON.stringify({ title })
        })
        currentConvId = newConv.id as unknown as string
        navigate(`/c/${currentConvId}`, { replace: true })
        queryClient.invalidateQueries({ queryKey: ['conversations'] })
      }
      
      // Check if conversation has a generic title and update it
      const currentConv = conversations.find(c => (c.id as unknown as string) === (currentConvId as unknown as string))
      if (currentConv) {
        const isGenericTitle = 
          currentConv.title.startsWith('Conversation') || 
          currentConv.title === 'Nouvelle conversation'
        
        if (isGenericTitle) {
          // Generate new title from user's message
          let newTitle = 'Nouvelle conversation'
          if (typeof apiContent === 'string') {
            newTitle = apiContent.slice(0, 50) + (apiContent.length > 50 ? '…' : '')
          } else if (Array.isArray(apiContent)) {
            const textPart = apiContent.find(p => p.type === 'text')
            if (textPart) {
              newTitle = textPart.text.slice(0, 50) + (textPart.text.length > 50 ? '…' : '')
            }
          }
          
          // Update the conversation title
          await apiFetch(`/api/conversations/${currentConvId}`, {
            method: 'PUT',
            body: JSON.stringify({ title: newTitle })
          })
          queryClient.invalidateQueries({ queryKey: ['conversations'] })
        }
      }

      // Save user message to database
      await apiFetch(`/api/conversations/${currentConvId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          role: 'user',
          content: apiContent,
          files: uploadedFiles
        })
      })

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      const token = localStorage.getItem('auth_token')
      if (token) headers['Authorization'] = `Bearer ${token}`

      const apiMessages: any[] = []
      let systemContent = `Tu es un assistant IA. Réponds obligatoirement en français.

⚠️ RÈGLES DE FORMATTAGE ABSOLUMENT OBLIGATOIRES ET NON-NÉGOCIABLES :

1. **JAMAIS, AU GRAND JAMAIS** répondre en une seule ligne !
2. **TOUJOURS** utiliser des retours à la ligne (\\n) pour séparer :
   - Les titres du reste du texte
   - Les paragraphes entre eux
   - Les items de liste
3. Formatage des titres :
   - # Titre 1
   - ## Titre 2
   - ### Titre 3
   - → TOUJOURS UN ESPACE APRÈS LES DIÈSES !
   - → TOUJOURS DEUX RETOURS À LA LIGNE AVANT ET APRÈS CHAQUE TITRE !
4. Listes :
   - → TOUJOURS UN RETOUR À LA LIGNE AVANT CHAQUE ITEM DE LISTE
   - → TOUJOURS UN RETOUR À LA LIGNE APRÈS CHAQUE ITEM DE LISTE
5. Paragraphes :
   - Séparer chaque paragraphe par DEUX retours à la ligne (\\n\\n)
6. Blocs de code :
   - Utiliser \`\`\`langage ... \`\`\` avec un langage spécifié
   - Retours à la ligne avant et après le bloc de code

✨ EXEMPLE DE RÉPONSE PARFAIT :
## Titre Principal

Voici un premier paragraphe avec du texte normal.

* Item de liste 1
* Item de liste 2
* Item de liste 3

Voici un deuxième paragraphe avec du texte supplémentaire.

### Sous-titre

Dernier paragraphe.
`;
      
      if (selectedMode) {
        systemContent += `\n\nMode actuel : ${selectedMode}. Adapte ton comportement et ton ton en conséquence.`
      }
      
      if (selectedPrompt) {
        const promptObj = PROMPT_TEMPLATES.find(t => t.title === selectedPrompt)
        if (promptObj) {
          systemContent += `\n\nInstruction système supplémentaire : ${promptObj.content}`
        }
      }

      apiMessages.push({
        role: 'system',
        content: systemContent
      })

      for (let i = 0; i < currentMessages.length; i++) {
        const m = currentMessages[i]
        if (i === currentMessages.length - 1 && m.role === 'user') {
          apiMessages.push({ role: m.role, content: apiContent })
        } else {
          apiMessages.push({ role: m.role, content: m.content })
        }
      }

      const body: any = { messages: apiMessages }
      if (selectedModel !== 'auto') body.model = selectedModel

      const start = Date.now()
      const res = await fetch(buildApiUrl('/v1/chat/completions'), {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal
      })

      const latency = Date.now() - start
      const routedVia = res.headers.get('X-Routed-Via')
      const fallbackAttempts = res.headers.get('X-Fallback-Attempts')

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: { message: `HTTP ${res.status}` } }))
        const errorMsg: ChatMessage = { role: 'assistant', content: `Erreur: ${sanitizeResponseContent(err.error?.message ?? 'Erreur inconnue')}` }
        setMessages(prev => [...prev, errorMsg])
        await apiFetch(`/api/conversations/${currentConvId}/messages`, {
          method: 'POST', body: JSON.stringify({ role: 'assistant', content: errorMsg.content })
        })
        return
      }

      const data = await res.json()
      const rawContent = data.choices?.[0]?.message?.content ?? JSON.stringify(data, null, 2)
      const content = sanitizeResponseContent(rawContent)
      console.log('🔍 RAW AI RESPONSE:', rawContent)
      console.log('🔍 PROCESSED CONTENT:', preprocessMarkdown(content))
      const via = data._routed_via ?? (routedVia ? { platform: routedVia.split('/')[0], model: routedVia.split('/').slice(1).join('/') } : undefined)

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content,
        meta: {
          platform: via?.platform,
          model: via?.model,
          latency,
          fallbackAttempts: fallbackAttempts ? parseInt(fallbackAttempts) : undefined,
        },
      }
      setMessages(prev => [...prev, assistantMsg])

      // Save assistant message
      await apiFetch(`/api/conversations/${currentConvId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          role: 'assistant',
          content: assistantMsg.content,
          meta: assistantMsg.meta
        })
      })

    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Requête annulée par l\'utilisateur')
        const stopMsg: ChatMessage = { role: 'assistant', content: '_Génération arrêtée par l\'utilisateur._' }
        setMessages(prev => [...prev, stopMsg])
      } else {
        const errorMsg: ChatMessage = { role: 'assistant', content: `Erreur: ${err.message}` }
        setMessages(prev => [...prev, errorMsg])
      }
    } finally {
      setLoading(false)
      abortControllerRef.current = null
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }

  const handleSend = () => sendMessage()

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      setLoading(false)
    }
  }


  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items
    if (!items) return

    let hasHandledText = false;
    let hasImage = false;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        hasImage = true;
        e.preventDefault()
        const file = item.getAsFile()
        if (file) {
          const fileId = Date.now().toString() + Math.random().toString(36).substring(2, 9)
          const reader = new FileReader()
          reader.onload = (event) => {
            setUploadedFiles(prev => [...prev, {
              id: fileId,
              name: file.name || `image-${Date.now()}.png`,
              type: file.type,
              size: file.size,
              data: event.target?.result as string
            }])
          }
          reader.readAsDataURL(file)
        }
      }
    }
    
    // Process text outside the loop to avoid duplicate handling
    if (!hasImage && !hasHandledText && e.clipboardData) {
      const pastedText = e.clipboardData.getData('text') || ''
      if (pastedText.length > LONG_TEXT_THRESHOLD) {
        e.preventDefault()
        const newFile = convertTextToFile(pastedText)
        setUploadedFiles(prev => [...prev, newFile])
        hasHandledText = true;
      }
    }
  }, [convertTextToFile])



  return (
    <div className="flex-1 flex flex-col w-full h-full bg-background relative overflow-hidden">
      {/* Header — Model Selector */}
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
          <div key="empty-state" className="h-full flex flex-col items-center justify-center text-center px-4">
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
          <div key="messages-list" className="max-w-3xl mx-auto w-full pt-6 px-4 md:px-6 flex flex-col gap-6 pb-8">
            {messages.map((msg, i) => (
              <div key={`${id}-${i}`} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                {msg.role === 'user' ? (
                  <UserMessageBubble
                    msg={msg}
                    onEdit={(newText) => {
                      const historyBeforeEdit = messages.slice(0, i)
                      sendMessage(newText, historyBeforeEdit)
                    }}
                  />
                ) : (
                  <div className="w-full text-[15px] leading-relaxed text-foreground">
                    <ErrorBoundary fallback={<div className="p-4 bg-destructive/10 text-destructive rounded">Erreur d'affichage du message.</div>}>
                      <MessageContent msg={msg} />
                    </ErrorBoundary>
                    {msg.meta && (
                      <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-border/30 flex-wrap text-[11px] text-muted-foreground/70 font-medium tabular-nums tracking-wide">
                        {msg.meta.platform && (
                          <span className="px-1.5 py-0.5 rounded bg-muted/60 uppercase font-bold text-[10px]">
                            {msg.meta.platform}
                          </span>
                        )}
                        {msg.meta.model && <span>· {msg.meta.model}</span>}
                        {msg.meta.latency != null && <span>· {msg.meta.latency} ms</span>}
                        {msg.meta.fallbackAttempts != null && msg.meta.fallbackAttempts > 0 && (
                          <span className="text-amber-500 font-bold">
                            · {msg.meta.fallbackAttempts} secours
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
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

      {/* Boutons d'ascenseur */}
      {messages.length > 0 && (
        <div className="fixed bottom-24 right-4 flex flex-col gap-2 z-10">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Aller en haut"
          >
            <ChevronUp className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
            aria-label="Aller en bas"
          >
            <ChevronDown className="size-5" />
          </Button>
        </div>
      )}

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-8 pb-5 px-4 md:px-6">
        <div className="max-w-3xl mx-auto relative">
          {uploadedFiles.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-3 animate-fade-in px-1">
              {uploadedFiles.map(file => (
                <div
                  key={file.id}
                  className="group flex items-center gap-3 bg-card/95 backdrop-blur-md px-4 py-3 rounded-xl border border-border/60 shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <div className="flex-shrink-0">
                    {file.type.startsWith('image/') && 'data' in file && file.data ? (
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-border/30">
                        <img
                          src={file.data}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : file.type === 'application/pdf' ? (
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
                    <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground hover:bg-muted w-8 h-8 rounded-full"
                    onClick={() => removeFile(file.id)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="relative flex items-end bg-card/60 backdrop-blur-xl rounded-[24px] border border-border/50 shadow-lg p-2 transition-all focus-within:ring-2 focus-within:ring-primary/15 focus-within:border-primary/30 focus-within:bg-card">
            <input
              type="file"
              className="hidden"
              id="file-upload"
              multiple
              onChange={handleFileUpload}
            />
            <div className="flex items-center gap-1 mb-0.5 self-center">
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground hover:bg-accent rounded-[16px] w-8 h-8 flex-shrink-0"
                onClick={() => document.getElementById('file-upload')?.click()}
                title="Joindre un fichier"
              >
                <Paperclip className="size-4" />
              </Button>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`text-muted-foreground hover:text-foreground hover:bg-accent rounded-[16px] h-8 flex items-center gap-1.5 px-2.5 ${selectedMode || selectedPrompt ? 'bg-primary/10 text-primary hover:bg-primary/20' : ''}`}
                  onClick={() => {
                    const menu = document.getElementById('prompt-menu');
                    if (menu) menu.classList.toggle('hidden');
                  }}
                  title="Modes et Prompts"
                >
                  {selectedMode || selectedPrompt ? <Sparkles className="size-3.5 fill-current" /> : <Sparkles className="size-4" />}
                  {(selectedMode || selectedPrompt) && (
                    <span className="text-xs font-bold tracking-tight">
                      {selectedMode || selectedPrompt}
                    </span>
                  )}
                </Button>
                <div id="prompt-menu" className="hidden absolute bottom-10 left-0 w-48 bg-popover/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl z-50 p-1.5 space-y-1 animate-in fade-in slide-in-from-bottom-2">
                  <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">Modes</div>
                  <div className="grid grid-cols-2 gap-1">
                    {['Architect', 'Code', 'Ask', 'Debug', 'Expert Financier'].map(mode => (
                      <button
                        key={mode}
                        onClick={() => {
                          setSelectedMode(prev => prev === mode ? null : mode);
                          document.getElementById('prompt-menu')?.classList.add('hidden');
                          inputRef.current?.focus();
                        }}
                        className={`text-left px-2.5 py-1.5 text-xs rounded-xl transition-all ${selectedMode === mode ? 'bg-primary text-primary-foreground font-bold shadow-sm' : 'hover:bg-accent text-muted-foreground hover:text-foreground'}`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                  <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest mt-1 border-t border-border/20 pt-2">Prompts</div>
                  <div className="max-h-48 overflow-y-auto scrollbar-none space-y-1">
                    {PROMPT_TEMPLATES.map(t => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setSelectedPrompt(prev => prev === t.title ? null : t.title);
                          document.getElementById('prompt-menu')?.classList.add('hidden');
                          inputRef.current?.focus();
                        }}
                        className={`w-full text-left px-2.5 py-2 text-xs rounded-xl transition-all flex flex-col gap-0.5 ${selectedPrompt === t.title ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-accent text-muted-foreground hover:text-foreground'}`}
                      >
                        <span className="font-semibold">{t.title}</span>
                        <span className="text-[10px] opacity-70 line-clamp-1 font-normal">{t.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <textarea
              ref={inputRef}
              value={input}
              onChange={e => {
                setInput(e.target.value)
                resizeTextarea(e.target)
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder="Envoyer un message..."
              rows={1}
              className="flex-1 resize-none bg-transparent border-0 px-2 py-1.5 text-[13px] focus:outline-none focus:ring-0 leading-relaxed placeholder:text-muted-foreground/50"
              style={{ height: MIN_TEXTAREA_HEIGHT + 'px', overflowY: 'hidden', minHeight: MIN_TEXTAREA_HEIGHT + 'px', maxHeight: MAX_TEXTAREA_HEIGHT + 'px' }}
            />

            {loading ? (
              <Button
                onClick={handleStop}
                size="icon"
                className="rounded-[16px] w-8 h-8 flex-shrink-0 shadow-md bg-destructive hover:bg-destructive/90 text-destructive-foreground transition-all duration-200 self-center"
                title="Arrêter la génération"
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                onClick={handleSend}
                disabled={loading || (!input.trim() && uploadedFiles.length === 0)}
                size="icon"
                className="rounded-[16px] w-8 h-8 flex-shrink-0 shadow-md bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 self-center"
              >
                <Send className="size-4 ml-0.5" />
              </Button>
            )}
          </div>
          <div className="text-center mt-2.5 text-[11px] text-muted-foreground/50 font-medium">
            L'IA peut faire des erreurs. Vérifiez toujours les informations importantes.
          </div>
        </div>
      </div>
    </div>
  )
}
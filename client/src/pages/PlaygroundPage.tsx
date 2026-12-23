import { useParams } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Sparkles, ChevronUp, ChevronDown, Lightbulb, Code2, ListChecks, Rocket } from 'lucide-react';
import MessageList from '@/components/MessageList';
import ChatForm from '@/components/ChatForm';
import { usePlayground } from '@/hooks/usePlayground';

const SUGGESTIONS = [
  {
    icon: Lightbulb,
    title: 'Expliquer un concept',
    prompt: "Explique-moi le fonctionnement de l'IA générative en termes simples.",
  },
  {
    icon: Code2,
    title: 'Écrire du code',
    prompt: 'Écris une fonction JavaScript qui trie un tableau d’objets par date.',
  },
  {
    icon: ListChecks,
    title: 'Résumer ou structurer',
    prompt: "Résume en 3 points clés ce qu'est l'intelligence artificielle générative.",
  },
  {
    icon: Rocket,
    title: 'Plan d’action',
    prompt: 'Donne-moi un plan d’action en 5 étapes pour organiser une semaine de travail productive.',
  },
];

export default function PlaygroundPage() {
  const { id } = useParams();
  const {
    messages,
    input,
    setInput,
    loading,
    selectedModel,
    setSelectedModel,
    selectedMode,
    setSelectedMode,
    selectedPrompt,
    setSelectedPrompt,
    uploadedFiles,
    removeFile,
    handleFileUpload,
    inputRef,
    handleKeyDown,
    handlePaste,
    handleStop,
    handleSend,
    sendMessage,
    resizeTextarea,
    editMessage,
    messagesEndRef,
    messagesStartRef,
    scrollContainerRef,
    availableModels,
    conversations,
  } = usePlayground();

  const currentTitle = (id && id !== 'new'
    ? conversations.find(c => String(c.id as unknown as string) === id)?.title
    : null) || 'Nouvelle conversation';

  return (
    <div className="flex-1 flex flex-col w-full h-full bg-background relative overflow-hidden">
      {/* Header — Titre + sélecteur de modèle */}
      <div className="flex items-center gap-3 pl-14 pr-4 md:pr-6 py-2.5 bg-background/80 backdrop-blur-md border-b border-border/30 z-10 sticky top-0">
        <h1 className="flex-1 min-w-0 truncate text-sm font-semibold tracking-tight text-foreground/90">
          {currentTitle}
        </h1>
        <Select value={selectedModel} onValueChange={(v) => setSelectedModel(v ?? 'auto')}>
          <SelectTrigger className="w-[180px] md:w-[220px] shrink-0 bg-transparent border border-border/50 shadow-none hover:bg-accent/40 transition-colors font-semibold text-sm rounded-xl h-9 px-3 gap-2">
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
          <div className="min-h-full flex flex-col items-center justify-center text-center px-4 py-10">
            <div className="relative mb-5">
              <div className="absolute inset-0 bg-primary/5 rounded-full blur-2xl scale-150" />
              <div className="relative size-14 rounded-2xl bg-primary/10 border border-border/50 flex items-center justify-center mx-auto">
                <Sparkles className="size-7 text-primary" />
              </div>
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold mb-2 tracking-tight">Comment puis-je vous aider ?</h2>
            <p className="text-muted-foreground text-sm max-w-md leading-relaxed mb-8">
              Posez une question, collez un texte ou choisissez une suggestion pour commencer.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl text-left">
              {SUGGESTIONS.map(({ icon: Icon, title, prompt }) => (
                <button
                  key={title}
                  onClick={() => sendMessage(prompt)}
                  disabled={loading}
                  className="group rounded-2xl border border-border/60 bg-card/40 hover:bg-accent/60 hover:border-border px-4 py-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Icon className="size-4 text-primary/80" />
                    {title}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">{prompt}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <MessageList messages={messages} onEditMessage={editMessage} />
            {loading && (
              <div className="max-w-3xl mx-auto w-full px-4 md:px-6 animate-fade-in">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center mt-0.5" aria-hidden="true">
                    <Sparkles className="size-4" />
                  </div>
                  <div className="flex gap-1.5 items-center h-8 px-1">
                    <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="size-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </>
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

      <ChatForm
        input={input}
        setInput={setInput}
        uploadedFiles={uploadedFiles}
        removeFile={removeFile}
        handleFileUpload={handleFileUpload}
        selectedMode={selectedMode}
        setSelectedMode={setSelectedMode}
        selectedPrompt={selectedPrompt}
        setSelectedPrompt={setSelectedPrompt}
        inputRef={inputRef}
        handleKeyDown={handleKeyDown}
        handlePaste={handlePaste}
        loading={loading}
        handleStop={handleStop}
        handleSend={handleSend}
        resizeTextarea={resizeTextarea}
      />
    </div>
  );
}

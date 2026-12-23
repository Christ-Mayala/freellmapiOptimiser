import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Sparkles, ChevronUp, ChevronDown } from 'lucide-react';
import MessageList from '@/components/MessageList';
import ChatForm from '@/components/ChatForm';
import { usePlayground } from '@/hooks/usePlayground';

export default function PlaygroundPage() {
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
    resizeTextarea,
    editMessage,
    messagesEndRef,
    messagesStartRef,
    scrollContainerRef,
    availableModels,
  } = usePlayground();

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
            <MessageList messages={messages} onEditMessage={editMessage} />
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

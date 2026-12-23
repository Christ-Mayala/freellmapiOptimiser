import React from 'react';
import { Paperclip, Send, X, Square, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PROMPT_TEMPLATES } from '@/lib/prompts';
import { MIN_TEXTAREA_HEIGHT, MAX_TEXTAREA_HEIGHT } from '@/hooks/usePlayground';
import type { UploadedFile } from '@/types';
import type { Dispatch, SetStateAction } from 'react';

interface ChatFormProps {
  input: string;
  setInput: Dispatch<SetStateAction<string>>;
  uploadedFiles: UploadedFile[];
  removeFile: (fileId: string) => void;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedMode: string | null;
  setSelectedMode: Dispatch<SetStateAction<string | null>>;
  selectedPrompt: string | null;
  setSelectedPrompt: Dispatch<SetStateAction<string | null>>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  handlePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  loading: boolean;
  handleStop: () => void;
  handleSend: () => void;
  resizeTextarea: (el: HTMLTextAreaElement | null) => void;
}

const ChatForm = ({
  input,
  setInput,
  uploadedFiles,
  removeFile,
  handleFileUpload,
  selectedMode,
  setSelectedMode,
  selectedPrompt,
  setSelectedPrompt,
  inputRef,
  handleKeyDown,
  handlePaste,
  loading,
  handleStop,
  handleSend,
  resizeTextarea,
}: ChatFormProps) => {
  return (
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

          <div className="relative flex items-end gap-1 bg-card/70 backdrop-blur-xl rounded-[26px] border border-border/60 shadow-lg shadow-black/5 p-2 transition-all duration-200 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/40 focus-within:bg-card">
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
                className="text-muted-foreground hover:text-foreground hover:bg-accent rounded-full w-9 h-9 flex-shrink-0"
                onClick={() => document.getElementById('file-upload')?.click()}
                title="Joindre un fichier"
              >
                <Paperclip className="size-4" />
              </Button>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`text-muted-foreground hover:text-foreground hover:bg-accent rounded-full h-9 flex items-center gap-1.5 px-3 ${selectedMode || selectedPrompt ? 'bg-primary/10 text-primary hover:bg-primary/20' : ''}`}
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
              placeholder="Entrée pour envoyer, Maj+Entrée pour un retour à la ligne"
              rows={1}
              className="flex-1 resize-none bg-transparent border-0 px-2 py-2.5 text-[15px] focus:outline-none focus:ring-0 leading-relaxed placeholder:text-muted-foreground/55"
              style={{ height: MIN_TEXTAREA_HEIGHT + 'px', overflowY: 'hidden', minHeight: MIN_TEXTAREA_HEIGHT + 'px', maxHeight: MAX_TEXTAREA_HEIGHT + 'px' }}
            />

            {loading ? (
              <Button
                onClick={handleStop}
                size="icon"
                className="rounded-full w-9 h-9 flex-shrink-0 shadow-md bg-destructive hover:bg-destructive/90 text-destructive-foreground transition-all duration-200 self-center"
                title="Arrêter la génération"
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                onClick={handleSend}
                disabled={loading || (!input.trim() && uploadedFiles.length === 0)}
                size="icon"
                className="rounded-full w-9 h-9 flex-shrink-0 shadow-md bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:shadow-none disabled:hover:scale-100 self-center"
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
  );
};

export default ChatForm;

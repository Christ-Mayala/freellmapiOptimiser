import React from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, Send, X, Square } from 'lucide-react';
import type { UploadedFile } from '@/types';

const MIN_TEXTAREA_HEIGHT = 44;
const MAX_TEXTAREA_HEIGHT = 200;

interface ChatFormProps {
  input: string;
  setInput: (v: string) => void;
  loading: boolean;
  uploadedFiles: UploadedFile[];
  onSend: () => void;
  onStop: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  resizeTextarea?: (el: HTMLTextAreaElement | null) => void;
  removeFile: (fileId: string) => void;
}

const ChatForm = React.memo(({
  input, setInput, loading, uploadedFiles,
  onSend, onStop, onKeyDown, onPaste, onFileUpload,
  inputRef, resizeTextarea, removeFile,
}: ChatFormProps) => {
  return (
    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-8 pb-5 px-4 md:px-6">
      <div className="max-w-3xl mx-auto relative">
        {uploadedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {uploadedFiles.map(file => (
              <div key={file.id} className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-lg border border-border/60 text-xs">
                <span className="truncate max-w-[120px]">{file.name}</span>
                <button onClick={() => removeFile(file.id)} className="text-muted-foreground hover:text-destructive">
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2 bg-card/95 backdrop-blur-md border border-border/60 rounded-2xl shadow-lg p-2">
          <input type="file" id="file-upload" className="hidden" multiple onChange={onFileUpload} />
          <label htmlFor="file-upload" className="p-2 rounded-xl hover:bg-accent cursor-pointer text-muted-foreground hover:text-foreground transition-colors">
            <Paperclip className="size-4" />
          </label>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => { setInput(e.target.value); if (resizeTextarea) resizeTextarea(e.target); }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder="Envoyer un message..."
            rows={1}
            className="flex-1 resize-none bg-transparent border-0 px-2 py-1.5 text-[13px] focus:outline-none focus:ring-0 leading-relaxed placeholder:text-muted-foreground/50"
            style={{ height: MIN_TEXTAREA_HEIGHT + 'px', overflowY: 'hidden', minHeight: MIN_TEXTAREA_HEIGHT + 'px', maxHeight: MAX_TEXTAREA_HEIGHT + 'px' }}
          />
          {loading ? (
            <Button onClick={onStop} size="icon" className="rounded-[16px] w-8 h-8 flex-shrink-0 shadow-md bg-destructive hover:bg-destructive/90 text-destructive-foreground transition-all duration-200 self-center" title="Arrêter la génération">
              <Square className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button onClick={onSend} disabled={loading || (!input.trim() && uploadedFiles.length === 0)} size="icon" className="rounded-[16px] w-8 h-8 flex-shrink-0 shadow-md bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 self-center">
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
});

export default ChatForm;

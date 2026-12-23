/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, buildApiUrl } from '@/lib/api';
import { PROMPT_TEMPLATES } from '@/lib/prompts';
import { sanitizeResponseContent } from '@/lib/markdown';
import type { ChatMessage, Conversation, UploadedFile, ChatMessageContentPartText, ChatMessageContentPartImage } from '@/types';

interface FallbackEntry {
  modelDbId: string;
  priority: number;
  enabled: boolean;
  platform: string;
  modelId: string;
  displayName: string;
  sizeLabel: string;
  keyCount: number;
}

export const MIN_TEXTAREA_HEIGHT = 44
export const MAX_TEXTAREA_HEIGHT = 200
const LONG_TEXT_THRESHOLD = 500

export function usePlayground() {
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
}, [messages, loading])

const availableModels = fallbackEntries.filter(e => e.keyCount > 0 && e.enabled)

const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const files = Array.from(e.target.files || [])
  
  for (const file of files) {
    const fileId = crypto.randomUUID()
    const textTypes = ['text/plain', 'text/javascript', 'application/javascript', 'text/html', 'text/css', 'application/json', 'text/markdown', 'text/x-python', 'application/x-python', 'text/x-typescript', 'application/x-typescript']
    const isTextFile = textTypes.includes(file.type) || /\.(txt|js|ts|jsx|tsx|py|html|css|json|md|csv|xml|yaml|yml)$/i.test(file.name)
    const isPDFFile = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

    if (isPDFFile) {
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
  const fileId = crypto.randomUUID()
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

  let fullText = text;
  for (const file of uploadedFiles) {
    if ('text' in file && file.text) {
      fullText += `\n\n--- File: ${file.name} ---\n${file.text}`;
    }
  }

  type ApiMessageContent = string | (ChatMessageContentPartText | ChatMessageContentPartImage)[];
  let uiContent: ApiMessageContent
  let apiContent: ApiMessageContent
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
        const textPart = (apiContent as any[]).find((p: any) => p.type === 'text')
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
          const textPart = (apiContent as any[]).find((p: any) => p.type === "text")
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
    const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token')
    if (token) headers['Authorization'] = `Bearer ${token}`

    const apiMessages: unknown[] = []
    let systemContent = `Tu es un assistant IA. Réponds obligatoirement en français.

Consigne principale : donne uniquement la réponse finale, claire, simple et compréhensible. N'affiche jamais ton raisonnement, tes hésitations ou tes notes internes.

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

    // Économie de tokens : n'envoyer que les derniers messages au modèle
    const tokenSaver = localStorage.getItem('tokenSaver') === 'true'
    const HISTORY_LIMIT = 8
    const startIndex = tokenSaver && currentMessages.length > HISTORY_LIMIT
      ? currentMessages.length - HISTORY_LIMIT
      : 0

    for (let i = startIndex; i < currentMessages.length; i++) {
      const m = currentMessages[i]
      if (i === currentMessages.length - 1 && m.role === 'user') {
        apiMessages.push({ role: m.role, content: apiContent })
      } else {
        apiMessages.push({ role: m.role, content: m.content })
      }
    }

    const body: { messages: unknown[]; model?: string; max_tokens?: number } = { messages: apiMessages, max_tokens: 4096 }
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
        const fileId = crypto.randomUUID()
        const reader = new FileReader()
        reader.onload = (event) => {
          setUploadedFiles(prev => [...prev, {
            id: fileId,
            name: file.name || "image.png",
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




  const editMessage = async (index: number, newText: string) => {
    const historyBeforeEdit = messages.slice(0, index)
    await sendMessage(newText, historyBeforeEdit)
  }

  return {
    messages, setMessages, input, setInput, loading, setLoading,
    selectedModel, setSelectedModel, selectedMode, setSelectedMode,
    selectedPrompt, setSelectedPrompt, uploadedFiles, setUploadedFiles,
    messagesEndRef, messagesStartRef, scrollContainerRef, inputRef, abortControllerRef,
    conversations, fallbackEntries, availableModels,
    loadMessages, handleFileUpload, removeFile, convertTextToFile,
    sendMessage, handleSend, handleStop, handleKeyDown, handlePaste,
    editMessage, resizeTextarea, resetTextarea,
  };
}

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Send, Menu, StopCircle, Sparkles } from 'lucide-react';
import { Chat } from "@google/genai";
import { Sidebar } from './components/Sidebar';
import { MessageBubble } from './components/MessageBubble';
import { createChatSession, streamMessage, generateTitle } from './services/geminiService';
import { Message, ChatSession, Role, ModelId } from './types';

function App() {
  // State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelId>(ModelId.FLASH);

  // Refs
  const chatInstanceRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null); // Not fully supported by SDK yet directly on stream, but good for UI state logic

  // Derived State
  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession?.messages || [];

  // --- Effects ---

  // Load from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('gemini-chat-history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          // Do not auto-select, let user start fresh or pick
          // Actually, good UX is to start fresh usually
        }
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('gemini-chat-history', JSON.stringify(sessions));
  }, [sessions]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Initialize Chat Instance when session changes
  useEffect(() => {
    if (currentSessionId) {
      // Re-instantiate chat context from history (In a real app, we'd need to feed history to SDK)
      // For this demo, we are keeping the SDK instance loosely coupled or recreating it.
      // Since the SDK maintains history internally in the `Chat` object, 
      // switching sessions implies creating a NEW chat object and technically pre-filling history if we want context continuity.
      // However, `ai.chats.create` creates a fresh context.
      // To truly restore context, we would need to map our local messages to the SDK's history format.
      // For simplicity in this UI-focused clone, we will create a fresh instance.
      
      const newChat = createChatSession(selectedModel);
      
      // If existing messages, we ideally manually insert them into history, 
      // but the Google GenAI SDK 0.1.0+ manages history internally. 
      // We will just start fresh for new logic interaction, 
      // assuming "Restore" functionality is complex for this scope.
      // We will rely on visual history for the user.
      
      chatInstanceRef.current = newChat;
    }
  }, [currentSessionId, selectedModel]);

  // --- Handlers ---

  const handleNewChat = () => {
    const newId = uuidv4();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      messages: [],
      createdAt: Date.now()
    };
    setSessions(prev => [...prev, newSession]);
    setCurrentSessionId(newId);
    setIsSidebarOpen(false);
    setTimeout(() => {
        if(textareaRef.current) textareaRef.current.focus();
    }, 100);
  };

  // Ensure we have a session on start
  useEffect(() => {
    if (sessions.length === 0 && !currentSessionId) {
      handleNewChat();
    } else if (sessions.length > 0 && !currentSessionId) {
        setCurrentSessionId(sessions[sessions.length -1].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      setCurrentSessionId(null);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !currentSessionId || isGenerating) return;

    const text = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    // 1. Add User Message
    const userMsg: Message = {
      id: uuidv4(),
      role: Role.USER,
      text: text,
      timestamp: Date.now()
    };

    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        return { ...s, messages: [...s.messages, userMsg] };
      }
      return s;
    }));

    // 2. Generate Title if first message
    const sessionIndex = sessions.findIndex(s => s.id === currentSessionId);
    if (sessionIndex !== -1 && sessions[sessionIndex].messages.length === 0) {
       generateTitle(text).then(title => {
         setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, title } : s));
       });
    }

    // 3. Create Placeholder for AI Message
    const botMsgId = uuidv4();
    const botMsgPlaceholder: Message = {
      id: botMsgId,
      role: Role.MODEL,
      text: '', // Empty initially
      timestamp: Date.now()
    };

    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        return { ...s, messages: [...s.messages, botMsgPlaceholder] };
      }
      return s;
    }));

    setIsGenerating(true);

    try {
      // Ensure chat instance exists
      if (!chatInstanceRef.current) {
         chatInstanceRef.current = createChatSession(selectedModel);
      }

      const stream = streamMessage(chatInstanceRef.current, text);
      
      let accumulatedText = '';

      for await (const chunk of stream) {
        accumulatedText += chunk;
        
        // Update state with new chunk
        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            const updatedMessages = s.messages.map(m => 
              m.id === botMsgId ? { ...m, text: accumulatedText } : m
            );
            return { ...s, messages: updatedMessages };
          }
          return s;
        }));
      }

    } catch (error) {
      console.error("Generation error", error);
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          const updatedMessages = s.messages.map(m => 
            m.id === botMsgId ? { ...m, isError: true, text: "Sorry, something went wrong. Please try again." } : m
          );
          return { ...s, messages: updatedMessages };
        }
        return s;
      }));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-screen bg-gray-800 text-white font-sans overflow-hidden">
      
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative bg-gray-800">
        
        {/* Top Bar (Mobile mostly) */}
        <div className="flex items-center justify-between p-2 md:hidden border-b border-white/10 bg-gray-800 text-gray-200 z-10">
           <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-md hover:bg-gray-700">
             <Menu size={20} />
           </button>
           <span className="font-semibold text-sm">{currentSession?.title || 'Chat'}</span>
           <button onClick={handleNewChat} className="p-2 rounded-md hover:bg-gray-700">
             <Sparkles size={20} />
           </button>
        </div>

        {/* Model Selection (Desktop Top Bar) */}
        <div className="hidden md:flex items-center justify-center p-2 border-b border-white/5 text-sm text-gray-400 bg-gray-900/50">
           <div className="flex bg-gray-700/50 p-1 rounded-lg">
              <button 
                onClick={() => setSelectedModel(ModelId.FLASH)}
                className={`px-4 py-1 rounded-md transition-all ${selectedModel === ModelId.FLASH ? 'bg-gray-600 text-white shadow-sm' : 'hover:text-gray-200'}`}
              >
                Flash 2.5
              </button>
              <button 
                onClick={() => setSelectedModel(ModelId.PRO)}
                className={`px-4 py-1 rounded-md transition-all ${selectedModel === ModelId.PRO ? 'bg-gray-600 text-white shadow-sm' : 'hover:text-gray-200'}`}
              >
                Pro 3.0
              </button>
           </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 opacity-50">
              <div className="bg-gray-700 p-4 rounded-full mb-4">
                <Sparkles size={32} className="text-yellow-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white mb-2">Gemini WebChat</h2>
              <p className="max-w-md text-gray-400">
                Experience the power of Google's latest models. Select a model above and start typing to chat.
              </p>
            </div>
          ) : (
            <div className="flex flex-col pb-32 pt-4">
              {messages.map((msg, idx) => (
                <MessageBubble 
                  key={msg.id} 
                  message={msg} 
                  isLast={idx === messages.length - 1} 
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-gray-800 via-gray-800 to-transparent pt-10 pb-6 px-4">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-2 bg-[#40414f] border border-black/10 dark:border-gray-900/50 rounded-xl shadow-md p-3 overflow-hidden ring-offset-2 focus-within:ring-2 ring-blue-500/50">
              
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Send a message..."
                className="w-full max-h-[200px] bg-transparent border-0 focus:ring-0 resize-none text-white placeholder-gray-400 text-base py-2 pl-2"
                rows={1}
              />

              <button
                onClick={handleSendMessage}
                disabled={!input.trim() && !isGenerating}
                className={`p-2 rounded-md transition-colors duration-200 flex-shrink-0 
                  ${input.trim() || isGenerating 
                    ? 'bg-green-500 text-white hover:bg-green-600' 
                    : 'bg-transparent text-gray-500 cursor-not-allowed'
                  }`}
              >
                {isGenerating ? (
                  <div className="animate-pulse">
                     <StopCircle size={18} />
                  </div>
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
            <div className="text-center text-xs text-gray-500 mt-2">
              Gemini may display inaccurate info, including about people, so double-check its responses.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;

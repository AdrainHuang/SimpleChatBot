import React from 'react';
import { Plus, MessageSquare, Trash2, Menu, X } from 'lucide-react';
import { ChatSession } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession
}) => {
  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-20 transition-opacity md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Sidebar Container */}
      <div 
        className={`
          fixed md:relative z-30 h-full w-64 bg-gray-900 flex flex-col border-r border-white/10 transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Header */}
        <div className="p-3 flex items-center justify-between md:justify-start gap-2">
            <button
            onClick={onNewChat}
            className="flex-1 flex items-center gap-3 px-3 py-3 text-sm text-white bg-gray-800 hover:bg-gray-700 border border-white/10 rounded-lg transition-colors text-left"
            >
            <div className="p-1 bg-white/10 rounded text-white">
                <Plus size={16} />
            </div>
            <span className="font-medium">New chat</span>
            </button>
            
            <button onClick={onClose} className="md:hidden p-2 text-gray-400 hover:text-white">
            <X size={20} />
            </button>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-thin">
            <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Recent
            </div>
            {sessions.length === 0 ? (
                <div className="text-center text-gray-600 text-sm mt-4">No history</div>
            ) : (
                sessions.slice().reverse().map((session) => (
                    <button
                        key={session.id}
                        onClick={() => {
                            onSelectSession(session.id);
                            if (window.innerWidth < 768) onClose();
                        }}
                        className={`
                            group w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors relative
                            ${currentSessionId === session.id ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800/50 hover:text-white'}
                        `}
                    >
                        <MessageSquare size={16} className="shrink-0 opacity-70" />
                        <span className="truncate text-left flex-1 pr-6">{session.title}</span>
                        
                        {/* Delete Action (visible on hover or active) */}
                        <div 
                            className={`absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity ${currentSessionId === session.id ? 'opacity-100' : ''}`}
                            onClick={(e) => onDeleteSession(session.id, e)}
                        >
                            <Trash2 size={14} className="text-gray-500 hover:text-red-400" />
                        </div>
                    </button>
                ))
            )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10">
            <div className="flex items-center gap-3 text-sm text-gray-300">
                <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                    G
                </div>
                <div className="flex flex-col">
                    <span className="font-medium">Gemini User</span>
                    <span className="text-xs text-gray-500">Pro Plan</span>
                </div>
            </div>
        </div>
      </div>
    </>
  );
};

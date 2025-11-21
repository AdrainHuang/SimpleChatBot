import React from 'react';
import { Role, Message } from '../types';
import { Bot, User, AlertCircle } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: Message;
  isLast: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({ message, isLast }) => {
  const isUser = message.role === Role.USER;

  return (
    <div className={`group w-full text-gray-100 border-b border-black/5 dark:border-white/5 ${isUser ? 'bg-transparent' : 'bg-gray-50 dark:bg-[#444654]/0'}`}>
      <div className="m-auto flex p-4 gap-4 md:gap-6 md:max-w-2xl lg:max-w-3xl xl:max-w-4xl">
        
        {/* Avatar */}
        <div className="relative flex-shrink-0 flex flex-col items-end">
          <div className={`
            flex items-center justify-center w-8 h-8 rounded-sm 
            ${isUser ? 'bg-gray-500' : 'bg-[#19c37d]'} 
            ${message.isError ? 'bg-red-500' : ''}
          `}>
            {isUser ? (
               <User size={20} className="text-white" />
            ) : message.isError ? (
               <AlertCircle size={20} className="text-white" />
            ) : (
               <Bot size={20} className="text-white" />
            )}
          </div>
        </div>

        {/* Content */}
        <div className="relative flex-1 overflow-hidden">
          {/* Name (Optional for aesthetic, usually omitted in pure chat clones, but useful for clarity) */}
          <div className="font-semibold text-sm opacity-90 mb-1">
             {isUser ? 'You' : 'Gemini'}
          </div>

          <div className="prose prose-invert max-w-none break-words">
             {message.text === '' && !isUser ? (
                 <div className="flex space-x-1 h-6 items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                 </div>
             ) : (
                 <MarkdownRenderer content={message.text} />
             )}
          </div>
        </div>
      </div>
    </div>
  );
});

MessageBubble.displayName = 'MessageBubble';

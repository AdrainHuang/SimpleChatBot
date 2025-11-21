import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div className="markdown-body text-sm md:text-base leading-relaxed">
      <ReactMarkdown
        components={{
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            return !inline && match ? (
              <SyntaxHighlighter
                {...props}
                style={vscDarkPlus}
                language={match[1]}
                PreTag="div"
                customStyle={{ margin: 0, borderRadius: '0.375rem' }}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            ) : (
              <code {...props} className={`${className} bg-gray-700 px-1 py-0.5 rounded text-gray-200`}>
                {children}
              </code>
            );
          },
          ul({ children }) {
            return <ul className="list-disc pl-4 my-2 space-y-1">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="list-decimal pl-4 my-2 space-y-1">{children}</ol>;
          },
          h1({ children }) {
            return <h1 className="text-2xl font-bold my-3">{children}</h1>;
          },
          h2({ children }) {
            return <h2 className="text-xl font-bold my-2">{children}</h2>;
          },
          h3({ children }) {
            return <h3 className="text-lg font-bold my-2">{children}</h3>;
          },
          p({ children }) {
            return <p className="mb-2 last:mb-0">{children}</p>;
          },
          a({ href, children }) {
            return <a href={href} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">{children}</a>
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

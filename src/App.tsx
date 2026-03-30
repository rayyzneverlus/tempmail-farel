/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  Mail, 
  RefreshCw, 
  Trash2, 
  Copy, 
  Check, 
  Inbox, 
  ChevronRight, 
  ArrowLeft,
  Clock,
  User,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Mailbox, MessageSummary, MessageDetail } from './types';

const API_BASE = 'https://www.1secmail.com/api/v1/';

export default function App() {
  const [mailbox, setMailbox] = useState<Mailbox | null>(null);
  const [messages, setMessages] = useState<MessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<MessageDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize mailbox from localStorage or generate new one
  useEffect(() => {
    const savedMail = localStorage.getItem('temp_mail_mailbox');
    if (savedMail) {
      try {
        setMailbox(JSON.parse(savedMail));
      } catch (e) {
        generateNewMailbox();
      }
    } else {
      generateNewMailbox();
    }
  }, []);

  const generateNewMailbox = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}?action=genRandomMailbox&count=1`);
      const data = await response.json();
      const address = data[0];
      const [login, domain] = address.split('@');
      const newMailbox = { address, login, domain };
      
      setMailbox(newMailbox);
      setMessages([]);
      setSelectedMessage(null);
      localStorage.setItem('temp_mail_mailbox', JSON.stringify(newMailbox));
    } catch (err) {
      setError('Failed to generate email address. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = useCallback(async (quiet = false) => {
    if (!mailbox) return;
    if (!quiet) setIsRefreshing(true);
    
    try {
      const response = await fetch(
        `${API_BASE}?action=getMessages&login=${mailbox.login}&domain=${mailbox.domain}`
      );
      const data = await response.json();
      setMessages(data);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      if (!quiet) setIsRefreshing(false);
    }
  }, [mailbox]);

  useEffect(() => {
    if (mailbox) {
      fetchMessages();
      // Auto-refresh every 15 seconds
      const interval = setInterval(() => fetchMessages(true), 15000);
      return () => clearInterval(interval);
    }
  }, [mailbox, fetchMessages]);

  const readMessage = async (id: number) => {
    if (!mailbox) return;
    setIsLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}?action=readMessage&login=${mailbox.login}&domain=${mailbox.domain}&id=${id}`
      );
      const data = await response.json();
      setSelectedMessage(data);
    } catch (err) {
      setError('Failed to load message content.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (mailbox) {
      navigator.clipboard.writeText(mailbox.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this mailbox and generate a new one?')) {
      generateNewMailbox();
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <Mail size={18} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">TEMPMAIL FAREL</h1>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => fetchMessages()}
              disabled={isRefreshing || !mailbox}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
              title="Refresh Inbox"
            >
              <RefreshCw size={20} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
            <button 
              onClick={handleDelete}
              className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
              title="New Mailbox"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Email Display Card */}
        <section className="mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <p className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wider">Your Temporary Email Address</p>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="flex-1 w-full relative">
                <input 
                  type="text" 
                  readOnly 
                  value={mailbox?.address || 'Generating...'} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-4 text-lg font-mono font-medium focus:outline-none"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <button 
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 bg-white border border-gray-200 hover:border-blue-500 hover:text-blue-600 px-4 py-2 rounded-lg text-sm font-medium transition-all active:scale-95"
                  >
                    {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs text-gray-400">
              <div className="flex items-center gap-1">
                <Clock size={12} />
                <span>Auto-refreshes every 15s</span>
              </div>
              <div className="flex items-center gap-1">
                <ExternalLink size={12} />
                <span>Powered by 1secmail</span>
              </div>
            </div>
          </div>
        </section>

        {/* Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Inbox List */}
          <div className={`lg:col-span-5 ${selectedMessage ? 'hidden lg:block' : 'block'}`}>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2">
                  <Inbox size={18} className="text-blue-600" />
                  Inbox
                  <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                    {messages.length}
                  </span>
                </h2>
              </div>
              
              <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Mail className="text-gray-300" size={32} />
                    </div>
                    <p className="text-gray-500 font-medium">Waiting for incoming emails...</p>
                    <p className="text-xs text-gray-400 mt-1">This page will update automatically</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <button
                      key={msg.id}
                      onClick={() => readMessage(msg.id)}
                      className={`w-full text-left p-4 hover:bg-blue-50/50 transition-colors flex items-start gap-3 group ${selectedMessage?.id === msg.id ? 'bg-blue-50' : ''}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex-shrink-0 flex items-center justify-center text-gray-500 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                        <User size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-0.5">
                          <p className="font-semibold text-sm truncate pr-2">{msg.from}</p>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap mt-1 uppercase">{msg.date.split(' ')[1]}</span>
                        </div>
                        <p className="text-sm font-medium text-gray-700 truncate mb-1">{msg.subject || '(No Subject)'}</p>
                        <p className="text-xs text-gray-400 truncate">Click to read message content</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-300 mt-4" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Message Content */}
          <div className={`lg:col-span-7 ${selectedMessage ? 'block' : 'hidden lg:block'}`}>
            <AnimatePresence mode="wait">
              {selectedMessage ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full flex flex-col"
                >
                  <div className="p-4 border-b border-gray-100 flex items-center gap-4">
                    <button 
                      onClick={() => setSelectedMessage(null)}
                      className="lg:hidden p-2 hover:bg-gray-100 rounded-full"
                    >
                      <ArrowLeft size={20} />
                    </button>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg leading-tight">{selectedMessage.subject || '(No Subject)'}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">From:</span>
                        <span className="text-xs font-medium text-blue-600">{selectedMessage.from}</span>
                        <span className="text-xs text-gray-300">|</span>
                        <span className="text-xs text-gray-500">{selectedMessage.date}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 p-6 overflow-y-auto bg-white prose prose-sm max-w-none">
                    {selectedMessage.body ? (
                      <div 
                        className="message-body"
                        dangerouslySetInnerHTML={{ __html: selectedMessage.body }} 
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-gray-700">
                        {selectedMessage.textBody}
                      </pre>
                    )}
                  </div>

                  {selectedMessage.attachments.length > 0 && (
                    <div className="p-4 bg-gray-50 border-t border-gray-100 rounded-b-2xl">
                      <p className="text-xs font-bold text-gray-400 uppercase mb-2 tracking-widest">Attachments</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedMessage.attachments.map((att, idx) => (
                          <div key={idx} className="bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center gap-2 text-sm shadow-sm">
                            <span className="font-medium">{att.filename}</span>
                            <span className="text-xs text-gray-400">({(att.size / 1024).toFixed(1)} KB)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200 h-full flex flex-col items-center justify-center p-12 text-center">
                  <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-6">
                    <Inbox size={40} className="text-gray-200" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-400">Select a message to read</h3>
                  <p className="text-sm text-gray-400 mt-2 max-w-xs">
                    Choose an email from the list on the left to view its full content here.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-3 z-50"
          >
            <span className="text-sm font-medium">{error}</span>
            <button onClick={() => setError(null)} className="hover:bg-white/20 rounded-full p-1">
              <Check size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay */}
      {isLoading && !mailbox && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
          <RefreshCw size={48} className="text-blue-600 animate-spin mb-4" />
          <p className="text-lg font-medium text-gray-600">Preparing your secure mailbox...</p>
        </div>
      )}

      <style>{`
        .message-body {
          font-family: inherit;
          line-height: 1.6;
        }
        .message-body a {
          color: #2563eb;
          text-decoration: underline;
        }
        .message-body img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
        }
        .message-body table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .message-body td, .message-body th {
          border: 1px solid #e5e7eb;
          padding: 0.5rem;
        }
      `}</style>
    </div>
  );
}

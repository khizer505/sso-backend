console.log("App loaded, ChatWidget should appear");
import { useState } from 'react';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';

export default function ChatWidget({ onRefresh }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Hi! I'm your SSO assistant. Try: 'Add a teacher named Dr. Ali' or 'Generate the allocation plan'" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('http://127.0.0.1:8000/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    message: input,
    history: messages.map(m => ({
      role: m.role,
      content: m.text
    })) 
  })
});
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', text: data.reply || 'No response' }]);
      if (onRefresh) onRefresh(); // <--- This triggers the UI refresh
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: '⚠️ Error connecting to server.' }]);
    }
    setIsLoading(false);
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-2xl transition-all z-50 flex items-center gap-2"
        >
          <MessageCircle size={24} />
          <span className="font-semibold">AI Assistant</span>
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col z-50">
          {/* Header */}
          <div className="bg-blue-600 text-white px-4 py-3 rounded-t-2xl flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Bot size={20} />
              <span className="font-semibold">SSO AI Assistant</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="hover:bg-blue-700 p-1 rounded">
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="bg-blue-100 p-1.5 rounded-full h-fit"><Bot size={16} className="text-blue-700" /></div>
                )}
                <div className={`max-w-[75%] px-3 py-2 rounded-xl text-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                }`}>
                  {msg.text}
                </div>
                {msg.role === 'user' && (
                  <div className="bg-slate-200 p-1.5 rounded-full h-fit"><User size={16} className="text-slate-700" /></div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-2">
                <div className="bg-blue-100 p-1.5 rounded-full h-fit"><Bot size={16} className="text-blue-700" /></div>
                <div className="bg-white border border-slate-200 px-3 py-2 rounded-xl text-sm text-slate-500">Thinking...</div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-slate-200 flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <button
              onClick={sendMessage}
              disabled={isLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2 rounded-lg"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
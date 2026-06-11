import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Bot, User, ArrowRight, Activity, ShieldAlert, Loader } from "lucide-react";

interface Message {
  id: string;
  sender: "user" | "coordinator";
  text: string;
  timestamp: Date;
}

interface AgentChatProps {
  onSendMessage: (msg: string) => Promise<string>;
}

export default function AgentChat({ onSendMessage }: AgentChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "coordinator",
      text: "Hello, Eugene. I am Beluma, your autonomous AI Health Agent. I am fully authorized to retrieve your unified health data (coupled with Fasten Health clinical records and IoT biometric wearable sensors), schedule appointments via our interactive voice integrations dialer, and pre-fill clinical intake or referral forms for you. How may I coordinate your care today?",
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const shortcuts = [
    "Analyze my recent lab trends and HbA1c status.",
    "Do I have any overdue care gaps on my HEDIS profile?",
    "Review my specialist network for podiatry or eye care.",
    "Scan for scheduling conflicts on Wednesday, June 3rd."
  ];

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    try {
      const resultText = await onSendMessage(text);
      const botMsg: Message = {
        id: `c-${Date.now()}`,
        sender: "coordinator",
        text: resultText,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        sender: "coordinator",
        text: "I encountered an issue communicating with the server environment. Please satisfy your Gemini API key inside the Secrets panel to resume clinical coordination.",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-natural-border shadow-sm flex flex-col h-[calc(100vh-14rem)] overflow-hidden">
      {/* Header Banner */}
      <div className="p-4 border-b border-natural-border-light bg-[#fdfcf8] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-natural-primary flex items-center justify-center text-white shadow-sm">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-natural-primary font-sans">Beluma AI Health Agent</h3>
              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
            </div>
            <p className="text-[11px] text-natural-secondary">Secured with Active Encryption & Strict HIPAA Logs</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-natural-primary text-white bg-opacity-10 rounded-lg px-2.5 py-1 text-natural-primary text-[11px] font-bold self-start sm:self-auto border border-natural-border">
          <Sparkles className="h-3.5 w-3.5" />
          Gemini 3.5 Core
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f5f5f0]/30">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3.5 max-w-[85%] ${
              m.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            <div
              className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                m.sender === "user"
                  ? "bg-natural-dark text-white"
                  : m.text.includes("issue") 
                    ? "bg-red-50 text-red-600 border border-red-100" 
                    : "bg-natural-primary text-white shadow-xs"
              }`}
            >
              {m.sender === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>

            <div
              className={`p-4 rounded-2xl shadow-2xs leading-relaxed text-sm ${
                m.sender === "user"
                  ? "bg-natural-dark text-white rounded-tr-none"
                  : m.text.includes("issue")
                    ? "bg-rose-50 border border-rose-100 text-slate-800 rounded-tl-none font-semibold"
                    : "bg-white border-l-4 border-l-natural-primary border border-natural-border-light text-natural-dark rounded-tl-none"
              }`}
            >
              <div className="whitespace-pre-wrap font-sans text-xs sm:text-sm">{m.text}</div>
              <span
                className={`text-[9px] mt-2 block text-right font-semibold ${
                  m.sender === "user" ? "text-natural-secondary/60" : "text-natural-secondary"
                }`}
              >
                {m.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start gap-3.5 max-w-[80%] mr-auto">
            <div className="h-8 w-8 rounded-lg bg-natural-primary text-white flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4" />
            </div>
            <div className="bg-white border-l-4 border-l-natural-primary border border-natural-border-light p-4 rounded-2xl rounded-tl-none shadow-xs flex items-center gap-2">
              <Loader className="h-4 w-4 text-natural-primary animate-spin" />
              <span className="text-xs font-semibold text-natural-secondary">Synthesizing clinical record context...</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Shortcuts & Input Area */}
      <div className="p-4 border-t border-natural-border-light bg-white space-y-4">
        {/* Helper shortcuts chips */}
        {messages.length === 1 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest px-1">Suggested clinical queries</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shortcuts.map((sc, id) => (
                <button
                  key={id}
                  onClick={() => handleSend(sc)}
                  className="p-2.5 border border-natural-border hover:border-natural-primary/50 hover:bg-natural-bg/30 text-left text-xs font-bold text-natural-dark/90 rounded-xl transition-all flex items-center justify-between gap-2 shadow-2xs cursor-pointer"
                >
                  <span className="truncate">{sc}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-natural-secondary flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputValue);
          }}
          className="flex items-center gap-2 bg-natural-bg/50 border border-natural-border rounded-xl p-1.5 focus-within:border-natural-primary focus-within:ring-2 focus-within:ring-[#5a5a40]/10 transition-all duration-150"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about clinical values, scheduling reviews, or prefilling intake forms..."
            className="flex-1 bg-transparent px-3 py-2 text-sm text-natural-dark outline-hidden border-0 placeholder:text-natural-secondary"
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="h-10 w-10 bg-natural-primary hover:bg-[#40402e] disabled:opacity-40 text-white rounded-lg flex items-center justify-center transition shadow-xs cursor-pointer"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
}

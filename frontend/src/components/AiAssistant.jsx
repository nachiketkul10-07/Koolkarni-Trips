import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, X, Maximize2, Minimize2, Trash2, ArrowRight } from 'lucide-react';

const QUICK_PROMPTS = [
  'bol na',
  'bolo na',
  'My scheduled plan',
  'पुणे ते मुंबई बस दाखवा',
  'pune te mumbai bus dakhva na',
  'delhi se jaipur train batao na',
  'रद्द करण्याचे नियम काय आहेत?',
  'Explain DBMS architecture',
];

const WELCOME_MSG = {
  role: 'assistant',
  content:
    'Namaste / नमस्कार! I am your **Koolkarni Trips AI Travel Assistant**.\n\nAsk me in **English, हिंदी, मराठी, Hinglish ("bolo na"), or Minglish ("bol na")**! I can search 5,58,013+ places, show live buses/trains/flights, check hotels, and display your **total scheduled plan**.',
  actions: [],
};

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*|`[^`]+`)/g);
    return (
      <React.Fragment key={i}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={idx}>{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                style={{
                  background: 'rgba(24, 96, 112, 0.14)',
                  padding: '2px 6px',
                  borderRadius: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.84em',
                }}
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
        {i < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function mapActionRoute(href) {
  if (!href) return '/';
  return href
    .replace(/^index\.html/, '/transport')
    .replace(/^transport\.html/, '/transport')
    .replace(/^hotels\.html/, '/hotels')
    .replace(/^bookings\.html/, '/bookings')
    .replace(/^login\.html/, '/login');
}

export default function AiAssistant() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('kt_chat_history_v3') || '[]');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {}
    return [WELCOME_MSG];
  });

  const logRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem('kt_chat_history_v3', JSON.stringify(messages.slice(-14)));
    } catch {}
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, open, busy]);

  const sendMessage = async (text) => {
    const prompt = String(text || '').trim();
    if (!prompt || busy) return;

    const userMsg = { role: 'user', content: prompt };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setBusy(true);

    try {
      const historyPayload = nextMessages
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/v1/chat', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, history: historyPayload }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.error || 'Could not reach the assistant right now.' },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.reply, actions: data.actions || [] },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Network issue while contacting the travel assistant. Please retry.' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const clearChat = () => {
    setMessages([WELCOME_MSG]);
    try {
      sessionStorage.removeItem('kt_chat_history_v3');
    } catch {}
  };

  return (
    <div className="no-print">
      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.96 }}
        aria-expanded={open}
        aria-label="Open Koolkarni Trips AI Travel Assistant"
        style={{
          position: 'fixed',
          right: 24,
          bottom: 24,
          zIndex: 9990,
          border: 0,
          borderRadius: 9999,
          background: 'linear-gradient(135deg, #f8b048 0%, #f59e0b 100%)',
          color: '#071820',
          fontWeight: 800,
          fontSize: '0.94rem',
          padding: '13px 22px',
          boxShadow: '0 12px 30px rgba(245, 158, 11, 0.42), 0 4px 12px rgba(7, 24, 32, 0.2)',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Sparkles size={18} />
        <span>{open ? 'Close Assistant' : 'AI Travel Assistant'}</span>
      </motion.button>

      {/* Spacious Spring-Animated Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            aria-label="Koolkarni AI Travel Assistant"
            style={{
              position: 'fixed',
              right: 24,
              bottom: 84,
              width: expanded ? 'min(620px, calc(100vw - 32px))' : 'min(430px, calc(100vw - 32px))',
              height: expanded ? 'min(720px, calc(100vh - 110px))' : 'min(600px, calc(100vh - 110px))',
              zIndex: 9991,
              background: 'var(--kt-surface)',
              border: '1px solid var(--kt-line)',
              borderRadius: 24,
              boxShadow: '0 26px 70px rgba(7, 24, 32, 0.34)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              transition: 'width 0.25s ease, height 0.25s ease',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '16px 18px',
                background: 'linear-gradient(135deg, #071820 0%, #143f4b 100%)',
                color: '#faf7f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flex: 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #f8b048, #f59e0b)',
                    color: '#071820',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 900,
                    boxShadow: '0 4px 12px rgba(248,176,72,0.35)',
                  }}
                >
                  <Sparkles size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.2 }}>
                    Koolkarni AI Companion
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'rgba(250, 247, 240, 0.78)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 2,
                    }}
                  >
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: '#4ade80',
                        display: 'inline-block',
                      }}
                    />
                    558k Places • Multilingual • Live DB
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={clearChat}
                  title="Clear conversation"
                  style={headerIconBtnStyle}
                >
                  <Trash2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  title={expanded ? 'Compact window' : 'Expand window'}
                  style={headerIconBtnStyle}
                >
                  {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Close assistant"
                  style={headerIconBtnStyle}
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Messages Log */}
            <div
              ref={logRef}
              className="pattern-dots"
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '18px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                backgroundColor: 'var(--kt-cream)',
              }}
            >
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '88%',
                      padding: '12px 15px',
                      borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: isUser
                        ? 'linear-gradient(135deg, #0e2c36 0%, #186070 100%)'
                        : 'var(--kt-surface)',
                      color: isUser ? '#faf7f0' : 'var(--kt-ink)',
                      border: isUser ? '0' : '1px solid var(--kt-line)',
                      boxShadow: 'var(--shadow-sm)',
                      fontSize: '0.9rem',
                      lineHeight: 1.55,
                    }}
                  >
                    <div>{renderFormattedText(msg.content)}</div>

                    {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                        {msg.actions.map((act, aIdx) => (
                          <button
                            key={aIdx}
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate(mapActionRoute(act.href));
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '7px 12px',
                              borderRadius: 10,
                              border: 0,
                              background: 'linear-gradient(135deg, #f8b048, #f59e0b)',
                              color: '#071820',
                              fontWeight: 800,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                            }}
                          >
                            <span>{act.label}</span>
                            <ArrowRight size={13} />
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {busy && (
                <div
                  style={{
                    alignSelf: 'flex-start',
                    padding: '12px 16px',
                    borderRadius: '18px 18px 18px 4px',
                    background: 'var(--kt-surface)',
                    border: '1px solid var(--kt-line)',
                    display: 'flex',
                    gap: 5,
                    alignItems: 'center',
                  }}
                >
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.14 }}
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: 'var(--kt-ocean)',
                        display: 'inline-block',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div
              style={{
                padding: '10px 14px',
                borderTop: '1px solid var(--kt-line)',
                background: 'var(--kt-surface)',
                display: 'flex',
                gap: 7,
                overflowX: 'auto',
                flex: 'none',
              }}
            >
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => sendMessage(q)}
                  style={{
                    whiteSpace: 'nowrap',
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid var(--kt-line)',
                    background: 'var(--kt-soft-surface)',
                    color: 'var(--kt-ink)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flex: 'none',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              style={{
                padding: '12px 14px',
                borderTop: '1px solid var(--kt-line)',
                background: 'var(--kt-surface)',
                display: 'flex',
                gap: 10,
                flex: 'none',
              }}
            >
              <input
                type="text"
                className="ui-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in English, मराठी, हिंदी, Hinglish, Minglish..."
                maxLength={1200}
                disabled={busy}
                style={{ flex: 1, padding: '10px 14px', borderRadius: 14 }}
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="ui-btn-primary"
                style={{ padding: '10px 16px', borderRadius: 14 }}
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

const headerIconBtnStyle = {
  width: 30,
  height: 30,
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(255,255,255,0.08)',
  color: '#faf7f0',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

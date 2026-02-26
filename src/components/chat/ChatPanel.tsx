import { useState, useRef, useEffect } from 'react'
import { Send, MessageSquare, X, ChevronDown } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { getNpcResponse } from '../../engine/scenarioEngine'

const AVATARS: Record<string, string> = {
  dave: '👨‍💻',
  sarah: '👩‍💻',
  raj: '🧑‍💻',
  alex: '👤',
}

const QUICK_PROMPTS = [
  "What's the BGP ASN?",
  "What's your public IP?",
  "What's your on-prem CIDR?",
  "What routing type do you use?",
  "Is the tunnel up on your end?",
  "What's the issue?",
  "What did you change?",
  "Are you sure about that?",
]

export function ChatPanel() {
  const { scenario, chatHistory, sendMessage, addNpcMessage } = useGameStore()
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(true)
  const [isTyping, setIsTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, isTyping])

  if (!scenario) return null

  const { npc } = scenario
  const avatar = AVATARS[npc.avatar] ?? '👤'

  function handleSend(text: string) {
    const msg = text.trim()
    if (!msg) return
    sendMessage(msg)
    setInput('')
    setIsTyping(true)

    // Simulate NPC typing delay
    const delay = 800 + Math.random() * 1200
    setTimeout(() => {
      const response = getNpcResponse(msg, scenario!, chatHistory)
      addNpcMessage(response)
      setIsTyping(false)
    }, delay)
  }

  return (
    <div className={`flex flex-col border-l border-gray-200 bg-white transition-all duration-300 ${open ? 'w-80' : 'w-10'} shrink-0`}>
      {/* Header */}
      <div
        className="flex items-center gap-2 px-3 py-2 bg-aws-navy-light text-white cursor-pointer"
        onClick={() => setOpen(o => !o)}
      >
        {open ? (
          <>
            <span className="text-base">{avatar}</span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium truncate">{npc.name}</div>
              <div className="text-xs text-gray-400 truncate">{npc.role}</div>
            </div>
            <X size={14} className="shrink-0 text-gray-400 hover:text-white" />
          </>
        ) : (
          <MessageSquare size={16} className="mx-auto" />
        )}
      </div>

      {open && (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                {msg.role === 'npc' && (
                  <div className="text-lg shrink-0 leading-none mt-1">{avatar}</div>
                )}
                <div className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-aws-blue text-white rounded-tr-sm'
                    : 'bg-gray-100 text-aws-text rounded-tl-sm'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-2">
                <div className="text-lg shrink-0">{avatar}</div>
                <div className="bg-gray-100 rounded-lg rounded-tl-sm px-3 py-2">
                  <div className="flex gap-1 items-center h-4">
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick prompts */}
          <div className="px-2 py-1 border-t border-gray-100 flex flex-wrap gap-1">
            {QUICK_PROMPTS.slice(0, 4).map(p => (
              <button
                key={p}
                onClick={() => handleSend(p)}
                className="text-xs px-2 py-0.5 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-2 border-t border-gray-200 flex gap-2">
            <input
              className="aws-input text-xs"
              placeholder={`Ask ${npc.name}...`}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend(input)}
            />
            <button
              onClick={() => handleSend(input)}
              disabled={!input.trim() || isTyping}
              className="aws-btn-primary px-2 py-1 disabled:opacity-50"
            >
              <Send size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  )
}


import { useEffect, useRef, useState } from 'react'
import {
  Bot,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import api, { getApiErrorMessage } from '../services/api'

const suggestedQuestions = [
  'What can I track in CapTax AI?',
  'How does FIFO matching work?',
  'What information should I review before filing taxes?',
]

const MAX_CHAT_CONTENT_BYTES = 32000
const MAX_CONTEXT_MESSAGES = 6

function getUtf8Length(value) {
  return new TextEncoder().encode(value).length
}

function createRequestMessages(history, content) {
  const recentHistory = history.slice(-MAX_CONTEXT_MESSAGES)
  const requestMessages = [...recentHistory, { role: 'user', content }]
  let totalBytes = requestMessages.reduce(
    (total, message) => total + getUtf8Length(message.content),
    0,
  )

  while (totalBytes > MAX_CHAT_CONTENT_BYTES && recentHistory.length > 0) {
    const oldestPair = recentHistory.splice(0, 2)
    totalBytes -= oldestPair.reduce(
      (total, message) => total + getUtf8Length(message.content),
      0,
    )
    requestMessages.splice(0, oldestPair.length)
  }

  return requestMessages
}

export default function Chatbot() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [includePortfolioContext, setIncludePortfolioContext] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const conversationRef = useRef(null)
  const shouldAutoScrollRef = useRef(true)
  const activeRequestRef = useRef(null)
  const conversationVersionRef = useRef(0)

  useEffect(() => {
    const conversation = conversationRef.current
    if (conversation && shouldAutoScrollRef.current) {
      conversation.scrollTo({
        top: conversation.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [messages, sending])

  useEffect(() => () => {
    conversationVersionRef.current += 1
    activeRequestRef.current?.abort()
  }, [])

  const sendMessage = async (event) => {
    event.preventDefault()

    const content = draft.trim()

    if (!content || sending) return

    const requestVersion = conversationVersionRef.current
    const controller = new AbortController()
    activeRequestRef.current = controller

    const nextMessages = createRequestMessages(messages, content)

    try {
      setSending(true)
      setError('')

      const response = await api.post('/chat', {
        messages: nextMessages,
        include_portfolio_context: includePortfolioContext,
      }, {
        signal: controller.signal,
      })

      if (requestVersion !== conversationVersionRef.current) return

      if (typeof response.data?.reply !== 'string' || !response.data.reply.trim()) {
        throw new Error('The assistant returned an invalid response.')
      }

      setMessages((current) => [
        ...current,
        { role: 'user', content },
        { role: 'assistant', content: response.data.reply },
      ])

      setDraft((current) => current === content ? '' : current)
    } catch (requestError) {
      if (requestVersion !== conversationVersionRef.current) return

      if (requestError.code !== 'ERR_CANCELED') {
        setError(getApiErrorMessage(
          requestError,
          'The assistant could not respond. Please try again.',
        ))
      }
    } finally {
      if (requestVersion === conversationVersionRef.current) {
        activeRequestRef.current = null
        setSending(false)
      }
    }
  }

  const clearConversation = () => {
    conversationVersionRef.current += 1
    activeRequestRef.current?.abort()
    activeRequestRef.current = null
    shouldAutoScrollRef.current = true
    setMessages([])
    setDraft('')
    setSending(false)
    setError('')
  }

  return (
    <main className="assistant-viewport flex min-w-0 flex-1 flex-col bg-[var(--bg-primary)] px-4 py-4 text-[var(--text-primary)] sm:px-6 sm:py-4 lg:px-10 lg:py-3">
      <div className="mx-auto flex w-full flex-1 max-w-7xl flex-col">

        {/* Page heading */}
        <div className="mb-2 flex shrink-0 items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              CapTax AI assistant
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Ask a question
            </h1>

            <p className="mt-1 hidden max-w-4xl text-sm leading-5 text-[var(--text-secondary)] sm:block">
              Get help understanding investment records, FIFO, and tax analytics.
              Answers can be inaccurate and are not professional advice.
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearConversation}
              aria-label="New chat"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)]"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}
        </div>

        {/* Chat container */}
        <section className="flex h-[75dvh] shrink-0 min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] shadow-sm">

          {/* Chat header */}
          <div className="assistant-chat-header flex shrink-0 items-center gap-3 border-b border-[var(--border-primary)] px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <MessageCircle size={18} />
            </span>

            <div>
              <p className="text-sm font-semibold">AI chat</p>
              <p className="text-xs text-[var(--text-muted)]">
                AI-powered assistant
              </p>
            </div>
          </div>

          {/* Conversation area */}
          <div
            ref={conversationRef}
            onScroll={(event) => {
              const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
              shouldAutoScrollRef.current =
                scrollHeight - scrollTop - clientHeight < 96
            }}
            className={`min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 ${
              messages.length === 0 ? 'flex flex-col gap-5' : 'space-y-5'
            }`}
            aria-live="polite"
            aria-label="Conversation"
          >
            {messages.length === 0 ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Bot size={23} />
                </span>

                <h2 className="mt-4 text-base font-semibold">
                  How can I help?
                </h2>

                <p className="mt-1 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
                  Ask a general question, or choose to include your transaction
                  history for a more personalized answer.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => setDraft(question)}
                      className="rounded-full border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const isUser = message.role === 'user'

                return (
                  <div
                    key={`${index}-${message.role}`}
                    className={`flex min-w-0 gap-3 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!isUser && (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Bot size={16} />
                      </span>
                    )}

                    <div
                      className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                        isUser
                          ? 'bg-[var(--accent)] text-white dark:text-[#062116]'
                          : 'border border-[var(--border-primary)] bg-[var(--surface-secondary)] text-[var(--text-primary)]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                      ) : (
                        <div
                          className="max-w-none break-words
                          [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-bold
                          [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold
                          [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold
                          [&_p]:mb-2 [&_p:last-child]:mb-0
                          [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5
                          [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5
                          [&_li]:my-1
                          [&_strong]:font-semibold
                          [&_a]:text-[var(--accent)] [&_a]:underline
                          [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:pl-3
                          [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-black/5 [&_pre]:p-3
                          [&_code]:rounded [&_code]:bg-black/5 [&_code]:px-1
                          [&_table]:w-full [&_table]:border-collapse
                          [&_th]:border [&_th]:border-[var(--border-primary)]
                          [&_td]:border [&_td]:border-[var(--border-primary)]
                          [&_th]:p-2 [&_td]:p-2 [&_th]:text-left"
                        >
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              a: ({ children, ...props }) => (
                                <a
                                  {...props}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {children}
                                </a>
                              ),
                              table: ({ children }) => (
                                <div className="my-3 max-w-full overflow-x-auto">
                                  <table>{children}</table>
                                </div>
                              ),
                            }}
                          >
                            {message.content || ''}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-secondary)] text-[var(--text-secondary)]">
                        <UserRound size={16} />
                      </span>
                    )}
                  </div>
                )
              })
            )}

            {/* Loading indicator */}
            {sending && (
              <div className="flex items-center gap-3 text-sm text-[var(--text-muted)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Bot size={16} />
                </span>
                Thinking…
              </div>
            )}

          </div>

          {/* Message input */}
          <form
            onSubmit={sendMessage}
            className="assistant-chat-form shrink-0 border-t border-[var(--border-primary)] p-4 sm:p-5"
          >
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-700 dark:text-red-300"
              >
                {error}
              </p>
            )}

            {/* Transaction history option */}
            <label className="assistant-chat-privacy mb-3 flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={includePortfolioContext}
                onChange={(event) =>
                  setIncludePortfolioContext(event.target.checked)
                }
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />

              <span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                  <ShieldCheck size={14} />
                  Use my transaction history for personalized answers
                </span>

                <span className="block">
                  Your questions and conversation are sent to the AI service
                  for every reply. When enabled, CapTax also sends transaction
                  counts, type totals, symbols, and up to 20 recent transactions
                  (dates, types, quantities, unit prices, currencies, and total
                  values). This is off by default; broker names, account names,
                  and credentials are not part of that transaction context.
                </span>
              </span>
            </label>

            {/* Text input and send button */}
            <div className="flex items-end gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] p-2 focus-within:border-[var(--accent)]">
              <label className="sr-only" htmlFor="chat-message">
                Your question
              </label>

              <textarea
                id="chat-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                maxLength={2000}
                rows={2}
                placeholder="Ask CapTax AI…"
                className="assistant-chat-input max-h-36 min-h-12 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-0"
              />

              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#062116]"
              >
                <Send size={16} />
              </button>
            </div>

            <p className="assistant-chat-footer mt-2 text-[10px] leading-4 text-[var(--text-muted)]">
              Verify important tax and financial information with qualified professionals.
            </p>
          </form>
        </section>
      </div>
    </main>
  )
}

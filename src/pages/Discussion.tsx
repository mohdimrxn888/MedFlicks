import { format, isToday, isYesterday, parseISO } from 'date-fns'
import { AtSign, ChevronDown, FileText, Link2, LoaderCircle, MessagesSquare, PlayCircle, SendHorizontal, Trash } from 'lucide-react'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Chips, PageHeader, cx } from '../components/ui'
import { useAuth } from '../context/auth'
import { useData } from '../context/data'
import { useToast } from '../context/toast'
import { friendlyError } from '../lib/backend'
import { initials } from '../lib/format'
import { CHAT_CHANNELS, optLabel, PERSON_ROLE } from '../lib/options'
import type { Message } from '../lib/types'
import { isTouch } from '../lib/useMedia'

function useChat() {
  const { backend } = useData()
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const b = await backend()
      setMessages(await b.chat.list())
      setError(null)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setLoading(false)
    }
  }, [backend])

  useEffect(() => {
    let off = () => {}
    let alive = true
    load()
    backend().then((b) => {
      if (!alive) return
      off = b.chat.subscribe({
        insert: (m) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m])),
        remove: (id) => setMessages((list) => list.filter((x) => x.id !== id)),
      })
    })
    // catch up if the tab slept or the live connection dropped
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      off()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [backend, load])

  const post = async (channel: string, body: string) => {
    const b = await backend()
    const m = await b.chat.post(channel, body)
    setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]))
  }
  const remove = async (id: string) => {
    const b = await backend()
    await b.chat.remove(id)
    setMessages((list) => list.filter((x) => x.id !== id))
  }
  return { messages, loading, error, post, remove }
}

export function Discussion() {
  const { user, isAdmin } = useAuth()
  const toast = useToast()
  const { messages, loading, error, post, remove } = useChat()
  const [filter, setFilter] = useState('all')
  const [channel, setChannel] = useState('general')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const stick = useRef(true)

  const shown = useMemo(() => (filter === 'all' ? messages : messages.filter((m) => m.channel === filter)), [messages, filter])
  const counts = useMemo(() => messages.reduce<Record<string, number>>((c, m) => ((c[m.channel] = (c[m.channel] ?? 0) + 1), c), {}), [messages])

  // keep the newest message in view unless the reader scrolled up
  useLayoutEffect(() => {
    const el = listRef.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [shown])

  useEffect(() => {
    if (filter !== 'all') setChannel(filter)
  }, [filter])

  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    stick.current = true
    try {
      await post(channel, body)
      setText('')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setSending(false)
    }
  }

  const touch = isTouch()
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !touch) {
      e.preventDefault()
      send()
    }
  }

  return (
    <>
      <div className="max-lg:hidden">
        <PageHeader title="Discussion" subtitle="Share myth videos, reaction videos and ideas for MedFlicks Originals. Everyone in the app can read this." />
      </div>

      {/* phones & tablets: fills the screen between the header and the tab bar (or the keyboard), like a messaging app */}
      <div className="flex flex-col overflow-hidden bg-panel max-lg:fixed max-lg:inset-x-0 max-lg:top-[var(--app-top,7rem)] max-lg:bottom-[calc(var(--app-bottom,4.5rem)+var(--kb,0px))] max-lg:z-30 lg:h-[calc(100dvh-15rem)] lg:min-h-[28rem] lg:rounded-2xl lg:border lg:border-line">
        <div className="border-b border-line px-4 py-2.5 sm:py-3">
          <Chips value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: messages.length }, ...CHAT_CHANNELS.map((c) => ({ ...c, count: counts[c.value] ?? 0 }))]} />
        </div>

        <div
          ref={listRef}
          onScroll={(e) => {
            const el = e.currentTarget
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
          }}
          className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
          aria-live="polite"
        >
          {loading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-muted">
              <LoaderCircle className="size-4 animate-spin" /> Loading messages…
            </div>
          ) : error ? (
            <p className="m-auto max-w-md rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad-text">{error}</p>
          ) : shown.length ? (
            <ol className="space-y-3">
              {shown.map((m, i) => {
                const prev = shown[i - 1]
                const newDay = !prev || prev.created_at.slice(0, 10) !== m.created_at.slice(0, 10)
                const grouped = !newDay && prev && prev.author_id === m.author_id && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60000
                return (
                  <Fragment key={m.id}>
                    {newDay && (
                      <li className="flex items-center gap-3 py-1 text-[11px] font-medium text-faint" aria-hidden>
                        <span className="h-px flex-1 bg-line" />
                        {dayLabel(m.created_at)}
                        <span className="h-px flex-1 bg-line" />
                      </li>
                    )}
                    <Bubble m={m} mine={m.author_id === user?.id} grouped={!!grouped} showChannel={filter === 'all'} canDelete={isAdmin || m.author_id === user?.id} onDelete={() => remove(m.id).catch((e) => toast(friendlyError(e), 'error'))} />
                  </Fragment>
                )
              })}
            </ol>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="grid size-11 place-items-center rounded-xl bg-raised text-faint">
                <MessagesSquare className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-fg">{filter === 'all' ? 'Start the conversation' : `No ${optLabel(CHAT_CHANNELS, filter).toLowerCase()} yet`}</p>
              <p className="mt-1 max-w-xs text-sm text-muted">Paste a link to a myth video or a reaction video and say why it’d make a good session.</p>
            </div>
          )}
        </div>

        <form onSubmit={send} className="border-t border-line bg-panel px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3">
          {/* phones: topic as a small pill above the message box */}
          <div className="relative mb-1.5 inline-flex items-center sm:hidden">
            <span className="text-xs text-faint">Posting in</span>
            <select
              className="cursor-pointer appearance-none bg-transparent py-1 pr-5 pl-1.5 font-medium text-brand-text outline-none [field-sizing:content]"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              aria-label="Topic"
            >
              {CHAT_CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 size-4 text-brand-text" />
          </div>
          <div className="flex items-end gap-2">
            <select className="field hidden h-10 w-auto shrink-0 text-xs sm:block" value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Topic">
              {CHAT_CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <textarea
              className="field scrollbar-thin max-h-36 min-h-11 flex-1 resize-none rounded-3xl px-4 py-2.5 leading-6 sm:min-h-10 sm:rounded-lg sm:px-3 sm:leading-5"
              rows={Math.min(5, Math.max(1, text.split('\n').length))}
              placeholder="Write a message or paste a link…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
              maxLength={4000}
              enterKeyHint={touch ? 'enter' : 'send'}
              aria-label="Message"
            />
            <button
              type="submit"
              disabled={!text.trim() || sending}
              onPointerDown={(e) => e.preventDefault() /* keep the keyboard open after sending */}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hi disabled:cursor-not-allowed disabled:opacity-40 sm:size-10 sm:rounded-lg"
              aria-label="Send"
            >
              {sending ? <LoaderCircle className="size-5 animate-spin sm:size-4" /> : <SendHorizontal className="size-5 sm:size-4" />}
            </button>
          </div>
          <p className="mt-1.5 hidden text-[11px] text-faint sm:block">Enter to send · Shift + Enter for a new line</p>
        </form>
      </div>
    </>
  )
}

function dayLabel(ts: string) {
  const d = parseISO(ts)
  return isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'EEE, d MMM yyyy')
}

const ROLE_TONE: Record<string, string> = {
  admin: 'text-brand-text',
  viewer: 'text-info',
  influencer: 'text-violet-text',
  both: 'text-good-text',
  ambassador: 'text-role-amb',
}

function Bubble({ m, mine, grouped, showChannel, canDelete, onDelete }: { m: Message; mine: boolean; grouped: boolean; showChannel: boolean; canDelete: boolean; onDelete: () => void }) {
  const [armed, setArmed] = useState(false)
  const [actions, setActions] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])

  return (
    <li className={cx('group flex gap-2.5', mine && 'flex-row-reverse', grouped && '-mt-2')}>
      <div className="w-8 shrink-0">
        {!grouped && <span className={cx('grid size-8 place-items-center rounded-full text-[11px] font-semibold', mine ? 'bg-brand/15 text-brand-text' : 'bg-raised text-muted')}>{initials(m.author_name)}</span>}
      </div>
      <div className={cx('flex max-w-[min(36rem,85%)] min-w-0 flex-col sm:max-w-[min(36rem,80%)]', mine && 'items-end')}>
        {!grouped && (
          <div className={cx('mb-1 flex flex-wrap items-baseline gap-x-2 text-xs', mine && 'flex-row-reverse')}>
            <span className="font-medium text-fg">{mine ? 'You' : m.author_name}</span>
            <span className={cx('text-[11px]', ROLE_TONE[m.author_role] ?? 'text-faint')}>{PERSON_ROLE[m.author_role] ?? ''}</span>
            <span className="text-[11px] text-faint">{format(parseISO(m.created_at), 'h:mm a')}</span>
          </div>
        )}
        <div className={cx('flex items-center gap-1', mine && 'flex-row-reverse')}>
          <div
            onClick={() => canDelete && setActions((v) => !v)}
            className={cx('min-w-0 rounded-2xl px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap sm:text-sm', mine ? 'rounded-tr-md bg-brand/12 text-fg ring-1 ring-brand/25' : 'rounded-tl-md bg-raised text-fg')}>
            {showChannel && m.channel !== 'general' && <span className="mb-1 block text-[10px] font-semibold tracking-wider text-muted uppercase">{optLabel(CHAT_CHANNELS, m.channel)}</span>}
            <Linkified text={m.body} />
          </div>
          {canDelete && (
            <button
              onClick={() => (armed ? onDelete() : setArmed(true))}
              className={cx(
                'shrink-0 cursor-pointer rounded-md p-2.5 text-faint transition-opacity hover:bg-raised hover:text-bad-text focus:opacity-100 sm:p-1.5',
                armed || actions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                armed && 'text-bad-text',
              )}
              aria-label={armed ? 'Tap again to delete' : 'Delete message'}
              title={armed ? 'Tap again to delete' : 'Delete'}
            >
              <Trash className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])/g

function Linkified({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(URL_RE)) {
    const url = match[0]
    const at = match.index ?? 0
    if (at > last) parts.push(text.slice(last, at))
    parts.push(<LinkChip key={at} url={url} />)
    last = at + url.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

function LinkChip({ url }: { url: string }) {
  let host = ''
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return <>{url}</>
  }
  const kind = /instagram\.com/.test(host)
    ? { icon: AtSign, label: 'Instagram' }
    : /youtube\.com|youtu\.be/.test(host)
      ? { icon: PlayCircle, label: 'YouTube' }
      : /drive\.google|docs\.google/.test(host)
        ? { icon: FileText, label: 'Google Drive' }
        : { icon: Link2, label: host }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="my-0.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-tint/[0.06] px-2 py-1 align-middle text-xs font-medium text-info ring-1 ring-tint/10 hover:underline" title={url}>
      <kind.icon className="size-3.5 shrink-0" />
      <span className="shrink-0">{kind.label}</span>
      <span className="min-w-0 truncate font-normal text-faint">{url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 42)}</span>
    </a>
  )
}

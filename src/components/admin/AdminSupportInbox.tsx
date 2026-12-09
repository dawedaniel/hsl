import { useEffect, useState, FormEvent } from 'react'
import { Headphones, Send } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { SupportMessage } from '../../types'

interface Thread {
  userId: string
  userName: string
  userEmail: string
  accountType: string
  lastMessage: string
  awaitingReply: boolean
  lastMessageAt: string
}

const ACCOUNT_LABELS: Record<string, string> = {
  traveler: 'Voyageur',
  host: 'Établissement',
  partner: 'Partenaire',
  admin: 'Admin',
}

// Boîte de réception de l'assistance : fils ouverts par les voyageurs,
// établissements et partenaires, avec réponse directe.
const AdminSupportInbox = () => {
  const [threads, setThreads] = useState<Thread[]>([])
  const [active, setActive] = useState<Thread | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  const loadThreads = () =>
    apiFetch<{ threads: Thread[] }>('/support/threads', { auth: true })
      .then((d) => setThreads(d.threads))
      .catch(() => setThreads([]))

  useEffect(() => {
    loadThreads()
  }, [])

  useEffect(() => {
    if (!active) return
    apiFetch<{ messages: SupportMessage[] }>(`/support/threads/${active.userId}`, { auth: true })
      .then((d) => setMessages(d.messages))
      .catch(() => setMessages([]))
  }, [active])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!active || !reply.trim()) return
    setSending(true)
    try {
      const d = await apiFetch<{ message: SupportMessage }>(`/support/threads/${active.userId}`, { method: 'POST', auth: true, body: { body: reply } })
      setMessages((prev) => [...prev, d.message])
      setReply('')
      loadThreads()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Envoi impossible.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2"><Headphones className="w-5 h-5 text-primary" /> Assistance</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2 md:max-h-[500px] overflow-y-auto">
          {threads.length === 0 ? (
            <p className="text-gray-500 text-sm">Aucune demande.</p>
          ) : (
            threads.map((t) => (
              <button
                key={t.userId}
                onClick={() => setActive(t)}
                className={`w-full text-left p-3 rounded-xl border ${active?.userId === t.userId ? 'border-primary bg-primary/5' : 'border-gray-200'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900 truncate">{t.userName}</span>
                  {t.awaitingReply && <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0" title="En attente de réponse" />}
                </div>
                <p className="text-xs text-gray-500">{ACCOUNT_LABELS[t.accountType] ?? t.accountType} · {formatDateTime(t.lastMessageAt)}</p>
                <p className="text-sm text-gray-600 truncate">{t.lastMessage}</p>
              </button>
            ))
          )}
        </div>
        <div className="md:col-span-2">
          {!active ? (
            <p className="text-gray-500 text-sm">Sélectionnez une conversation.</p>
          ) : (
            <>
              <p className="text-sm text-gray-600 mb-3">{active.userName} · {active.userEmail}</p>
              <div className="h-80 overflow-y-auto bg-gray-50 rounded-xl p-4 space-y-3 mb-4">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.fromSupport ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.fromSupport ? 'bg-primary text-white' : 'bg-white border border-gray-200'}`}>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      <p className={`text-[10px] mt-1 ${m.fromSupport ? 'text-white/70' : 'text-gray-400'}`}>{formatDateTime(m.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={send} className="flex gap-2">
                <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Votre réponse…" className="input flex-1" />
                <button type="submit" disabled={sending || !reply.trim()} className="btn-primary flex items-center gap-2 disabled:opacity-50">
                  <Send className="w-4 h-4" /> Répondre
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminSupportInbox

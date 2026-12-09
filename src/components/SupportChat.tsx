import { useEffect, useRef, useState, FormEvent } from 'react'
import { Headphones, Send } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { SupportMessage } from '../types'

// Fil de discussion de l'utilisateur connecté avec l'assistance
// HomeSweetLoc (24h/24), rafraîchi automatiquement toutes les 15 secondes.
const SupportChat = ({ title = "Écrire à l'assistance" }: { title?: string }) => {
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    const load = () =>
      apiFetch<{ messages: SupportMessage[] }>('/support/mine', { auth: true })
        .then((d) => active && setMessages(d.messages))
        .catch(() => undefined)
    load()
    const timer = window.setInterval(load, 15000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    setSending(true)
    setError(null)
    try {
      const d = await apiFetch<{ message: SupportMessage }>('/support/mine', { method: 'POST', auth: true, body: { body } })
      setMessages((prev) => [...prev, d.message])
      setBody('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Envoi impossible.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2">
        <Headphones className="w-5 h-5 text-primary" /> {title}
      </h2>
      <p className="text-sm text-gray-500 mb-4">Service client disponible 24h/24, 7j/7.</p>
      <div ref={listRef} className="h-72 overflow-y-auto space-y-3 bg-gray-50 rounded-xl p-4 mb-4">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-500 text-center mt-24">Posez votre question, un conseiller vous répond ici.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.fromSupport ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.fromSupport ? 'bg-white border border-gray-200' : 'bg-primary text-white'}`}>
                {m.fromSupport && <p className="text-xs font-semibold text-primary mb-0.5">Assistance HomeSweetLoc</p>}
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className={`text-[10px] mt-1 ${m.fromSupport ? 'text-gray-400' : 'text-white/70'}`}>{formatDateTime(m.createdAt)}</p>
              </div>
            </div>
          ))
        )}
      </div>
      {error && <p className="text-sm text-accent mb-2">{error}</p>}
      <form onSubmit={send} className="flex gap-2">
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Votre message…" className="input flex-1" />
        <button type="submit" disabled={sending || !body.trim()} className="btn-primary flex items-center gap-2 disabled:opacity-50">
          <Send className="w-4 h-4" /> Envoyer
        </button>
      </form>
    </div>
  )
}

export default SupportChat

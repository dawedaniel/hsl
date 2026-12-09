import { useEffect, useState, FormEvent } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface ThreadMessage {
  id: string
  senderId: string
  body: string
  createdAt: string
}

interface PropertyMessagingProps {
  propertyId: string
}

// Messagerie voyageur -> hôte : permet de poser une question sur le
// logement, l'arrivée ou les équipements avant de réserver.
const PropertyMessaging = ({ propertyId }: PropertyMessagingProps) => {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ThreadMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !user) return
    setLoading(true)
    apiFetch<{ messages: ThreadMessage[] }>(`/messages/${propertyId}/mine`, { auth: true })
      .then((data) => setMessages(data.messages))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false))
  }, [open, user, propertyId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!body.trim()) return

    setSending(true)
    try {
      const data = await apiFetch<{ message: ThreadMessage }>(`/messages/${propertyId}/mine`, {
        method: 'POST',
        body: { body },
        auth: true,
      })
      setMessages((prev) => [...prev, data.message])
      setBody('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible d'envoyer le message.")
    } finally {
      setSending(false)
    }
  }

  if (!user) {
    return (
      <p className="text-sm text-gray-500">
        Connectez-vous pour poser une question à l'hôte avant de réserver.
      </p>
    )
  }

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center space-x-2 text-primary font-semibold hover:text-primary/80 transition-colors duration-200"
      >
        <MessageSquare className="w-5 h-5" />
        <span>{open ? 'Masquer la discussion' : "Poser une question à l'hôte"}</span>
      </button>

      {open && (
        <div className="mt-4 bg-gray-50 rounded-xl p-4">
          {loading ? (
            <div className="flex justify-center py-6">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
              {messages.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Aucun message pour l'instant. Posez votre question sur le logement, l'arrivée ou les équipements.
                </p>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                      message.senderId === user.id
                        ? 'bg-primary text-white ml-auto'
                        : 'bg-white text-gray-700'
                    }`}
                  >
                    {message.body}
                  </div>
                ))
              )}
            </div>
          )}

          {error && <p className="text-sm text-accent mb-2">{error}</p>}

          <form onSubmit={handleSubmit} className="flex items-center space-x-2">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Votre question..."
              className="input flex-1"
            />
            <button
              type="submit"
              disabled={sending}
              className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors duration-200 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default PropertyMessaging

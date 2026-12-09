import React, { useState } from 'react'
import { Smartphone, CreditCard, AlertCircle } from 'lucide-react'
import { PaymentProvider } from '../context/BookingsContext'

interface PaymentFormProps {
  amount: number
  submitting: boolean
  error: string | null
  onSubmit: (input: {
    provider: PaymentProvider
    phone?: string
    card?: { number: string; expiry: string; cvc: string }
  }) => void
}

const PaymentForm: React.FC<PaymentFormProps> = ({ amount, submitting, error, onSubmit }) => {
  const [provider, setProvider] = useState<PaymentProvider>('mtn_momo')
  const [phone, setPhone] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (provider === 'card') {
      onSubmit({ provider, card: { number: cardNumber, expiry: cardExpiry, cvc: cardCvc } })
    } else {
      onSubmit({ provider, phone })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Choisissez un moyen de paiement</p>
        <div className="grid grid-cols-3 gap-2">
          {([
            { value: 'mtn_momo', label: 'MTN MoMo' },
            { value: 'orange_money', label: 'Orange Money' },
            { value: 'card', label: 'Carte' },
          ] as { value: PaymentProvider; label: string }[]).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setProvider(option.value)}
              className={`flex flex-col items-center justify-center space-y-1 p-3 rounded-xl border-2 text-xs font-medium transition-all duration-200 ${
                provider === option.value
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {option.value === 'card' ? (
                <CreditCard className="w-5 h-5" />
              ) : (
                <Smartphone className="w-5 h-5" />
              )}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      {provider === 'card' ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Numéro de carte</label>
            <input
              type="text"
              required
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4242 4242 4242 4242"
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Expiration (MM/AA)</label>
              <input
                type="text"
                required
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                placeholder="12/28"
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">CVC</label>
              <input
                type="text"
                required
                value={cardCvc}
                onChange={(e) => setCardCvc(e.target.value)}
                placeholder="123"
                className="input"
              />
            </div>
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Numéro {provider === 'mtn_momo' ? 'MTN Mobile Money' : 'Orange Money'}
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="6XXXXXXXX"
            className="input"
          />
          <p className="text-xs text-gray-500 mt-2">
            Vous recevrez une demande de confirmation sur votre téléphone.
          </p>
        </div>
      )}

      {error && (
        <div className="flex items-start space-x-2 bg-accent/10 text-accent rounded-xl p-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      <button type="submit" disabled={submitting} className="w-full btn-secondary text-lg py-4 disabled:opacity-60">
        {submitting ? 'Traitement du paiement...' : `Payer ${amount}€`}
      </button>

      <p className="text-center text-xs text-gray-400">
        Paiement simulé à des fins de démonstration — aucun montant réel n'est débité.
      </p>
    </form>
  )
}

export default PaymentForm

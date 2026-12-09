import { useState } from 'react'
import { Layers, X } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'

type TriState = '' | 'true' | 'false'

// Extranet de groupe : modification en masse des établissements cochés
// (tarifs, réservation instantanée, annulation gratuite, tarif non
// remboursable, participation au programme de fidélité).
const BulkEditBar = ({ selectedIds, onDone, onClear }: { selectedIds: string[]; onDone: () => void; onClear: () => void }) => {
  const [priceMode, setPriceMode] = useState<'' | 'set' | 'percent'>('')
  const [priceValue, setPriceValue] = useState('')
  const [instantBook, setInstantBook] = useState<TriState>('')
  const [freeCancellation, setFreeCancellation] = useState<TriState>('')
  const [loyaltyEligible, setLoyaltyEligible] = useState<TriState>('')
  const [nonRefundableDiscount, setNonRefundableDiscount] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  if (selectedIds.length === 0) return null

  const tri = (v: TriState) => (v === '' ? undefined : v === 'true')

  const apply = async () => {
    setMessage(null)
    setSaving(true)
    try {
      const d = await apiFetch<{ updated: number; skipped: string[] }>('/host/properties/bulk', {
        method: 'PATCH',
        auth: true,
        body: {
          ids: selectedIds,
          changes: {
            priceMode: priceMode || undefined,
            priceValue: priceValue === '' ? undefined : Number(priceValue),
            instantBook: tri(instantBook),
            freeCancellation: tri(freeCancellation),
            loyaltyEligible: tri(loyaltyEligible),
            nonRefundableDiscount: nonRefundableDiscount === '' ? undefined : Number(nonRefundableDiscount),
          },
        },
      })
      setMessage(
        `${d.updated} établissement${d.updated > 1 ? 's' : ''} mis à jour${d.skipped.length ? `, ${d.skipped.length} ignoré(s) (droits insuffisants)` : ''}.`
      )
      onDone()
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Modification impossible.')
    } finally {
      setSaving(false)
    }
  }

  const triSelect = (label: string, value: TriState, set: (v: TriState) => void) => (
    <label className="text-xs text-gray-600">
      {label}
      <select value={value} onChange={(e) => set(e.target.value as TriState)} className="input mt-1 text-sm">
        <option value="">Inchangé</option>
        <option value="true">Activer</option>
        <option value="false">Désactiver</option>
      </select>
    </label>
  )

  return (
    <div className="border-2 border-primary/30 bg-primary/5 rounded-2xl p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-semibold text-gray-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-primary" /> Modification en masse · {selectedIds.length} sélectionné{selectedIds.length > 1 ? 's' : ''}
        </p>
        <button onClick={onClear} className="text-gray-500 hover:text-gray-700" aria-label="Désélectionner"><X className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
        <label className="text-xs text-gray-600 col-span-2 md:col-span-2">
          Prix par nuit
          <div className="flex gap-2 mt-1">
            <select value={priceMode} onChange={(e) => setPriceMode(e.target.value as typeof priceMode)} className="input text-sm">
              <option value="">Inchangé</option>
              <option value="set">Fixer à</option>
              <option value="percent">Variation %</option>
            </select>
            <input
              type="number"
              value={priceValue}
              onChange={(e) => setPriceValue(e.target.value)}
              disabled={!priceMode}
              placeholder={priceMode === 'percent' ? '+10 / -5' : 'Montant'}
              className="input text-sm disabled:bg-gray-50"
            />
          </div>
        </label>
        {triSelect('Réservation instantanée', instantBook, setInstantBook)}
        {triSelect('Annulation gratuite', freeCancellation, setFreeCancellation)}
        {triSelect('HomeSweet Club', loyaltyEligible, setLoyaltyEligible)}
        <label className="text-xs text-gray-600">
          Remise non remb. (%)
          <input type="number" min={0} max={50} value={nonRefundableDiscount} onChange={(e) => setNonRefundableDiscount(e.target.value)} placeholder="Inchangé" className="input mt-1 text-sm" />
        </label>
      </div>
      <div className="flex items-center gap-4 mt-3">
        <button onClick={apply} disabled={saving} className="btn-primary text-sm disabled:opacity-60">{saving ? 'Application…' : 'Appliquer'}</button>
        {message && <p className="text-sm text-gray-700">{message}</p>}
      </div>
    </div>
  )
}

export default BulkEditBar

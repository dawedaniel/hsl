// Affichage des montants : même convention que le reste du site (suffixe €),
// centralisée ici pour pouvoir changer de devise à un seul endroit.
export const formatPrice = (amount: number): string => `${amount.toLocaleString('fr-FR')}€`

export const formatDate = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleDateString('fr-FR') : '—'

export const formatDateTime = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

// Convertit une date renvoyée par l'API en valeur pour <input type="date">,
// en heure locale (les dates PostgreSQL arrivent à minuit heure locale).
export const toInputDate = (value: string | null | undefined): string => {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const todayInput = (): string => toInputDate(new Date().toISOString())

export const formatDuration = (minutes: number | null | undefined): string => {
  if (!minutes) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h} h ${m ? String(m).padStart(2, '0') : ''}`.trim() : `${m} min`
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  mtn_momo: 'MTN Mobile Money',
  orange_money: 'Orange Money',
  card: 'Carte bancaire',
  cash: 'Espèces sur place',
}

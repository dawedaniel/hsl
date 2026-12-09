import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Property } from '../types'
import { formatPrice } from '../lib/format'

interface PropertyMapProps {
  properties: Property[]
  className?: string
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

// Recherche par carte : un marqueur "prix" par hébergement, avec une fiche
// résumée au clic. Fond de carte OpenStreetMap (aucune clé nécessaire).
const PropertyMap = ({ properties, className = 'h-[600px]' }: PropertyMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, { scrollWheelZoom: true }).setView([4.05, 9.77], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; contributeurs OpenStreetMap',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()

    const located = properties.filter((p) => p.latitude != null && p.longitude != null)
    for (const p of located) {
      const icon = L.divIcon({
        className: '',
        html: `<div style="display:inline-block;width:max-content;background:#3abbbd;color:#fff;font-weight:700;font-size:12px;padding:4px 8px;border-radius:9999px;box-shadow:0 2px 6px rgba(0,0,0,.3);white-space:nowrap;transform:translate(-50%,-50%)">${escapeHtml(formatPrice(p.price))}</div>`,
        iconSize: [0, 0],
      })
      const popup = `
        <div style="width:200px">
          ${p.image ? `<img src="${escapeHtml(p.image)}" style="width:100%;height:100px;object-fit:cover;border-radius:8px;margin-bottom:6px" />` : ''}
          <div style="font-weight:600;margin-bottom:2px">${escapeHtml(p.title)}</div>
          <div style="color:#666;font-size:12px;margin-bottom:4px">${escapeHtml(p.location)}</div>
          <div style="font-size:12px;margin-bottom:6px">${p.rating > 0 ? `★ ${p.rating} (${p.reviews})` : ''} ${p.freeCancellation ? '· Annulation gratuite' : ''}</div>
          <a href="/property/${encodeURIComponent(p.id)}" style="color:#3abbbd;font-weight:600">Voir les détails →</a>
        </div>`
      L.marker([p.latitude as number, p.longitude as number], { icon }).bindPopup(popup).addTo(layer)
    }

    if (located.length > 0) {
      const bounds = L.latLngBounds(located.map((p) => [p.latitude as number, p.longitude as number]))
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 })
    }
  }, [properties])

  const missing = properties.filter((p) => p.latitude == null || p.longitude == null).length

  return (
    <div>
      <div ref={containerRef} className={`w-full rounded-2xl overflow-hidden shadow-lg isolate ${className}`} />
      {missing > 0 && (
        <p className="text-xs text-gray-500 mt-2">
          {missing} hébergement{missing > 1 ? 's' : ''} sans position connue ne {missing > 1 ? 'sont' : 'est'} pas affiché{missing > 1 ? 's' : ''} sur la carte.
        </p>
      )}
    </div>
  )
}

export default PropertyMap

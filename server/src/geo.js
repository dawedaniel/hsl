// Coordonnées approximatives des principales villes, utilisées pour placer
// sur la carte un hébergement dont l'hôte n'a pas renseigné la position
// exacte. Un petit décalage stable (dérivé de l'identifiant) évite que les
// marqueurs d'une même ville se superposent.
const CITY_COORDS = {
  douala: [4.0511, 9.7679],
  yaounde: [3.848, 11.5021],
  kribi: [2.9395, 9.9101],
  limbe: [4.0186, 9.2043],
  buea: [4.1527, 9.241],
  bafoussam: [5.4781, 10.4176],
  bamenda: [5.9597, 10.1459],
  garoua: [9.3017, 13.3921],
  maroua: [10.591, 14.3159],
  ngaoundere: [7.3277, 13.5847],
  bertoua: [4.5774, 13.6846],
  ebolowa: [2.9, 11.15],
  dschang: [5.4442, 10.0532],
  paris: [48.8566, 2.3522],
  abidjan: [5.36, -4.0083],
  lagos: [6.5244, 3.3792],
  dakar: [14.7167, -17.4677],
}

const normalize = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function hashOffset(id, salt) {
  let h = 0
  for (const ch of `${id}${salt}`) h = (h * 31 + ch.charCodeAt(0)) | 0
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.04
}

export function resolveCoordinates(row) {
  if (row.latitude != null && row.longitude != null) {
    return { latitude: row.latitude, longitude: row.longitude, approximate: false }
  }
  const loc = normalize(row.location || '')
  const city = Object.keys(CITY_COORDS).find((name) => loc.includes(name))
  if (!city) return { latitude: null, longitude: null, approximate: true }
  const [lat, lng] = CITY_COORDS[city]
  return {
    latitude: lat + hashOffset(row.id, 'lat'),
    longitude: lng + hashOffset(row.id, 'lng'),
    approximate: true,
  }
}

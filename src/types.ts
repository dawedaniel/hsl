export type RentalType = 'short_term' | 'long_term' | 'both'

export interface Property {
  id: string
  title: string
  location: string
  price: number
  rating: number
  reviews: number
  image: string
  rooms: number
  guests: number
  type: string
  rentalType?: RentalType
  featured: boolean
  instantBook?: boolean
  amenities: string[]
}

export interface Amenity {
  name: string
  icon: string
}

export interface Host {
  name: string
  avatar: string
  rating: number
  reviews: number
  verified: boolean
  joinDate: string
}

export interface PropertyDetail extends Property {
  images: string[]
  bathrooms: number
  description: string
  amenitiesDetailed: Amenity[]
  host: Host
  rules: string[]
  address: string
}

export interface Review {
  id: string
  rating: number
  comment: string
  createdAt: string
  author: string
}

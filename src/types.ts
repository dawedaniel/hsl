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
  freeCancellation?: boolean
  nonRefundableDiscount?: number
  loyaltyEligible?: boolean
  latitude?: number | null
  longitude?: number | null
  promotion?: Promotion | null
}

export interface Promotion {
  name: string
  discountPercent: number
  startDate: string
  endDate: string
  minNights: number
}

export interface StayQuote {
  nights: number
  pricePerNight: number
  baseSubtotal: number
  discountLines: { label: string; percent: number; amount: number }[]
  discount: number
  subtotal: number
  serviceFee: number
  total: number
  ratePlan: 'flexible' | 'non_refundable'
  freeCancellation: boolean
  perks: string[]
  loyaltyLevel: number | null
}

export interface Loyalty {
  programName: string
  level: number
  levelName: string
  discountPercent: number
  completedBookings: number
  nextLevelAt: number | null
  bookingsToNextLevel: number
  benefits: string[]
}

export type TravelKind = 'flight' | 'car' | 'taxi' | 'attraction'

export interface TravelOffer {
  id: string
  kind: TravelKind
  title: string
  company: string
  city: string
  destination: string | null
  departTime: string | null
  arriveTime: string | null
  durationMinutes: number | null
  price: number
  memberPrice: number | null
  capacity: number
  category: string | null
  description: string | null
  image: string | null
  freeCancellation: boolean
  skipTheLine: boolean
  flexibleDropoff: boolean
  loyaltyEligible: boolean
  rating: number
  isActive: boolean
}

export interface TravelBooking {
  id: string
  reference: string
  kind: TravelKind
  offerId: string
  title: string
  company: string
  city: string
  destination: string | null
  departTime: string | null
  arriveTime: string | null
  startDate: string
  endDate: string | null
  quantity: number
  pickupLocation: string | null
  dropoffLocation: string | null
  details: string | null
  subtotal: number
  discount: number
  total: number
  status: 'confirmed' | 'cancelled'
  paymentStatus: 'paid' | 'failed'
  refundStatus: 'none' | 'requested' | 'refunded'
  freeCancellation: boolean
  createdAt: string
  cancelledAt: string | null
}

export interface PriceAlert {
  id: string
  origin: string
  destination: string
  maxPrice: number
  currentPrice: number | null
  triggered: boolean
  createdAt?: string
}

export interface SupportMessage {
  id: string
  senderId: string
  fromSupport: boolean
  body: string
  createdAt: string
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
  bio?: string
}

export interface PropertyDetail extends Property {
  images: string[]
  bathrooms: number
  description: string
  amenitiesDetailed: Amenity[]
  host: Host
  rules: string[]
  address: string
  languages?: string[]
  paymentMethods?: string[]
  breakfastPerk?: boolean
}

export interface Review {
  id: string
  rating: number
  comment: string
  createdAt: string
  author: string
  verified?: boolean
  hostReply?: string | null
  hostReplyAt?: string | null
}

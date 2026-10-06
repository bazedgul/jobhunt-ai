/**
 * Places API Service
 * Multi-provider support for business discovery
 * Providers: Geoapify (primary), Overpass/OSM (secondary), HERE (future), Google (future)
 */

// API Keys from environment
const GEOAPIFY_API_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY || '929de7e6119a4cd2abc88c32bd042a47'
const HERE_API_KEY = import.meta.env.VITE_HERE_API_KEY || ''
const GOOGLE_PLACES_KEY = import.meta.env.VITE_GOOGLE_PLACES_API_KEY || ''

// Overpass API (no key needed)
const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter'

// Category mappings for different APIs
const CATEGORY_MAPPINGS = {
  geoapify: {
    restaurant: 'catering.restaurant',
    cafe: 'catering.cafe',
    fast_food: 'catering.fast_food',
    bar: 'catering.bar',
    dentist: 'healthcare.dentist',
    doctor: 'healthcare.doctor',
    clinic: 'healthcare.clinic',
    hospital: 'healthcare.hospital',
    pharmacy: 'healthcare.pharmacy',
    gym: 'sport.fitness',
    fitness: 'sport.fitness',
    salon: 'service.beauty.hairdresser',
    spa: 'service.beauty.spa',
    beauty: 'service.beauty',
    hotel: 'accommodation.hotel',
    retail: 'commercial.shopping',
    supermarket: 'commercial.supermarket',
    car_repair: 'service.vehicle.car_repair',
    car_wash: 'service.vehicle.car_wash',
    bank: 'service.financial.bank',
    atm: 'service.financial.atm',
    school: 'education.school',
    university: 'education.university',
    lawyer: 'office.lawyer',
    accountant: 'office.accountant',
    real_estate: 'office.estate_agent',
  },
  overpass: {
    restaurant: 'amenity=restaurant',
    cafe: 'amenity=cafe',
    fast_food: 'amenity=fast_food',
    bar: 'amenity=bar',
    dentist: 'amenity=dentist',
    doctor: 'amenity=doctors',
    clinic: 'amenity=clinic',
    hospital: 'amenity=hospital',
    pharmacy: 'amenity=pharmacy',
    gym: 'leisure=fitness_centre',
    fitness: 'leisure=fitness_centre',
    salon: 'shop=hairdresser',
    spa: 'leisure=spa',
    beauty: 'shop=beauty',
    hotel: 'tourism=hotel',
    retail: 'shop=*',
    supermarket: 'shop=supermarket',
    car_repair: 'shop=car_repair',
    car_wash: 'amenity=car_wash',
    bank: 'amenity=bank',
    school: 'amenity=school',
    university: 'amenity=university',
  },
}

// Display names for categories
export const BUSINESS_CATEGORIES = [
  { id: 'restaurant', label: 'Restaurant', icon: '🍕' },
  { id: 'cafe', label: 'Cafe/Coffee Shop', icon: '☕' },
  { id: 'fast_food', label: 'Fast Food', icon: '🍔' },
  { id: 'dentist', label: 'Dentist', icon: '🦷' },
  { id: 'doctor', label: 'Doctor/Clinic', icon: '🏥' },
  { id: 'pharmacy', label: 'Pharmacy', icon: '💊' },
  { id: 'gym', label: 'Gym/Fitness', icon: '💪' },
  { id: 'salon', label: 'Salon/Hairdresser', icon: '💇' },
  { id: 'spa', label: 'Spa/Wellness', icon: '🧖' },
  { id: 'hotel', label: 'Hotel', icon: '🏨' },
  { id: 'retail', label: 'Retail Store', icon: '🛍️' },
  { id: 'supermarket', label: 'Supermarket', icon: '🛒' },
  { id: 'car_repair', label: 'Car Repair/Service', icon: '🔧' },
  { id: 'bank', label: 'Bank', icon: '🏦' },
  { id: 'school', label: 'School', icon: '🏫' },
  { id: 'real_estate', label: 'Real Estate', icon: '🏠' },
]

/**
 * Geocode location string to coordinates
 */
export async function geocodeLocation(locationString) {
  try {
    const response = await fetch(
      `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(locationString)}&limit=1&apiKey=${GEOAPIFY_API_KEY}`
    )
    const data = await response.json()

    if (data.features && data.features.length > 0) {
      const feature = data.features[0]
      return {
        success: true,
        location: {
          lat: feature.properties.lat,
          lng: feature.properties.lon,
          formatted: feature.properties.formatted,
          city: feature.properties.city,
          country: feature.properties.country,
          country_code: feature.properties.country_code,
        }
      }
    }

    return { success: false, error: 'Location not found' }
  } catch (error) {
    console.error('Geocoding error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Search businesses using Geoapify Places API
 */
export async function searchGeoapify(location, category, radiusKm = 10, limit = 100) {
  const categoryCode = CATEGORY_MAPPINGS.geoapify[category] || 'commercial'

  try {
    const response = await fetch(
      `https://api.geoapify.com/v2/places?` +
      `categories=${categoryCode}` +
      `&filter=circle:${location.lng},${location.lat},${radiusKm * 1000}` +
      `&limit=${limit}` +
      `&apiKey=${GEOAPIFY_API_KEY}`
    )

    const data = await response.json()

    if (!data.features) {
      return { success: false, error: 'No results', businesses: [] }
    }

    const businesses = data.features.map(feature => ({
      source: 'geoapify',
      source_place_id: feature.properties.place_id,
      business_name: feature.properties.name || 'Unknown Business',
      category: category,
      address: feature.properties.formatted || '',
      street: feature.properties.street,
      city: feature.properties.city,
      state: feature.properties.state,
      country: feature.properties.country,
      postcode: feature.properties.postcode,
      latitude: feature.properties.lat,
      longitude: feature.properties.lon,
      phone: feature.properties.contact?.phone || feature.properties.datasource?.raw?.phone || null,
      website: feature.properties.website || feature.properties.datasource?.raw?.website || null,
      email: feature.properties.contact?.email || feature.properties.datasource?.raw?.email || null,
      opening_hours: feature.properties.opening_hours || null,
      rating: feature.properties.rating || null,
      // Raw data for additional processing
      raw_data: feature.properties,
    }))

    // Filter out businesses without names
    const validBusinesses = businesses.filter(b => b.business_name && b.business_name !== 'Unknown Business')

    return {
      success: true,
      businesses: validBusinesses,
      total: validBusinesses.length,
      provider: 'geoapify',
    }
  } catch (error) {
    console.error('Geoapify search error:', error)
    return { success: false, error: error.message, businesses: [] }
  }
}

/**
 * Search businesses using Overpass API (OpenStreetMap)
 * Completely FREE, unlimited
 */
export async function searchOverpass(location, category, radiusKm = 10, limit = 100) {
  const categoryQuery = CATEGORY_MAPPINGS.overpass[category]

  if (!categoryQuery) {
    return { success: false, error: 'Category not supported for Overpass', businesses: [] }
  }

  // Build Overpass QL query
  const radiusMeters = radiusKm * 1000
  const [key, value] = categoryQuery.split('=')

  const query = `
    [out:json][timeout:25];
    (
      node["${key}"${value !== '*' ? `="${value}"` : ''}](around:${radiusMeters},${location.lat},${location.lng});
      way["${key}"${value !== '*' ? `="${value}"` : ''}](around:${radiusMeters},${location.lat},${location.lng});
    );
    out body ${limit};
    >;
    out skel qt;
  `

  try {
    const response = await fetch(OVERPASS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `data=${encodeURIComponent(query)}`,
    })

    const data = await response.json()

    if (!data.elements) {
      return { success: false, error: 'No results', businesses: [] }
    }

    const businesses = data.elements
      .filter(el => el.tags && el.tags.name) // Only elements with names
      .slice(0, limit)
      .map(el => ({
        source: 'overpass',
        source_place_id: `osm_${el.type}_${el.id}`,
        business_name: el.tags.name,
        category: category,
        address: buildOsmAddress(el.tags),
        street: el.tags['addr:street'],
        city: el.tags['addr:city'],
        country: el.tags['addr:country'],
        postcode: el.tags['addr:postcode'],
        latitude: el.lat || el.center?.lat,
        longitude: el.lon || el.center?.lon,
        phone: el.tags.phone || el.tags['contact:phone'] || null,
        website: el.tags.website || el.tags['contact:website'] || null,
        email: el.tags.email || el.tags['contact:email'] || null,
        opening_hours: el.tags.opening_hours || null,
        rating: null, // OSM doesn't have ratings
        raw_data: el.tags,
      }))

    return {
      success: true,
      businesses,
      total: businesses.length,
      provider: 'overpass',
    }
  } catch (error) {
    console.error('Overpass search error:', error)
    return { success: false, error: error.message, businesses: [] }
  }
}

/**
 * Build address string from OSM tags
 */
function buildOsmAddress(tags) {
  const parts = []
  if (tags['addr:housenumber']) parts.push(tags['addr:housenumber'])
  if (tags['addr:street']) parts.push(tags['addr:street'])
  if (tags['addr:city']) parts.push(tags['addr:city'])
  if (tags['addr:postcode']) parts.push(tags['addr:postcode'])
  if (tags['addr:country']) parts.push(tags['addr:country'])
  return parts.join(', ') || 'Address not available'
}

/**
 * Search businesses using HERE Places API (when available)
 */
export async function searchHere(location, category, radiusKm = 10, limit = 100) {
  if (!HERE_API_KEY) {
    return { success: false, error: 'HERE API key not configured', businesses: [] }
  }

  // HERE category mapping
  const hereCategoryMap = {
    restaurant: 'eat-drink',
    cafe: 'coffee-tea',
    dentist: 'hospital-health-care-facility',
    gym: 'leisure-outdoor',
    salon: 'body-mind',
    hotel: 'accommodation',
    retail: 'shopping',
  }

  const hereCategory = hereCategoryMap[category] || 'business-services'

  try {
    const response = await fetch(
      `https://discover.search.hereapi.com/v1/discover?` +
      `at=${location.lat},${location.lng}` +
      `&q=${category}` +
      `&in=circle:${location.lat},${location.lng};r=${radiusKm * 1000}` +
      `&limit=${limit}` +
      `&apiKey=${HERE_API_KEY}`
    )

    const data = await response.json()

    if (!data.items) {
      return { success: false, error: 'No results', businesses: [] }
    }

    const businesses = data.items.map(item => ({
      source: 'here',
      source_place_id: item.id,
      business_name: item.title,
      category: category,
      address: item.address?.label || '',
      street: item.address?.street,
      city: item.address?.city,
      country: item.address?.countryName,
      postcode: item.address?.postalCode,
      latitude: item.position?.lat,
      longitude: item.position?.lng,
      phone: item.contacts?.[0]?.phone?.[0]?.value || null,
      website: item.contacts?.[0]?.www?.[0]?.value || null,
      email: item.contacts?.[0]?.email?.[0]?.value || null,
      opening_hours: item.openingHours?.[0]?.text || null,
      rating: item.averageRating || null,
      raw_data: item,
    }))

    return {
      success: true,
      businesses,
      total: businesses.length,
      provider: 'here',
    }
  } catch (error) {
    console.error('HERE search error:', error)
    return { success: false, error: error.message, businesses: [] }
  }
}

/**
 * Search businesses using Google Places API (when available)
 */
export async function searchGoogle(location, category, radiusKm = 10, limit = 20) {
  if (!GOOGLE_PLACES_KEY) {
    return { success: false, error: 'Google Places API key not configured', businesses: [] }
  }

  // Google Places type mapping
  const googleTypeMap = {
    restaurant: 'restaurant',
    cafe: 'cafe',
    fast_food: 'meal_takeaway',
    dentist: 'dentist',
    doctor: 'doctor',
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    gym: 'gym',
    salon: 'hair_care',
    spa: 'spa',
    hotel: 'lodging',
    supermarket: 'supermarket',
    bank: 'bank',
    school: 'school',
  }

  const placeType = googleTypeMap[category] || 'establishment'

  try {
    // Note: Google Places API requires server-side calls for production
    // This is a simplified client-side example
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/nearbysearch/json?` +
      `location=${location.lat},${location.lng}` +
      `&radius=${radiusKm * 1000}` +
      `&type=${placeType}` +
      `&key=${GOOGLE_PLACES_KEY}`
    )

    const data = await response.json()

    if (data.status !== 'OK' || !data.results) {
      return { success: false, error: data.status, businesses: [] }
    }

    const businesses = data.results.slice(0, limit).map(place => ({
      source: 'google',
      source_place_id: place.place_id,
      business_name: place.name,
      category: category,
      address: place.vicinity || '',
      latitude: place.geometry?.location?.lat,
      longitude: place.geometry?.location?.lng,
      phone: null, // Requires Place Details API call
      website: null, // Requires Place Details API call
      rating: place.rating || null,
      review_count: place.user_ratings_total || null,
      price_level: place.price_level || null,
      opening_hours: place.opening_hours?.open_now ? 'Open Now' : null,
      raw_data: place,
    }))

    return {
      success: true,
      businesses,
      total: businesses.length,
      provider: 'google',
    }
  } catch (error) {
    console.error('Google Places search error:', error)
    return { success: false, error: error.message, businesses: [] }
  }
}

/**
 * Main search function - uses multiple providers with fallback
 */
export async function searchBusinesses(locationString, category, options = {}) {
  const {
    radiusKm = 10,
    limit = 100,
    providers = ['geoapify', 'overpass'], // Default to free providers
    requireEmail = false,  // Only return businesses with email
    requirePhone = false,  // Only return businesses with phone/WhatsApp
  } = options

  // First, geocode the location
  const geoResult = await geocodeLocation(locationString)

  if (!geoResult.success) {
    return { success: false, error: `Could not find location: ${locationString}`, businesses: [] }
  }

  const location = geoResult.location
  let allBusinesses = []
  let usedProviders = []

  // Try each provider
  for (const provider of providers) {
    let result

    switch (provider) {
      case 'geoapify':
        result = await searchGeoapify(location, category, radiusKm, limit)
        break
      case 'overpass':
        result = await searchOverpass(location, category, radiusKm, limit)
        break
      case 'here':
        result = await searchHere(location, category, radiusKm, limit)
        break
      case 'google':
        result = await searchGoogle(location, category, radiusKm, limit)
        break
      default:
        continue
    }

    if (result.success && result.businesses.length > 0) {
      allBusinesses = [...allBusinesses, ...result.businesses]
      usedProviders.push(provider)
    }
  }

  // Deduplicate by name + approximate location
  let uniqueBusinesses = deduplicateBusinesses(allBusinesses)

  // Apply contact filters
  if (requireEmail || requirePhone) {
    uniqueBusinesses = uniqueBusinesses.filter(b => {
      if (requireEmail && !b.email) return false
      if (requirePhone && !b.phone) return false
      return true
    })
  }

  return {
    success: uniqueBusinesses.length > 0,
    businesses: uniqueBusinesses,
    total: uniqueBusinesses.length,
    totalBeforeFilter: allBusinesses.length,
    location: location,
    providers: usedProviders,
    filters: { requireEmail, requirePhone },
  }
}

/**
 * Deduplicate businesses from multiple providers
 */
function deduplicateBusinesses(businesses) {
  const seen = new Map()

  return businesses.filter(business => {
    // Create a key based on name (normalized) and approximate location
    const nameKey = business.business_name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const latKey = business.latitude ? Math.round(business.latitude * 1000) : 0
    const lngKey = business.longitude ? Math.round(business.longitude * 1000) : 0
    const key = `${nameKey}_${latKey}_${lngKey}`

    if (seen.has(key)) {
      // Merge data from duplicate (prefer the one with more info)
      const existing = seen.get(key)
      if (!existing.phone && business.phone) existing.phone = business.phone
      if (!existing.website && business.website) existing.website = business.website
      if (!existing.email && business.email) existing.email = business.email
      if (!existing.rating && business.rating) existing.rating = business.rating
      return false
    }

    seen.set(key, business)
    return true
  })
}

/**
 * Get API usage status
 */
export function getApiStatus() {
  return {
    geoapify: {
      configured: !!GEOAPIFY_API_KEY,
      freeLimit: '3,000/day (90,000/month)',
    },
    overpass: {
      configured: true, // Always available
      freeLimit: 'Unlimited (fair use)',
    },
    here: {
      configured: !!HERE_API_KEY,
      freeLimit: '250,000/month',
    },
    google: {
      configured: !!GOOGLE_PLACES_KEY,
      freeLimit: '10,000/month',
    },
  }
}

export default {
  searchBusinesses,
  searchGeoapify,
  searchOverpass,
  searchHere,
  searchGoogle,
  geocodeLocation,
  getApiStatus,
  BUSINESS_CATEGORIES,
}

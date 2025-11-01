// Service areas (you can customize these coordinates)
const SERVICE_AREAS = [
  {
    name: "Samalkota",
    pincode: "533434",
    center: { lat: 17.0511, lng: 82.1733 }, // Samalkota, Andhra Pradesh, India
    radius: 15000 // 15km in meters
  },
  {
    name: "Kakinada",
    pincode: "533001",
    center: { lat: 16.9891, lng: 82.2475 }, // Nearby city
    radius: 20000 // 20km in meters
  },
  {
    name: "Rajahmundry",
    pincode: "533101",
    center: { lat: 17.0005, lng: 81.8040 }, // Nearby city
    radius: 20000 // 20km in meters
  }
  // Add more service areas as needed
]

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3 // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c // Distance in meters
}

// Check if location is in any service area
function isInServiceArea(userLat, userLng) {
  for (const area of SERVICE_AREAS) {
    const distance = calculateDistance(
      userLat,
      userLng,
      area.center.lat,
      area.center.lng
    )
    if (distance <= area.radius) {
      return { available: true, area: area.name, distance }
    }
  }
  return { available: false }
}

// Get default location (Samalkota - your primary service area)
function getDefaultLocation() {
  return {
    latitude: SERVICE_AREAS[0].center.lat,
    longitude: SERVICE_AREAS[0].center.lng,
    city: SERVICE_AREAS[0].name,
    state: 'Andhra Pradesh',
    pincode: SERVICE_AREAS[0].pincode,
    formattedAddress: `${SERVICE_AREAS[0].name}, Andhra Pradesh`,
    available: true,
    area: SERVICE_AREAS[0].name,
    isDefault: true // Flag to indicate this is a default location
  }
}

// Check location permission status
export async function checkLocationPermission() {
  if (!navigator.geolocation) {
    return { supported: false, status: 'not-supported' }
  }

  if ('permissions' in navigator) {
    try {
      const result = await navigator.permissions.query({ name: 'geolocation' })
      return { supported: true, status: result.state }
    } catch (error) {
      return { supported: true, status: 'unknown' }
    }
  }

  return { supported: true, status: 'unknown' }
}

// Enhanced location accuracy with multiple attempts and validation
export async function getUserLocation(options = {}) {
  const {
    maxAttempts = 3,
    accuracyThreshold = 100, // meters
    timeout = 20000,
    enableCalibration = true
  } = options

  return new Promise(async (resolve, reject) => {
    // Check if geolocation is supported
    if (!navigator.geolocation) {
      console.log('Geolocation not supported, using default location')
      resolve(getDefaultLocation())
      return
    }

    let attempts = 0
    let bestPosition = null
    let bestAccuracy = Infinity

    const attemptLocation = async () => {
      attempts++
      console.log(`Location attempt ${attempts}/${maxAttempts}`)

      const useHighAccuracy = attempts <= 2 // First two attempts use high accuracy

      try {
        const position = await new Promise((resolvePos, rejectPos) => {
          navigator.geolocation.getCurrentPosition(
            resolvePos,
            rejectPos,
            {
              enableHighAccuracy: useHighAccuracy,
              timeout: timeout,
              maximumAge: attempts === 1 ? 0 : 30000 * attempts // Progressive cache age
            }
          )
        })

        const { latitude, longitude, accuracy, altitude, heading, speed } = position.coords

        // Validate coordinates are reasonable (within India bounds)
        if (!isValidCoordinates(latitude, longitude)) {
          throw new Error('Invalid coordinates received')
        }

        // Check if this position is more accurate than previous best
        if (accuracy < bestAccuracy) {
          bestAccuracy = accuracy
          bestPosition = {
            latitude,
            longitude,
            accuracy,
            altitude,
            heading,
            speed,
            timestamp: position.timestamp
          }
        }

        // If accuracy is good enough, or we've reached max attempts, use best position
        if (accuracy <= accuracyThreshold || attempts >= maxAttempts) {
          await finalizeLocation(bestPosition)
          return
        }

        // Try again for better accuracy
        if (attempts < maxAttempts) {
          console.log(`Accuracy ${Math.round(accuracy)}m not good enough, trying again...`)
          setTimeout(attemptLocation, 1000) // Wait 1 second between attempts
        } else {
          await finalizeLocation(bestPosition)
        }

      } catch (error) {
        console.log(`Location attempt ${attempts} failed:`, error.message)

        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Please enable location access in your browser settings and refresh the page.'))
          return
        }

        if (attempts >= maxAttempts) {
          // Use best position if available, otherwise default
          if (bestPosition) {
            console.log('Using best available position after max attempts')
            await finalizeLocation(bestPosition)
          } else {
            console.log('All attempts failed, using default location')
            resolve(getDefaultLocation())
          }
        } else {
          // Try again
          setTimeout(attemptLocation, 2000) // Wait 2 seconds before retry
        }
      }
    }

    const finalizeLocation = async (position) => {
      try {
        const serviceCheck = isInServiceArea(position.latitude, position.longitude)

        // Enhanced geocoding with better parameters
        const geocodeResult = await enhancedReverseGeocode(
          position.latitude,
          position.longitude,
          position.accuracy
        )

        const result = {
          ...position,
          ...geocodeResult,
          ...serviceCheck,
          accuracyLevel: getAccuracyLevel(position.accuracy),
          isCalibrated: enableCalibration && position.accuracy <= accuracyThreshold
        }

        console.log(`Final location accuracy: ${Math.round(position.accuracy)}m (${result.accuracyLevel})`)
        resolve(result)

      } catch (geocodeError) {
        console.error('Geocoding failed:', geocodeError)
        // Return position without address details
        resolve({
          ...position,
          ...isInServiceArea(position.latitude, position.longitude),
          accuracyLevel: getAccuracyLevel(position.accuracy),
          geocodeError: geocodeError.message
        })
      }
    }

    // Start location attempts
    attemptLocation()
  })
}

// Enhanced reverse geocoding with better accuracy
async function enhancedReverseGeocode(latitude, longitude, accuracy) {
  try {
    // Use higher zoom level for better accuracy
    const zoom = accuracy < 50 ? 18 : accuracy < 100 ? 17 : 16

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1&zoom=${zoom}&extratags=1`,
      {
        headers: {
          'User-Agent': 'QuickCommerce/1.0 (Enhanced Accuracy)',
          'Accept-Language': 'en-US,en;q=0.9'
        }
      }
    )

    if (!response.ok) {
      throw new Error(`Geocoding failed: ${response.status}`)
    }

    const data = await response.json()

    if (!data || !data.address) {
      throw new Error('No address data received')
    }

    const addr = data.address

    // Enhanced address parsing
    return {
      formattedAddress: data.display_name,
      pincode: addr.postcode || null,
      city: addr.city || addr.town || addr.village || addr.municipality || null,
      state: addr.state || null,
      district: addr.state_district || addr.county || null,
      country: addr.country || null,
      suburb: addr.suburb || addr.neighbourhood || null,
      road: addr.road || addr.pedestrian || addr.path || null,
      houseNumber: addr.house_number || null,
      building: addr.building || null,
      placeType: data.type || null,
      importance: data.importance || null,
      rawAddress: addr
    }

  } catch (error) {
    console.error('Enhanced reverse geocoding error:', error)
    throw error
  }
}

// Validate coordinates are within reasonable bounds (India + some buffer)
function isValidCoordinates(lat, lng) {
  return lat >= 6 && lat <= 37 && lng >= 68 && lng <= 97 // India bounds with buffer
}

// Get accuracy level description
function getAccuracyLevel(accuracy) {
  if (accuracy <= 10) return 'Excellent'
  if (accuracy <= 50) return 'Very Good'
  if (accuracy <= 100) return 'Good'
  if (accuracy <= 500) return 'Fair'
  return 'Poor'
}

// Location calibration mode for high-precision positioning
export async function calibrateLocation(targetAccuracy = 50, maxTime = 30000) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now()
    let bestPosition = null
    let bestAccuracy = Infinity

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords

        if (accuracy < bestAccuracy) {
          bestAccuracy = accuracy
          bestPosition = {
            latitude,
            longitude,
            accuracy,
            timestamp: position.timestamp
          }
        }

        // Check if target accuracy achieved or time limit reached
        if (accuracy <= targetAccuracy || Date.now() - startTime >= maxTime) {
          navigator.geolocation.clearWatch(watchId)
          resolve(bestPosition)
        }
      },
      (error) => {
        navigator.geolocation.clearWatch(watchId)
        reject(error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )

    // Timeout after maxTime
    setTimeout(() => {
      navigator.geolocation.clearWatch(watchId)
      if (bestPosition) {
        resolve(bestPosition)
      } else {
        reject(new Error('Calibration timeout'))
      }
    }, maxTime)
  })
}

// Get location from localStorage if cached
export function getCachedLocation() {
  const cached = localStorage.getItem('user_location')
  if (cached) {
    try {
      const data = JSON.parse(cached)
      const timestamp = data.timestamp
      const now = Date.now()
      
      // Cache valid for 1 hour
      if (now - timestamp < 3600000) {
        return data.location
      }
    } catch (e) {
      console.error('Error reading cached location:', e)
    }
  }
  return null
}

// Save location to localStorage
export function cacheLocation(locationData) {
  try {
    localStorage.setItem('user_location', JSON.stringify({
      location: locationData,
      timestamp: Date.now()
    }))
  } catch (e) {
    console.error('Error caching location:', e)
  }
}

// Update service areas (for admin functionality)
export function updateServiceAreas(newAreas) {
  SERVICE_AREAS.length = 0
  SERVICE_AREAS.push(...newAreas)
}

export { SERVICE_AREAS, isInServiceArea }


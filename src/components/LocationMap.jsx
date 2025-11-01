import { useEffect, useRef, useState } from 'react'
import { MapPin, Search, Loader2, MapPinned, Navigation, AlertCircle, X, ChevronDown, ChevronUp, Compass } from 'lucide-react'
import { reverseGeocode, forwardGeocode, checkServiceWithPincode } from '../services/geocodingService'
import { useLocationStore } from '../store/locationStore'
import { SERVICE_AREAS } from '../services/locationService'
import { hapticFeedback } from '../utils/nativeFeatures'
import { toast } from './Toast'

// Import Leaflet CSS
import 'leaflet/dist/leaflet.css'

export default function LocationMap({ onLocationSelect, showSearch = true }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)
  const accuracyCircleRef = useRef(null)
  const serviceAreasRef = useRef([])
  
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [addressDetails, setAddressDetails] = useState(null)
  const [error, setError] = useState(null)
  const [showServiceAreas, setShowServiceAreas] = useState(false)
  const [locationAccuracy, setLocationAccuracy] = useState(null)
  const [highAccuracyMode, setHighAccuracyMode] = useState(false)
  
  const { location } = useLocationStore()

  useEffect(() => {
    let L
    const initializeMap = async () => {
      try {
        L = await import('leaflet')

        // Set custom marker icons
        L.Icon.Default.mergeOptions({
          iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
          iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png'
        })

        // Initialize map if not already initialized
        if (!mapInstanceRef.current && mapRef.current) {
          // Create map instance
          mapInstanceRef.current = L.map(mapRef.current).setView([17.0511, 82.1733], 13)

          // Add tile layer with retina support
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19,
            detectRetina: true
          }).addTo(mapInstanceRef.current)

          // Add marker
          markerRef.current = L.marker([17.0511, 82.1733], {
            draggable: true,
            autoPan: true
          }).addTo(mapInstanceRef.current)

          // Add service areas
          SERVICE_AREAS.forEach(area => {
            const circle = L.circle([area.center.lat, area.center.lng], {
              radius: area.radius, // Already in meters
              color: '#4F46E5',
              fillColor: '#4F46E5',
              fillOpacity: 0.1,
              weight: 1
            }).addTo(mapInstanceRef.current)
            serviceAreasRef.current.push(circle)
          })

          // Event listeners
          mapInstanceRef.current.on('click', async (e) => {
            const { lat, lng } = e.latlng
            markerRef.current.setLatLng([lat, lng])
            await handleLocationSelect(lat, lng)
            hapticFeedback('light')
          })

          markerRef.current.on('dragend', async () => {
            const { lat, lng } = markerRef.current.getLatLng()
            await handleLocationSelect(lat, lng)
            hapticFeedback('light')
          })

          // Handle device orientation changes to maintain map usability
          const handleOrientationChange = () => {
            setTimeout(() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.invalidateSize()
              }
            }, 100)
          }

          // Listen for orientation changes
          window.addEventListener('orientationchange', handleOrientationChange)
          window.addEventListener('resize', handleOrientationChange)

          // Prevent zoom on input focus (iOS Safari issue)
          const inputs = document.querySelectorAll('input, textarea')
          inputs.forEach(input => {
            input.addEventListener('focus', () => {
              // Small delay to ensure keyboard is shown
              setTimeout(() => {
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.invalidateSize()
                }
              }, 300)
            })
          })

          // Get initial address if location exists
          if (location) {
            await handleLocationSelect(location.latitude, location.longitude)
          }
        }
      } catch (error) {
        console.error('Error initializing map:', error)
        setError('Failed to initialize map. Please refresh the page.')
        toast.error('Failed to initialize map')
      }
    }

    initializeMap()

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim() || searching) return

    try {
      setSearching(true)
      hapticFeedback('light')
      const results = await forwardGeocode(searchQuery)
      setSearchResults(results)
    } catch (error) {
      console.error('Search error:', error)
      toast.error('Failed to search location')
    } finally {
      setSearching(false)
    }
  }

  const handleSearchResultClick = async (result) => {
    if (mapInstanceRef.current && markerRef.current) {
      const { lat, lng } = result.coordinates
      mapInstanceRef.current.setView([lat, lng], 15, { animate: true })
      markerRef.current.setLatLng([lat, lng])
      await handleLocationSelect(lat, lng)
      setSearchResults([])
      setSearchQuery('')
      hapticFeedback('light')
    }
  }

  const handleLocationSelect = async (latitude, longitude) => {
    try {
      setLoading(true)
      setError(null)

      // Get address details
      const address = await reverseGeocode(latitude, longitude)
      
      // Check service availability
      const serviceCheck = await checkServiceWithPincode(latitude, longitude)

      setAddressDetails({
        ...address,
        ...serviceCheck,
        latitude,
        longitude
      })

      // Notify parent component
      if (onLocationSelect) {
        onLocationSelect({
          latitude,
          longitude,
          ...address,
          ...serviceCheck
        })
      }

      if (serviceCheck.isServiceAvailable) {
        hapticFeedback('medium')
        toast.success('Service is available at this location!')
      } else {
        hapticFeedback('light')
        toast.info('Service is not available at this location')
      }
    } catch (error) {
      console.error('Location select error:', error)
      setError('Failed to get address details')
      toast.error('Failed to get address details')
    } finally {
      setLoading(false)
    }
  }

  const handleCurrentLocation = async () => {
    try {
      setLoading(true)
      setError(null)
      hapticFeedback('light')

      // Import the enhanced location service
      const { getUserLocation } = await import('../services/locationService')

      // Use enhanced location detection with multiple attempts
      const locationData = await getUserLocation({
        maxAttempts: highAccuracyMode ? 5 : 3,
        accuracyThreshold: highAccuracyMode ? 25 : 100, // Higher accuracy in high accuracy mode
        timeout: highAccuracyMode ? 30000 : 20000,
        enableCalibration: true,
        enableHighAccuracy: highAccuracyMode
      })

      const { latitude, longitude, accuracy, accuracyLevel } = locationData
      setLocationAccuracy(accuracy)

      // Update map and marker with smooth animation
      mapInstanceRef.current.setView([latitude, longitude], 16, {
        animate: true,
        duration: 1.5
      })
      markerRef.current.setLatLng([latitude, longitude])

      // Enhanced accuracy circle with gradient opacity
      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.remove()
      }

      // Create accuracy circle with different styles based on accuracy
      const circleColor = accuracy <= 25 ? '#10B981' : accuracy <= 50 ? '#22C55E' : accuracy <= 100 ? '#F59E0B' : '#EF4444'
      const circleOpacity = accuracy <= 25 ? 0.2 : accuracy <= 50 ? 0.15 : accuracy <= 100 ? 0.12 : 0.1

      accuracyCircleRef.current = L.circle([latitude, longitude], {
        radius: Math.max(accuracy, 10), // Minimum radius of 10 meters for visibility
        color: circleColor,
        fillColor: circleColor,
        fillOpacity: circleOpacity,
        weight: 2,
        dashArray: accuracy > 100 ? '5, 5' : null // Dashed line for poor accuracy
      }).addTo(mapInstanceRef.current)

      // Add inner circle for high accuracy mode
      if (highAccuracyMode && accuracy <= 50) {
        L.circle([latitude, longitude], {
          radius: Math.max(accuracy * 0.5, 5),
          color: '#10B981',
          fillColor: '#10B981',
          fillOpacity: 0.3,
          weight: 1,
          dashArray: null
        }).addTo(mapInstanceRef.current)
      }

      // Add accuracy indicator popup
      const accuracyPopup = L.popup()
        .setLatLng([latitude, longitude])
        .setContent(`
          <div class="text-center">
            <div class="font-semibold text-sm">📍 Your Location</div>
            <div class="text-xs text-gray-600 mt-1">
              Accuracy: ${Math.round(accuracy)}m (${accuracyLevel})
            </div>
            ${highAccuracyMode ? '<div class="text-xs text-blue-600 mt-1">🎯 High accuracy mode</div>' : ''}
            ${accuracy <= 25 ?
              '<div class="text-xs text-green-600 mt-1">🎯 Excellent accuracy</div>' :
              accuracy <= 50 ?
              '<div class="text-xs text-green-600 mt-1">✅ Very good accuracy</div>' :
              accuracy <= 100 ?
              '<div class="text-xs text-yellow-600 mt-1">⚠️ Good accuracy</div>' :
              '<div class="text-xs text-red-600 mt-1">⚠️ Accuracy could be better</div>'
            }
          </div>
        `)

      markerRef.current.bindPopup(accuracyPopup).openPopup()

      // Get address with enhanced geocoding
      await handleLocationSelect(latitude, longitude)

      // Success message with accuracy info
      const accuracyEmoji = accuracy <= 50 ? '🎯' : accuracy <= 100 ? '✅' : '⚠️'
      toast.success(`${accuracyEmoji} Location detected! (${Math.round(accuracy)}m accuracy)`)

      // Auto-close popup after 3 seconds
      setTimeout(() => {
        if (markerRef.current && markerRef.current.getPopup()) {
          markerRef.current.closePopup()
        }
      }, 3000)

    } catch (error) {
      console.error('Enhanced location error:', error)

      let errorMessage = 'Failed to get current location'
      let errorAction = 'Please try again.'

      if (error.message.includes('permission denied')) {
        errorMessage = 'Location permission denied'
        errorAction = 'Please enable location access in your browser settings and refresh the page.'
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Location request timed out'
        errorAction = 'Please check your GPS signal and try again.'
      } else if (error.message.includes('unavailable')) {
        errorMessage = 'Location unavailable'
        errorAction = 'Please check your GPS settings and ensure you have a clear view of the sky.'
      }

      setError(`${errorMessage}. ${errorAction}`)
      toast.error(errorMessage, errorAction)
    } finally {
      setLoading(false)
    }
  }

  const toggleServiceAreas = () => {
    setShowServiceAreas(!showServiceAreas)
    serviceAreasRef.current.forEach(circle => {
      circle.setStyle({ opacity: showServiceAreas ? 0 : 1, fillOpacity: showServiceAreas ? 0 : 0.1 })
    })
    hapticFeedback('light')
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      {showSearch && (
        <div className="relative">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by address, area, or pincode..."
              className="w-full pl-10 py-3 rounded-xl border-2 border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-colors"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-12 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            )}
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
            </button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto divide-y divide-gray-100">
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  onClick={() => handleSearchResultClick(result)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-primary-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 line-clamp-1">
                        {result.city || 'Unknown'}
                        {result.pincode && (
                          <span className="ml-2 text-primary-600">({result.pincode})</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {result.formattedAddress}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl animate-fade-in">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => setError(null)}
                className="mt-2 text-xs font-medium text-red-600 hover:text-red-700"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 shadow-sm">
        <div ref={mapRef} className="h-[60vh] md:h-[65vh] w-full" />
        
      {/* Map Controls */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          {/* High Accuracy Toggle */}
          <button
            onClick={() => setHighAccuracyMode(!highAccuracyMode)}
            className={`p-3 rounded-xl shadow-lg border transition-all z-[1000] group ${
              highAccuracyMode
                ? 'bg-blue-500 hover:bg-blue-600 text-white border-blue-400'
                : 'bg-white hover:bg-gray-50 text-gray-600 border-gray-200'
            }`}
            title={highAccuracyMode ? 'Disable high accuracy mode' : 'Enable high accuracy mode'}
          >
            <Navigation className={`w-5 h-5 ${highAccuracyMode ? 'text-white' : 'text-gray-600 group-hover:text-gray-700'} transition-colors`} />
          </button>

          {/* Service Areas Toggle */}
          <button
            onClick={toggleServiceAreas}
            className="bg-white hover:bg-gray-50 p-3 rounded-xl shadow-lg border border-gray-200 transition-colors z-[1000] group"
            title={showServiceAreas ? 'Hide service areas' : 'Show service areas'}
          >
            {showServiceAreas ? (
              <ChevronDown className="w-5 h-5 text-primary-600 group-hover:text-primary-700" />
            ) : (
              <ChevronUp className="w-5 h-5 text-primary-600 group-hover:text-primary-700" />
            )}
          </button>

          {/* Current Location */}
          <button
            onClick={handleCurrentLocation}
            disabled={loading}
            className="bg-white hover:bg-gray-50 disabled:bg-gray-100 p-3 rounded-xl shadow-lg border border-gray-200 transition-all z-[1000] group disabled:cursor-not-allowed"
            title={loading ? "Detecting location..." : "Use my current location"}
          >
            {loading ? (
              <Loader2 className="w-5 h-5 text-primary-600 animate-spin" />
            ) : (
              <Compass className="w-5 h-5 text-primary-600 group-hover:text-primary-700 transition-colors" />
            )}
          </button>
        </div>

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-[1000]">
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-200">
              <Loader2 className="w-5 h-5 animate-spin text-primary-600" />
              <span className="text-sm font-medium text-gray-900">Getting address...</span>
            </div>
          </div>
        )}
      </div>

      {/* Address Details */}
      {addressDetails && (
        <div className={`rounded-xl p-4 border-2 ${addressDetails.isServiceAvailable ? 'border-primary-200 bg-primary-50' : 'border-red-200 bg-red-50'} animate-fade-in`}>
          <div className="flex items-start gap-3">
            <MapPinned className={`w-5 h-5 flex-shrink-0 mt-0.5 ${addressDetails.isServiceAvailable ? 'text-primary-600' : 'text-red-600'}`} />
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className={`font-semibold ${addressDetails.isServiceAvailable ? 'text-primary-900' : 'text-red-900'}`}>
                  {addressDetails.isServiceAvailable ? '✅ Service Available' : '❌ Service Unavailable'}
                </h3>
                {addressDetails.pincode && (
                  <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${addressDetails.isServiceAvailable ? 'bg-primary-100 text-primary-700' : 'bg-red-100 text-red-700'}`}>
                    {addressDetails.pincode}
                  </span>
                )}
              </div>
              
              <p className="text-sm text-gray-700 mb-2">
                {addressDetails.formattedAddress}
              </p>
              
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {addressDetails.city && (
                  <span className="text-xs text-gray-600">{addressDetails.city}</span>
                )}
                {addressDetails.state && (
                  <>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-600">{addressDetails.state}</span>
                  </>
                )}
                {locationAccuracy && (
                  <>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-600">
                      Accuracy: {Math.round(locationAccuracy)}m
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


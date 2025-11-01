import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, ArrowRight, Plus, Save, Home, Building } from 'lucide-react'
import LocationMap from '../components/LocationMap'
import { useLocationStore } from '../store/locationStore'
import { useAddressStore } from '../store/addressStore'
import { toast } from '../components/Toast'

export default function SelectLocation() {
  const navigate = useNavigate()
  const { location: currentLocation } = useLocationStore()
  const { addAddress, addresses } = useAddressStore()
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [showSaveAddress, setShowSaveAddress] = useState(false)
  const [addressName, setAddressName] = useState('')
  const [addressType, setAddressType] = useState('home')
  const [setAsDefault, setSetAsDefault] = useState(false)

  const handleLocationSelect = (locationData) => {
    setSelectedLocation(locationData)
    setShowSaveAddress(false) // Hide save form when new location is selected
  }

  const handleSaveAddress = () => {
    if (!selectedLocation) {
      toast.error('Please select a location first')
      return
    }

    if (!addressName.trim()) {
      toast.error('Please enter a name for this address')
      return
    }

    const addressData = {
      name: addressName.trim(),
      type: addressType,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      formattedAddress: selectedLocation.formattedAddress,
      city: selectedLocation.city,
      state: selectedLocation.state,
      pincode: selectedLocation.pincode,
      isServiceAvailable: selectedLocation.isServiceAvailable,
      isDefault: setAsDefault
    }

    addAddress(addressData)
    
    // Set as default if requested
    if (setAsDefault) {
      const { setDefaultAddress } = useAddressStore.getState()
      // We'll need to get the address ID after it's added
      setTimeout(() => {
        const newAddress = useAddressStore.getState().addresses.find(addr => 
          addr.name === addressName.trim() && 
          addr.latitude === selectedLocation.latitude
        )
        if (newAddress) {
          setDefaultAddress(newAddress.id)
        }
      }, 100)
    }
    
    toast.success(`Address "${addressName}" saved successfully!${setAsDefault ? ' Set as default address.' : ''}`)
    
    // Reset form
    setAddressName('')
    setAddressType('home')
    setSetAsDefault(false)
    setShowSaveAddress(false)
  }

  const handleConfirm = () => {
    if (selectedLocation) {
      // Update location store
      const { setLocation, setServiceAvailable } = useLocationStore.getState()
      
      setLocation({
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        available: selectedLocation.isServiceAvailable,
        area: selectedLocation.city,
        pincode: selectedLocation.pincode,
        address: selectedLocation.formattedAddress,
        formattedAddress: selectedLocation.formattedAddress,
        city: selectedLocation.city,
        state: selectedLocation.state
      })
      
      setServiceAvailable(selectedLocation.isServiceAvailable)

      // Redirect based on availability
      if (selectedLocation.isServiceAvailable) {
        navigate('/')
      } else {
        navigate('/service-unavailable')
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 pb-24">
      <div className="container-custom max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-8 h-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Select Your Delivery Location
          </h1>
          <p className="text-gray-600">
            Pin your exact location on the map for accurate delivery
          </p>
        </div>

        {/* Map Component */}
        <div className="card p-4 md:p-6 mb-6">
          <LocationMap onLocationSelect={handleLocationSelect} />
        </div>

        {/* Save Address Form */}
        {selectedLocation && showSaveAddress && (
          <div className="card p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Save className="w-5 h-5 text-primary-600" />
              Save This Address
            </h3>
            
            <div className="space-y-4">
              {/* Address Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address Name *
                </label>
                <input
                  type="text"
                  value={addressName}
                  onChange={(e) => setAddressName(e.target.value)}
                  placeholder="e.g., Home, Office, Mom's House"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                />
              </div>

              {/* Address Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address Type
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="addressType"
                      value="home"
                      checked={addressType === 'home'}
                      onChange={(e) => setAddressType(e.target.value)}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <Home className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">Home</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="addressType"
                      value="work"
                      checked={addressType === 'work'}
                      onChange={(e) => setAddressType(e.target.value)}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <Building className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">Work</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="addressType"
                      value="other"
                      checked={addressType === 'other'}
                      onChange={(e) => setAddressType(e.target.value)}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <MapPin className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">Other</span>
                  </label>
                </div>
              </div>

              {/* Set as Default */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setAsDefault}
                    onChange={(e) => setSetAsDefault(e.target.checked)}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Set as Default Address</p>
                    <p className="text-xs text-gray-600">
                      Make this your primary delivery location
                    </p>
                  </div>
                </label>
              </div>

              {/* Address Preview */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Address Preview:</p>
                <p className="text-sm font-medium text-gray-900">
                  {selectedLocation.formattedAddress}
                </p>
                {selectedLocation.pincode && (
                  <p className="text-xs text-gray-500 mt-1">
                    Pincode: {selectedLocation.pincode}
                  </p>
                )}
              </div>

              {/* Save Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSaveAddress(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAddress}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  Save Address
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          
          {selectedLocation && !showSaveAddress && (
            <button
              onClick={() => setShowSaveAddress(true)}
              className="btn-secondary flex-1 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Save Address
            </button>
          )}
          
          <button
            onClick={handleConfirm}
            disabled={!selectedLocation}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            Confirm Location
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Sticky Confirm Bar */}
        {selectedLocation && (
          <div className="fixed bottom-0 left-0 right-0 sm:hidden bg-white/95 backdrop-blur border-t border-gray-200 shadow-lg z-40">
            <div className="max-w-4xl mx-auto px-4 py-3">
              <div className="text-xs text-gray-600 line-clamp-1 mb-2">
                {selectedLocation.formattedAddress}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowSaveAddress(true)}
                  className="btn-secondary flex-1"
                >
                  Save Address
                </button>
                <button
                  onClick={handleConfirm}
                  className="btn-primary flex-1"
                >
                  Confirm Location
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Info */}
        {currentLocation && (
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Current location: {currentLocation.latitude?.toFixed(4)}, {currentLocation.longitude?.toFixed(4)}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}


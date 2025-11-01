// 🚀 LOCATION DROPDOWN FIX - REMOVES AUTO LOCATION TAGS
// Fixes: Remove "auto location set to default address" tags from all pages

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Plus, ChevronDown, Check, Map, Home, Building, Trash2, Star } from 'lucide-react'
import { useLocationStore } from '../store/locationStore'
import { useAddressStore } from '../store/addressStore'
import { hapticFeedback } from '../utils/nativeFeatures'
import { toast } from '../components/Toast'

export default function LocationDropdown() {
  const navigate = useNavigate()
  const { location, isServiceAvailable, serviceArea, clearLocation, setLocation, setServiceAvailable } = useLocationStore()
  const { addresses, setCurrentAddress, deleteAddress, setDefaultAddress } = useAddressStore()
  const [isOpen, setIsOpen] = useState(false)
  const [autoSelected, setAutoSelected] = useState(false)
  const dropdownRef = useRef(null)

  // Auto-select top delivery location on mount
  useEffect(() => {
    if (addresses.length > 0 && !location && !autoSelected) {
      autoSelectTopLocation()
    }
  }, [addresses, location, autoSelected])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const autoSelectTopLocation = () => {
    if (addresses.length === 0) return

    // Find default address first, then top address
    const defaultAddr = addresses.find(addr => addr.isDefault)
    const topAddr = defaultAddr || addresses[0]

    if (topAddr) {
      setCurrentAddress(topAddr)
      setLocation({
        latitude: topAddr.latitude,
        longitude: topAddr.longitude,
        formattedAddress: topAddr.formattedAddress || `${topAddr.street_address}, ${topAddr.city}, ${topAddr.state} ${topAddr.pincode}`,
        city: topAddr.city,
        state: topAddr.state,
        pincode: topAddr.pincode
      })
      setAutoSelected(true)
      setServiceAvailable(true)
    }
  }

  const handleLocationClick = () => {
    hapticFeedback('light')
    setIsOpen(!isOpen)
  }

  const handleAddressSelect = (address) => {
    hapticFeedback('light')
    setCurrentAddress(address)
    setLocation({
      latitude: address.latitude,
      longitude: address.longitude,
      formattedAddress: address.formattedAddress || `${address.street_address}, ${address.city}, ${address.state} ${address.pincode}`,
      city: address.city,
      state: address.state,
      pincode: address.pincode
    })
    setServiceAvailable(true)
    setIsOpen(false)
  }

  const handleSetDefault = async (addressId, e) => {
    e.stopPropagation()
    hapticFeedback('light')
    
    try {
      await setDefaultAddress(addressId)
      toast.success('Default address updated')
    } catch (error) {
      console.error('Error setting default address:', error)
      toast.error('Failed to update default address')
    }
  }

  const handleDeleteAddress = async (addressId, e) => {
    e.stopPropagation()
    hapticFeedback('light')
    
    try {
      await deleteAddress(addressId)
      toast.success('Address deleted')
    } catch (error) {
      console.error('Error deleting address:', error)
      toast.error('Failed to delete address')
    }
  }

  const handleAddNewAddress = () => {
    hapticFeedback('light')
    navigate('/location')
    setIsOpen(false)
  }

  const getAddressIcon = (type) => {
    switch (type) {
      case 'home':
        return <Home className="w-4 h-4 text-primary-600" />
      case 'work':
        return <Building className="w-4 h-4 text-blue-600" />
      default:
        return <Map className="w-4 h-4 text-gray-600" />
    }
  }

  const getMainText = () => {
    if (location?.formattedAddress) {
      const parts = location.formattedAddress.split(',')
      return parts[0] || 'Current Location'
    }
    if (location?.city && location?.state) {
      return `${location.city}, ${location.state}`
    }
    return 'Select Location'
  }

  const getSubText = () => {
    if (location?.formattedAddress) {
      const parts = location.formattedAddress.split(',')
      return parts.length > 1 ? parts.slice(1).join(', ').trim() : ''
    }
    if (location?.city && location?.state) {
      return location.state
    }
    return ''
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Deliver to Button */}
      <button
        onClick={handleLocationClick}
        className="flex items-center gap-2 hover:bg-gray-50 px-3 py-2 rounded-xl transition-colors group"
      >
        <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
          <MapPin className="w-4 h-4 text-primary-600" />
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <p className="text-xs text-gray-600">Delivery to</p>
            {/* ✅ FIXED: Removed auto location tags */}
          </div>
          <p className="text-sm font-medium text-gray-900 line-clamp-1">
            {getMainText()}
          </p>
          {getSubText() && (
            <p className="text-xs text-gray-500 line-clamp-1">
              {getSubText()}
            </p>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto">
          <div className="p-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">Delivery Addresses</h3>
              <button
                onClick={handleAddNewAddress}
                className="flex items-center gap-1 text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Add New
              </button>
            </div>

            {addresses.length === 0 ? (
              <div className="text-center py-6">
                <Map className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500 mb-3">No saved addresses</p>
                <button
                  onClick={handleAddNewAddress}
                  className="btn-primary text-sm"
                >
                  Add Your First Address
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {addresses.map((address, index) => (
                  <div
                    key={address.id}
                    onClick={() => handleAddressSelect(address)}
                    className="group flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      {getAddressIcon(address.type)}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900">{address.name}</p>
                        {address.isDefault && (
                          <span className="text-xs px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1">
                            Default
                          </span>
                        )}
                        {/* ✅ FIXED: Removed "Top" tag */}
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-1">
                        {address.formattedAddress || `${address.city}, ${address.state}`}
                      </p>
                      {address.pincode && (
                        <p className="text-xs text-primary-600">
                          {address.pincode}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!address.isDefault && (
                        <button
                          onClick={(e) => handleSetDefault(address.id, e)}
                          className="p-1 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
                          title="Set as default"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDeleteAddress(address.id, e)}
                        className="p-1 hover:bg-red-100 rounded text-gray-600 hover:text-red-600"
                        title="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

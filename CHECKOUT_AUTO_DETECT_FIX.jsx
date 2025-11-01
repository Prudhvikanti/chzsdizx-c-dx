// 🚀 CHECKOUT AUTO-DETECT FIX - AUTO-DETECT SAVED ADDRESS IN CHECKOUT
// Fixes: Auto-detect saved address instead of manual entry in checkout

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useLocationStore } from '../store/locationStore'
import { useFormAutoSave } from '../hooks/useFormAutoSave'
import { createOrder } from '../services/profileService'
import { getUserAddresses, getAutoDeliveryAddress, saveAddress } from '../services/profileService'
import { supabase } from '../services/supabase'
import { toast } from '../components/Toast'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, getTotal, clearCart } = useCartStore()
  const { user } = useAuthStore()
  const { location } = useLocationStore()
  const [loading, setLoading] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [pendingOrder, setPendingOrder] = useState(null)
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [autoDetected, setAutoDetected] = useState(false)

  const [formData, setFormData] = useState({
    full_name: user?.user_metadata?.full_name || '',
    phone: '',
    door_number: '',
    street_address: '',
    landmark: '',
    city: location?.city || 'Samalkota',
    state: location?.state || 'Andhra Pradesh',
    pincode: location?.pincode || '533434'
  })

  const [paymentType, setPaymentType] = useState('cod') // cod, online, upi, card, wallet
  const [deliveryInstructions, setDeliveryInstructions] = useState('')

  // Auto-save form data
  const { loadSavedData, clearSavedData } = useFormAutoSave('checkout-form', formData, 2000)

  // Load saved form data on mount
  useEffect(() => {
    if (!selectedAddressId) {
      const saved = loadSavedData()
      if (saved) {
        setFormData(prev => ({ ...prev, ...saved }))
      }
    }
  }, [])

  useEffect(() => {
    loadSavedAddresses()
  }, [user])

  const loadSavedAddresses = async () => {
    try {
      const addresses = await getUserAddresses(user.id)
      setSavedAddresses(addresses)
      
      // ✅ FIXED: Auto-detect saved address instead of manual entry
      const autoDelivery = await getAutoDeliveryAddress(user.id)
      if (autoDelivery.success && autoDelivery.address) {
        const topAddr = autoDelivery.address
        setSelectedAddressId(topAddr.id)
        setFormData({
          full_name: topAddr.full_name,
          phone: topAddr.phone,
          door_number: topAddr.door_number || '',
          street_address: topAddr.street_address,
          landmark: topAddr.landmark || '',
          city: topAddr.city,
          state: topAddr.state,
          pincode: topAddr.pincode
        })
        setAutoDetected(true)
        
        // Show success message for auto-detect
        toast.success('✅ Address auto-detected from saved addresses')
      }
    } catch (error) {
      console.error('Error loading addresses:', error)
    }
  }

  const handleAddressSelect = (address) => {
    setSelectedAddressId(address.id)
    setFormData({
      full_name: address.full_name,
      phone: address.phone,
      door_number: address.door_number || '',
      street_address: address.street_address,
      landmark: address.landmark || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode
    })
    setShowAddressForm(false)
  }

  const handleSaveNewAddress = async (addressData) => {
    try {
      const newAddress = await saveAddress(user.id, addressData)
      await loadSavedAddresses()
      handleAddressSelect(newAddress)
      setShowAddressForm(false)
    } catch (error) {
      console.error('Error saving address:', error)
      alert('Failed to save address')
    }
  }

  // ✅ FIXED: Enhanced delivery fee calculation
  const calculateDeliveryFees = () => {
    const total = getTotal()
    let deliveryFee = 0
    let handlingCharge = 11 // Mandatory handling charge
    
    // Check if any items are from restaurants
    const hasRestaurantItems = items.some(item => 
      item.category === 'restaurant' || 
      item.restaurant_id || 
      item.isRestaurantItem
    )
    
    if (hasRestaurantItems) {
      // Restaurant items: 25 rupees delivery fee
      deliveryFee = 25
    } else if (total < 300) {
      // Regular items under 300: 80 rupees delivery fee
      deliveryFee = 80
    }
    // Regular items 300+ have free delivery
    
    return {
      subtotal: total,
      deliveryFee,
      handlingCharge,
      total: total + deliveryFee + handlingCharge
    }
  }

  const fees = calculateDeliveryFees()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Create order with full details
      const deliveryAddress = [
        formData.door_number,
        formData.street_address,
        formData.landmark,
        formData.city,
        formData.state,
        formData.pincode
      ].filter(Boolean).join(', ')

      // Calculate estimated delivery time (10-15 minutes from now)
      const estimatedDelivery = new Date()
      estimatedDelivery.setMinutes(estimatedDelivery.getMinutes() + 12)

      const order = await createOrder(user.id, {
        total_amount: fees.total,
        delivery_fee: fees.deliveryFee,
        discount_amount: 0,
        final_price: fees.total,
        delivery_address: deliveryAddress,
        delivery_address_id: selectedAddressId,
        phone: formData.phone,
        payment_method: 'pending',
        payment_type: paymentType,
        payment_status: 'pending',
        delivery_instructions: deliveryInstructions || null,
        estimated_delivery_time: estimatedDelivery.toISOString()
      })

      // Create order items with simplified data (name and quantity only)
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_name: item.name,
        product_description: item.description,
        product_image_url: item.image_url,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity,
        price: item.price * item.quantity,
        unit: item.unit || 'unit'
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      // Clear form auto-save
      clearSavedData()

      // If COD, complete immediately
      if (paymentType === 'cod') {
        // Update order status to confirmed
        const { error: updateError } = await supabase
          .from('orders')
          .update({ 
            payment_status: 'completed',
            status: 'confirmed'
          })
          .eq('id', order.id)

        if (updateError) throw updateError

        // Clear cart and redirect
        clearCart()
        setOrderPlaced(true)
        toast.success('Order placed successfully!')
        
        setTimeout(() => {
          navigate('/orders')
        }, 2000)
      } else {
        // For online payments, show payment modal
        setPendingOrder(order)
        setShowPaymentModal(true)
      }
    } catch (error) {
      console.error('Order creation error:', error)
      toast.error('Failed to create order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center max-w-md w-full">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Placed!</h2>
          <p className="text-gray-600 mb-6">Your order has been confirmed and will be delivered soon.</p>
          <button
            onClick={() => navigate('/orders')}
            className="btn-primary w-full"
          >
            View Orders
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Delivery Address */}
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Delivery Address</h2>
                {autoDetected && (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                    ✅ Auto-detected
                  </span>
                )}
              </div>

              {/* ✅ FIXED: Auto-detect saved address section */}
              {savedAddresses.length > 0 && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select from saved addresses:
                  </label>
                  <div className="space-y-2">
                    {savedAddresses.map((address) => (
                      <div
                        key={address.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedAddressId === address.id
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => handleAddressSelect(address)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{address.full_name}</p>
                            <p className="text-sm text-gray-600">{address.street_address}</p>
                            <p className="text-xs text-gray-500">{address.city}, {address.state} {address.pincode}</p>
                          </div>
                          {address.isDefault && (
                            <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Manual address form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Flat/Door Number
                  </label>
                  <input
                    type="text"
                    name="door_number"
                    value={formData.door_number}
                    onChange={handleChange}
                    placeholder="e.g., 123, Flat 4B"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    name="street_address"
                    value={formData.street_address}
                    onChange={handleChange}
                    placeholder="Street name, Area"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    name="landmark"
                    value={formData.landmark}
                    onChange={handleChange}
                    placeholder="Near park, temple, etc."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="set_default"
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="set_default" className="ml-2 block text-sm text-gray-700">
                    Set as default address
                  </label>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="space-y-6">
            <div className="card">
              <h2 className="font-bold text-gray-900 text-lg mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-8 h-8 object-cover rounded"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-medium text-gray-900">₹{(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-3 space-y-2 mb-4">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium">₹{fees.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span className="font-medium">
                    {fees.deliveryFee === 0 ? (
                      <span className="text-green-600">FREE</span>
                    ) : (
                      `₹${fees.deliveryFee.toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Handling Charge</span>
                  <span className="font-medium">₹{fees.handlingCharge.toFixed(2)}</span>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-bold text-gray-900 mb-6">
                <span>Total</span>
                <span>₹{fees.total.toFixed(2)}</span>
              </div>

              {/* Payment Type Selection */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Method</h3>
                <div className="space-y-2">
                  {[
                    { id: 'cod', name: 'Cash on Delivery', icon: '💵', desc: 'Pay when you receive' },
                    { id: 'online', name: 'Online Payment', icon: '💳', desc: 'Pay now with card/UPI' },
                    { id: 'upi', name: 'PhonePe', icon: '📱', desc: 'Pay with PhonePe' },
                    { id: 'card', name: 'Google Pay', icon: '📱', desc: 'Pay with Google Pay' },
                    { id: 'wallet', name: 'Paytm', icon: '💰', desc: 'Pay with Paytm Wallet' }
                  ].map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        paymentType === method.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={paymentType === method.id}
                        onChange={(e) => setPaymentType(e.target.value)}
                        className="sr-only"
                      />
                      <span className="text-2xl mr-3">{method.icon}</span>
                      <div>
                        <p className="font-medium text-gray-900">{method.name}</p>
                        <p className="text-sm text-gray-600">{method.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Delivery Instructions */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="E.g., Ring the bell twice, Leave at door..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full text-center"
              >
                {loading ? 'Placing Order...' : `Place Order - ₹${fees.total.toFixed(2)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useLocationStore } from '../store/locationStore'
import { supabase } from '../lib/supabase'
import { MapPin, Phone, CheckCircle, Plus, CreditCard, Wallet } from 'lucide-react'
import PaymentModal from '../components/PaymentModal'
import AddressForm from '../components/AddressForm'
import { getUserAddresses, saveAddress, setDefaultAddress, getAutoDeliveryAddress, getTopDeliveryAddress } from '../services/addressService'
import { createOrder, updatePaymentStatus } from '../services/profileService'
import { useFormAutoSave } from '../hooks/useFormAutoSave'
import { toast } from '../components/Toast'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, getTotal, getDeliveryFees, getFinalTotal, clearCart } = useCartStore()
  const { user } = useAuthStore()
  const { location } = useLocationStore()
  const [loading, setLoading] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [pendingOrder, setPendingOrder] = useState(null)
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [showAddressForm, setShowAddressForm] = useState(false)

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

      // Auto-detect and select address based on current location
      if (addresses.length > 0) {
        let selectedAddress = null
        let selectionReason = ''

        // First, try to find address closest to current location
        if (location?.latitude && location?.longitude) {
          let closestAddress = null
          let minDistance = Infinity

          addresses.forEach(addr => {
            if (addr.latitude && addr.longitude) {
              const distance = getDistance(
                location.latitude, location.longitude,
                addr.latitude, addr.longitude
              )
              if (distance < minDistance) {
                minDistance = distance
                closestAddress = addr
              }
            }
          })

          // If closest address is within 5km, auto-select it
          if (closestAddress && minDistance <= 5000) {
            selectedAddress = closestAddress
            selectionReason = `📍 Auto-detected nearest address (${minDistance.toFixed(1)}km away)`
          }
        }

        // If no location-based match, fall back to default/top address
        if (!selectedAddress) {
          const defaultAddr = addresses.find(addr => addr.is_default)
          selectedAddress = defaultAddr || addresses[0]
          selectionReason = defaultAddr
            ? `🚚 Auto-delivery set to default address`
            : `🥇 Top delivery address auto-selected`
        }

        if (selectedAddress) {
          setSelectedAddressId(selectedAddress.id)
          setFormData({
            full_name: selectedAddress.full_name,
            phone: selectedAddress.phone,
            door_number: selectedAddress.door_number || '',
            street_address: selectedAddress.street_address,
            landmark: selectedAddress.landmark || '',
            city: selectedAddress.city,
            state: selectedAddress.state,
            pincode: selectedAddress.pincode
          })

          toast.success(selectionReason)
        }
      }
    } catch (error) {
      console.error('Error loading addresses:', error)
    }
  }

  // Helper function to calculate distance between two coordinates
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371 // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c * 1000 // Distance in meters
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

  const total = getTotal()
  const fees = getDeliveryFees()
  const finalTotal = getFinalTotal()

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
        total_amount: finalTotal,
        delivery_fee: fees.totalFees,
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
        await updatePaymentStatus(order.id, 'pending', null)
        
        // Update order status
        await supabase
          .from('orders')
          .update({
            payment_method: 'cod',
            status: 'confirmed'
          })
          .eq('id', order.id)

        setOrderPlaced(true)
        clearCart()
        toast.success('Order placed successfully!', 'COD - Pay on delivery')
        
        setTimeout(() => {
          navigate('/orders')
        }, 2000)
      } else if (['phonepe', 'gpay', 'paytm'].includes(paymentType)) {
        // Handle UPI payments - redirect to app
        const upiUrls = {
          phonepe: 'phonepe://pay',
          gpay: 'tez://upi/pay',
          paytm: 'paytmmp://pay'
        }

        const customerName = encodeURIComponent(user.user_metadata?.full_name || 'Customer')
        const upiUrl = `${upiUrls[paymentType]}?pa=9398215244@paytm&pn=${customerName}&am=${finalTotal}&mam=${finalTotal}&mam=${finalTotal}&cu=INR`

        // Update order status for UPI
        await supabase
          .from('orders')
          .update({
            payment_method: paymentType,
            payment_type: 'upi',
            status: 'confirmed'
          })
          .eq('id', order.id)

        setOrderPlaced(true)
        clearCart()
        toast.success('Redirecting to payment app...', `${paymentType} - Pay ₹${finalTotal}`)

        // Redirect to UPI app
        setTimeout(() => {
          window.location.href = upiUrl
          // Note: Since we're redirecting, navigation to orders might not happen
          // But if redirect fails, user can manually go to orders
          navigate('/orders')
        }, 1000)
      } else {
        // Store order and show payment modal for other online payments
        setPendingOrder({
          orderId: order.id,
          amount: finalTotal,
          customerId: user.id,
          customerEmail: user.email,
          customerPhone: formData.phone,
          customerName: user.user_metadata?.full_name || 'Customer',
          userId: user.id,
          paymentType: paymentType
        })

        setShowPaymentModal(true)
      }
    } catch (error) {
      console.error('Error creating order:', error)
      console.error('Error details:', error.message)
      console.error('Error code:', error.code)
      
      // Show detailed error message
      let errorMessage = 'Failed to create order. '
      if (error.message) {
        errorMessage += error.message
      }
      if (error.code === 'PGRST301') {
        errorMessage = 'Database not configured. Please run Supabase SQL setup first.'
      }
      if (error.message?.includes('JWT')) {
        errorMessage = 'Please login again and try.'
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handlePaymentSuccess = async (paymentData) => {
    try {
      // Update payment status
      await updatePaymentStatus(
        pendingOrder.orderId, 
        'completed', 
        paymentData.paymentId || null
      )

      // Update order with payment details
      await supabase
        .from('orders')
        .update({
          payment_method: paymentData.method || paymentType,
          payment_type: paymentType,
          status: 'confirmed'
        })
        .eq('id', pendingOrder.orderId)

      setOrderPlaced(true)
      clearCart()
      clearSavedData()
      toast.success('Payment successful!', 'Order confirmed')
      
      setTimeout(() => {
        navigate('/orders')
      }, 2000)
    } catch (error) {
      console.error('Error updating payment:', error)
      toast.error('Payment update failed')
    }
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Order Placed!</h2>
          <p className="text-gray-600 mb-4">
            Your order has been successfully placed
          </p>
          <p className="text-sm text-gray-500">
            Redirecting to orders page...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="container-custom max-w-4xl">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid md:grid-cols-3 gap-6">
          {/* Checkout Form */}
          <div className="md:col-span-2 space-y-6">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && !showAddressForm && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-900 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary-600" />
                    Saved Addresses
                    {selectedAddressId && (() => {
                      const selectedAddr = savedAddresses.find(addr => addr.id === selectedAddressId)
                      const isFirstAddress = savedAddresses.findIndex(addr => addr.id === selectedAddressId) === 0

                      if (selectedAddr?.is_default) {
                        return (
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                            🚚 Auto-Delivery Active
                          </span>
                        )
                      } else if (isFirstAddress) {
                        return (
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                            🥇 Top Delivery Active
                          </span>
                        )
                      }
                      return null
                    })()}
                  </h2>
                </div>

                {/* Add New Address Button */}
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(true)}
                    className="w-full flex items-center gap-3 p-4 border-2 border-dashed border-primary-300 hover:border-primary-400 bg-primary-50 hover:bg-primary-100 rounded-xl transition-all"
                  >
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Plus className="w-5 h-5 text-primary-600" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-primary-900">Add New Address</p>
                      <p className="text-xs text-primary-700">
                        Save a new delivery address
                      </p>
                    </div>
                  </button>
                </div>

                <div className="space-y-3">
                  {savedAddresses.map((address, index) => (
                    <label
                      key={address.id}
                      className={`block p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedAddressId === address.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-primary-300'
                      } ${index === 0 ? 'ring-2 ring-green-200 bg-green-50' : ''}`}
                    >
                      <input
                        type="radio"
                        name="selectedAddress"
                        checked={selectedAddressId === address.id}
                        onChange={() => handleAddressSelect(address)}
                        className="sr-only"
                      />
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold text-gray-900">{address.full_name}</span>
                            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full capitalize">
                              {address.address_type === 'home' && '🏠'}
                              {address.address_type === 'work' && '💼'}
                              {address.address_type === 'other' && '📍'}
                              {address.address_type}
                            </span>
                            {address.is_default && (
                              <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1">
                                🚚 Auto-Delivery
                              </span>
                            )}
                            {index === 0 && !address.is_default && (
                              <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium flex items-center gap-1">
                                🥇 Top Delivery
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700">
                            {[address.door_number, address.street_address, address.landmark]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            {address.city}, {address.state} - {address.pincode}
                          </p>
                          <p className="text-sm text-gray-600">
                            📞 {address.phone}
                          </p>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* New Address Form */}
            {(showAddressForm || savedAddresses.length === 0) && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-900 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary-600" />
                    {savedAddresses.length === 0 ? 'Delivery Address' : 'Add New Address'}
                  </h2>
                  {savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="text-sm text-gray-600 hover:text-gray-900"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <AddressForm
                  onSave={handleSaveNewAddress}
                  onCancel={savedAddresses.length > 0 ? () => setShowAddressForm(false) : null}
                />
              </div>
            )}

            {/* Payment Info */}
            <div className="card bg-primary-50 border-primary-200">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-primary-900 mb-1">Multiple Payment Options</h3>
                  <p className="text-sm text-primary-700">
                    Choose from COD, UPI, Cards, Net Banking, and Wallets at the next step.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="md:col-span-1">
            <div className="card sticky top-20">
              <h2 className="font-bold text-gray-900 mb-4">Order Summary</h2>
              
              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.name} x {item.quantity}
                    </span>
                    <span className="font-medium text-gray-900">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-3 space-y-2 mb-4">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium">₹{total.toFixed(2)}</span>
                </div>
                {fees.smallCartFee > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Small Cart Fee</span>
                    <span className="font-medium">₹{fees.smallCartFee.toFixed(2)}</span>
                  </div>
                )}
                {fees.deliveryFee > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Fee</span>
                    <span className="font-medium">₹{fees.deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Handling Charge</span>
                  <span className="font-medium">₹{fees.handlingCharge.toFixed(2)}</span>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-bold text-gray-900 mb-6">
                <span>Total</span>
                <span>₹{finalTotal.toFixed(2)}</span>
              </div>

              {/* Payment Type Selection */}
              <div className="mb-6">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Payment Method
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { id: 'cod', label: 'Cash on Delivery', icon: '💵', desc: 'Pay when you receive', color: 'from-amber-500 to-amber-600', hoverColor: 'from-amber-600 to-amber-700' },
                    { id: 'online', label: 'Online Payment', icon: '💳', desc: 'Pay now securely', color: 'from-blue-500 to-blue-600', hoverColor: 'from-blue-600 to-blue-700' },
                    { id: 'phonepe', label: 'PhonePe', icon: '📱', desc: 'Pay with PhonePe', color: 'from-purple-500 to-indigo-600', hoverColor: 'from-purple-600 to-indigo-700' },
                    { id: 'gpay', label: 'Google Pay', icon: '💰', desc: 'Pay with GPay', color: 'from-green-500 to-teal-600', hoverColor: 'from-green-600 to-teal-700' },
                    { id: 'paytm', label: 'Paytm', icon: '💳', desc: 'Pay with Paytm', color: 'from-blue-400 to-blue-600', hoverColor: 'from-blue-500 to-blue-700' }
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setPaymentType(option.id)}
                      className={`relative overflow-hidden group rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-sm hover:shadow-md ${
                        paymentType === option.id
                          ? `bg-gradient-to-r ${option.color} text-white`
                          : 'bg-white border-2 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {/* Background shine effect on hover */}
                      <div className={`absolute inset-0 w-full h-full bg-gradient-to-r ${option.hoverColor} opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${paymentType === option.id ? 'hidden' : ''}`}></div>
                      
                      <div className="relative px-4 py-4 flex items-center gap-3">
                        <div className={`flex items-center justify-center w-12 h-12 rounded-full ${
                          paymentType === option.id 
                            ? 'bg-white/20 text-white' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          <span className="text-2xl">{option.icon}</span>
                        </div>
                        <div className="flex-1">
                          <p className={`font-semibold ${paymentType === option.id ? 'text-white' : 'text-gray-900'}`}>
                            {option.label}
                          </p>
                          <p className={`text-xs ${paymentType === option.id ? 'text-white/80' : 'text-gray-500'}`}>
                            {option.desc}
                          </p>
                        </div>
                        {paymentType === option.id && (
                          <div className="bg-white/20 rounded-full p-1">
                            <CheckCircle className="w-5 h-5 text-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery Instructions */}
              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all text-base resize-none"
                  rows="2"
                  placeholder="E.g., Ring the bell twice, Leave at door..."
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 active:scale-95"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Placing Order...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Place Order - ₹{finalTotal.toFixed(2)}
                  </span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Payment Modal */}
      {pendingOrder && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          orderData={pendingOrder}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  )
}


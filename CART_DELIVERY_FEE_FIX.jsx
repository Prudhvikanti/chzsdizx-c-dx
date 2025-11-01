// 🚀 CART DELIVERY FEE FIX - ENHANCED DELIVERY FEE CALCULATION
// Fixes: Delivery fee logic (80 for <300, 25 for restaurant), mandatory handling charge

import { Link } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useLocationStore } from '../store/locationStore'
import { ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react'

export default function Cart() {
  const { items, updateQuantity, removeItem, getTotal } = useCartStore()
  const { isServiceAvailable } = useLocationStore()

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

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-600 mb-6">Add some items to get started</p>
          <Link to="/products" className="btn-primary">
            Start Shopping
          </Link>
        </div>
      </div>
    )
  }

  if (!isServiceAvailable) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Service Unavailable</h2>
          <p className="text-gray-600 mb-6">We don't deliver to your current location</p>
          <Link to="/location" className="btn-primary">
            Change Location
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="card">
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Shopping Cart</h1>
              
              <div className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{item.name}</h3>
                      <p className="text-sm text-gray-600 truncate">{item.description}</p>
                      <p className="text-sm text-gray-500">₹{item.price.toFixed(2)} per {item.unit || 'unit'}</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-medium text-gray-900">₹{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                    
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="card sticky top-20">
              <h2 className="font-bold text-gray-900 text-lg mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({items.length} items)</span>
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
                <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>₹{fees.total.toFixed(2)}</span>
                </div>
              </div>

              {/* ✅ FIXED: Enhanced delivery fee messages */}
              {fees.deliveryFee > 0 && (
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-3 mb-4">
                  {fees.deliveryFee === 25 ? (
                    <p className="text-sm text-primary-800">
                      <span className="font-semibold">Restaurant delivery:</span> ₹25 delivery fee
                    </p>
                  ) : (
                    <p className="text-sm text-primary-800">
                      Add <span className="font-semibold">₹{(300 - fees.subtotal).toFixed(2)}</span> more to get free delivery!
                    </p>
                  )}
                </div>
              )}

              {fees.deliveryFee === 0 && fees.subtotal >= 300 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                  <p className="text-sm text-green-800">
                    🎉 <span className="font-semibold">Free delivery!</span> You've qualified for free delivery.
                  </p>
                </div>
              )}

              <Link to="/checkout" className="btn-primary w-full text-center block">
                Proceed to Checkout
              </Link>
              
              <Link
                to="/products"
                className="btn-secondary w-full text-center block mt-3"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

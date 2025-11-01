import { useState, useEffect } from 'react'
import {
  CreditCard,
  Wallet,
  Smartphone,
  Shield,
  CheckCircle,
  X,
  ChevronRight,
  Lock
} from 'lucide-react'
import { hapticFeedback } from '../utils/hapticFeedback'

const PAYMENT_METHODS = [
  {
    id: 'card',
    name: 'Credit/Debit Card',
    icon: CreditCard,
    description: 'Pay securely with your card'
  },
  {
    id: 'wallet',
    name: 'Digital Wallet',
    icon: Wallet,
    description: 'Google Pay, Apple Pay, PayPal'
  },
  {
    id: 'upi',
    name: 'UPI Payment',
    icon: Smartphone,
    description: 'Pay using any UPI app'
  }
]

export default function PaymentModal({ amount, onClose, onSuccess }) {
  const [selectedMethod, setSelectedMethod] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [cardNumber, setCardNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [cvv, setCvv] = useState('')

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [])

  const handleMethodSelect = (methodId) => {
    hapticFeedback('light')
    setSelectedMethod(methodId)
  }

  const handlePayment = async () => {
    if (!selectedMethod) return

    hapticFeedback('medium')
    setIsProcessing(true)

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000))

    setIsProcessing(false)
    setIsSuccess(true)
    hapticFeedback('success')

    // Close modal after success
    setTimeout(() => {
      onSuccess?.()
      onClose()
    }, 1500)
  }

  const formatCardNumber = (value) => {
    const numbers = value.replace(/\D/g, '')
    return numbers.replace(/(\d{4})/g, '$1 ').trim()
  }

  const formatExpiryDate = (value) => {
    const numbers = value.replace(/\D/g, '')
    if (numbers.length >= 2) {
      return numbers.slice(0, 2) + '/' + numbers.slice(2, 4)
    }
    return numbers
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Payment</h2>
            <p className="text-sm text-gray-500">Amount: ₹{amount.toFixed(2)}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {!selectedMethod ? (
            /* Payment Method Selection */
            <div className="space-y-3">
              {PAYMENT_METHODS.map(method => (
                <button
                  key={method.id}
                  onClick={() => handleMethodSelect(method.id)}
                  className="w-full p-4 border border-gray-200 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-colors flex items-center gap-4"
                >
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <method.icon className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <h3 className="text-sm font-medium text-gray-900">
                      {method.name}
                    </h3>
                    <p className="text-xs text-gray-500">{method.description}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </button>
              ))}
            </div>
          ) : isSuccess ? (
            /* Success State */
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Payment Successful!
                </h3>
                <p className="text-sm text-gray-500">
                  Your order has been confirmed
                </p>
              </div>
            </div>
          ) : (
            /* Card Details Form */
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Card Number
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    maxLength={19}
                    placeholder="1234 5678 9012 3456"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  />
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(formatExpiryDate(e.target.value))}
                    maxLength={5}
                    placeholder="MM/YY"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    CVV
                  </label>
                  <input
                    type="password"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    maxLength={3}
                    placeholder="123"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {selectedMethod && !isSuccess && (
          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-primary-600" />
              <p className="text-xs text-gray-500">
                Your payment information is encrypted and secure
              </p>
            </div>
            <button
              onClick={handlePayment}
              disabled={isProcessing}
              className={`
                w-full py-4 px-6 rounded-xl text-base font-bold
                ${
                  isProcessing
                    ? 'bg-gray-100 text-gray-400'
                    : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 active:scale-[0.98] shadow-lg hover:shadow-xl'
                }
                transition-all duration-200 relative overflow-hidden group
              `}
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-yellow-400 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center justify-center gap-2">
                {isProcessing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    <span>Pay ₹{amount.toFixed(2)}</span>
                  </>
                )}
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}


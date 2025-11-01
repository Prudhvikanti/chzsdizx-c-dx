import { useState, useEffect } from 'react'
import { CreditCard, Shield, CheckCircle, AlertCircle } from 'lucide-react'

export default function CashfreePaymentButton({ amount, orderId, onPaymentSuccess, onPaymentError }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [paymentStatus, setPaymentStatus] = useState('idle') // idle, processing, success, error

  // Load Cashfree SDK
  useEffect(() => {
    const loadCashfreeSDK = () => {
      return new Promise((resolve, reject) => {
        if (window.Cashfree) {
          resolve(window.Cashfree)
          return
        }

        const script = document.createElement('script')
        script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'
        script.onload = () => resolve(window.Cashfree)
        script.onerror = () => reject(new Error('Failed to load Cashfree SDK'))
        document.head.appendChild(script)
      })
    }

    loadCashfreeSDK().catch(err => {
      console.error('Failed to load Cashfree SDK:', err)
      setError('Payment gateway unavailable. Please try again.')
    })
  }, [])

  const handlePayment = async () => {
    setLoading(true)
    setError(null)
    setPaymentStatus('processing')

    try {
      // Validate amount
      if (!amount || amount <= 0) {
        throw new Error('Invalid payment amount')
      }

      // Create payment session
      const paymentData = await createPaymentSession({
        orderId: orderId || `ORDER_${Date.now()}`,
        amount: amount * 100, // Convert to paise
        currency: 'INR'
      })

      // Initialize Cashfree payment
      if (window.Cashfree) {
        const cashfree = new window.Cashfree({
          mode: 'sandbox' // Change to 'production' for live payments
        })

        const checkoutOptions = {
          paymentSessionId: paymentData.paymentSessionId,
          returnUrl: `${window.location.origin}/payment-success?order_id=${orderId}`,
          onSuccess: (result) => {
            setPaymentStatus('success')
            onPaymentSuccess({
              success: true,
              method: 'cashfree',
              amount: amount,
              paymentId: result.paymentId,
              orderId: orderId,
              status: 'COMPLETED',
              message: 'Payment processed successfully via Cashfree'
            })
          },
          onFailure: (result) => {
            setPaymentStatus('error')
            setError(result.message || 'Payment failed')
            onPaymentError(new Error(result.message || 'Payment failed'))
          }
        }

        cashfree.checkout(checkoutOptions)
      } else {
        throw new Error('Payment gateway not loaded')
      }

    } catch (error) {
      console.error('Payment error:', error)
      setLoading(false)
      setPaymentStatus('error')
      setError(error.message)
      onPaymentError(error)
    }
  }

  // Simulate payment session creation (replace with actual API call)
  const createPaymentSession = async (data) => {
    // This should be replaced with actual API call to your backend
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          paymentSessionId: `session_${Date.now()}`,
          orderId: data.orderId,
          amount: data.amount
        })
      }, 1000)
    })
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Payment Button */}
      <button
        onClick={handlePayment}
        disabled={loading || paymentStatus === 'processing'}
        className={`w-full p-5 rounded-xl border-0 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 active:translate-y-0 ${
          paymentStatus === 'success'
            ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
            : paymentStatus === 'error'
            ? 'bg-gradient-to-r from-red-500 to-red-600 text-white'
            : loading || paymentStatus === 'processing'
            ? 'bg-gray-100 text-gray-500 cursor-not-allowed shadow-none'
            : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700'
        }`}
      >
        <div className="relative overflow-hidden w-full">
          {/* Animated shine effect */}
          <div className={`absolute top-0 left-0 w-full h-full bg-white opacity-10 transform -skew-x-45 ${loading || paymentStatus === 'processing' ? '' : 'animate-shine'}`}></div>
          
          <div className="flex items-center justify-center gap-4">
            <div className={`flex items-center justify-center w-12 h-12 rounded-full ${
              paymentStatus === 'success'
                ? 'bg-white/20'
                : paymentStatus === 'error'
                ? 'bg-white/20'
                : loading || paymentStatus === 'processing'
                ? 'bg-gray-200'
                : 'bg-white/20'
            }`}>
              {paymentStatus === 'success' ? (
                <CheckCircle className="w-7 h-7 text-white" />
              ) : paymentStatus === 'error' ? (
                <AlertCircle className="w-7 h-7 text-white" />
              ) : loading || paymentStatus === 'processing' ? (
                <div className="w-7 h-7 border-3 border-gray-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <CreditCard className="w-7 h-7 text-white" />
              )}
            </div>
            
            <div className="text-center flex-1">
              <div className="font-bold text-xl">
                {paymentStatus === 'success'
                  ? 'Payment Successful!'
                  : paymentStatus === 'error'
                  ? 'Payment Failed'
                  : loading || paymentStatus === 'processing'
                  ? 'Processing Payment...'
                  : `Pay ₹${amount.toFixed(2)}`}
              </div>
              {paymentStatus === 'idle' && (
                <div className="text-sm text-white/90 flex items-center justify-center gap-1 mt-1">
                  <Shield className="w-4 h-4" />
                  <span>Secure payment by Cashfree</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </button>
      
      {/* Add animation keyframes for shine effect */}
      <style>{`
        @keyframes shine {
          0% { transform: translateX(-100%) skewX(-45deg); }
          100% { transform: translateX(200%) skewX(-45deg); }
        }
        .animate-shine {
          animation: shine 2s infinite;
        }
      `}</style>

      {/* Payment Info */}
      {paymentStatus === 'idle' && (
        <div className="mt-4 text-center">
          <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Shield className="w-4 h-4 text-green-600" />
              <span>SSL Secured</span>
            </div>
            <div className="flex items-center gap-1">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Multiple Payment Options</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

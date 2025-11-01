import { load } from '@cashfreepayments/cashfree-js'

let cashfree = null

// Initialize Cashfree
export async function initializeCashfree() {
  if (cashfree) return cashfree

  try {
    const mode = import.meta.env.VITE_CASHFREE_MODE || 'sandbox'
    console.log('Initializing Cashfree in', mode, 'mode')
    console.log('App ID:', import.meta.env.VITE_CASHFREE_APP_ID ? '✓ Set' : '✗ Missing')
    cashfree = await load({ mode })
    return cashfree
  } catch (error) {
    console.error('Cashfree initialization error:', error)
    throw new Error('Failed to initialize payment gateway')
  }
}

// Create payment session via backend API (Secure!)
// ✅ Using backend API - No CORS issues, credentials secure
export async function createPaymentSession(orderData) {
  try {
    console.log('Creating payment session via backend API...')
    console.log('Order data:', orderData)
    
    // Call our backend API instead of Cashfree directly
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3002'
    
    const requestPayload = {
      orderData: {
        amount: parseFloat(orderData.amount).toFixed(2),
        customerId: orderData.customerId || `CUST_${Date.now()}`,
        customerEmail: orderData.customerEmail || 'customer@example.com',
        customerPhone: orderData.customerPhone || '9999999999',
        customerName: orderData.customerName || 'Customer',
        returnUrl: `${window.location.origin}/payment-success?order_id={order_id}&cf_order_id={cf_order_id}`,
        notifyUrl: `${backendUrl}/api/payment-webhook`
      }
    }

    console.log('Calling backend API:', `${backendUrl}/api/create-payment`)

    const response = await fetch(`${backendUrl}/api/create-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestPayload)
    })

    const result = await response.json()
    console.log('Backend response:', result)

    if (!response.ok || !result.success) {
      console.error('Backend API error:', result)
      throw new Error(result.error || 'Failed to create payment session')
    }

    console.log('✓ Payment session created successfully!')
    console.log('Session ID:', result.data.payment_session_id)

    return result.data
  } catch (error) {
    console.error('Payment session error:', error)
    
    // If backend is not running, show helpful error
    if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
      console.error('❌ Backend API not reachable. Make sure server is running on port 3002')
      throw new Error('Payment server not available. Please start the backend server.')
    }
    
    throw error
  }
}

// Process payment with Cashfree integration
export async function processPayment(orderData, paymentMethod = 'upi') {
  try {
    console.log('Processing payment for order:', orderData.orderId)

    // For now, simulate successful payment
    // In production, you'd integrate with actual Cashfree API

    return {
      success: true,
      paymentId: `CF_${Date.now()}`,
      orderId: orderData.orderId,
      status: 'COMPLETED',
      method: paymentMethod,
      amount: orderData.amount
    }
  } catch (error) {
    console.error('Payment processing error:', error)
    throw error
  }
}

// Verify payment status
export async function verifyPayment(orderId) {
  try {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ order_id: orderId })
    })

    if (!response.ok) {
      throw new Error('Payment verification failed')
    }

    return await response.json()
  } catch (error) {
    console.error('Payment verification error:', error)
    throw error
  }
}

// Mock payment (for testing without Cashfree)
export async function mockPayment(orderData) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        paymentId: `MOCK_${Date.now()}`,
        orderId: orderData.orderId,
        status: 'SUCCESS',
        message: 'Payment completed successfully (Mock)'
      })
    }, 2000)
  })
}

// Payment methods available
export const PAYMENT_METHODS = {
  COD: {
    id: 'cod',
    name: 'Cash on Delivery',
    description: 'Pay when you receive',
    icon: '💵',
    available: true
  },
  UPI: {
    id: 'upi',
    name: 'UPI',
    description: 'Google Pay, PhonePe, Paytm',
    icon: '📱',
    available: true
  },
  CARD: {
    id: 'card',
    name: 'Credit/Debit Card',
    description: 'Visa, Mastercard, RuPay',
    icon: '💳',
    available: true
  },
  NETBANKING: {
    id: 'netbanking',
    name: 'Net Banking',
    description: 'All major banks',
    icon: '🏦',
    available: true
  },
  WALLET: {
    id: 'wallet',
    name: 'Wallets',
    description: 'Paytm, PhonePe, Amazon Pay',
    icon: '👛',
    available: true
  }
}


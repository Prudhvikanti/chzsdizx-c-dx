// Delivery Management Configuration
// This file contains all delivery-related configuration

export const deliveryConfig = {
  // Supabase Configuration
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || 'your_supabase_url_here',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || 'your_supabase_anon_key_here'
  },

  // Delivery Management Settings
  delivery: {
    enabled: import.meta.env.VITE_DELIVERY_ENABLED === 'true' || true,
    updateInterval: parseInt(import.meta.env.VITE_DELIVERY_UPDATE_INTERVAL) || 30000,
    notificationEnabled: import.meta.env.VITE_DELIVERY_NOTIFICATION_ENABLED === 'true' || true
  },

  // Delivery Guy Configuration
  deliveryGuy: {
    name: import.meta.env.VITE_DELIVERY_GUY_NAME || 'Delivery Partner',
    phone: import.meta.env.VITE_DELIVERY_GUY_PHONE || '+1234567890',
    email: import.meta.env.VITE_DELIVERY_GUY_EMAIL || 'delivery@example.com'
  },

  // Order Status Configuration
  orderStatus: {
    pending: import.meta.env.VITE_ORDER_STATUS_PENDING || 'pending',
    confirmed: import.meta.env.VITE_ORDER_STATUS_CONFIRMED || 'confirmed',
    processing: import.meta.env.VITE_ORDER_STATUS_PROCESSING || 'processing',
    outForDelivery: import.meta.env.VITE_ORDER_STATUS_OUT_FOR_DELIVERY || 'out_for_delivery',
    delivered: import.meta.env.VITE_ORDER_STATUS_DELIVERED || 'delivered',
    cancelled: import.meta.env.VITE_ORDER_STATUS_CANCELLED || 'cancelled'
  },

  // Delivery Status Configuration
  deliveryStatus: {
    pending: import.meta.env.VITE_DELIVERY_STATUS_PENDING || 'pending',
    assigned: import.meta.env.VITE_DELIVERY_STATUS_ASSIGNED || 'assigned',
    pickedUp: import.meta.env.VITE_DELIVERY_STATUS_PICKED_UP || 'picked_up',
    inTransit: import.meta.env.VITE_DELIVERY_STATUS_IN_TRANSIT || 'in_transit',
    delivered: import.meta.env.VITE_DELIVERY_STATUS_DELIVERED || 'delivered',
    failed: import.meta.env.VITE_DELIVERY_STATUS_FAILED || 'failed'
  },

  // Notification Settings
  notifications: {
    enabled: import.meta.env.VITE_NOTIFICATION_ENABLED === 'true' || true,
    soundEnabled: import.meta.env.VITE_NOTIFICATION_SOUND_ENABLED === 'true' || true,
    vibrationEnabled: import.meta.env.VITE_NOTIFICATION_VIBRATION_ENABLED === 'true' || true
  },

  // API Configuration
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api',
    deliveryUrl: import.meta.env.VITE_DELIVERY_API_URL || 'http://localhost:3001/api/delivery'
  },

  // Security
  security: {
    deliverySecretKey: import.meta.env.VITE_DELIVERY_SECRET_KEY || 'your_delivery_secret_key_here',
    orderUpdateToken: import.meta.env.VITE_ORDER_UPDATE_TOKEN || 'your_order_update_token_here'
  }
}

// Helper functions for delivery management
export const deliveryHelpers = {
  // Get order status display text
  getOrderStatusText: (status) => {
    const statusMap = {
      [deliveryConfig.orderStatus.pending]: 'Pending',
      [deliveryConfig.orderStatus.confirmed]: 'Confirmed',
      [deliveryConfig.orderStatus.processing]: 'Processing',
      [deliveryConfig.orderStatus.outForDelivery]: 'Out for Delivery',
      [deliveryConfig.orderStatus.delivered]: 'Delivered',
      [deliveryConfig.orderStatus.cancelled]: 'Cancelled'
    }
    return statusMap[status] || 'Unknown'
  },

  // Get delivery status display text
  getDeliveryStatusText: (status) => {
    const statusMap = {
      [deliveryConfig.deliveryStatus.pending]: 'Pending',
      [deliveryConfig.deliveryStatus.assigned]: 'Assigned',
      [deliveryConfig.deliveryStatus.pickedUp]: 'Picked Up',
      [deliveryConfig.deliveryStatus.inTransit]: 'In Transit',
      [deliveryConfig.deliveryStatus.delivered]: 'Delivered',
      [deliveryConfig.deliveryStatus.failed]: 'Failed'
    }
    return statusMap[status] || 'Unknown'
  },

  // Get status color for UI
  getStatusColor: (status) => {
    const colorMap = {
      [deliveryConfig.orderStatus.pending]: 'yellow',
      [deliveryConfig.orderStatus.confirmed]: 'blue',
      [deliveryConfig.orderStatus.processing]: 'orange',
      [deliveryConfig.orderStatus.outForDelivery]: 'purple',
      [deliveryConfig.orderStatus.delivered]: 'green',
      [deliveryConfig.orderStatus.cancelled]: 'red'
    }
    return colorMap[status] || 'gray'
  },

  // Check if order can be updated
  canUpdateOrder: (currentStatus, newStatus) => {
    const validTransitions = {
      [deliveryConfig.orderStatus.pending]: [deliveryConfig.orderStatus.confirmed, deliveryConfig.orderStatus.cancelled],
      [deliveryConfig.orderStatus.confirmed]: [deliveryConfig.orderStatus.processing, deliveryConfig.orderStatus.cancelled],
      [deliveryConfig.orderStatus.processing]: [deliveryConfig.orderStatus.outForDelivery, deliveryConfig.orderStatus.cancelled],
      [deliveryConfig.orderStatus.outForDelivery]: [deliveryConfig.orderStatus.delivered, deliveryConfig.orderStatus.cancelled],
      [deliveryConfig.orderStatus.delivered]: [],
      [deliveryConfig.orderStatus.cancelled]: []
    }
    return validTransitions[currentStatus]?.includes(newStatus) || false
  }
}

export default deliveryConfig

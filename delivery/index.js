// Delivery Management Module
// Main entry point for delivery functionality with auto-assignment features

export { default as DeliveryDashboard } from './DeliveryDashboard'
export { default as AutoAssignmentDashboard } from './AutoAssignmentDashboard'
export { default as OrderStatusUpdater } from './OrderStatusUpdater'
export { deliveryService } from './deliveryService'
export { deliveryConfig, deliveryHelpers } from './config'

// Re-export for easy access
export { deliveryService as default } from './deliveryService'

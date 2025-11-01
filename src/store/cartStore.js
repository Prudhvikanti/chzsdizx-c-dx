import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      lastUpdated: null,
      
      addItem: (product) => {
        // Ensure product has required fields
        const cleanProduct = {
          id: product.id,
          name: product.name,
          description: product.description || '',
          price: parseFloat(product.price) || 0,
          original_price: parseFloat(product.original_price) || product.price,
          unit: product.unit || 'unit',
          image_url: product.image_url || 'https://via.placeholder.com/100',
          category: product.category || product.category_id || '',
          category_id: product.category_id || product.category || '',
          featured: product.featured || false,
          in_stock: product.in_stock !== false
        }

        const items = get().items
        const existingItem = items.find(item => item.id === cleanProduct.id)

        let newItems
        if (existingItem) {
          newItems = items.map(item =>
            item.id === cleanProduct.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        } else {
          newItems = [...items, { ...cleanProduct, quantity: 1 }]
        }

        set({ items: newItems, lastUpdated: Date.now() })
      },
      
      removeItem: (productId) => {
        const newItems = get().items.filter(item => item.id !== productId)
        set({ items: newItems, lastUpdated: Date.now() })
      },
      
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        const newItems = get().items.map(item =>
          item.id === productId ? { ...item, quantity } : item
        )
        set({ items: newItems, lastUpdated: Date.now() })
      },
      
      clearCart: () => {
        set({ items: [], lastUpdated: Date.now() })
      },
      
      getTotal: () => {
        return get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        )
      },

      getDeliveryFees: () => {
        const items = get().items
        const total = get().getTotal()

        const smallCartFee = total < 300 ? 80 : 0
        const handlingCharge = 11 // Mandatory for any amount
        const deliveryFee = items.some(item =>
          item.category === 'restaurant' ||
          item.category_id?.includes('restaurant') ||
          item.category_id?.includes('Restaurants')
        ) ? 25 : 0

        return {
          smallCartFee,
          handlingCharge,
          deliveryFee,
          totalFees: smallCartFee + handlingCharge + deliveryFee
        }
      },

      getFinalTotal: () => {
        const total = get().getTotal()
        const fees = get().getDeliveryFees()
        return total + fees.totalFees
      },

  // Calculate delivery fees based on cart total and item types
  getDeliveryFees: () => {
    const total = get().getTotal()
    const items = get().items

    let deliveryFee = 0
    let smallCartFee = 0
    let handlingCharge = 11 // Mandatory for any amount

    // Check if cart has restaurant items (assuming restaurant items have category "Restaurant" or similar)
    // Note: Currently no restaurant items in products.json, but logic is in place for future restaurant items
    const hasRestaurantItems = items.some(item => item.category && item.category.toLowerCase().includes('restaurant'))

    if (hasRestaurantItems) {
      deliveryFee = 25 // Restaurant delivery fee
    } else if (total < 300) {
      smallCartFee = 80 // Small cart fee
    }

    return {
      deliveryFee,
      smallCartFee,
      handlingCharge,
      totalFees: deliveryFee + smallCartFee + handlingCharge
    }
  },

  // Get final total including all fees
  getFinalTotal: () => {
    const subtotal = get().getTotal()
    const fees = get().getDeliveryFees()
    return subtotal + fees.totalFees
  },
      
      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0)
      },
      
      // Sync cart data
      syncCart: () => {
        set({ lastUpdated: Date.now() })
      },

      // Calculate delivery fees based on cart total and item types
      getDeliveryFees: () => {
        const total = get().getTotal()
        const items = get().items

        const smallCartFee = total < 300 ? 80 : 0
        const handlingCharge = 11 // Mandatory for any amount
        const deliveryFee = items.some(item =>
          item.category === 'restaurant' ||
          item.category_id?.includes('restaurant') ||
          item.category_id?.includes('Restaurants')
        ) ? 25 : 0

        return {
          smallCartFee,
          handlingCharge,
          deliveryFee,
          totalFees: smallCartFee + handlingCharge + deliveryFee
        }
      },

      getFinalTotal: () => {
        const total = get().getTotal()
        const fees = get().getDeliveryFees()
        return total + fees.totalFees
      }
    }),
    {
      name: 'quickcommerce-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        lastUpdated: state.lastUpdated
      })
    }
  )
)


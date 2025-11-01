/**
 * Advanced Caching System
 * Provides fast data loading and better performance
 */

class CacheManager {
  constructor() {
    this.cache = new Map()
    this.maxAge = 5 * 60 * 1000 // 5 minutes default
    this.maxSize = 50 // Maximum cache entries
  }

  /**
   * Set cache entry with expiration
   */
  set(key, data, ttl = this.maxAge) {
    // Clean up if cache is full
    if (this.cache.size >= this.maxSize) {
      this.cleanup()
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  /**
   * Get cache entry if not expired
   */
  get(key) {
    const entry = this.cache.get(key)
    if (!entry) return null

    const age = Date.now() - entry.timestamp
    if (age > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  /**
   * Check if key exists and is fresh
   */
  has(key) {
    return this.get(key) !== null
  }

  /**
   * Delete cache entry
   */
  delete(key) {
    return this.cache.delete(key)
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear()
  }

  /**
   * Clean up expired entries
   */
  cleanup() {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * Get cache stats
   */
  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      entries: Array.from(this.cache.keys())
    }
  }
}

// Global cache instance
export const cacheManager = new CacheManager()

/**
 * Cache wrapper for async functions
 */
export function withCache(fn, key, ttl = 5 * 60 * 1000) {
  return async (...args) => {
    const cacheKey = `${key}_${JSON.stringify(args)}`

    // Check cache first
    const cached = cacheManager.get(cacheKey)
    if (cached) {
      console.log(`⚡ Cache hit for ${key}`)
      return cached
    }

    // Execute function and cache result
    try {
      const result = await fn(...args)
      cacheManager.set(cacheKey, result, ttl)
      console.log(`💾 Cached result for ${key}`)
      return result
    } catch (error) {
      console.error(`❌ Error caching ${key}:`, error)
      throw error
    }
  }
}

/**
 * Preload critical data
 */
export function preloadCriticalData() {
  // Preload categories and featured products
  import('../data/products.json').then(data => {
    cacheManager.set('products_data', data, 10 * 60 * 1000) // 10 minutes
    console.log('🚀 Preloaded products data')
  }).catch(err => console.log('Failed to preload products:', err))

  // Preload restaurant data
  import('../store/restaurantStore').then(({ useRestaurantStore }) => {
    const restaurants = useRestaurantStore.getState().restaurants
    cacheManager.set('restaurants_data', restaurants, 10 * 60 * 1000) // 10 minutes
    console.log('🚀 Preloaded restaurants data')
  }).catch(err => console.log('Failed to preload restaurants:', err))
}

/**
 * Initialize cache system
 */
export function initCache() {
  // Clean up cache periodically
  setInterval(() => {
    cacheManager.cleanup()
  }, 60 * 1000) // Every minute

  // Preload critical data
  setTimeout(preloadCriticalData, 1000)

  console.log('🗄️ Cache system initialized')
}

/**
 * React hook for cached data
 */
import { useState, useEffect } from 'react'

export function useCache(key, fetcher, ttl = 5 * 60 * 1000) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)

        // Check cache first
        const cached = cacheManager.get(key)
        if (cached) {
          setData(cached)
          setLoading(false)
          return
        }

        // Fetch fresh data
        const result = await fetcher()
        cacheManager.set(key, result, ttl)
        setData(result)
      } catch (err) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [key, fetcher, ttl])

  return { data, loading, error }
}

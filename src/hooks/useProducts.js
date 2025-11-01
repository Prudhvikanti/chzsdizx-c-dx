import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import productsData from '../data/products.json'
import { cacheManager, withCache } from '../utils/cache'

/**
 * Custom hook to load products from Supabase or JSON fallback
 */
export function useProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('database') // 'database' or 'json'
  const [error, setError] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    setError(null)

    try {
      // Check cache first
      const cached = cacheManager.get('products_data')
      if (cached) {
        setCategories(cached.categories)
        setProducts(cached.products)
        setSource('cache')
        console.log('⚡ Products loaded from cache')
        setLoading(false)
        return
      }

      // Load directly from JSON as primary source
      const data = loadFromJSON()
      setSource('json')
      console.log('✅ Products loaded from JSON')

      // Cache the data
      cacheManager.set('products_data', data, 10 * 60 * 1000) // 10 minutes
    } catch (error) {
      console.error('Error loading products:', error)
      setError('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const loadFromJSON = () => {
    try {
      // Create category map
      const categoryMap = {}
      const formattedCategories = productsData.categories.map((cat, index) => ({
        id: `cat-${index}`,
        name: cat.name,
        emoji: cat.emoji
      }))

      formattedCategories.forEach(cat => {
        categoryMap[cat.name] = cat.id
      })

      // Format products with category IDs
      const formattedProducts = productsData.products.map((product, index) => ({
        id: `prod-${index}`,
        category_id: categoryMap[product.category],
        name: product.name,
        description: product.description,
        price: product.price,
        original_price: product.original_price,
        unit: product.unit,
        featured: product.featured,
        image_url: product.image_url,
        in_stock: true
      }))

      setCategories(formattedCategories)
      setProducts(formattedProducts)
      console.log(`✅ Loaded ${formattedProducts.length} products from JSON`)

      return {
        categories: formattedCategories,
        products: formattedProducts
      }
    } catch (error) {
      console.error('Error loading from JSON:', error)
      setError('Failed to load products')
      throw error
    }
  }

  const loadProducts = () => {
    loadData()
  }

  const refreshProducts = () => {
    loadData()
  }

  return {
    products,
    categories,
    loading,
    source,
    error,
    refreshProducts
  }
}

/**
 * Hook for filtered and sorted products
 */
export function useFilteredProducts(searchQuery = '', categoryFilter = '', sortBy = 'name') {
  const { products, categories, loading, source, error } = useProducts()
  const [filteredProducts, setFilteredProducts] = useState([])

  useEffect(() => {
    let filtered = [...products]

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Apply category filter
    if (categoryFilter) {
      filtered = filtered.filter(product => product.category_id === categoryFilter)
    }

    // Apply sorting
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price)
        break
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price)
        break
      case 'featured':
        filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
        break
      default:
        filtered.sort((a, b) => a.name.localeCompare(b.name))
    }

    setFilteredProducts(filtered)
  }, [products, searchQuery, categoryFilter, sortBy])

  return {
    products: filteredProducts,
    allProducts: products,
    categories,
    loading,
    source,
    error
  }
}


import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Package, Utensils } from 'lucide-react'
import { useProducts } from '../hooks/useProducts'
import { useRestaurantStore } from '../store/restaurantStore'
import { cacheManager } from '../utils/cache'
import ComingSoonModal from '../components/ComingSoonModal'

export default function Categories() {
  const { products, categories, loading } = useProducts()
  const { restaurants } = useRestaurantStore()
  const navigate = useNavigate()

  const [comingSoonModal, setComingSoonModal] = useState({
    isOpen: false,
    categoryName: '',
    categoryEmoji: ''
  })

  // Calculate product count for each category with caching
  const categoriesWithCount = categories.map(category => {
    const cacheKey = `category_count_${category.id}`

    // Check cache first
    const cached = cacheManager.get(cacheKey)
    if (cached) {
      return { ...category, productCount: cached }
    }

    // Calculate and cache
    const count = products.filter(p => p.category_id === category.id).length
    cacheManager.set(cacheKey, count, 5 * 60 * 1000) // 5 minutes

    return { ...category, productCount: count }
  })

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 via-white to-gray-50 py-6 md:py-10 animate-fade-in">
      <div className="container-custom">
        {/* Enhanced Header */}
        <div className="mb-6 md:mb-10 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white rounded-2xl md:rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24"></div>

          <div className="relative z-10 flex items-center gap-4 mb-3">
            <div className="w-14 h-14 md:w-18 md:h-18 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg">
              <Package className="w-7 h-7 md:w-9 md:h-9" />
            </div>
            <div>
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight">
                Browse by Category
              </h1>
              <p className="text-primary-100 text-base md:text-xl mt-1 opacity-90">
                Discover amazing products from local vendors
              </p>
            </div>
          </div>
          <div className="relative z-10 ml-0 md:ml-20">
            <div className="flex flex-wrap gap-4 text-sm md:text-base">
              <span className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full font-semibold">
                {categoriesWithCount.length + 1} Categories
              </span>
              <span className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full font-semibold">
                {restaurants.length} Restaurants
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200">
                <div className="aspect-square skeleton" />
                <div className="p-4 space-y-2">
                  <div className="h-6 bg-gray-200 rounded skeleton w-3/4" />
                  <div className="h-4 bg-gray-200 rounded skeleton w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
            {/* Restaurant Category - Featured */}
            <div
              onClick={() => navigate('/restaurants')}
              className="bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 relative overflow-hidden bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 border-2 border-orange-200 hover:border-orange-400 p-5 md:p-7 group stagger-item active:scale-95 hover:-translate-y-2 cursor-pointer"
            >
              {/* Background Decoration */}
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-200/60 to-red-200/60 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50 group-hover:scale-150 group-hover:rotate-12 transition-all duration-700" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-pink-200/40 to-orange-200/40 rounded-full translate-y-1/2 -translate-x-1/2 opacity-30 group-hover:scale-125 transition-all duration-500" />

              {/* Hot Badge */}
              <div className="absolute top-3 right-3 bg-gradient-to-r from-red-500 via-orange-500 to-pink-500 text-white text-xs font-black px-3 py-1.5 rounded-full animate-pulse shadow-xl border-2 border-white/50 backdrop-blur-sm">
                🔥 HOT
              </div>

              <div className="relative z-10 flex flex-col h-full">
                {/* Icon */}
                <div className="w-full aspect-square bg-gradient-to-br from-orange-100 via-red-50 to-pink-50 rounded-3xl flex items-center justify-center mb-4 md:mb-5 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-xl border border-orange-200/50">
                  <Utensils className="w-16 h-16 md:w-20 md:h-20 text-orange-600" />
                </div>

                {/* Content */}
                <h3 className="font-black text-gray-900 text-lg md:text-xl mb-2 md:mb-3 group-hover:text-orange-700 transition-colors duration-300 line-clamp-1 tracking-tight">
                  Restaurants
                </h3>

                <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-5 flex-1 font-medium">
                  {restaurants.length} nearby restaurants
                </p>

                {/* Arrow Button */}
                <div className="flex items-center justify-between">
                  <span className="text-orange-600 font-bold text-sm md:text-base group-hover:text-orange-700 transition-colors">Order Food</span>
                  <div className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white p-2.5 md:p-3 rounded-2xl group-hover:translate-x-2 group-hover:scale-110 transition-all duration-300 shadow-lg hover:shadow-xl">
                    <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                </div>
              </div>
            </div>

            {/* Regular Product Categories */}
            {categoriesWithCount.map((category, index) => (
              <div
                key={category.id}
                onClick={() => setComingSoonModal({
                  isOpen: true,
                  categoryName: category.name,
                  categoryEmoji: category.emoji
                })}
                className="bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 relative overflow-hidden border border-gray-200 hover:border-primary-300 p-5 md:p-7 group stagger-item active:scale-95 hover:-translate-y-2 cursor-pointer"
                style={{ animationDelay: `${(index + 1) * 0.05}s` }}
              >
                {/* Background Decoration */}
                <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary-100/60 to-primary-200/60 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50 group-hover:scale-150 group-hover:rotate-12 transition-all duration-700" />
                <div className="absolute bottom-0 left-0 w-28 h-28 bg-gradient-to-tr from-primary-50/40 to-primary-100/40 rounded-full translate-y-1/2 -translate-x-1/2 opacity-30 group-hover:scale-125 transition-all duration-500" />

                <div className="relative z-10 flex flex-col h-full">
                  {/* Icon */}
                  <div className="w-full aspect-square bg-gradient-to-br from-primary-50 via-primary-100 to-primary-150 rounded-3xl flex items-center justify-center mb-4 md:mb-5 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-xl border border-primary-200/50">
                    <span className="text-7xl md:text-8xl filter drop-shadow-lg">{category.emoji}</span>
                  </div>

                  {/* Content */}
                  <h3 className="font-black text-gray-900 text-lg md:text-xl mb-2 md:mb-3 group-hover:text-primary-700 transition-colors duration-300 line-clamp-1 tracking-tight">
                    {category.name}
                  </h3>

                  <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-5 flex-1 font-medium">
                    {category.productCount} {category.productCount === 1 ? 'item' : 'items'} available
                  </p>

                  {/* Arrow Button */}
                  <div className="flex items-center justify-between">
                    <span className="text-primary-600 font-bold text-sm md:text-base group-hover:text-primary-700 transition-colors">Browse</span>
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white p-2.5 md:p-3 rounded-2xl group-hover:translate-x-2 group-hover:scale-110 transition-all duration-300 shadow-lg hover:shadow-xl">
                      <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Enhanced All Products Link */}
        <div className="mt-10 md:mt-16 text-center">
          <div
            onClick={() => setComingSoonModal({
              isOpen: true,
              categoryName: 'All Products',
              categoryEmoji: '📦'
            })}
            className="inline-flex items-center gap-4 bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 hover:from-primary-700 hover:via-primary-800 hover:to-primary-900 text-white text-lg md:text-xl font-black px-10 md:px-16 py-5 md:py-6 rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-500 active:scale-95 hover:-translate-y-1 group cursor-pointer"
          >
            <div className="bg-white/20 p-2 rounded-2xl group-hover:scale-110 transition-transform duration-300">
              <Package className="w-6 h-6 md:w-7 md:h-7" />
            </div>
            <span className="tracking-wide">View All Products</span>
            <div className="bg-white/20 p-2 rounded-2xl group-hover:translate-x-1 group-hover:scale-110 transition-all duration-300">
              <ArrowRight className="w-6 h-6 md:w-7 md:h-7" />
            </div>
          </div>
        </div>

        {/* Coming Soon Modal */}
        <ComingSoonModal
          isOpen={comingSoonModal.isOpen}
          onClose={() => setComingSoonModal({ isOpen: false, categoryName: '', categoryEmoji: '' })}
          categoryName={comingSoonModal.categoryName}
          categoryEmoji={comingSoonModal.categoryEmoji}
        />
      </div>
    </div>
  )
}


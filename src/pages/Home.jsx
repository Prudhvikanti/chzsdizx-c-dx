import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Truck, Shield, Star, ArrowRight, Utensils } from 'lucide-react'
import { useLocationStore } from '../store/locationStore'
import { useRestaurantStore } from '../store/restaurantStore'
import AdvertisementSlider from '../components/AdvertisementSlider'
import PullToRefresh from '../components/PullToRefresh'
import { useProducts } from '../hooks/useProducts'
import { cacheManager } from '../utils/cache'

export default function Home() {
  const { isServiceAvailable } = useLocationStore()
  const { categories, loading, refreshProducts } = useProducts()
  const { restaurants } = useRestaurantStore()
  
  // Get featured restaurants with caching (limit 4)
  const featuredRestaurants = (() => {
    const cacheKey = 'featured_restaurants'
    const cached = cacheManager.get(cacheKey)
    if (cached) {
      return cached
    }

    const featured = restaurants.filter(r => r.isOpen).slice(0, 4)
    cacheManager.set(cacheKey, featured, 10 * 60 * 1000) // 10 minutes
    return featured
  })()

  const handleRefresh = async () => {
    await refreshProducts()
    // Haptic feedback
    if (navigator.vibrate) {
      navigator.vibrate(50)
    }
  }

  const features = [
    {
      icon: Zap,
      title: '10 Min Delivery',
      description: 'Quick delivery to your doorstep'
    },
    {
      icon: Truck,
      title: 'Free Delivery',
      description: 'On orders above $20'
    },
    {
      icon: Shield,
      title: 'Secure Payment',
      description: '100% secure transactions'
    },
    {
      icon: Star,
      title: 'Best Quality',
      description: 'Fresh products guaranteed'
    }
  ]

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="animate-fade-in">
        {/* Advertisement Slider */}
        <section className="py-4 md:py-6">
          <div className="container-custom">
            <AdvertisementSlider />
          </div>
        </section>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2 animate-pulse"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white rounded-full translate-y-1/2 -translate-x-1/2 animate-pulse"></div>
          <div className="absolute top-1/2 left-1/2 w-32 h-32 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 animate-bounce opacity-20"></div>
        </div>
        <div className="container-custom py-12 md:py-20 lg:py-24 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold mb-4 animate-fade-in">
              <Zap className="w-4 h-4" />
              Lightning Fast Delivery
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black mb-4 md:mb-6 animate-fade-in leading-tight">
              Groceries delivered in{' '}
              <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                10 minutes
              </span>{' '}
              ⚡
            </h1>
            <p className="text-lg md:text-xl lg:text-2xl text-primary-50 mb-8 md:mb-10 animate-fade-in max-w-2xl leading-relaxed">
              Get your daily essentials delivered super fast at your doorstep with our premium delivery service
            </p>
            <div className="flex flex-col sm:flex-row gap-4 animate-fade-in">
              {isServiceAvailable === false ? (
                <Link
                  to="/service-unavailable"
                  className="inline-flex items-center justify-center bg-white text-primary-600 px-8 md:px-10 py-4 md:py-5 rounded-2xl font-bold hover:bg-primary-50 transition-all shadow-2xl hover:shadow-3xl active:scale-95 hover:-translate-y-1 text-lg"
                >
                  Check Service Availability
                  <ArrowRight className="ml-3 w-6 h-6" />
                </Link>
              ) : (
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center bg-white text-primary-600 px-8 md:px-10 py-4 md:py-5 rounded-2xl font-bold hover:bg-primary-50 transition-all shadow-2xl hover:shadow-3xl active:scale-95 hover:-translate-y-1 text-lg group"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="ml-3 w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </Link>
              )}
              <Link
                to="/restaurants"
                className="inline-flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white px-8 md:px-10 py-4 md:py-5 rounded-2xl font-bold transition-all shadow-2xl hover:shadow-3xl active:scale-95 hover:-translate-y-1 text-lg group"
              >
                <Utensils className="mr-3 w-6 h-6" />
                <span>Order Food</span>
                <ArrowRight className="ml-3 w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-6 md:py-8 bg-white border-b border-gray-200">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div key={index} className="flex flex-col items-center text-center p-3 md:p-4 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-primary-100 rounded-full flex items-center justify-center mb-2 md:mb-3">
                    <Icon className="w-5 h-5 md:w-6 md:h-6 text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1 text-xs md:text-sm">{feature.title}</h3>
                  <p className="text-xs md:text-sm text-gray-600 hidden md:block">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-10 md:py-16 bg-gradient-to-b from-gray-50 to-white">
        <div className="container-custom">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-gray-900 mb-3 md:mb-4">
              Shop by Category
            </h2>
            <p className="text-gray-600 text-base md:text-lg max-w-2xl mx-auto">
              Discover amazing products from local vendors across different categories
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200 animate-pulse">
                  <div className="aspect-square bg-gray-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-6">
              {/* Restaurant Category - Featured First */}
              <Link
                to="/restaurants"
                className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 active:scale-95 hover:-translate-y-2 border-2 border-orange-200 overflow-hidden"
              >
                <div className="absolute top-3 right-3 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-black px-2 py-1 rounded-full animate-pulse shadow-lg z-10">
                  🔥 HOT
                </div>
                <div className="aspect-square bg-gradient-to-br from-orange-100 via-red-50 to-pink-50 rounded-2xl mb-4 flex items-center justify-center group-hover:scale-110 transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-200/20 to-red-200/20 rounded-2xl" />
                  <span className="text-4xl md:text-5xl filter drop-shadow-lg relative z-10">🍽️</span>
                </div>
                <div className="px-4 pb-4">
                  <p className="font-bold text-gray-900 text-sm md:text-base text-center line-clamp-2 group-hover:text-orange-700 transition-colors">
                    Restaurants
                  </p>
                  <p className="text-xs text-gray-500 text-center mt-1">{restaurants.length} available</p>
                </div>
              </Link>

              {/* Regular Categories */}
              {categories.slice(0, 5).map((category, index) => (
                <div
                  key={category.id}
                  className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 active:scale-95 hover:-translate-y-2 border border-gray-200 overflow-hidden cursor-pointer"
                  style={{ animationDelay: `${index * 0.1}s` }}
                  onClick={() => {
                    // Could show coming soon modal here too, but for homepage we'll keep it simple
                    window.location.href = `/categories`
                  }}
                >
                  <div className="aspect-square bg-gradient-to-br from-primary-50 via-primary-100 to-primary-150 rounded-2xl mb-4 flex items-center justify-center group-hover:scale-110 transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary-200/20 to-primary-300/20 rounded-2xl" />
                    <span className="text-4xl md:text-5xl filter drop-shadow-lg relative z-10">{category.emoji || '📦'}</span>
                  </div>
                  <div className="px-4 pb-4">
                    <p className="font-bold text-gray-900 text-sm md:text-base text-center line-clamp-2 group-hover:text-primary-700 transition-colors">
                      {category.name}
                    </p>
                    <p className="text-xs text-gray-500 text-center mt-1">Coming Soon</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* View All Categories Button */}
          <div className="text-center mt-8 md:mt-12">
            <Link
              to="/categories"
              className="inline-flex items-center gap-3 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-bold px-8 py-4 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 active:scale-95 hover:-translate-y-1 group"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="py-8 md:py-12 bg-white">
        <div className="container-custom">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Utensils className="w-6 h-6 text-orange-600" />
                Popular Restaurants
              </h2>
              <p className="text-sm text-gray-600 mt-1">Order from your favorite restaurants</p>
            </div>
            <Link to="/restaurants" className="text-orange-600 font-semibold hover:text-orange-700 text-sm md:text-base">
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredRestaurants.map((restaurant) => (
              <Link
                key={restaurant.id}
                to={`/restaurants/${restaurant.id}`}
                className="card hover-lift transition-all group overflow-hidden"
              >
                <div className="aspect-video overflow-hidden rounded-lg mb-3 product-image-zoom">
                  <img
                    src={restaurant.image}
                    alt={restaurant.name}
                    className="w-full h-full object-cover"
                  />
                  {restaurant.offers && (
                    <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                      {restaurant.offers.split(' ')[0]}
                    </div>
                  )}
                </div>
                <h3 className="font-bold text-gray-900 mb-1 line-clamp-1">{restaurant.name}</h3>
                <p className="text-sm text-gray-600 mb-2">{restaurant.cuisine}</p>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-green-600 fill-current" />
                    <span className="font-semibold">{restaurant.rating}</span>
                  </div>
                  <span>{restaurant.deliveryTime}</span>
                  <span>{restaurant.distance}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Available Products section removed as requested */}
      </div>
    </PullToRefresh>
  )
}


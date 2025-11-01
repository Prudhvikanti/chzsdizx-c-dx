import { Link } from 'react-router-dom'
import {
  Phone,
  Mail,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  ChevronRight,
  Heart
} from 'lucide-react'
import { hapticFeedback } from '../utils/hapticFeedback'

const QUICK_LINKS = [
  { name: 'About Us', path: '/about' },
  { name: 'Contact', path: '/contact' },
  { name: 'Privacy Policy', path: '/privacy' },
  { name: 'Terms & Conditions', path: '/terms' }
]

const CATEGORIES = [
  { name: 'Groceries', path: '/products?category=groceries' },
  { name: 'Fresh Produce', path: '/products?category=fresh-produce' },
  { name: 'Dairy & Eggs', path: '/products?category=dairy-eggs' },
  { name: 'Snacks', path: '/products?category=snacks' }
]

const CONTACT_INFO = [
  {
    icon: Phone,
    text: '+91 123 456 7890',
    link: 'tel:+911234567890'
  },
  {
    icon: Mail,
    text: 'support@doit.com',
    link: 'mailto:support@doit.com'
  },
  {
    icon: MapPin,
    text: 'Samalkota, AP, India',
    link: 'https://maps.google.com/?q=Samalkota,AP,India'
  }
]

const SOCIAL_LINKS = [
  {
    icon: Facebook,
    name: 'Facebook',
    link: 'https://facebook.com'
  },
  {
    icon: Twitter,
    name: 'Twitter',
    link: 'https://twitter.com'
  },
  {
    icon: Instagram,
    name: 'Instagram',
    link: 'https://instagram.com'
  }
]

export default function Footer() {
  const handleSocialClick = (name) => {
    hapticFeedback('light')
  }

  return (
    <footer className="bg-gray-900 text-gray-300">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* About Section */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">About DoIt</h3>
            <p className="text-sm leading-relaxed mb-4">
              Your one-stop shop for groceries and daily essentials. We deliver quality
              products right to your doorstep with fast and reliable service.
            </p>
            <div className="flex items-center gap-4">
              {SOCIAL_LINKS.map(({ icon: Icon, name, link }) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleSocialClick(name)}
                  className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2">
              {QUICK_LINKS.map(({ name, path }) => (
                <li key={name}>
                  <Link
                    to={path}
                    className="text-sm hover:text-white transition-colors inline-flex items-center gap-1 group"
                  >
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Categories</h3>
            <ul className="space-y-2">
              {CATEGORIES.map(({ name, path }) => (
                <li key={name}>
                  <Link
                    to={path}
                    className="text-sm hover:text-white transition-colors inline-flex items-center gap-1 group"
                  >
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Contact Us</h3>
            <ul className="space-y-4">
              {CONTACT_INFO.map(({ icon: Icon, text, link }) => (
                <li key={text}>
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm hover:text-white transition-colors"
                  >
                    <Icon className="w-5 h-5 text-primary-400" />
                    {text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm">
              © {new Date().getFullYear()} DoIt. All rights reserved.
            </p>
            <p className="text-sm flex items-center gap-1">
              Made with <Heart className="w-4 h-4 text-red-500" /> in India
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}


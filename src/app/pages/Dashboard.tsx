import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Search, MapPin, DollarSign, Home } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';

interface Property {
  id: string;
  title: string;
  type: string;
  size: string;
  price: number;
  location: string;
  city: string;
  status: string;
  image_url?: string;
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredProperties, setFeaturedProperties] = useState<Property[]>([]);
  const [stats, setStats] = useState({
    availableCount: 0,
    citiesCount: 0,
    avgPrice: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);

      const [featuredRes, statsRes] = await Promise.all([
        fetch('http://localhost:3001/api/search'),
        fetch('http://localhost:3001/api/dashboard/stats'),
      ]);

      const featuredData = await featuredRes.json();
      const statsData = await statsRes.json();

      if (featuredData.success) setFeaturedProperties(featuredData.properties);

      if (statsData.success) {
        setStats({
          availableCount: statsData.stats.availableCount,
          citiesCount: statsData.stats.citiesCount,
          avgPrice: statsData.stats.avgPrice,
        });
      }
    } catch (err) {
      console.error('Load dashboard error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src =
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&h=300&fit=crop';
  };

  return (
    <div className="p-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-gray-600">Discover your dream property from our latest listings</p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by location, property type, or price..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-10 h-12 rounded-lg"
            />
          </div>
          <Button onClick={handleSearch} className="h-12 px-6 bg-blue-500 hover:bg-blue-600 rounded-lg">
            Search Properties
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <Home className="w-6 h-6 text-white" />
            </div>
            <span className="text-blue-600 text-sm">Available</span>
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{stats.availableCount}</p>
          <p className="text-gray-600 text-sm">Available Properties</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <span className="text-green-600 text-sm">Locations</span>
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{stats.citiesCount}</p>
          <p className="text-gray-600 text-sm">Cities</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <span className="text-purple-600 text-sm">Average</span>
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">
            {stats.avgPrice >= 1_000_000
              ? `$${(stats.avgPrice / 1_000_000).toFixed(1)}M`
              : `$${Math.round(stats.avgPrice / 1_000)}K`}
          </p>
          <p className="text-gray-600 text-sm">Avg Property Price</p>
        </div>
      </div>

      {/* Featured Properties */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-gray-900 text-xl font-bold">Featured Properties</h2>
          <Link to="/search" className="text-blue-500 hover:text-blue-600 text-sm font-semibold">
            View all →
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading properties...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProperties.map((property) => (
              <div
                key={property.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="relative h-48 overflow-hidden bg-gray-200">
                  {property.image_url ? (
                    <img
                      src={`http://localhost:3001${property.image_url}`}
                      alt={property.title}
                      onError={handleImageError}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-400">
                      <svg className="w-10 h-10 mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-xs">No image</p>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 bg-white px-3 py-1 rounded-full text-sm">
                    <span className={property.status === 'Available' ? 'text-green-600' : 'text-gray-600'}>
                      {property.status}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-gray-900 mb-2 font-semibold">{property.title}</h3>
                  <div className="flex items-center gap-2 text-gray-600 text-sm mb-3">
                    <MapPin className="w-4 h-4" />
                    <span>{property.location}</span>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-blue-600 font-semibold">${property.price.toLocaleString()}</p>
                      <p className="text-gray-500 text-sm">{property.size}</p>
                    </div>
                    <div className="text-gray-700 text-sm bg-gray-100 px-3 py-1 rounded-lg">
                      {property.type}
                    </div>
                  </div>
                  <Link to={`/property/${property.id}`}>
                    <Button className="w-full h-10 bg-blue-500 hover:bg-blue-600 rounded-lg text-sm">
                      View Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

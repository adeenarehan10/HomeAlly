import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MapPin, Search, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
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
  approved: boolean;
}

const types = ['House', 'Apartment', 'Villa', 'Condo'];

export const PropertySearch: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');

  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    fetch('http://localhost:3001/api/cities')
      .then((r) => r.json())
      .then((d) => { if (d.success) setCities(d.cities); })
      .catch(() => {});
  }, []);

  const getPriceRange = (filter: string) => {
    switch (filter) {
      case 'under300k': return { min: 0, max: 300000 };
      case '300k-600k': return { min: 300000, max: 600000 };
      case '600k-1m': return { min: 600000, max: 1000000 };
      case 'over1m': return { min: 1000000, max: null };
      default: return { min: null, max: null };
    }
  };

  const fetchProperties = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');

      const priceRange = getPriceRange(priceFilter);
      const params = new URLSearchParams();

      if (searchQuery) params.append('search', searchQuery);
      if (cityFilter !== 'all') params.append('city', cityFilter);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (priceRange.min !== null) params.append('priceMin', priceRange.min.toString());
      if (priceRange.max !== null) params.append('priceMax', priceRange.max.toString());

      const res = await fetch(`http://localhost:3001/api/search?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to search properties');

      setProperties(data.properties);
    } catch (err) {
      console.error('Search error:', err);
      setError(err instanceof Error ? err.message : 'Failed to search properties');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, cityFilter, typeFilter, priceFilter]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src =
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&h=300&fit=crop';
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Search Properties</h1>
        <p className="text-gray-600">Find your perfect home from our extensive listings</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-5 h-5 text-gray-600" />
          <h3 className="text-gray-900">Filters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm text-gray-700 mb-2 block">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search properties..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-700 mb-2 block">City</label>
            <Select value={cityFilter} onValueChange={setCityFilter}>
              <SelectTrigger className="h-10 rounded-lg">
                <SelectValue placeholder="Select city" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {cities.map((city) => (
                  <SelectItem key={city} value={city}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-700 mb-2 block">Property Type</label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-10 rounded-lg">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {types.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-700 mb-2 block">Price Range</label>
            <Select value={priceFilter} onValueChange={setPriceFilter}>
              <SelectTrigger className="h-10 rounded-lg">
                <SelectValue placeholder="Select price range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Prices</SelectItem>
                <SelectItem value="under300k">Under $300K</SelectItem>
                <SelectItem value="300k-600k">$300K - $600K</SelectItem>
                <SelectItem value="600k-1m">$600K - $1M</SelectItem>
                <SelectItem value="over1m">Over $1M</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="mb-4">
        <p className="text-gray-600">
          Found <span className="text-gray-900 font-semibold">{properties.length}</span> properties
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading properties...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((property) => (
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
                    <span className="text-green-600">{property.status}</span>
                  </div>
                  <div className="absolute bottom-3 left-3 bg-gray-900/80 backdrop-blur-sm px-3 py-1 rounded-lg text-white text-sm">
                    {property.type}
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-gray-900 mb-2 font-semibold">{property.title}</h3>
                  <div className="flex items-center gap-2 text-gray-600 text-sm mb-4">
                    <MapPin className="w-4 h-4" />
                    <span>{property.location}, {property.city}</span>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-blue-600 font-semibold">${property.price.toLocaleString()}</p>
                      <p className="text-gray-500 text-sm">{property.size}</p>
                    </div>
                  </div>
                  <Link to={`/property/${property.id}`}>
                    <Button className="w-full h-10 bg-blue-500 hover:bg-blue-600 rounded-lg">
                      View Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {properties.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No properties found matching your criteria</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

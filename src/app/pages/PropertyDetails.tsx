import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { MapPin, Home, Maximize, DollarSign, User, Mail, Phone, ArrowLeft, AlertCircle } from 'lucide-react';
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
  property_description?: string;
  ownerName: string;
  ownerEmail: string;
  ownerContact: string;
  dateAdded: string;
}

export const PropertyDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [property, setProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      loadProperty(id);
    }
  }, [id]);

  const loadProperty = async (propertyId: string) => {
    try {
      setIsLoading(true);
      setError('');

      const res = await fetch(`http://localhost:3001/api/properties/${propertyId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Property not found');
      }

      setProperty(data.property);
    } catch (err) {
      console.error('Load property error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load property');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src =
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&h=600&fit=crop';
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-gray-500">Loading property...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center gap-3">
          <AlertCircle className="w-6 h-6 text-red-600" />
          <div>
            <p className="text-red-800 font-semibold">{error}</p>
            <Button onClick={() => navigate('/search')} className="mt-4">
              Back to Search
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-gray-500">Property not found</p>
          <Button onClick={() => navigate('/search')} className="mt-4">
            Back to Search
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-6 hover:bg-gray-100 rounded-lg"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm mb-6">
            <div className="h-96 overflow-hidden bg-gray-200">
              {property.image_url ? (
                <img
                  src={`http://localhost:3001${property.image_url}`}
                  alt={property.title}
                  onError={handleImageError}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-400">
                  <svg className="w-16 h-16 mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm">No image available</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-gray-900 mb-2">{property.title}</h1>
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin className="w-5 h-5" />
                  <span>
                    {property.location}, {property.city}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-blue-600">${property.price.toLocaleString()}</p>
                <span
                  className={`inline-block mt-2 px-3 py-1 rounded-lg text-sm font-medium ${
                    property.status === 'Available'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {property.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 py-6 border-y border-gray-200 mb-6">
              <div className="text-center">
                <div className="flex justify-center mb-2">
                  <Home className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-gray-900 font-semibold">{property.type}</p>
                <p className="text-gray-500 text-sm">Property Type</p>
              </div>
              <div className="text-center">
                <div className="flex justify-center mb-2">
                  <Maximize className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-gray-900 font-semibold">{property.size}</p>
                <p className="text-gray-500 text-sm">Area Size</p>
              </div>
              <div className="text-center">
                <div className="flex justify-center mb-2">
                  <DollarSign className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-gray-900 font-semibold">${(parseFloat(property.price.toString()) / parseFloat(property.size.split(' ')[0])).toFixed(0)}</p>
                <p className="text-gray-500 text-sm">Price per unit</p>
              </div>
            </div>

            {property.property_description && (
              <div>
                <h2 className="text-gray-900 text-lg font-semibold mb-4">Description</h2>
                <p className="text-gray-600 leading-relaxed">{property.property_description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Owner Card */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
            <h3 className="text-gray-900 font-semibold mb-4">Contact Owner</h3>

            <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-gray-900 font-semibold">{property.ownerName}</p>
                  <p className="text-gray-500 text-sm">Property Owner</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600 text-sm">{property.ownerEmail}</span>
              </div>
              {property.ownerContact && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600 text-sm">{property.ownerContact}</span>
                </div>
              )}
            </div>

            <Button
              className="w-full h-11 bg-blue-500 hover:bg-blue-600 rounded-lg"
              onClick={() => alert(`Interest sent to ${property.ownerName}! They will contact you soon.`)}
            >
              Contact Owner
            </Button>
          </div>

          {/* Property Info Card */}
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h3 className="text-gray-900 font-semibold mb-4">Property Info</h3>
            <div className="space-y-4">
              <div>
                <p className="text-gray-500 text-sm">Status</p>
                <p className="text-gray-900 font-semibold">{property.status}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Listed on</p>
                <p className="text-gray-900 font-semibold">
                  {new Date(property.dateAdded).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Location</p>
                <p className="text-gray-900 font-semibold">{property.location}</p>
              </div>
              <div>
                <p className="text-gray-500 text-sm">City</p>
                <p className="text-gray-900 font-semibold">{property.city}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

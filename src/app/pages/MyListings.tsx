import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';

interface Property {
  id: string;
  title: string;
  type: string;
  size: string;
  price: number;
  location: string;
  city: string;
  status: string;
  ownerName: string;
  ownerEmail: string;
  ownerContact: string;
  description: string;
  dateAdded: string;
  approved: boolean;
  listing_status: string;
  image_url?: string;
}

export const MyListings: React.FC = () => {
  const { user } = useAuth();
  const [userProperties, setUserProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUserProperties();
  }, []);

  const loadUserProperties = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      setError('');

      const res = await fetch(`http://localhost:3001/api/properties/user/${user.id}`);
      if (!res.ok) throw new Error('Failed to load properties');
      const data = await res.json();
      setUserProperties(data.properties);
    } catch (err) {
      console.error('Load properties error:', err);
      setError('Failed to load your properties');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      try {
        const res = await fetch(`http://localhost:3001/api/properties/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete property');
        setUserProperties(userProperties.filter((p) => p.id !== id));
      } catch (err) {
        console.error('Delete property error:', err);
        alert('Failed to delete property');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-gray-900 mb-2">My Listings</h1>
            <p className="text-gray-600">Manage your property listings</p>
          </div>
          <Link to="/add-property">
            <Button className="bg-blue-500 hover:bg-blue-600 rounded-lg">
              Add New Property
            </Button>
          </Link>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center text-gray-500">
          Loading your properties...
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-gray-900 mb-2">My Listings</h1>
          <p className="text-gray-600">Manage your property listings</p>
        </div>
        <Link to="/add-property">
          <Button className="bg-blue-500 hover:bg-blue-600 rounded-lg">
            Add New Property
          </Button>
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {userProperties.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">You haven't added any properties yet</p>
            <Link to="/add-property">
              <Button className="bg-blue-500 hover:bg-blue-600 rounded-lg">
                Add Your First Property
              </Button>
            </Link>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Listing Status</TableHead>
                <TableHead>Listing Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {userProperties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {property.image_url ? (
                        <img
                          src={`http://localhost:3001${property.image_url}`}
                          alt={property.title}
                          className="w-12 h-12 rounded-lg object-cover"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-900">{property.title}</p>
                        <p className="text-gray-500 text-sm">{property.location}, {property.city}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm">
                      {property.type}
                    </span>
                  </TableCell>
                  <TableCell className="text-gray-900">
                    ${property.price.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block px-3 py-1 rounded-lg text-sm ${
                        property.status === 'Available'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {property.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block px-3 py-1 rounded-lg text-sm ${
                        property.listing_status === 'Approved'
                          ? 'bg-blue-100 text-blue-700'
                          : property.listing_status === 'Rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {property.listing_status === 'Approved'
                        ? 'Approved'
                        : property.listing_status === 'Rejected'
                        ? 'Rejected'
                        : 'Pending'}
                    </span>
                  </TableCell>
                  <TableCell className="text-gray-600 text-sm">
                    {property.dateAdded ? new Date(property.dateAdded).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link to={`/property/${property.id}`}>
                        <Button variant="ghost" size="sm" className="hover:bg-gray-100 rounded-lg">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Link>
                      {property.listing_status !== 'Rejected' && property.status !== 'Sold' && (
                        <Link to={`/edit-property/${property.id}`}>
                          <Button variant="ghost" size="sm" className="hover:bg-blue-50 text-blue-600 rounded-lg">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </Link>
                      )}
                      {property.status !== 'Sold' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(property.id)}
                          className="hover:bg-red-50 text-red-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};
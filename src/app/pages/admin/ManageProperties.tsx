import React, { useState, useEffect } from 'react';
import { Trash2, Check, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';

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
  image_url?: string;
  dateAdded: string;
  listing_status: string;
}

export const ManageProperties: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProperties();
  }, []);

  const loadProperties = async () => {
    try {
      setIsLoading(true);
      setError('');
      const res = await fetch('http://localhost:3001/api/properties');
      if (!res.ok) throw new Error('Failed to load properties');
      const data = await res.json();
      setProperties(data.properties);
    } catch (err) {
      console.error('Load properties error:', err);
      setError('Failed to load properties');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      try {
        const res = await fetch(`http://localhost:3001/api/properties/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete property');
        setProperties(properties.filter((p) => p.id !== id));
      } catch (err) {
        console.error('Delete property error:', err);
        alert('Failed to delete property');
      }
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/properties/${id}/approve`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to approve property');
      setProperties(properties.map((p) =>
        p.id === id ? { ...p, listing_status: 'Approved' } : p
      ));
    } catch (err) {
      console.error('Approve property error:', err);
      alert('Failed to approve property');
    }
  };

  const handleReject = async (id: string) => {
    if (window.confirm('Are you sure you want to reject this property?')) {
      try {
        const res = await fetch(`http://localhost:3001/api/properties/${id}/reject`, { method: 'PUT' });
        if (!res.ok) throw new Error('Failed to reject property');
        // Keep in list but update status to Rejected
        setProperties(properties.map((p) =>
          p.id === id ? { ...p, listing_status: 'Rejected' } : p
        ));
      } catch (err) {
        console.error('Reject property error:', err);
        alert('Failed to reject property');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">Manage Properties</h1>
          <p className="text-gray-600">Review and manage all property listings</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center text-gray-500">
          Loading properties...
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Manage Properties</h1>
        <p className="text-gray-600">Review and manage all property listings</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600">
          <p className="text-white font-semibold text-lg">
            Total Properties: {properties.length}
          </p>
        </div>

        {properties.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No properties found</div>
        ) : (
          <Table>
            <TableHeader className="bg-blue-50 border-b">
              <TableRow>
                <TableHead className="text-blue-700 font-semibold">Property</TableHead>
                <TableHead className="text-blue-700 font-semibold">Owner</TableHead>
                <TableHead className="text-blue-700 font-semibold">Type</TableHead>
                <TableHead className="text-blue-700 font-semibold">Price</TableHead>
                <TableHead className="text-blue-700 font-semibold">Status</TableHead>
                <TableHead className="text-blue-700 font-semibold">Approval</TableHead>
                <TableHead className="text-right text-blue-700 font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((property) => (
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
                    <div>
                      <p className="text-gray-900">{property.ownerName}</p>
                      <p className="text-gray-500 text-sm">{property.ownerEmail}</p>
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
                    <span className={`inline-block px-3 py-1 rounded-lg text-sm ${
                      property.status === 'Available'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {property.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    {property.listing_status === 'Approved' ? (
                      <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm">
                        Approved
                      </span>
                    ) : property.listing_status === 'Rejected' ? (
                      <span className="inline-block px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm">
                        Rejected
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApprove(property.id)}
                          className="h-8 bg-green-500 hover:bg-green-600 rounded-lg"
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReject(property.id)}
                          className="h-8 hover:bg-red-50 text-red-600 border-red-200 rounded-lg"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {property.status !== 'Sold' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(property.id)}
                        className="hover:bg-red-50 text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    ) : (
                      <span className="text-gray-300 text-xs px-2">Sold</span>
                    )}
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

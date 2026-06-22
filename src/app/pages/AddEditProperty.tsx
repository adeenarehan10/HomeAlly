import React, { useState, useEffect, ChangeEvent, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, ImagePlus, X, Lock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';

interface FormData {
  title: string;
  type: 'House' | 'Apartment' | 'Villa' | 'Condo';
  size: string;
  price: string;
  location: string;
  address: string;
  city: string;
  zipcode: string;
  status: 'Available' | 'Sold';
  property_description: string;
}

export const AddEditProperty: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = !!id;

  const [formData, setFormData] = useState<FormData>({
    title: '',
    type: 'House',
    size: '',
    price: '',
    location: '',
    address: '',
    city: '',
    zipcode: '',
    status: 'Available',
    property_description: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false); // tracks explicit removal when editing

  // Zipcode validation state
  const [zipcodeStatus, setZipcodeStatus] = useState<'idle' | 'checking' | 'found' | 'new'>('idle');
  const [zipcodeError, setZipcodeError] = useState('');

  useEffect(() => {
    if (isEditing && id) loadProperty(id);
  }, [id, isEditing]);

  const loadProperty = async (propertyId: string) => {
    try {
      setIsLoading(true);
      const res = await fetch(`http://localhost:3001/api/properties/${propertyId}`);
      if (!res.ok) throw new Error('Failed to load property');
      const data = await res.json();
      const p = data.property;

      setFormData({
        title: p.title ?? '',
        type: p.type ?? 'House',
        size: p.size ?? '',
        price: p.price?.toString() ?? '',
        location: p.location ?? '',
        address: p.address ?? '',
        city: p.city ?? '',
        zipcode: p.zipcode ?? '',
        status: p.status ?? 'Available',
        property_description: p.property_description ?? '',
      });
      if (p.image_url) setImagePreview(`http://localhost:3001${p.image_url}`);
      // mark zipcode as already validated when editing
      setZipcodeStatus('found');
    } catch (err) {
      console.error('Load property error:', err);
      setError('Failed to load property');
    } finally {
      setIsLoading(false);
    }
  };

  // Validate zipcode against DB — debounced via useCallback
  const validateZipcode = useCallback(async (zipcode: string) => {
    if (!zipcode.trim()) {
      setZipcodeStatus('idle');
      setZipcodeError('');
      return;
    }
    setZipcodeStatus('checking');
    setZipcodeError('');
    try {
      const res = await fetch(`http://localhost:3001/api/validate-zipcode/${zipcode.trim()}`);
      const data = await res.json();
      if (data.exists) {
        // Auto-fill city with the DB value and lock it
        setFormData((prev) => ({ ...prev, city: data.city }));
        setZipcodeStatus('found');
      } else {
        setZipcodeStatus('new');
      }
    } catch {
      setZipcodeStatus('idle');
    }
  }, []);

  const handleZipcodeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    handleChange('zipcode', val);
    if (zipcodeStatus === 'found') {
      setFormData((prev) => ({ ...prev, zipcode: val, city: '' }));
      setZipcodeStatus('idle');
    }
  };

  const handleCityChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-Z\s]/g, ''); // letters and spaces only
    handleChange('city', val);
  };

  const handleZipcodeBlur = () => {
    if (formData.zipcode.trim()) validateZipcode(formData.zipcode);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!user?.id) {
      setError('You must be logged in to add properties');
      return;
    }

    // For new property, require zipcode validation
    if (!isEditing && zipcodeStatus === 'idle') {
      setError('Please enter a zip code and wait for validation');
      return;
    }

    if (!isEditing && zipcodeStatus === 'checking') {
      setError('Please wait for zip code validation to complete');
      return;
    }

    const { title, size, price, location, address, city, zipcode } = formData;
    if (!title || !size || !price || !location || !address || !city || !zipcode) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const url = isEditing
        ? `http://localhost:3001/api/properties/${id}`
        : 'http://localhost:3001/api/properties';

      const body = new FormData();
      if (!isEditing) body.append('userId', user.id);
      body.append('title', formData.title);
      body.append('status', formData.status);
      if (formData.property_description.trim()) {
        body.append('property_description', formData.property_description.trim());
      }
      if (imageFile) body.append('image', imageFile);
      if (isEditing && imageRemoved && !imageFile) body.append('removeImage', 'true');

      // Only include location fields for new properties
      if (!isEditing) {
        body.append('type', formData.type);
        body.append('size', formData.size);
        body.append('price', String(parseFloat(formData.price)));
        body.append('location', formData.location);
        body.append('address', formData.address);
        body.append('city', formData.city);
        body.append('zipcode', formData.zipcode);
      } else {
        body.append('price', String(parseFloat(formData.price)));
      }

      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        body,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save property');

      navigate('/my-listings');
    } catch (err: unknown) {
      console.error('Save property error:', err);
      setError(err instanceof Error ? err.message : 'Failed to save property. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const onInputChange = (field: string) => (e: ChangeEvent<HTMLInputElement>) =>
    handleChange(field, e.target.value);

  const onTextareaChange = (field: string) => (e: ChangeEvent<HTMLTextAreaElement>) =>
    handleChange(field, e.target.value);

  const onImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (isEditing) setImageRemoved(true); // flag for backend to null out image
  };

  // Helper to render a locked (read-only) field when editing
  const LockedField = ({ label, value }: { label: string; value: string }) => (
    <div>
      <Label className="text-gray-700 mb-2 block flex items-center gap-1">
        {label}
        <Lock className="w-3 h-3 text-gray-400 ml-1" />
      </Label>
      <div className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-gray-600 text-sm">
        {value || <span className="text-gray-400 italic">Loading...</span>}
      </div>
    </div>
  );

  if (isLoading && isEditing) {
    return (
      <div className="p-8">
        <div className="max-w-3xl">
          <h1 className="text-gray-900 mb-2">Loading property...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <Button
        variant="ghost"
        onClick={() => navigate('/my-listings')}
        className="mb-6 hover:bg-gray-100 rounded-lg"
        disabled={isLoading}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to My Listings
      </Button>

      <div className="max-w-3xl">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">{isEditing ? 'Edit Property' : 'Add New Property'}</h1>
          <p className="text-gray-600">
            {isEditing
              ? 'You can update title, price, status, description and image'
              : 'List a new property for sale'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm p-8">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Title — always editable */}
            <div>
              <Label htmlFor="title" className="text-gray-700 mb-2 block">
                Property Title *
              </Label>
              <Input
                id="title"
                type="text"
                placeholder="e.g., Modern Downtown Apartment"
                value={formData.title}
                onChange={onInputChange('title')}
                className="h-11 rounded-lg"
                required
                disabled={isLoading}
              />
            </div>

            {/* Type + Size — locked when editing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {isEditing ? (
                <>
                  <LockedField label="Property Type" value={formData.type} />
                  <LockedField label="Size" value={formData.size} />
                </>
              ) : (
                <>
                  <div>
                    <Label htmlFor="type" className="text-gray-700 mb-2 block">
                      Property Type *
                    </Label>
                    <Select value={formData.type} onValueChange={(v: string) => handleChange('type', v)} disabled={isLoading}>
                      <SelectTrigger className="h-11 rounded-lg">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="House">House</SelectItem>
                        <SelectItem value="Apartment">Apartment</SelectItem>
                        <SelectItem value="Villa">Villa</SelectItem>
                        <SelectItem value="Condo">Condo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="size" className="text-gray-700 mb-2 block">
                      Size *
                    </Label>
                    <Input
                      id="size"
                      type="text"
                      placeholder="e.g., 1200 sq ft"
                      value={formData.size}
                      onChange={onInputChange('size')}
                      className="h-11 rounded-lg"
                      required
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Price + Status — always editable */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="price" className="text-gray-700 mb-2 block">
                  Price (USD) *
                </Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  placeholder="e.g., 450000"
                  value={formData.price}
                  onChange={onInputChange('price')}
                  className="h-11 rounded-lg"
                  required
                  disabled={isLoading}
                />
              </div>
              <div>
                <Label htmlFor="status" className="text-gray-700 mb-2 block">
                  Status *
                </Label>
                <Select value={formData.status} onValueChange={(v: string) => handleChange('status', v)} disabled={isLoading}>
                  <SelectTrigger className="h-11 rounded-lg">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Sold">Sold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Address — locked when editing */}
            {isEditing ? (
              <LockedField label="Address" value={formData.address} />
            ) : (
              <div>
                <Label htmlFor="address" className="text-gray-700 mb-2 block">
                  Address *
                </Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="e.g., 123 Main Street"
                  value={formData.address}
                  onChange={onInputChange('address')}
                  className="h-11 rounded-lg"
                  required
                  disabled={isLoading}
                />
              </div>
            )}

            {/* Area — locked when editing */}
            {isEditing ? (
              <LockedField label="Area / Neighborhood" value={formData.location} />
            ) : (
              <div>
                <Label htmlFor="location" className="text-gray-700 mb-2 block">
                  Area / Neighborhood *
                </Label>
                <Input
                  id="location"
                  type="text"
                  placeholder="e.g., Downtown District"
                  value={formData.location}
                  onChange={onInputChange('location')}
                  className="h-11 rounded-lg"
                  required
                  disabled={isLoading}
                />
              </div>
            )}

            {/* City + Zipcode — locked when editing, validated when adding */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {isEditing ? (
                <>
                  <LockedField label="City" value={formData.city} />
                  <LockedField label="Zip Code" value={formData.zipcode} />
                </>
              ) : (
                <>
                  <div>
                    <Label htmlFor="zipcode" className="text-gray-700 mb-2 block">
                      Zip Code *
                    </Label>
                    <Input
                      id="zipcode"
                      type="text"
                      placeholder="e.g., 10001"
                      value={formData.zipcode}
                      onChange={handleZipcodeChange}
                      onBlur={handleZipcodeBlur}
                      className={`h-11 rounded-lg ${
                        zipcodeStatus === 'found' ? 'border-green-400' :
                        zipcodeStatus === 'new' ? 'border-blue-400' : ''
                      }`}
                      required
                      disabled={isLoading}
                    />
                    {zipcodeStatus === 'checking' && (
                      <p className="text-gray-400 text-xs mt-1">Checking zip code...</p>
                    )}
                    {zipcodeStatus === 'found' && (
                      <p className="text-green-600 text-xs mt-1">✓ Zip code found — city auto-filled</p>
                    )}
                    {zipcodeStatus === 'new' && (
                      <p className="text-blue-600 text-xs mt-1">New zip code — please enter the city</p>
                    )}
                    {zipcodeError && (
                      <p className="text-red-600 text-xs mt-1">{zipcodeError}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="city" className="text-gray-700 mb-2 block">
                      City *
                      {zipcodeStatus === 'found' && (
                        <Lock className="w-3 h-3 text-gray-400 inline ml-1" />
                      )}
                    </Label>
                    <Input
                      id="city"
                      type="text"
                      placeholder={zipcodeStatus === 'idle' || zipcodeStatus === 'checking' ? 'Enter zip code first' : 'e.g., New York'}
                      value={formData.city}
                      onChange={handleCityChange}
                      className={`h-11 rounded-lg ${zipcodeStatus === 'found' ? 'bg-gray-50' : ''}`}
                      required
                      disabled={isLoading || zipcodeStatus === 'found' || zipcodeStatus === 'idle' || zipcodeStatus === 'checking'}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Property Description — always editable */}
            <div>
              <Label htmlFor="property_description" className="text-gray-700 mb-2 block">
                Property Description
                <span className="text-gray-400 font-normal ml-1">(optional)</span>
              </Label>
              <Textarea
                id="property_description"
                placeholder="Describe the property — features, condition, highlights..."
                value={formData.property_description}
                onChange={onTextareaChange('property_description')}
                className="rounded-lg min-h-[100px]"
                disabled={isLoading}
              />
            </div>

            {/* Property Image — always editable */}
            <div>
              <Label className="text-gray-700 mb-2 block">
                Property Image
                <span className="text-gray-400 font-normal ml-1">(optional)</span>
              </Label>

              {imagePreview ? (
                <div className="relative w-full rounded-lg overflow-hidden border border-gray-200">
                  <img
                    src={imagePreview}
                    alt="Property preview"
                    className="w-full h-48 object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 bg-white rounded-full p-1 shadow hover:bg-red-50"
                    disabled={isLoading}
                  >
                    <X className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="image"
                  className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
                >
                  <ImagePlus className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm text-gray-500">Click to upload an image</span>
                  <span className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP — max 5MB</span>
                  <input
                    id="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onImageChange}
                    className="hidden"
                    disabled={isLoading}
                  />
                </label>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                className="flex-1 h-11 bg-blue-500 hover:bg-blue-600 rounded-lg disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : isEditing ? 'Update Property' : 'Add Property'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/my-listings')}
                className="h-11 rounded-lg"
                disabled={isLoading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

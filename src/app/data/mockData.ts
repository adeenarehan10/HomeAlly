export interface Property {
  id: string;
  title: string;
  type: 'House' | 'Apartment' | 'Villa' | 'Condo';
  size: string;
  price: number;
  location: string;
  city: string;
  status: 'Available' | 'Sold';
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerContact: string;
  image: string;
  description: string;
  dateAdded: string;
  approved: boolean;
}

export interface Transaction {
  id: string;
  propertyId: string;
  propertyTitle: string;
  buyerName: string;
  sellerName: string;
  amount: number;
  date: string;
  area: string;
}

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  contact: string;
  dateJoined: string;
}

export const mockProperties: Property[] = [
  {
    id: '1',
    title: 'Modern Downtown Apartment',
    type: 'Apartment',
    size: '1200 sq ft',
    price: 450000,
    location: 'Downtown District',
    city: 'New York',
    status: 'Available',
    ownerId: '2',
    ownerName: 'Sarah Johnson',
    ownerEmail: 'sarah.j@email.com',
    ownerContact: '+1 555-0123',
    image: 'https://images.unsplash.com/photo-1741764014072-68953e93cd48?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBhcGFydG1lbnQlMjBidWlsZGluZ3xlbnwxfHx8fDE3NzYyNzI5MDZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Luxurious apartment in the heart of downtown with stunning city views.',
    dateAdded: '2026-03-15',
    approved: true,
  },
  {
    id: '2',
    title: 'Spacious Family House',
    type: 'House',
    size: '2500 sq ft',
    price: 680000,
    location: 'Suburban Heights',
    city: 'Los Angeles',
    status: 'Available',
    ownerId: '3',
    ownerName: 'Michael Chen',
    ownerEmail: 'mchen@email.com',
    ownerContact: '+1 555-0124',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBob3VzZSUyMGV4dGVyaW9yfGVufDF8fHx8MTc3NjI2ODI4N3ww&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Beautiful 4-bedroom house perfect for families, with a large backyard.',
    dateAdded: '2026-03-20',
    approved: true,
  },
  {
    id: '3',
    title: 'Luxury Beachfront Villa',
    type: 'Villa',
    size: '3500 sq ft',
    price: 1250000,
    location: 'Coastal Paradise',
    city: 'Miami',
    status: 'Available',
    ownerId: '4',
    ownerName: 'Emily Rodriguez',
    ownerEmail: 'emily.r@email.com',
    ownerContact: '+1 555-0125',
    image: 'https://images.unsplash.com/photo-1760783320571-36ebe8b9a350?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3p5JTIwdmlsbGElMjBob21lfGVufDF8fHx8MTc3NjI3NTYxNnww&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Stunning beachfront property with private pool and ocean views.',
    dateAdded: '2026-04-01',
    approved: true,
  },
  {
    id: '4',
    title: 'Cozy Studio Condo',
    type: 'Condo',
    size: '650 sq ft',
    price: 280000,
    location: 'University District',
    city: 'Boston',
    status: 'Sold',
    ownerId: '5',
    ownerName: 'David Kim',
    ownerEmail: 'dkim@email.com',
    ownerContact: '+1 555-0126',
    image: 'https://images.unsplash.com/photo-1520106392146-ef585c111254?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb250ZW1wb3JhcnklMjBjb25kbyUyMGludGVyaW9yfGVufDF8fHx8MTc3NjI3NTYyNXww&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Perfect starter home near universities and public transport.',
    dateAdded: '2026-02-28',
    approved: true,
  },
  {
    id: '5',
    title: 'Elegant Victorian Home',
    type: 'House',
    size: '3000 sq ft',
    price: 820000,
    location: 'Historic District',
    city: 'San Francisco',
    status: 'Available',
    ownerId: '2',
    ownerName: 'Sarah Johnson',
    ownerEmail: 'sarah.j@email.com',
    ownerContact: '+1 555-0123',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyZWFsJTIwZXN0YXRlJTIwcHJvcGVydHl8ZW58MXx8fHwxNzc2MjAzNzM0fDA&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Beautifully restored Victorian home with modern amenities.',
    dateAdded: '2026-04-10',
    approved: true,
  },
  {
    id: '6',
    title: 'Contemporary Suburban House',
    type: 'House',
    size: '2200 sq ft',
    price: 595000,
    location: 'Green Valley',
    city: 'Seattle',
    status: 'Available',
    ownerId: '3',
    ownerName: 'Michael Chen',
    ownerEmail: 'mchen@email.com',
    ownerContact: '+1 555-0124',
    image: 'https://images.unsplash.com/photo-1628624747186-a941c476b7ef?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdWJ1cmJhbiUyMGhvdXNlfGVufDF8fHx8MTc3NjI3NTYxNnww&ixlib=rb-4.1.0&q=80&w=1080',
    description: 'Modern family home in quiet neighborhood with excellent schools.',
    dateAdded: '2026-04-12',
    approved: false,
  },
];

export const mockUsers: MockUser[] = [
  {
    id: '2',
    name: 'Sarah Johnson',
    email: 'sarah.j@email.com',
    role: 'user',
    contact: '+1 555-0123',
    dateJoined: '2025-11-15',
  },
  {
    id: '3',
    name: 'Michael Chen',
    email: 'mchen@email.com',
    role: 'user',
    contact: '+1 555-0124',
    dateJoined: '2025-12-03',
  },
  {
    id: '4',
    name: 'Emily Rodriguez',
    email: 'emily.r@email.com',
    role: 'user',
    contact: '+1 555-0125',
    dateJoined: '2026-01-20',
  },
  {
    id: '5',
    name: 'David Kim',
    email: 'dkim@email.com',
    role: 'user',
    contact: '+1 555-0126',
    dateJoined: '2026-02-10',
  },
  {
    id: '6',
    name: 'Jessica Williams',
    email: 'jwilliams@email.com',
    role: 'user',
    contact: '+1 555-0127',
    dateJoined: '2026-03-05',
  },
];

export const mockTransactions: Transaction[] = [
  {
    id: 't1',
    propertyId: '4',
    propertyTitle: 'Cozy Studio Condo',
    buyerName: 'Alice Thompson',
    sellerName: 'David Kim',
    amount: 280000,
    date: '2026-03-30',
    area: 'University District',
  },
  {
    id: 't2',
    propertyId: '7',
    propertyTitle: 'Penthouse Suite',
    buyerName: 'Robert Brown',
    sellerName: 'Jane Smith',
    amount: 950000,
    date: '2026-03-25',
    area: 'Downtown District',
  },
  {
    id: 't3',
    propertyId: '8',
    propertyTitle: 'Garden Apartment',
    buyerName: 'Maria Garcia',
    sellerName: 'Tom Wilson',
    amount: 385000,
    date: '2026-03-18',
    area: 'Suburban Heights',
  },
  {
    id: 't4',
    propertyId: '9',
    propertyTitle: 'Lakeside Cottage',
    buyerName: 'James Anderson',
    sellerName: 'Lisa Martinez',
    amount: 425000,
    date: '2026-03-10',
    area: 'Coastal Paradise',
  },
];

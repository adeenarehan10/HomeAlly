import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, DollarSign } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';

interface AreaStat {
  area: string;
  count: number;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
}

interface Transaction {
  id: string;
  propertyTitle: string;
  sellerName: string;
  area: string;
  amount: number;
  date: string;
}

export const Reports: React.FC = () => {
  const [areaStats, setAreaStats] = useState<AreaStat[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [areaFilter, setAreaFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReportsData();
  }, []);

  const loadReportsData = async () => {
    try {
      setIsLoading(true);
      setError('');

      const [reportsRes, transactionsRes] = await Promise.all([
        fetch('http://localhost:3001/api/reports'),
        fetch('http://localhost:3001/api/transactions'),
      ]);

      if (!reportsRes.ok || !transactionsRes.ok) throw new Error('Failed to load reports');
      
      const reportsData = await reportsRes.json();
      const transactionsData = await transactionsRes.json();

      setAreaStats(reportsData.areaStats.map((a: AreaStat) => ({
        ...a,
        avgPrice: parseFloat(a.avgPrice as unknown as string),
        minPrice: parseFloat(a.minPrice as unknown as string),
        maxPrice: parseFloat(a.maxPrice as unknown as string),
      })));
      setTransactions(transactionsData.transactions.map((t: Transaction) => ({
        ...t,
        amount: parseFloat(t.amount as unknown as string),
      })));
    } catch (err) {
      console.error('Load reports error:', err);
      setError('Failed to load reports data');
    } finally {
      setIsLoading(false);
    }
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesArea = areaFilter === 'all' || transaction.area === areaFilter;
    let matchesDate = true;

    if (dateFilter === 'last7days') {
      const date = new Date(transaction.date);
      const now = new Date();
      const diff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
      matchesDate = diff <= 7;
    } else if (dateFilter === 'last30days') {
      const date = new Date(transaction.date);
      const now = new Date();
      const diff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
      matchesDate = diff <= 30;
    }

    return matchesArea && matchesDate;
  });

  const areas = ['all', ...Array.from(new Set(transactions.map((t) => t.area)))];
  
  const totalRevenue = transactions.reduce((sum, t) => sum + t.amount, 0);
  const avgTransaction = transactions.length > 0 ? totalRevenue / transactions.length : 0;

  const formatCurrency = (amount: number) => {
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
    if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
    return `$${amount.toLocaleString()}`;
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Reports & Analytics</h1>
        <p className="text-gray-600">View detailed reports and market analytics</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center text-gray-500">
          Loading reports...
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Total Transactions</p>
                  <p className="text-gray-900">{transactions.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Total Revenue</p>
                  <p className="text-gray-900 font-semibold">
                    {formatCurrency(totalRevenue)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Average Transaction</p>
                  <p className="text-gray-900 font-semibold">
                    {formatCurrency(avgTransaction)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Area-wise Price Analysis */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600">
              <h2 className="text-white font-semibold text-lg">Area-wise Property Price Analysis</h2>
            </div>
            {areaStats.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No area statistics available
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-blue-50 border-b">
                  <TableRow>
                    <TableHead className="text-blue-700 font-semibold">Area</TableHead>
                    <TableHead className="text-right text-blue-700 font-semibold">Properties</TableHead>
                    <TableHead className="text-right text-blue-700 font-semibold">Average Price</TableHead>
                    <TableHead className="text-right text-blue-700 font-semibold">Min Price</TableHead>
                    <TableHead className="text-right text-blue-700 font-semibold">Max Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {areaStats.map((area) => (
                    <TableRow key={area.area}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900">{area.area}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-gray-900">{area.count}</TableCell>
                      <TableCell className="text-right text-gray-900">
                        ${Math.round(area.avgPrice).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-gray-600">
                        ${area.minPrice.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-gray-600">
                        ${area.maxPrice.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Transaction History */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600">
              <div className="flex items-center justify-between">
                <h2 className="text-white font-semibold text-lg">Transaction History</h2>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <Select value={dateFilter} onValueChange={setDateFilter}>
                      <SelectTrigger className="w-40 h-9 rounded-lg">
                        <SelectValue placeholder="Date range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Time</SelectItem>
                        <SelectItem value="last7days">Last 7 Days</SelectItem>
                        <SelectItem value="last30days">Last 30 Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <Select value={areaFilter} onValueChange={setAreaFilter}>
                      <SelectTrigger className="w-40 h-9 rounded-lg">
                        <SelectValue placeholder="Select area" />
                      </SelectTrigger>
                      <SelectContent>
                        {areas.map((area) => (
                          <SelectItem key={area} value={area}>
                            {area === 'all' ? 'All Areas' : area}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
            <Table>
              <TableHeader  className="bg-blue-50 border-b"> 
                <TableRow>
                  <TableHead className="text-blue-700 font-semibold">Property</TableHead>
                  <TableHead className="text-blue-700 font-semibold">Seller</TableHead>
                  <TableHead className="text-blue-700 font-semibold">Area</TableHead>
                  <TableHead className="text-right text-blue-700 font-semibold">Amount</TableHead>
                  <TableHead className="text-right text-blue-700 font-semibold">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="text-gray-900">{transaction.propertyTitle}</TableCell>
                    <TableCell className="text-gray-600">{transaction.sellerName}</TableCell>
                    <TableCell>
                      <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm">
                        {transaction.area}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-gray-900">
                      ${transaction.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-gray-600">
                      {new Date(transaction.date).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {filteredTransactions.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No transactions found for the selected filters
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

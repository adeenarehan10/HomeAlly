import React, { useState, useEffect } from 'react';
import { Users, Building2, DollarSign, TrendingUp, Home, CheckCircle, UserPlus } from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalProperties: number;
  totalTransactions: number;
  totalRevenue: number;
}

interface ActivityItem {
  type: 'listed' | 'sold' | 'registered';
  title: string | null;
  userName: string;
  date: string | null;
  amount: number | null;
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalProperties: 0,
    totalTransactions: 0,
    totalRevenue: 0,
  });
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setIsLoading(true);
        setError('');

        const [statsRes, activityRes] = await Promise.all([
          fetch('http://localhost:3001/api/dashboard'),
          fetch('http://localhost:3001/api/dashboard/recent-activity'),
        ]);

        if (!statsRes.ok) throw new Error('Failed to load dashboard');
        const statsData = await statsRes.json();
        setStats({
          ...statsData.stats,
          totalRevenue: parseFloat(statsData.stats.totalRevenue),
        });

        if (activityRes.ok) {
          const activityData = await activityRes.json();
          if (activityData.success) setActivity(activityData.activity);
        }
      } catch (err) {
        console.error('Dashboard error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const formatRevenue = (amount: number) => {
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
    if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
    return `$${amount.toLocaleString()}`;
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'listed':
        return <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center"><Home className="w-4 h-4 text-blue-600" /></div>;
      case 'sold':
        return <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center"><CheckCircle className="w-4 h-4 text-green-600" /></div>;
      case 'registered':
        return <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center"><UserPlus className="w-4 h-4 text-purple-600" /></div>;
      default:
        return null;
    }
  };

  const getActivityText = (item: ActivityItem) => {
    switch (item.type) {
      case 'listed':
        return <>Property listed: <span className="text-gray-900">{item.title}</span> by <span className="text-gray-900">{item.userName}</span></>;
      case 'sold':
        return <>Property sold: <span className="text-gray-900">{item.title}</span>{item.amount ? ` ($${parseFloat(item.amount as unknown as string).toLocaleString()})` : ''} sold by <span className="text-gray-900">{item.userName}</span></>;
      case 'registered':
        return <>New user registered: <span className="text-gray-900">{item.userName}</span></>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return <div className="p-8 text-gray-600">Loading dashboard...</div>;
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Admin Dashboard</h1>
        <p className="text-gray-600">Overview of your real estate platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{stats.totalUsers}</p>
          <p className="text-gray-600 text-sm">Total Users</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{stats.totalProperties}</p>
          <p className="text-gray-600 text-sm">Total Properties</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{stats.totalTransactions}</p>
          <p className="text-gray-600 text-sm">Total Transactions</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-gray-900 mb-1 text-2xl font-bold">{formatRevenue(stats.totalRevenue)}</p>
          <p className="text-gray-600 text-sm">Total Revenue</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600">
          <h2 className="text-white font-semibold text-lg">Recent Activity</h2>
        </div>

        {activity.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No recent activity</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {activity.map((item, index) => (
              <div key={index} className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors">
                {getActivityIcon(item.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-base text-gray-700">{getActivityText(item)}</p>
                  {item.date && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(item.date).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'short', day: 'numeric'
                      })}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

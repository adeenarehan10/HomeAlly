import React, { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';

interface User {
  id: string;
  name: string;
  email: string;
  contact: string;
  role: string;
}

export const ManageUsers: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      setError('');

      const res = await fetch('http://localhost:3001/api/users');
      if (!res.ok) throw new Error('Failed to load users');
      const data = await res.json();
      setUsers(data.users);
    } catch (err) {
      console.error('Load users error:', err);
      setError('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        const res = await fetch(`http://localhost:3001/api/users/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete user');
        setUsers(users.filter((u) => u.id !== id));
      } catch (err) {
        console.error('Delete user error:', err);
        alert(err instanceof Error ? err.message : 'Failed to delete user');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">Manage Users</h1>
          <p className="text-gray-600">View and manage all registered users</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center text-gray-500">
          Loading users...
        </div>
      </div>
    );
  }


  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-gray-900 mb-2">Manage Users</h1>
        <p className="text-gray-600">View and manage all registered users</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-8">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600">
          <div className="flex items-center justify-between">
            <p className="text-white font-semibold text-lg">Total Users: <span className="text-white font-semibold text-lg">{users.length}</span></p>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No users found
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-blue-50 border-b">
              <TableRow>
                <TableHead className="text-blue-700 font-semibold">Name</TableHead>
                <TableHead className="text-blue-700 font-semibold">Email</TableHead>
                <TableHead className="text-blue-700 font-semibold">Contact</TableHead>
                <TableHead className="text-blue-700 font-semibold">Role</TableHead>
                <TableHead className="text-right text-blue-700 font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                        <span className="text-gray-700">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-gray-900">{user.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-600">{user.email}</TableCell>
                  <TableCell className="text-gray-600">{user.contact || '-'}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-block px-3 py-1 rounded-lg text-sm ${
                        user.role === 'Admin'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {user.role}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(user.id)}
                        className="hover:bg-red-50 text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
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

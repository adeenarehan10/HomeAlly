import React from "react";
import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { PropertySearch } from './pages/PropertySearch';
import { PropertyDetails } from './pages/PropertyDetails';
import { MyListings } from './pages/MyListings';
import { AddEditProperty } from './pages/AddEditProperty';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ManageUsers } from './pages/admin/ManageUsers';
import { ManageProperties } from './pages/admin/ManageProperties';
import { Reports } from './pages/admin/Reports';
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/',
    element: <Layout />,
    children: [
      // User routes
      {
        path: 'dashboard',
        element: <Dashboard />,
      },
      {
        path: 'search',
        element: <PropertySearch />,
      },
      {
        path: 'property/:id',
        element: <PropertyDetails />,
      },
      {
        path: 'my-listings',
        element: <MyListings />,
      },
      {
        path: 'add-property',
        element: <AddEditProperty />,
      },
      {
        path: 'edit-property/:id',
        element: <AddEditProperty />,
      },
      // Admin routes
      {
        path: 'admin/dashboard',
        element: <AdminDashboard />,
      },
      {
        path: 'admin/users',
        element: <ManageUsers />,
      },
      {
        path: 'admin/properties',
        element: <ManageProperties />,
      },
      {
        path: 'admin/reports',
        element: <Reports />,
      },
      // 404 Not Found
      {
        path: '*',
        element: <NotFound />,
      },
    ],
  },
]);

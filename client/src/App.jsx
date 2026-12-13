import { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';

// Every page except Home is loaded only when it is first opened ("code splitting").
// Visitors to the landing page then don't download the map library and dashboards.
// While a page loads, PageTransition shows a skeleton.
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const DonorDashboard = lazy(() => import('./pages/donor/DonorDashboard'));
const DonorProfile = lazy(() => import('./pages/donor/DonorProfile'));
const RequesterDashboard = lazy(() => import('./pages/requester/RequesterDashboard'));
const NewRequest = lazy(() => import('./pages/requester/NewRequest'));
const RequestDetail = lazy(() => import('./pages/requester/RequestDetail'));
const Certificate = lazy(() => import('./pages/donor/Certificate'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminRequests = lazy(() => import('./pages/admin/AdminRequests'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Wraps a page so only the given role can open it.
const only = (role, page) => <ProtectedRoute roles={[role]}>{page}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      {/* Every page shares the Layout (navbar + footer). */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Donor */}
        <Route path="/donor" element={only('donor', <DonorDashboard />)} />
        <Route path="/donor/profile" element={only('donor', <DonorProfile />)} />
        <Route path="/donor/certificate/:id" element={only('donor', <Certificate />)} />

        {/* Requester */}
        <Route path="/requester" element={only('requester', <RequesterDashboard />)} />
        <Route path="/requester/requests/new" element={only('requester', <NewRequest />)} />
        <Route path="/requester/requests/:id" element={only('requester', <RequestDetail />)} />

        {/* Admin */}
        <Route path="/admin" element={only('admin', <AdminDashboard />)} />
        <Route path="/admin/requests" element={only('admin', <AdminRequests />)} />
        <Route path="/admin/users" element={only('admin', <AdminUsers />)} />
        <Route path="/admin/reports" element={only('admin', <AdminReports />)} />
        <Route path="/admin/settings" element={only('admin', <AdminSettings />)} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

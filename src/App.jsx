import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, token } from './api.js';
import Layout from './components/Layout.jsx';
import { Toaster, toast } from './components/Toast.jsx';
import { Loading } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import { Home, Dashboard, Notifications, Reports, Password } from './pages/General.jsx';
import { Employees, Uoms, Items } from './pages/Masters.jsx';
import Customers from './pages/Customers.jsx';
import JobCards from './pages/JobCards.jsx';
import Documents from './pages/Documents.jsx';
import Users from './pages/Users.jsx';
import Organization from './pages/Organization.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token.get());
  const navigate = useNavigate();

  useEffect(() => {
    if (!token.get()) return;
    api('/auth/me').then(setUser).catch(() => token.set(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Opening GaragePro…" />;
  if (!user) return <><Toaster /><Login onLogin={(u) => { setUser(u); navigate('/'); toast.success(`Welcome back, ${u.fullName}.`); }} /></>;

  // The menu hides pages here; the API enforces the same rule on the server.
  const guard = (key, el) => (user.menus.includes(key) ? el : <Navigate to="/" replace />);
  const logout = () => { token.set(null); setUser(null); navigate('/'); toast.info('You have signed out.'); };

  return (
    <>
    <Toaster />
    <Layout user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Home user={user} />} />
        <Route path="/dashboard" element={guard('dashboard', <Dashboard user={user} />)} />
        <Route path="/organization" element={guard('organization', <Organization />)} />
        <Route path="/employees" element={guard('employee', <Employees />)} />
        <Route path="/uom" element={guard('uom', <Uoms />)} />
        <Route path="/items" element={guard('item', <Items />)} />
        <Route path="/customers" element={guard('customer', <Customers />)} />
        <Route path="/jobcards" element={guard('jobcard', <JobCards />)} />
        <Route path="/estimates" element={guard('estimate', <Documents key="e" kind="estimate" />)} />
        <Route path="/invoices" element={guard('invoice', <Documents key="i" kind="invoice" />)} />
        <Route path="/notifications" element={guard('notification', <Notifications />)} />
        {['jobcard', 'customer', 'vehicle', 'invoice', 'gst'].map((r) => (
          <Route key={r} path={`/reports/${r}`} element={guard(`report_${r}`, <Reports key={r} name={r} />)} />
        ))}
        <Route path="/users" element={user.role === 'admin' ? <Users /> : <Navigate to="/" replace />} />
        <Route path="/password" element={<Password />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
    </>
  );
}

import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { Alert, Button, Card, Input, PageHeader, useToast } from '../components/ui';
import AuthShell from '../components/layout/AuthShell';
import { DASHBOARD_PATH } from '../utils/constants';
import { firstName } from '../utils/format';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={DASHBOARD_PATH[user.role]} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      toast.success(`Welcome back, ${firstName(loggedIn.name)}!`);
      // Go back to the page they wanted, or their own dashboard.
      navigate(location.state?.from || DASHBOARD_PATH[loggedIn.role], { replace: true });
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className="mx-auto max-w-lg space-y-6 lg:pt-10">
        <PageHeader eyebrow="Welcome back" title="Log in to HemoMatch" subtitle="Good to see you again. Every drop counts." />

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Email" name="email" type="email" icon={Mail} value={email}
              onChange={(e) => setEmail(e.target.value)} required autoComplete="email" error={fieldErrors.email} />
            <Input label="Password" name="password" type="password" icon={Lock} value={password}
              onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password"
              error={fieldErrors.password} />

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={LogIn}>
              {submitting ? 'Logging in…' : 'Log in'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-gray-600">
          New to HemoMatch?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </AuthShell>
  );
}

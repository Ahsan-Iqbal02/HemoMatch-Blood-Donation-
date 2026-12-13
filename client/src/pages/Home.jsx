import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DASHBOARD_PATH } from '../utils/constants';
import Hero from './home/Hero';
import BloodTicker from './home/BloodTicker';
import HowItWorks from './home/HowItWorks';
import CompatibilityChecker from './home/CompatibilityChecker';
import FeatureBento from './home/FeatureBento';
import CallToAction from './home/CallToAction';

// The landing page. Each section lives in its own file in pages/home/.
export default function Home() {
  const { user } = useAuth();
  if (user) return <Navigate to={DASHBOARD_PATH[user.role]} replace />;

  return (
    <div className="space-y-24 sm:space-y-32">
      <Hero />
      <BloodTicker />
      <HowItWorks />
      <CompatibilityChecker />
      <FeatureBento />
      <CallToAction />
    </div>
  );
}

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps runtime auth/quota listeners (triggers banner on quota errors & automatic Leaflet fallback)
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-map-fallback', { detail: 'auth_failure' }));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    window.dispatchEvent(new CustomEvent('gmp-map-fallback', { detail: 'quota_exceeded' }));
  } else if (
    msg.includes('BillingNotEnabledMapError') ||
    msg.includes('InvalidKeyMapError') ||
    msg.includes('ApiNotActivatedMapError') ||
    msg.includes('RefererNotAllowedMapError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-map-fallback', { detail: 'maps_error' }));
  }
};

createRoot(document.getElementById('root')!).render(<App />);

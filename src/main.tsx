import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CryptoStoreProvider } from './store/useCryptoStore';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <CryptoStoreProvider>
        <App />
      </CryptoStoreProvider>
    </ErrorBoundary>
  </StrictMode>
);

import React from 'react';
import { CryptoStoreProvider, useCryptoStore } from './store/useCryptoStore';
import { Layout } from './components/Layout';
import { HomeDashboard } from './screens/HomeDashboard';
import { LiveSignalsScreen } from './screens/LiveSignalsScreen';
import { SignalDetailsScreen } from './screens/SignalDetailsScreen';
import { AdvancedChartsScreen } from './screens/AdvancedChartsScreen';
import { MarketScannerScreen } from './screens/MarketScannerScreen';
import { AiAnalysisCentreScreen } from './screens/AiAnalysisCentreScreen';
import { FuturesOverviewScreen } from './screens/FuturesOverviewScreen';
import { PerformanceScreen } from './screens/PerformanceScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ResearchLabScreen } from './screens/ResearchLabScreen';
import { PaperTradingScreen } from './screens/PaperTradingScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AdminScreen } from './screens/AdminScreen';

const ScreenRouter: React.FC = () => {
  const { screen } = useCryptoStore();

  switch (screen) {
    case 'home':
      return <HomeDashboard />;
    case 'signals':
      return <LiveSignalsScreen />;
    case 'signal-details':
      return <SignalDetailsScreen />;
    case 'charts':
      return <AdvancedChartsScreen />;
    case 'scanner':
      return <MarketScannerScreen />;
    case 'analysis':
      return <AiAnalysisCentreScreen />;
    case 'futures-overview':
      return <FuturesOverviewScreen />;
    case 'performance':
      return <PerformanceScreen />;
    case 'notifications':
      return <NotificationsScreen />;
    case 'research':
      return <ResearchLabScreen />;
    case 'paper-trading':
      return <PaperTradingScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'admin':
      return <AdminScreen />;
    default:
      return <HomeDashboard />;
  }
};

export function App() {
  return (
    <CryptoStoreProvider>
      <Layout>
        <ScreenRouter />
      </Layout>
    </CryptoStoreProvider>
  );
}

export default App;

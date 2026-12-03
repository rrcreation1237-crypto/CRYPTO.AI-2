import React from 'react';
import { CryptoStoreProvider, useCryptoStore } from './store/useCryptoStore';
import { Layout } from './components/Layout';
import { ScreenId } from './types/trading';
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
import { MarketingLayout } from './components/MarketingLayout';
import { LandingScreen } from './screens/LandingScreen';
import { AboutScreen } from './screens/AboutScreen';
import { ContactScreen } from './screens/ContactScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';
import { TermsScreen } from './screens/TermsScreen';

const MARKETING_SCREENS: ScreenId[] = ['landing', 'about', 'contact', 'privacy', 'terms'];

const AppScreens: React.FC<{ screen: ScreenId }> = ({ screen }) => {
  switch (screen) {
    case 'home': return <HomeDashboard />;
    case 'signals': return <LiveSignalsScreen />;
    case 'signal-details': return <SignalDetailsScreen />;
    case 'charts': return <AdvancedChartsScreen />;
    case 'scanner': return <MarketScannerScreen />;
    case 'analysis': return <AiAnalysisCentreScreen />;
    case 'futures-overview': return <FuturesOverviewScreen />;
    case 'performance': return <PerformanceScreen />;
    case 'notifications': return <NotificationsScreen />;
    case 'research': return <ResearchLabScreen />;
    case 'paper-trading': return <PaperTradingScreen />;
    case 'settings': return <SettingsScreen />;
    case 'admin': return <AdminScreen />;
    default: return <HomeDashboard />;
  }
};

const MarketingRouter: React.FC<{ screen: string }> = ({ screen }) => {
  switch (screen) {
    case 'landing': return <LandingScreen />;
    case 'about': return <AboutScreen />;
    case 'contact': return <ContactScreen />;
    case 'privacy': return <PrivacyScreen />;
    case 'terms': return <TermsScreen />;
    default: return <LandingScreen />;
  }
};

export function App() {
  const { screen } = useCryptoStore();
  const isMarketing = MARKETING_SCREENS.includes(screen as ScreenId);

  return (
    <CryptoStoreProvider>
      {isMarketing ? (
        <MarketingLayout>
          <MarketingRouter screen={screen} />
        </MarketingLayout>
      ) : (
        <Layout>
          <AppScreens screen={screen} />
        </Layout>
      )}
    </CryptoStoreProvider>
  );
}

export default App;

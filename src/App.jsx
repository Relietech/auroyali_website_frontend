import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { SmoothScroll } from './components/common/SmoothScroll';
import { hydratePublicData } from './services/backendSync';

export function App() {
  useEffect(() => {
    hydratePublicData();
  }, []);

  return (
    <BrowserRouter>
      <SmoothScroll>
        <AppRoutes />
      </SmoothScroll>
    </BrowserRouter>
  );
}

export default App;

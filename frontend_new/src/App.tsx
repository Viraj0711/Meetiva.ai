import React from 'react';
import { routes } from './router';

const App: React.FC = () => (
  <div className="min-h-screen bg-paper text-ink">
    {routes}
  </div>
);

export default App;

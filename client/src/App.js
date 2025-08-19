import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import UploadAds from './pages/UploadAds';
import AnalyzeUrls from './pages/AnalyzeUrls';
import StyleLearning from './pages/StyleLearning';
import CreativeBriefs from './pages/CreativeBriefs';
import TrendsTracker from './pages/TrendsTracker';
import Analytics from './pages/Analytics';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
          }}
        />
        
        <Navigation />
        
        <main className="pt-16">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadAds />} />
            <Route path="/analyze" element={<AnalyzeUrls />} />
            <Route path="/style" element={<StyleLearning />} />
            <Route path="/briefs" element={<CreativeBriefs />} />
            <Route path="/trends" element={<TrendsTracker />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
// src/App.js
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Services from './pages/Services';
import About from './pages/About';
import Contact from './pages/Contact';
import Hi, { qrPageKey } from './pages/Hi';
import Meet, { isMeetPage } from './pages/Meet';
import ChatBot from './components/chat/ChatBot';
import './styles/App.css';
import { PageTracker } from './analytics';

// Start each page at the top when the route changes.
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// The QR code pages (/hi, /hey, and /meet for people Ethan meets in person) stand
// alone: no header, footer or chat, and they are linked from nowhere on the site.
// Matched case-insensitively, like the routes.
const Shell = () => {
  const { pathname } = useLocation();
  const qrPage = qrPageKey(pathname);
  if (qrPage) return <Hi key={qrPage} page={qrPage} />;
  if (isMeetPage(pathname)) return <Meet />;
  return (
    <div className="app">
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main" className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          {/* Projects page was retired; keep old links working. */}
          <Route path="/projects" element={<Navigate to="/services" replace />} />
        </Routes>
      </main>
      <Footer />
      <ChatBot />
    </div>
  );
};

function App() {
  return (
    <Router>
      <ScrollToTop />
      <PageTracker />
      <Shell />
    </Router>
  );
}

export default App;

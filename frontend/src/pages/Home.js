// src/pages/Home.js
import React, { useEffect } from 'react';
import HeroSection from '../components/home/HeroSection';
import ServicesPreview from '../components/home/ServicesPreview';
import Analytics from '../services/Analytics';

const Home = () => {
  useEffect(() => {
    Analytics.trackPageView('/');
  }, []);

  return (
    <div className="home">
      <HeroSection />
      <ServicesPreview />
    </div>
  );
};

export default Home;

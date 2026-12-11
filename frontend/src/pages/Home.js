// src/pages/Home.js
import React from 'react';
import HeroSection from '../components/home/HeroSection';
import ServicesPreview from '../components/home/ServicesPreview';

const Home = () => {
  return (
    <div className="home">
      <HeroSection />
      <ServicesPreview />
    </div>
  );
};

export default Home;

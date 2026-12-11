// src/components/home/ServicesPreview.js
import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../common/Icon';
import { SERVICES } from '../../config/site';
import './ServicesPreview.css';

const ServicesPreview = () => {
  return (
    <section className="section services-preview">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">Services</p>
          <h2>Practical help, sized for small businesses</h2>
          <p>Start with one conversation. Pick the kind of help that fits where you are today.</p>
        </div>

        <ul className="services-preview-grid">
          {SERVICES.map((service) => (
            <li key={service.id}>
              <Link to={`/services#${service.id}`} className="service-preview-card">
                <span className="service-icon">
                  <Icon name={service.icon} size={26} />
                </span>
                <h3>{service.title}</h3>
                <p>{service.short}</p>
                <span className="service-preview-more">
                  Learn more <Icon name="arrow" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="services-preview-cta">
          <Link to="/services" className="btn btn-secondary">
            See all services
          </Link>
          <Link to="/services#pricing" className="services-preview-pricing">
            See packages and pricing
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ServicesPreview;

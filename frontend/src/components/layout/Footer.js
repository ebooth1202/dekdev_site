// src/components/layout/Footer.js
import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../common/Icon';
import { NAV_ITEMS, SITE } from '../../config/site';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section footer-brand">
            <p className="footer-brand-name">On Dek Solutions</p>
            <p>Practical AI enablement for small businesses and individuals.</p>
          </div>

          <div className="footer-section">
            <h2 className="footer-heading">Explore</h2>
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.path}>
                  <Link to={item.path}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-section">
            <h2 className="footer-heading">Connect</h2>
            <ul className="footer-contact">
              <li>
                <a href={`mailto:${SITE.email}`}>
                  <Icon name="mail" size={18} />
                  <span>{SITE.email}</span>
                </a>
              </li>
              <li>
                <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                  <Icon name="linkedin" size={18} />
                  <span>LinkedIn</span>
                </a>
              </li>
              <li>
                <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                  <Icon name="github" size={18} />
                  <span>GitHub</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {currentYear} On Dek Solutions</p>
          <p>Independently owned and operated; not affiliated with any other consulting firm.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

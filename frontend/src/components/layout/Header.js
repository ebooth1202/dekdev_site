// src/components/layout/Header.js
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { NAV_ITEMS } from '../../config/site';
import './Header.css';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="header-container">
        {/* The ODS monogram (public/mark.svg, mark-dark.svg). The full wordmark lives in the
            Home hero as the interactive dot logo. Swap these files for final artwork. */}
        <Link to="/" className="logo" aria-label="On Dek Solutions home">
          <img src="/mark.svg" alt="On Dek Solutions" className="logo-image logo-image--light" />
          <img src="/mark-dark.svg" alt="" aria-hidden="true" className="logo-image logo-image--dark" />
        </Link>

        <div className="header-actions">
          <nav
            id="primary-navigation"
            className={`nav ${isMenuOpen ? 'nav-open' : ''}`}
            aria-label="Primary"
          >
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.path} className="nav-item">
                  <NavLink
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <ThemeToggle />

          <button
            type="button"
            className={`menu-toggle ${isMenuOpen ? 'is-open' : ''}`}
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="primary-navigation"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;

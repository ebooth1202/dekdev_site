// src/components/common/ReviewsSection.js
// Client reviews. Renders NOTHING unless REVIEWS_ENABLED is true and at least one review is
// approved (see src/config/reviews.js for the switch, the data shape and how to publish).
import React from 'react';
import Icon from './Icon';
import {
  REVIEWS,
  REVIEWS_COPY,
  REVIEWS_ENABLED,
  REVIEWS_SHOW_RATINGS
} from '../../config/reviews';
import './ReviewsSection.css';

function pickReviews() {
  const approved = REVIEWS.filter((r) => r && r.approved === true && r.quote);
  // Development-only preview: /services?reviews-preview shows the section while it is
  // switched off, with sample reviews if none are approved yet. Webpack drops this whole
  // branch (and the sample file) from production builds.
  if (process.env.NODE_ENV === 'development') {
    const preview =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('reviews-preview');
    if (preview) {
      return approved.length ? approved : require('../../config/reviews.sample').SAMPLE_REVIEWS;
    }
  }
  return REVIEWS_ENABLED ? approved : [];
}

function joinDetail(...parts) {
  return parts.filter(Boolean).join(', ');
}

// How the client chose to be credited.
function creditFor(review) {
  const { credit, name = '', role = '', business = '' } = review;
  if (credit === 'name' && name.trim()) {
    return { primary: name.trim(), secondary: joinDetail(role, business), initials: initialsOf(name) };
  }
  if (credit === 'first-business' && name.trim()) {
    const first = name.trim().split(/\s+/)[0];
    return { primary: first, secondary: joinDetail(role, business), initials: initialsOf(first) };
  }
  // Anonymous (and the safe fallback for anything unexpected): no name, no initials.
  return { primary: joinDetail(role || 'Client', business), secondary: '', initials: '' };
}

function initialsOf(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

const Stars = ({ rating }) => {
  const value = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  if (!value) return null;
  return (
    <p className="review-stars" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          className={n <= value ? 'on' : ''}
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" />
        </svg>
      ))}
    </p>
  );
};

const ReviewsSection = ({ className = '' }) => {
  const reviews = pickReviews();
  if (!reviews.length) return null;

  return (
    <section
      className={`section reviews ${className}`.trim()}
      id="reviews"
      aria-labelledby="reviews-heading"
      data-track-section="Client reviews"
    >
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">{REVIEWS_COPY.eyebrow}</p>
          <h2 id="reviews-heading">{REVIEWS_COPY.heading}</h2>
          {REVIEWS_COPY.intro && <p>{REVIEWS_COPY.intro}</p>}
        </div>

        <ul className={`reviews-grid count-${Math.min(reviews.length, 3)}`}>
          {reviews.map((review) => {
            const who = creditFor(review);
            return (
              <li key={review.id} className="review-card card">
                <figure>
                  <svg className="review-mark" viewBox="0 0 32 24" aria-hidden="true" focusable="false">
                    <path d="M0 24V14C0 6.5 4 1.6 11 0l1.6 3.4C8.6 5 6.8 7.6 6.6 11H12v13H0zm19 0V14c0-7.5 4-12.4 11-14l1.6 3.4C27.6 5 25.8 7.6 25.6 11H31v13H19z" />
                  </svg>
                  {REVIEWS_SHOW_RATINGS && <Stars rating={review.rating} />}
                  <blockquote>
                    <p>{review.quote}</p>
                  </blockquote>
                  <figcaption>
                    <span className={`review-avatar${who.initials ? '' : ' anon'}`} aria-hidden="true">
                      {who.initials || <Icon name="users" size={20} />}
                    </span>
                    <span className="review-who">
                      <strong>{who.primary}</strong>
                      {who.secondary && <span>{who.secondary}</span>}
                    </span>
                  </figcaption>
                  {review.service && <span className="tag review-service">{review.service}</span>}
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default ReviewsSection;

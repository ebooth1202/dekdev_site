// src/config/reviews.sample.js
// SAMPLE reviews for the local preview only (/services?reviews-preview under `npm start`).
// These are not real clients. ReviewsSection.js loads this file only inside a
// development-only branch, so production builds never include it.

export const SAMPLE_REVIEWS = [
  {
    id: 'SAMPLE-1',
    approved: true,
    quote:
      'Sample review. Ethan explained everything in plain English and set up a simple assistant that drafts our estimates. It saves me a couple of hours every week.',
    credit: 'name',
    name: 'Jordan Sample',
    role: 'Owner',
    business: 'Sample Landscaping Co.',
    service: 'AI Implementation',
    rating: 5
  },
  {
    id: 'SAMPLE-2',
    approved: true,
    quote:
      'Sample review. I was nervous about AI. After two sessions my whole team uses it every day, and we know what not to put into it.',
    credit: 'first-business',
    name: 'Casey',
    role: 'Office manager',
    business: 'dental practice',
    service: 'AI Literacy & Coaching',
    rating: 5
  },
  {
    id: 'SAMPLE-3',
    approved: true,
    quote:
      'Sample review. The roadmap was short, clear and honest about what was worth doing first.',
    credit: 'anonymous',
    name: '',
    role: 'Owner',
    business: 'bookkeeping firm',
    service: 'AI Opportunity Assessment',
    rating: 4
  }
];

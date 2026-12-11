// src/config/reviews.js
// Client reviews. HIDDEN until Ethan turns them on.
//
// The Reviews section (components/common/ReviewsSection.js, placed on the Services page
// between "Packages and pricing" and the closing call to action) renders ONLY when both:
//   1. REVIEWS_ENABLED is true, and
//   2. REVIEWS has at least one entry with approved: true.
// Otherwise it renders nothing at all: no heading, no empty box, no placeholder.
//
// To publish a review (the ods-reviews skill in ~/projects/ods formats these for you):
//   - The client must have ticked "OK to publish on the site" on the feedback form (or said so
//     in writing). Keep that record in ~/projects/ods/clients/<client>/06-correspondence/.
//   - Paste the entry into REVIEWS below with approved: true.
//   - Set REVIEWS_ENABLED to true (only needed once).
//   - Build, check locally, push to main. To hide everything again, set REVIEWS_ENABLED to false.
//   - When reviews first go live, also add a short "Client reviews" note to
//     backend/data/ethan_knowledge_base.md so the chat assistant knows about them.
//
// Preview while developing: `npm start`, then open /services?reviews-preview . In development
// only, this shows the section even while it is switched off, using sample reviews if there
// are no approved ones yet. Production builds ignore it (the samples are not bundled).
//
// Each review:
//   id:       'R001' style; matches the record in the client's ods folder
//   approved: true only after the client said OK to publish and Ethan approved the wording
//   quote:    the client's own words (light trims only, with their OK)
//   credit:   how the client chose to be credited:
//               'name'           -> "Jane Smith" with role/business underneath
//               'first-business' -> "Jane" with "Owner, landscaping business" underneath
//               'anonymous'      -> "Owner, landscaping business" only, no name, no initials
//   name:     full name ('name') or first name ('first-business'); leave '' for 'anonymous'
//   role:     e.g. 'Owner', 'Office manager' (optional)
//   business: business type or name, as the client allowed, e.g. 'landscaping business'
//   service:  optional, which service it was, e.g. 'AI Opportunity Assessment'
//   rating:   optional 1-5 from the form; shown as stars when REVIEWS_SHOW_RATINGS is true
//   date:     'YYYY-MM' the review was given (kept for records; not shown)

export const REVIEWS_ENABLED = false;

export const REVIEWS_SHOW_RATINGS = true;

export const REVIEWS_COPY = {
  eyebrow: 'Client reviews',
  heading: 'What clients say',
  intro: 'In their own words, shared with their permission.'
};

export const REVIEWS = [
  // No approved reviews yet. Example shape (keep commented out):
  // {
  //   id: 'R001',
  //   approved: true,
  //   quote: 'Ethan explained everything in plain English and set us up with ...',
  //   credit: 'first-business',
  //   name: 'Jane',
  //   role: 'Owner',
  //   business: 'landscaping business',
  //   service: 'AI Opportunity Assessment',
  //   rating: 5,
  //   date: '2027-01'
  // }
];

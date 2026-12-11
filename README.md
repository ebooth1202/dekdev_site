# On Dek Solutions

AI enablement and consulting for small businesses and individuals. This repo is the On Dek Solutions website (ondeksolutions.org): a React frontend served by a FastAPI backend, with a contact form and an AI chat assistant.

## Stack

- **Frontend:** React 18 (Create React App / `react-scripts` 5), React Router, Framer Motion, Axios, React Query
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic Settings
- **Email:** SMTP (contact form)
- **AI chat:** hosted LLM API (see the backend env vars below)
- **Hosting:** Heroku, with the built frontend served by the backend on the same origin

## Layout

```
frontend/   React app (src/, public/)
backend/    FastAPI app (main.py, routes/, services/, models/, config/, data/)
package.json  root build hook used by Heroku (heroku-postbuild)
Procfile      web process: uvicorn from backend/
requirements.txt  points at backend/requirements.txt
.python-version   Python version for Heroku
```

## Local development

Prerequisites: Node 22 (20+ works) and Python 3.12.

1. **Backend**

   ```bash
   python3.12 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

   Create `backend/.env` (it is git-ignored) with the variables listed below, then:

   ```bash
   cd backend
   uvicorn main:app --reload --port 8000
   ```

2. **Frontend** (in a second terminal)

   ```bash
   cd frontend
   npm install
   npm start
   ```

   The dev server runs on http://localhost:3000 and proxies `/api` to http://localhost:8000 (the `proxy` entry in `frontend/package.json`). The frontend always calls relative `/api/...` paths. To point it at a different API, set `REACT_APP_API_URL` in an untracked `frontend/.env.local`.

3. **Production-style check:** `npm run build` in `frontend/`, copy `frontend/build` to `backend/build`, and run uvicorn from `backend/`. The backend then serves the React app and the API on one port.

## Backend environment variables

Names only. Set values in `backend/.env` locally and as Heroku config vars in production. Never commit them.

Required:

- `SMTP_USERNAME`
- `SMTP_PASSWORD`
- `EMAIL_FROM`
- `EMAIL_TO`
- `OPENAI_API_KEY`

Optional:

- `SMTP_HOST`
- `SMTP_PORT`
- `OPENAI_MODEL`
- `OPENAI_MAX_TOKENS`
- `OPENAI_TEMPERATURE`
- `FRONTEND_URL`
- `ENVIRONMENT`
- `DEBUG`
- `CANONICAL_HOST`
- `DATABASE_URL` (set by the Heroku Postgres add-on; site traffic tracking is off without it)
- `TRAFFIC_READ_TOKEN` (read token for `/api/stats/*`)
- `TRAFFIC_REPORT_TIME` (for example `21:00`; turns on the nightly traffic email)
- `TRAFFIC_TZ` (default `America/New_York`)
- `TRAFFIC_ALLOW_DEV` (`1` counts beacons from localhost, for local testing only)
- `PORT` (set by Heroku)

The AI provider settings are changing with the chatbot update; check `backend/config/settings.py` for the current list.

## Deployment (Heroku)

- Git remote: `https://git.heroku.com/dekdev-portfolio-api.git`
- On deploy, the root `package.json` `heroku-postbuild` script builds the frontend and copies `frontend/build` to `backend/build`. The `Procfile` then runs uvicorn from `backend/`. The Node version comes from `engines.node` in the root `package.json` and the Python version from `.python-version`.
- Secrets live in Heroku config vars (`heroku config:set NAME=value`), not in the repo. No `.env` files are committed.
- **Domain redirect (`CANONICAL_HOST`):** off by default. When the `CANONICAL_HOST` config var is set (for example `www.ondeksolutions.org`), the backend answers every request whose `Host` differs with a 301 to the same path and query on that host. `/health` is exempt. Set it only after the domain's DNS points at Heroku and the domain is added to the app:

  ```bash
  heroku config:set CANONICAL_HOST=www.ondeksolutions.org -a dekdev-portfolio-api
  ```

  Unset it to turn the redirect off again.

## Site traffic (first-party, cookieless)

- `frontend/src/analytics.js` sends a beacon to `POST /api/t` on each page view. When the visitor leaves the page, a second beacon carries the engaged time, the deepest scroll (%) and the seconds each part of the page was on screen. Parts are `main` sections, headers and cards; set `data-track-section="Short name"` on an element to name it. Every link and button click is sent with its label, the part of the page it sits in, and where it goes. Events: `click`, `snapshot_link`, `snapshot_start`, `snapshot_step` (screen 1-6), `snapshot_submit`, `contact_start`, `contact_submit`, `chat_open`, `chat_message`. Nothing typed into a form or the chat is ever sent.
- The Workflow Snapshot (Netlify) sends the same beacons through a Netlify proxy rule, plus time per questionnaire screen. Its buttons aren't click-tracked, because its answer chips are buttons.
- `backend/routes/traffic.py` takes the beacons, drops bots and unknown hosts, and stores rows in Heroku Postgres (`backend/services/traffic_db.py`). No cookies, and no raw IPs are stored. A visitor is a hash of a daily salt + IP + user agent. The salt is replaced at midnight ET, and old salts are deleted. Rough location comes from the browser's time zone.
- The read-only API needs `Authorization: Bearer $TRAFFIC_READ_TOKEN`: `GET /api/stats/summary?days=7` (or `?day=YYYY-MM-DD`, or `?start=&end=`), `GET /api/stats/raw?...` for row-level data, and `GET /api/stats/report?day=` to preview the nightly email.
- `backend/services/traffic_report.py` sends the end-of-day email to `EMAIL_TO` at `TRAFFIC_REPORT_TIME`, at most once a day.
- To stop counting your own browser, open the site once with `?notrack` (and `?track` to undo). Do this on www and on the Workflow Snapshot separately.
- The dashboard and reports live in the ods folder (`tracking/web-traffic/`, skill `ods-traffic`).

## Client reviews (hidden until switched on)

The Services page has a Reviews section (`src/components/common/ReviewsSection.js`, between "Packages and pricing" and the closing call to action). It renders **nothing** until both of these are true in `frontend/src/config/reviews.js`:

1. `REVIEWS_ENABLED = true`, and
2. `REVIEWS` holds at least one entry with `approved: true`.

The file's header comment documents the entry format and credit styles (`name`, `first-business`, `anonymous`). Only add a review after the client ticked "OK to publish" on the feedback form and OK'd the exact wording. To hide everything again, set `REVIEWS_ENABLED = false`. When the first review goes live, add a short note to `backend/data/ethan_knowledge_base.md` so the chat assistant knows the section exists.

Preview while developing: `npm start`, then open `/services?reviews-preview`. That shows the section with sample reviews (`src/config/reviews.sample.js`) even while it is switched off. It works only in development; production builds don't include the samples.

The outreach process, email templates and the `ods-reviews` skill live in the ODS business folder (`ods/reviews/`).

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

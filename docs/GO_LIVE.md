# Lifeline NG go-live checklist

Use this list before exposing Lifeline NG to real users. Items marked done are already in the codebase; the rest still need an operator or a later change.

## 1. Secrets and environment

- [x] Keep `.env` out of git
- [x] Document production variables in `.env.example`
- [ ] Generate a unique `DJANGO_SECRET_KEY` for each environment
- [ ] Set `DJANGO_DEBUG=0`
- [ ] Set `DJANGO_ALLOWED_HOSTS` to the real API hostnames
- [ ] Set `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` to the real frontend origins
- [ ] Point `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` at the public HTTPS/WSS endpoints
- [ ] Set `NEXT_PUBLIC_SHOW_DEMO_LOGINS=0`

## 2. Security

- [x] Refuse insecure default secret keys when debug is off
- [x] Restrict CORS outside local development
- [x] Enable HTTPS security headers when debug is off
- [x] Rate-limit anonymous, login, register, and SOS traffic
- [x] Require a signed-in responder or admin for the live incident WebSocket
- [x] Hide donor emails from the public donation API
- [x] Disable demo seed data unless debug or `ALLOW_DEMO_SEED=1`
- [x] Require admin verification before a responder can go online or accept incidents
- [ ] Put TLS certificates on the public site and API
- [ ] Rotate or delete demo accounts (`citizen1`, `responder1`, `admin`)
- [ ] Review Django admin access and create named operator accounts
- [ ] Confirm responder verification with a real credential check, not only a dashboard toggle

## 3. Data and infrastructure

- [x] Support PostgreSQL through `DB_ENGINE=postgresql`
- [x] Use Redis for Channels when `REDIS_URL` is set
- [x] Serve collected static files with WhiteNoise
- [x] Expose `/api/health/` for uptime checks
- [x] Provide Docker Compose for a staging-like stack
- [ ] Run production on PostgreSQL, not SQLite
- [ ] Run more than one backend process only with Redis enabled
- [ ] Schedule database backups and test a restore
- [ ] Store media and logs off the app container or VM
- [ ] Replace public OSRM/OpenStreetMap demo usage with a provider that matches expected traffic

## 4. Application readiness

- [x] Add CI for backend checks and frontend production builds
- [x] Publish a privacy notice for location, incident, and donation data
- [ ] Complete a production `next build` and Django `collectstatic` in the target environment
- [ ] Test SOS, responder accept, navigation, admin, and donate on the staging URL
- [ ] Test mobile layout and location permission flows on a real phone
- [ ] Add monitoring for API errors, WebSocket disconnects, and disk/DB health
- [ ] Write an on-call path for failed SOS reports

## 5. Legal and operations

- [ ] Confirm Lifeline NG is not presented as a replacement for official emergency numbers
- [ ] Publish terms of use and a support contact
- [ ] Decide who may verify responders and who may view incident locations
- [ ] Prepare a data-retention rule for incidents, locations, and donation records
- [ ] Brief operators on downtime, false reports, and privacy requests

## Staging command sketch

```bash
# After filling production values in .env
docker compose up --build
```

Then open the frontend URL, sign in with a named operator account, verify a responder, and run one SOS-to-accept drill.

# Lifeline NG - Emergency Medical Response MVP

Modern MVP for Nigeria-focused emergency reporting and responder dispatch.

This is an open-source project. Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## Architecture
- **Frontend**: Next.js + React + Tailwind (mobile-first)
- **Backend**: Django + DRF + JWT
- **DB**: PostgreSQL
- **Realtime**: Django Channels WebSockets

## Core models
- User (citizen/responder/admin)
- ResponderProfile
- EmergencyIncident
- EmergencyResponse
- Donation
- Vehicle
- Hospital

## Quick start
1. `cp .env.example .env` (SQLite is the default DB — no Postgres required for local dev)
2. Backend:
   - `cd backend`
   - `python -m venv .venv && source .venv/bin/activate` (Windows: `.\.venv\Scripts\activate`)
   - `pip install -r requirements.txt`
   - `python manage.py migrate`
   - `python manage.py seed_demo`
   - `python manage.py runserver` (Daphne serves HTTP and WebSockets)
3. Frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

Demo logins after `seed_demo`: `citizen1` / `demo1234`, `responder1` / `demo1234`, `admin` / `admin1234`.

## Realtime flow
1. Citizen creates incident from `/emergency`.
2. Backend finds online responders in 10km radius.
3. Backend broadcasts incident over `ws/incidents/`.
4. Responders receive and accept in responder console.
5. The SOS page pins the incident on a map. The responder console shows nearby incidents, hospitals, and a driving route with turn-by-turn navigation.

### Unanswered SOS escalation
Schedule `python manage.py escalate_unanswered_incidents` once per minute on the backend host. New incidents are broadcast to responders within 10 km immediately; if still unaccepted after 2 minutes the search expands to 25 km, and after 5 minutes to 50 km. The citizen tracking page displays the active radius. This command must run continuously in the deployed environment for automatic escalation.

## Seed data
Use `scripts/seed_data.py` inside Django shell.

## Future-ready extensions
Fleet management, AI dispatching, SMS support, hospital integrations, chat/video, rewards.

See `docs/API.md` for endpoint documentation and `docs/GO_LIVE.md` for the production checklist.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

This project is licensed under the [MIT License](LICENSE).

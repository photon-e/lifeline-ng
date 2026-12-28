# Lifeline NG API (MVP)

## Health
- `GET /api/health/`

## Auth
- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `POST /api/auth/refresh/`
- `GET/PATCH /api/auth/profile/`

## Emergencies
- `GET/POST /api/emergencies/incidents/`
- `GET/PATCH /api/emergencies/incidents/{id}/`
- `GET/POST /api/emergencies/responses/`
- `PATCH /api/emergencies/responses/{id}/`
- WebSocket: `ws://host/ws/incidents/?token=<access>` (verified responders and admins)

## Operations
- `GET/PATCH /api/operations/responder-profile/`
- `GET /api/operations/responders/` (admin)
- `PATCH /api/operations/responders/{user_id}/` (admin verification)
- `GET/POST /api/operations/vehicles/`
- `GET /api/operations/hospitals/`

## Donations
- `POST /api/donations/`
- `GET /api/donations/` (admin)
- `GET /api/donations/stats/`

## Admin Analytics
- `GET /api/analytics/admin/`

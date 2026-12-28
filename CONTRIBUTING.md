# Contributing to Lifeline NG

Thanks for helping improve Lifeline NG. This project is an emergency-response MVP, so changes should stay focused, testable, and safe for local development.

## Ways to contribute

- Report bugs and unclear docs
- Propose features that improve reporting, dispatch, or operations
- Fix issues and add tests
- Improve accessibility, mobile layout, and copy

Please search existing issues before opening a new one.

## Development setup

1. Fork the repository and clone your fork.
2. Copy the environment file:

   ```bash
   cp .env.example .env
   ```

3. Start the backend:

   ```bash
   cd backend
   python -m venv .venv
   # Windows: .\.venv\Scripts\activate
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py seed_demo
   python manage.py runserver
   ```

4. Start the frontend in another terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open `http://localhost:3000`. Demo accounts are listed in the README.

SQLite is the default local database. Do not commit `.env`, virtualenvs, `node_modules`, build output, or local database files.

## Branch and pull request flow

1. Create a branch from `main` with a short, descriptive name, for example `fix/sos-location-error`.
2. Keep each pull request focused on one change.
3. Update docs when behavior, setup, or API contracts change.
4. Describe what changed, why, and how you tested it.
5. Link related issues in the pull request.

Maintainers may ask for changes before merge. Please keep discussion respectful and specific.

## Coding guidelines

- Match the existing project structure: Django apps in `backend/apps`, Next.js routes in `frontend/app`.
- Prefer small, readable changes over large rewrites.
- Keep secrets and credentials out of source control.
- Do not add real personal, medical, or location data to fixtures, screenshots, or issues.
- For UI work, check the affected pages on desktop and mobile widths.

## Reporting bugs

Include:

- What you expected
- What happened
- Steps to reproduce
- Environment (OS, browser, Python/Node versions)
- Screenshots or logs with secrets removed

Security issues should follow [SECURITY.md](SECURITY.md), not a public issue.

## Code of conduct

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

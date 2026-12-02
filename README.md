# CapTax AI — updated source package

This package contains the updated frontend and backend source from the supplied ZIPs, with generated dependencies and secrets excluded.

## Included changes

- Foreign asset summaries now group current value, peak value, dividend income, and foreign tax by original currency instead of adding unlike currencies together.
- The foreign-assets API schema exposes `totals_by_currency`; the frontend summary cards display those grouped amounts.
- Tax Analytics converts purchase cost basis using the buy lot's currency and sale proceeds using the sell transaction's currency.
- FIFO inventory is separated by symbol and currency, avoiding direct price comparisons between unlike currencies.
- Fixed a malformed `cost_basis_inr` expression in the supplied Tax Analytics service.
- Added `.env.example` instead of packaging the supplied `.env`.

## Run locally

### Backend

1. Use Python 3.11+ and create/activate a virtual environment in `backend/`.
2. Install dependencies: `pip install -r requirements.txt`.
3. Copy `backend/.env.example` to `backend/.env` and set your MongoDB connection string, database name, and a unique JWT secret (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). Add a Groq API key only if AI chat is needed.
4. Start the API from `backend/`: `python -m uvicorn app.main:app --reload`.
5. Check `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/docs`.

The authenticated workspace includes an AI-powered assistant. It uses Groq's API with the configured GPT-OSS model. Keep `GROQ_API_KEY` exclusively in the backend environment; it is never sent to the browser. User questions and conversation messages are sent to Groq for replies. Transaction context is excluded unless the user opts in; when enabled, the assistant receives aggregate counts, symbols, and up to 20 recent transactions using a limited set of transaction fields. Without a Groq key, the API reports that chat is unavailable rather than returning a fabricated answer.

### Frontend

1. In `frontend/`, run `npm ci`.
2. Run `npm run dev`.
3. The Vite development server uses the `/api` proxy to reach `http://127.0.0.1:8000`. Configure `VITE_API_BASE_URL` to the deployed FastAPI origin before creating a production build.

## Verification notes and limitations

- Set `CORS_ORIGINS` to a comma-separated list of exact frontend origins in production. The API health check returns HTTP 503 when MongoDB is unavailable.
- Configure MongoDB and JWT secrets through deployment environment variables; use a random JWT secret of at least 32 bytes.
- Password-reset emails require valid SMTP settings. Without them, the endpoint deliberately returns a generic response and does not send an email.
- Exchange rates require the configured provider to be reachable. Do not treat unavailable rates as zero.
- India (IN) and INR are the default preferences. Jurisdiction selection informs assistant responses but does not mean that jurisdiction-specific statutory tax calculations are implemented. Holding-period logic remains a simplified academic rule, not jurisdiction-specific tax advice.
- FIFO matching pools are currency-specific. Cross-currency buys/sells of the same underlying asset need an explicit asset identifier and a reviewed FX/cost-basis policy before they can be matched together accurately.

## Project Collaboration

CapTax AI is developed collaboratively by the project team, with contributions across frontend development, backend services, and application improvements.

## Project Maintenance

The project follows a modular structure to keep its frontend, backend, and data-processing components organized and easier to maintain.

## Project Goals

CapTax AI aims to simplify investment transaction management by bringing broker data, capital gains calculations, and foreign asset information together in one application.

## Application Benefits

CapTax AI provides a centralized platform for organizing investment records, reviewing capital gains, and monitoring foreign asset information across multiple brokers.

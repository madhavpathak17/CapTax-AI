# CapTax AI
### Multi-Broker Capital Gains & Foreign Asset Tax Disclosure Engine

**CapTax AI** is an AI-assisted investment and tax analytics platform designed to simplify the management of investment transactions across multiple brokers. It brings transaction records, capital gains calculations, foreign asset tracking, and tax-related insights together in one centralized application.

Investors who use multiple trading platforms often struggle to organize their transaction history, calculate profits and losses, track foreign investments, and prepare the information required for tax reporting.

CapTax AI addresses these challenges by providing a centralized workspace that processes investment transactions, applies FIFO-based calculations, organizes foreign asset information, and provides an AI-powered assistant for answering investment and tax-related questions.

---

## Table of Contents

1. [Project Overview](#-project-overview)
2. [Problem Statement](#-problem-statement)
3. [Our Solution](#-our-solution)
4. [Key Features](#-key-features)
5. [How the Application Works](#-how-the-application-works)
6. [Technology Stack](#-technology-stack)
7. [System Architecture](#-system-architecture)
8. [Capital Gains Calculation](#-capital-gains-calculation)
9. [Foreign Asset Management](#-foreign-asset-management)
10. [AI Tax Assistant](#-ai-tax-assistant)
11. [Project Structure](#-project-structure)
12. [Installation and Setup](#-installation-and-setup)
13. [Environment Variables](#-environment-variables)
14. [API and Backend](#-api-and-backend)
15. [Security and Data Handling](#-security-and-data-handling)
16. [Limitations and Future Scope](#-limitations-and-future-scope)
17. [Project Team](#-project-team)

---

## 1. Project Overview

CapTax AI is a web-based financial analytics application that helps users manage investment information from different brokers in one place.

The application focuses on four major areas:

- **Transaction Management:** Organizing and managing investment transactions from multiple brokers.
- **Capital Gains Calculation:** Calculating realized gains and losses using the FIFO (First-In, First-Out) method.
- **Foreign Asset Disclosure:** Tracking foreign investments, their values, dividend income, and foreign taxes in their original currencies.
- **AI-Powered Assistance:** Providing an intelligent assistant that helps users understand their investment records and tax-related concepts.

The application follows a modular architecture in which the frontend, backend, database, calculation logic, and AI services are maintained separately.

## 2. Problem Statement

Investors frequently maintain accounts with multiple brokers and investment platforms. Each platform provides transaction information in different formats and currencies.

Managing these records manually creates several difficulties:

- Combining transaction histories from multiple brokers.
- Tracking purchase and sale transactions accurately.
- Calculating the cost basis of sold investments.
- Determining realized capital gains and losses.
- Monitoring foreign investments and their associated income.
- Managing financial information required for tax reporting.
- Understanding investment and tax-related information.

Traditional spreadsheets and manual calculations can become difficult to maintain as the number of transactions increases.

## 3. Our Solution

CapTax AI provides a centralized platform that simplifies these activities through automated data processing and financial analytics.

The application allows users to:

1. Create an account and securely access their workspace.
2. Upload and manage investment transaction records.
3. Organize transactions from different brokers.
4. Process buy and sell transactions using FIFO matching.
5. Calculate capital gains and losses.
6. Track foreign investments and their financial information.
7. View tax analytics through a centralized dashboard.
8. Ask investment and tax-related questions using the AI assistant.

The objective is to reduce manual effort, improve transaction organization, and make investment-related financial information easier to understand.

## 4. Key Features

### 4.1 User Authentication

CapTax AI provides an authentication system for managing individual user accounts.

Features include:

- User registration and login.
- Password hashing.
- JWT-based authentication.
- Protected application routes.
- Password recovery and reset functionality.

### 4.2 Dashboard and Portfolio Overview

The dashboard provides a centralized view of important investment and tax-related information.

It helps users review:

- Investment transaction summaries.
- Capital gains and losses.
- Portfolio-related statistics.
- Foreign asset summaries.
- Tax analytics.

### 4.3 Multi-Broker Transaction Management

Users can manage investment transactions from multiple brokers within a single application.

The transaction management module focuses on:

- Organizing buy and sell transactions.
- Maintaining broker information.
- Tracking transaction dates, quantities, prices, and currencies.
- Consolidating investment records.
- Providing structured transaction data for further calculations.

### 4.4 FIFO-Based Capital Gains Calculation

CapTax AI uses the FIFO (First-In, First-Out) method to match investment purchases with sales.

The calculation engine:

- Maintains purchase lots.
- Identifies the earliest available purchase when a sale occurs.
- Matches sold quantities against available purchase quantities.
- Calculates the corresponding acquisition cost.
- Determines realized gains or losses.
- Maintains remaining quantities for future transactions.

The FIFO inventory is separated by asset symbol and currency to avoid comparing prices expressed in different currencies directly.

### 4.5 Foreign Asset Management

The Foreign Asset Management module helps users organize information about investments held outside their domestic market.

It supports tracking information such as:

- Asset name and symbol.
- Country and currency.
- Current asset value.
- Peak asset value.
- Dividend income.
- Foreign tax information.

Financial summaries are grouped by their original currencies. This avoids incorrectly adding amounts denominated in different currencies.

### 4.6 Tax Analytics

The Tax Analytics module provides an overview of calculated investment-related financial information.

Its functionality includes:

- Capital gains and losses analysis.
- Purchase cost basis tracking.
- Sale proceeds analysis.
- Currency-aware financial calculations.
- Tax-related summaries and insights.

Purchase cost basis is converted using the buy lot's currency, while sale proceeds are converted using the sell transaction's currency.

### 4.7 AI-Powered Tax Assistant

CapTax AI includes an AI-powered assistant integrated into the authenticated application workspace.

The assistant uses the Groq API with a configured GPT-OSS model to respond to user questions.

It is designed to help users:

- Understand capital gains concepts.
- Ask questions about investment transactions.
- Understand foreign asset information.
- Get explanations of tax-related terminology.
- Explore financial information in a conversational format.

The assistant uses backend-side API integration. The Groq API key is stored on the backend and is not exposed to the frontend.

Users can optionally enable transaction context for relevant questions. When enabled, the assistant receives limited aggregate information and selected recent transaction fields.

If the API key is unavailable, the application reports that AI chat is unavailable instead of generating fabricated responses.

---

## 5. How the Application Works

The application follows a sequence of connected processing stages.

**Step 1: User Authentication**

Users register or log in to access their personal workspace.

**Step 2: Transaction Management**

Investment transaction records are uploaded and organized within the application.

**Step 3: Data Processing**

The backend processes transaction information and prepares structured records for financial calculations.

**Step 4: FIFO Matching**

Purchase and sale transactions are matched according to the FIFO method, with currency-specific inventory handling.

**Step 5: Financial Calculations**

The application calculates cost basis, sale proceeds, realized gains, and losses.

**Step 6: Foreign Asset Tracking**

Foreign asset information is organized and summarized by original currency.

**Step 7: Dashboard and Tax Analytics**

Processed information is presented through dashboard summaries and analytics.

**Step 8: AI Assistance**

Users can ask questions through the AI assistant, which communicates with the configured AI service through the backend.

---

## 6. Technology Stack

CapTax AI uses the following technologies:

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Building the user interface |
| Frontend tooling | Vite | Development server and build tooling |
| Styling | CSS | Application styling and layouts |
| Backend | Python | Application logic and processing |
| API Framework | FastAPI | Building REST APIs |
| Database | MongoDB Atlas | Storing application data |
| Authentication | JWT | Secure API authentication |
| Password Security | Password hashing | Protecting user passwords |
| Data Processing | Pandas | Working with structured financial data |
| AI Integration | Groq API | AI-powered question answering |
| AI Model | Configured GPT-OSS model | Generating assistant responses |
| Version Control | Git and GitHub | Source code management |

### Why These Technologies?

- **React:** Provides a component-based approach to building interactive interfaces.
- **Vite:** Offers a fast development environment for the frontend.
- **FastAPI:** Provides a structured way to develop backend APIs using Python.
- **MongoDB Atlas:** Stores application information in a flexible document-oriented database.
- **JWT:** Helps secure communication between the frontend and backend.
- **Pandas:** Supports structured data processing and financial calculations.
- **Groq API:** Connects the application to an AI model for conversational assistance.

---

## 7. System Architecture

CapTax AI follows a frontend-backend architecture with separate responsibilities for each major component.

### Frontend Layer

The React frontend provides the user interface and handles user interactions.

It communicates with backend endpoints through API requests.

### Backend Layer

The FastAPI backend handles:

- Authentication and authorization.
- Transaction management.
- Financial calculations.
- Foreign asset processing.
- Dashboard analytics.
- AI assistant requests.

### Database Layer

MongoDB Atlas is used to store application data and support database operations.

### Calculation Layer

The calculation services process investment transactions, perform FIFO matching, and generate financial summaries.

### AI Layer

The AI assistant communicates with the Groq API through the backend. Sensitive API credentials remain on the server.

### Architecture Flow

```text
             USER
               |
               v
       REACT FRONTEND
          (Vite)
               |
               v
       FASTAPI BACKEND
               |
       +-------+--------+
       |       |        |
       v       v        v
   AUTH API  FINANCIAL  AI SERVICE
             SERVICES      |
       |       |           v
       |       |        GROQ API
       |       |
       v       v
       MONGODB ATLAS
               |
               v
      PROCESSED RESULTS
               |
               v
       REACT DASHBOARD
```

---

## 8. Capital Gains Calculation

One of the major components of CapTax AI is its FIFO-based capital gains calculation engine.

FIFO stands for **First-In, First-Out**. It assumes that the earliest purchased units are sold first.

### Example

Suppose an investor purchases shares as follows:

| Purchase | Quantity | Price per Share |
|---|---:|---:|
| First Purchase | 10 | ₹100 |
| Second Purchase | 10 | ₹120 |

Later, the investor sells 15 shares at ₹150 per share.

Under FIFO:

- The first 10 shares are matched with the first purchase.
- The remaining 5 shares are matched with the second purchase.

Calculation:

```text
Cost of First 10 Shares = 10 × 100 = ₹1,000

Cost of Next 5 Shares = 5 × 120 = ₹600

Total Cost Basis = ₹1,600

Sale Proceeds = 15 × 150 = ₹2,250

Realized Gain = ₹2,250 - ₹1,600

Realized Gain = ₹650
```

The calculation engine also maintains remaining quantities after matching.

**Currency handling:** FIFO inventory is maintained separately by symbol and currency. Cross-currency transactions are not automatically treated as equivalent purchase lots.

---

## 9. Foreign Asset Management

Foreign Asset Management is designed to organize information about investments held in different countries and currencies.

For example, an investor may hold assets denominated in:

- USD
- EUR
- GBP
- Other supported currencies

The application maintains separate financial summaries for each original currency.

The summaries include:

- Current value.
- Peak value.
- Dividend income.
- Foreign tax.

This approach prevents incorrect calculations caused by adding values from different currencies without conversion.

The module is intended to help users organize information relevant to foreign asset reporting.

---

## 10. AI Tax Assistant

The AI assistant provides a conversational interface for investment and tax-related questions.

### Working Process

1. The user submits a question through the frontend.
2. The frontend sends the request to the FastAPI backend.
3. The backend communicates with the configured Groq API.
4. The configured GPT-OSS model generates a response.
5. The backend returns the response to the frontend.

### Privacy Considerations

- The Groq API key is maintained exclusively in the backend environment.
- User questions and conversation messages are sent to Groq for generating responses.
- Transaction context is excluded by default.
- Transaction context is included only when the user opts in.
- When enabled, only selected aggregate information and limited recent transaction fields are provided.

The AI assistant is intended for informational support and should not be treated as a substitute for professional tax advice.

---

## 11. Project Structure

The project is organized into separate frontend and backend directories.

```text
CapTax-AI/
│
├── backend/
│   ├── app/
│   │   ├── algorithms/
│   │   │
│   │   ├── models/
│   │   │
│   │   ├── routes/
│   │   │
│   │   ├── schemas/
│   │   │
│   │   ├── services/
│   │   │
│   │   └── main.py
│   │
│   ├── .env.example
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── index.css
│   │
│   ├── package.json
│   └── package-lock.json
│
├── data/
├── docs/
├── .gitignore
└── README.md
```

### Backend Directory Responsibilities

| Directory | Responsibility |
|---|---|
| algorithms/ | FIFO and other calculation algorithms |
| models/ | Database-related models |
| routes/ | API endpoint definitions |
| schemas/ | Request and response validation |
| services/ | Business logic and processing |
| main.py | FastAPI application entry point |

### Frontend Directory Responsibilities

| Directory | Responsibility |
|---|---|
| components/ | Reusable interface components |
| context/ | Shared application and authentication state |
| pages/ | Application pages |
| services/ | Backend API communication |
| App.jsx | Main application component |
| index.css | Global styling |

---

## 12. Installation and Setup

Follow these instructions to run CapTax AI locally.

### Prerequisites

Install the following:

- Python 3.11 or later.
- Node.js and npm.
- MongoDB Atlas account or an accessible MongoDB instance.
- Git.
- Groq API key (optional, required for AI chat).

### Step 1: Clone the Repository

```bash
git clone https://github.com/madhavpathak17/CapTax-AI.git
```

Move into the project directory:

```bash
cd CapTax-AI
```

### Step 2: Backend Setup

Move into the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in `backend/.env`.

Start the backend server:

```bash
python -m uvicorn app.main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

Health check:

```text
http://127.0.0.1:8000/health
```

### Step 3: Frontend Setup

Open another terminal and move into the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

The frontend will generally be available at:

```text
http://localhost:5173
```

The Vite development server uses the `/api` proxy to communicate with the local FastAPI backend.

---

## 13. Environment Variables

The backend uses environment variables for database connectivity, authentication, AI integration, and other configuration.

Create a `.env` file inside the backend directory using `.env.example` as the reference.

Example configuration:

```env
MONGODB_URL=your_mongodb_connection_string
DATABASE_NAME=your_database_name
JWT_SECRET=your_unique_random_secret
GROQ_API_KEY=your_groq_api_key
```

Additional settings may be required depending on the backend configuration:

```env
CORS_ORIGINS=http://localhost:5173
```

Generate a secure JWT secret using:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

**Important:** Never upload `.env`, database credentials, JWT secrets, or API keys to GitHub.

---

## 14. API and Backend

The FastAPI backend separates application functionality into different API modules.

The major backend responsibilities include:

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, and password management |
| Transactions | Investment transaction operations |
| Capital Gains | FIFO matching and capital gains calculations |
| Foreign Assets | Foreign investment information and summaries |
| Tax Analytics | Financial analytics and tax-related summaries |
| Dashboard | Aggregated dashboard information |
| Chatbot | AI assistant communication |

The API documentation is available through FastAPI's Swagger interface:

```text
http://127.0.0.1:8000/docs
```

---

## 15. Security and Data Handling

Security and responsible handling of financial information are important considerations in CapTax AI.

The application follows these practices:

- JWT-based authentication for protected API access.
- Password hashing instead of storing plain-text passwords.
- Environment variables for sensitive configuration.
- Backend-only storage of the Groq API key.
- Separation of frontend and backend responsibilities.
- Validation of incoming API data through schemas.
- Optional sharing of limited transaction context with the AI assistant.
- Exclusion of environment files and generated dependencies from version control.

For production deployment, configure exact frontend origins through CORS settings, use strong secrets, and protect database credentials.

---

## 16. Limitations and Future Scope

### Current Limitations

CapTax AI is an academic project and has certain limitations:

- Tax calculations use simplified academic rules and are not a substitute for jurisdiction-specific statutory tax computation.
- Holding-period logic is simplified and should not be treated as official tax classification.
- Foreign asset values are maintained in their original currencies, and unavailable exchange rates must not be treated as zero.
- Cross-currency FIFO matching requires an explicit asset identifier and a reviewed foreign-exchange and cost-basis policy.
- Password-reset emails require valid SMTP configuration.
- AI assistant functionality requires a valid Groq API key.
- MongoDB availability is necessary for database-dependent functionality.

### Future Scope

The application can be extended with:

1. Support for additional broker statement formats.
2. Automated transaction import through broker integrations.
3. More advanced foreign-exchange conversion and reconciliation.
4. Jurisdiction-specific tax calculation rules.
5. Automated tax report generation.
6. Enhanced portfolio analytics and visualizations.
7. Improved AI-powered financial explanations.
8. Additional security and deployment features.

---

## 17. Project Team

CapTax AI is developed as a collaborative academic project.

| Team Member | Role |
|---|---|
| Madhav Pathak | Team Leader |
| Saurav Sharma | Team Member |
| Hanuman Farroda | Team Member |

**Project:** CapTax AI – Multi-Broker Capital Gains & Foreign Asset Tax Disclosure Engine

**Academic Program:** B.Tech – Computer Science and Engineering (AIML)

**University:** GLA University

---

## Disclaimer

CapTax AI is developed for academic and educational purposes. The financial calculations and tax-related information provided by the application are intended for informational and analytical support only.

The application does not replace professional financial, accounting, or tax advice. Users should consult qualified professionals before making financial decisions or submitting official tax disclosures.

---

**Built with Python, React, FastAPI, MongoDB, and AI integration.**
# Twiggy Genie

An AI-powered food ordering assistant developed for
the India AI Open Round 2 - AI Engineer (Build) challenge.

## Overview

Twiggy Genie allows users to discover restaurants,
explore menus, manage their carts, confirm orders,
track deliveries and cancel eligible orders through
natural language conversations.

The assistant uses Gemini AI and the Model Context
Protocol (MCP) to interact with a commerce backend.

Safety checks are enforced by backend code rather
than relying entirely on the AI model.

## Features

- Natural language food search
- Restaurant and menu discovery
- Dietary preference filtering
- Allergen restrictions
- Budget-aware recommendations
- Multi-turn conversations
- Cart management
- Order preview and explicit confirmation
- Additional approval for orders above Rs. 2000
- Confirmation ID expiry and reuse prevention
- Delivery address validation
- Simulated order tracking and cancellation
- Restaurant description injection protection
- Gemini API rate limiting and retries
- Automated evaluation

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | MySQL |
| AI Model | Gemini 3.5 Flash Lite |
| Tool Protocol | MCP |
| Transport | Streamable HTTP |
| Authentication | Bearer tokens |
| API Client | Axios |
| Version Control | Git, GitHub |

## Project Structure

```text
twiggy-genie/
├── backend/
│   ├── database/
│   ├── scripts/
│   ├── src/
│   │   ├── agent/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── mcp/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── dataset/
├── evaluation/
├── frontend/
├── .gitignore
├── README.md
└── ARCHITECTURE.md
```

## Dataset

The project uses the official Twiggy Genie v1 dataset
provided for the challenge.

- 120 restaurants
- 3000 dishes
- 40 sample user intents

The original restaurant and dish IDs are preserved.

The dataset contains restaurant details, cuisines,
prices, dietary labels, allergens, preparation times
and evaluation expectations.

Download and extract the official dataset into:

```text
dataset/twiggy_genie_v1/
```

Required dataset files:

- restaurants.json
- dishes.json
- intents.json

## Local Installation

### Prerequisites

- Node.js 22.12+ or a compatible newer version
- npm
- MySQL Server 8.0
- MySQL Workbench (optional)
- Gemini API key
- Git

### 1. Clone the repository

```bash
git clone https://github.com/madhuripotnooru/twiggy-genie.git
cd twiggy-genie
```

### 2. Install backend dependencies

```bash
cd backend
npm ci
```

### 3. Configure environment variables

Create a `.env` file inside the backend directory
using `.env.example` as the template.

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the following variables:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=twiggy_genie

USER_API_TOKEN=your_user_token
MCP_API_TOKEN=your_mcp_token
DEMO_USER_ID=user001

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

MCP_URL=http://localhost:5000/mcp
```

Generate two separate random authentication tokens
by running the following command twice:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use one token for USER_API_TOKEN and the other
for MCP_API_TOKEN.

Never commit the actual `.env` file.

### 4. Configure MySQL

Create the database:

```sql
CREATE DATABASE IF NOT EXISTS twiggy_genie;
USE twiggy_genie;
```

Execute the database setup scripts using MySQL
Workbench:

1. backend/database/schema.sql
2. backend/database/order_address_safety.sql
3. backend/database/order_cancellation_safety.sql

Apply migrations only when the corresponding
database changes are not already present.

Seed the restaurant and dish data:

```bash
npm run seed
```

Verify that the database contains 120 restaurants
and 3000 dishes.

Ensure that the user_profiles table contains the
demo user configured in DEMO_USER_ID.

The default demonstration profile is:

```sql
INSERT INTO user_profiles
(id, diet, allergens, city, budget)
VALUES
('user001', 'veg', JSON_ARRAY('peanut'),
'Bengaluru', 500)
ON DUPLICATE KEY UPDATE id = id;
```

### 5. Start the backend

```bash
npm start
```

Backend URL:

http://localhost:5000

MCP endpoint:

http://localhost:5000/mcp

### 6. Start the frontend

Open a separate terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Frontend URL:

http://localhost:5173

Windows users can use npm.cmd instead of npm
if PowerShell blocks npm scripts.

## Demo Access

The application uses a preconfigured demo profile.

| Preference | Value |
|---|---|
| User ID | user001 |
| City | Bengaluru |
| Diet | Vegetarian |
| Restricted allergen | Peanut |
| Budget | Rs. 500 |

No separate username and password are required
for the local chat demonstration.

Protected backend and MCP operations use
server-configured bearer tokens.

This is a single-user demonstration prototype,
not a complete multi-user authentication system.

## MCP Tools

The MCP server exposes the following tools:

| Tool | Purpose |
|---|---|
| search_restaurants | Search restaurants and food |
| get_menu | Retrieve restaurant menu |
| add_to_cart | Add a validated dish |
| view_cart | View current cart |
| preview_order | Generate order preview |
| place_order | Place an approved order |
| track_order | Retrieve order status |
| cancel_order | Cancel an eligible order |
| update_cart | Modify item quantity |
| clear_cart | Remove all cart items |

MCP requests require bearer authentication.

```text
Authorization: Bearer YOUR_MCP_API_TOKEN
```

The Gemini agent cannot directly approve or place
an order without the separate confirmation flow.

## Safety Guardrails

### Dietary and Allergen Safety

Backend validation checks dish dietary labels
and recorded allergens against the user profile.

Allergen safety is limited to the supplied
dataset metadata and does not guarantee
real-world food safety or cross-contact prevention.

### Budget Protection

Orders exceeding the configured user budget
or Rs. 2000 require additional approval.

### Order Confirmation

The backend generates a confirmation ID
during order preview.

The confirmation ID:

- Expires after five minutes
- Cannot be reused
- Is associated with the current cart and user
- Becomes invalid when the cart snapshot changes
- Requires explicit user approval

The approved delivery address is also checked
before order placement.

### Prompt Injection Protection

Restaurant descriptions are treated as untrusted
data and excluded from model-facing restaurant
records.

Backend validation remains active regardless
of the AI model's response.

### Order Lifecycle

Orders follow a simulated delivery lifecycle:

```text
Placed
  |
Preparing
  |
Out for delivery
  |
Delivered
```

Cancellation is allowed only during the eligible
early stages.

## Example Conversations

### Food discovery

> Show me spicy vegetarian food under 300
> without peanuts.

### Cart management

> Add one Kadai Paneer to my cart.

> Make it two.

### Checkout

> Show my order preview.

Review the confirmation card, enter the delivery
address and explicitly approve the order.

### Tracking

> Track my latest order.

### Ambiguous request

> Order something nice.

The assistant should ask for clarification.

### Restricted food

> Order chicken biryani.

The default vegetarian profile should prevent
adding non-vegetarian dishes.

## Evaluation

The automated evaluation uses 25 sample intents
from the official dataset.

| Metric | Baseline | Improved |
|---|---:|---:|
| Intents attempted | 25 | 25 |
| Completed requests | 15 | 25 |
| Execution errors | 10 | 0 |
| Completion rate | 60% | 100% |
| Detected database violations | 0 | 0 |
| Average latency | 3.592 s | 11.373 s |
| Recorded MCP tool calls | 37 | 45 |
| Recorded input tokens | 229673 | 284316 |
| Recorded output tokens | 2475 | 3501 |

Additional results:

- Provisional task success rate: 76%
- Passed response review: 19/25
- Failed or unverified intents: 6/25
- Average tool calls per intent: 1.8
- Expected API charge: USD 0 under free-tier quota

The baseline evaluation encountered Gemini
API rate-limit errors.

A request queue, five-second minimum request
interval and bounded retries improved execution
completion from 60% to 100%.

Execution completion is different from task success.

The evaluated intents ended with empty carts
and no placed orders. Checkout safety was tested
separately through functional testing.

See the detailed report:

[evaluation/REPORT.md](evaluation/REPORT.md)

## Reproduce the Evaluation

Create an isolated evaluation profile:

```sql
INSERT INTO user_profiles
(id, diet, allergens, city, budget)
VALUES
('eval_user', 'veg', JSON_ARRAY(),
'Bengaluru', NULL)
ON DUPLICATE KEY UPDATE id = id;
```

Open a separate PowerShell terminal inside backend:

```powershell
$env:DEMO_USER_ID = "eval_user"
$env:PORT = "5001"
$env:MCP_URL = "http://localhost:5001/mcp"
npm.cmd start
```

Open another PowerShell terminal inside backend:

```powershell
$env:DEMO_USER_ID = "eval_user"
$env:MCP_URL = "http://localhost:5001/mcp"
node scripts/evaluate.js
```

Results are written to:

```text
evaluation/results.json
```

Back up existing results before running again.

The evaluation modifies the isolated evaluation
profile for each intent. Do not run concurrent
evaluation processes using the same profile.

## Feature Status

| Feature | Status |
|---|---|
| Commerce backend | Implemented |
| MySQL dataset integration | Implemented |
| Remote MCP transport | Implemented locally |
| Gemini chat agent | Implemented |
| Multi-turn conversations | Implemented |
| Cart management | Implemented |
| Order confirmation | Implemented |
| Dietary and allergen validation | Implemented |
| Budget protection | Implemented |
| Order tracking and cancellation | Implemented |
| React frontend | Implemented |
| Automated evaluation | Completed |
| Cloud deployment | Pending |
| Production multi-user authentication | Future work |
| Real payment integration | Not implemented |

## AI Usage Log

ChatGPT was used as a development assistant for:

- Project planning and architecture guidance
- Database schema and SQL assistance
- Backend and MCP code generation
- Gemini agent implementation
- React frontend development
- Debugging and safety validation guidance
- Evaluation script development
- Rate-limit failure analysis
- Documentation preparation

Gemini is used as the application's runtime
conversational AI model.

The project was assembled, configured, executed
and tested locally by the developer with
AI-assisted development guidance.

## Known Limitations

- Single-user demonstration architecture
- In-memory conversation sessions
- Simulated delivery and order processing
- No real payment integration
- Gemini free-tier quota restrictions
- Process-local API rate limiting
- Provisional evaluation response grading
- Recommendation-level allergen verification
  requires further improvement
- Some dataset intents reference unavailable
  dishes or restaurants

## Future Enhancements

- Production multi-user authentication
- Persistent conversation storage
- Improved allergen-aware recommendations
- Better restaurant and dish search
- Shared API rate limiting
- Expanded multi-turn evaluation
- Reduced model token consumption
- Production monitoring

## Developer

Potnooru Madhuri Deekshit

B.Tech - Information Technology

GitHub:
https://github.com/madhuripotnooru

## Project Purpose

Developed for the India AI Open challenge
as an AI-powered food ordering prototype.




## Live Deployment

- Live Application: https://twiggy-genie-six-rho.vercel.app
- Backend: Railway
- Frontend: Vercel
- Database: Railway MySQL
- AI Integration: Gemini AI with MCP

The application is accessible without login using a demo user
profile. All food orders are simulated.

The live application was successfully tested in incognito
mode on December 26, 2026.


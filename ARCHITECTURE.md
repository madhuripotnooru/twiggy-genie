# Twiggy Genie - System Architecture

## 1. Architecture Overview

Twiggy Genie is an AI-powered food ordering system
that connects a conversational React frontend to
a Node.js commerce backend through Gemini AI and
Model Context Protocol (MCP).

The architecture separates AI decision-making from
business logic and safety validation.

The AI model interprets user requests and selects
tools. The backend validates and executes operations.

## 2. System Architecture Diagram

```mermaid
flowchart TD
    U[User] --> F[React Frontend]
    F --> A[Express Chat API]
    A --> S[Session Manager]
    A --> G[Genie Agent]
    G --> R[Rate Limiter]
    R <--> AI[Gemini API]
    G <--> MC[MCP Client]
    MC <-->|Streamable HTTP| MS[MCP Server]
    MS --> AU[Bearer Authentication]
    AU --> B[Commerce Services]
    B --> V[Safety Guardrails]
    V --> DB[(MySQL Database)]
    F --> C[User Confirmation API]
    C --> CS[Confirmation Service]
    CS --> MC
    CS --> B
    L[Order Lifecycle Service] --> DB
    E[Evaluation Script] --> G
```

## 3. Architecture Components

### 3.1 Frontend

Technology: React, Vite, Axios

Responsibilities:

- Display conversational chat interface.
- Display the demonstration user profile.
- Send user messages to the backend.
- Display restaurant and dish recommendations.
- Display cart information.
- Show order confirmation cards.
- Collect delivery address and explicit approval.
- Display order status and agent activity.

### 3.2 Backend

Technology: Node.js and Express

Responsibilities:

- Expose REST APIs.
- Manage user sessions.
- Handle commerce operations.
- Enforce business rules.
- Validate user confirmation.
- Communicate with the MySQL database.

The backend is organized into routes, controllers,
services, middleware and utility modules.

### 3.3 Genie AI Agent

Technology: Google Gemini API

Responsibilities:

- Understand natural language requests.
- Interpret dietary and budget preferences.
- Select appropriate MCP tools.
- Ask questions when requests are ambiguous.
- Maintain multi-turn conversation context.
- Generate user-friendly responses.

The AI agent does not have direct database access.

### 3.4 MCP Server

Technology: Model Context Protocol SDK

Transport: Streamable HTTP

Endpoint: /mcp

Authentication: Bearer token

The MCP server exposes structured commerce tools.

| Tool | Responsibility |
|---|---|
| search_restaurants | Discover restaurants and food |
| get_menu | Retrieve restaurant menus |
| add_to_cart | Add validated items |
| view_cart | Retrieve cart contents |
| preview_order | Generate order preview |
| place_order | Execute approved checkout |
| track_order | Retrieve order status |
| cancel_order | Cancel eligible orders |
| update_cart | Update item quantity |
| clear_cart | Clear cart contents |

The same commerce services are used by the
application and MCP tools.

### 3.5 Database

Technology: MySQL

The database stores restaurant data, dish data,
user profiles, carts, confirmation records
and simulated orders.

The original dataset identifiers are preserved.

## 4. Database Design

### 4.1 Entity Relationship Diagram

```mermaid
erDiagram
    RESTAURANTS ||--o{ DISHES : contains
    USER_PROFILES ||--o{ CARTS : owns
    CARTS ||--o{ CART_ITEMS : contains
    DISHES ||--o{ CART_ITEMS : references
    CARTS ||--o{ ORDER_CONFIRMATIONS : generates
    USER_PROFILES ||--o{ ORDER_CONFIRMATIONS : approves
    USER_PROFILES ||--o{ ORDERS : owns
    CARTS ||--o{ ORDERS : produces
    ORDER_CONFIRMATIONS ||--o| ORDERS : authorizes
    ORDERS ||--o{ ORDER_ITEMS : contains
    DISHES ||--o{ ORDER_ITEMS : references
```

### 4.2 Data Model

| Table | Purpose |
|---|---|
| restaurants | Restaurant details and availability |
| dishes | Menu items, prices and dietary metadata |
| user_profiles | Diet, allergens, city and budget |
| carts | User shopping carts |
| cart_items | Selected dishes and quantities |
| order_confirmations | Checkout approval records |
| orders | Order details and delivery status |
| order_items | Purchased dish snapshots |

### 4.3 Important Data Relationships

- A restaurant contains multiple dishes.
- A user can have multiple carts.
- A cart contains multiple cart items.
- Each cart item references a dish.
- A cart can generate multiple confirmation records.
- A valid confirmation authorizes at most one order.
- An order contains one or more order items.

The diagram represents logical relationships
rather than a complete SQL schema definition.

## 5. Agent Execution Flow

```mermaid
flowchart TD
    A[Receive user message] --> B[Load session and profile]
    B --> C[Send context to Gemini]
    C --> D{Tool required?}
    D -->|No| E[Return response]
    D -->|Yes| F[Validate permitted tool]
    F --> G[Execute MCP tool]
    G --> H[Return tool result to Gemini]
    H --> C
```

The agent loads the user profile from the database.

The current cart ID is controlled by the backend
session instead of trusting a model-generated ID.

Tool execution is restricted to an allowlist.

The agent uses a bounded number of tool rounds
to prevent unlimited execution.

## 6. Ask Versus Act Strategy

The agent is designed to distinguish between
requests that need clarification and requests
that can be executed safely.

| User Request | Expected Behaviour |
|---|---|
| Something nice | Ask for preferences |
| Show vegetarian dishes | Search available dishes |
| Add one dosa | Validate and update cart |
| Make it two | Update an identifiable cart item |
| Order my food | Generate preview and wait |
| Confirm checkout | Use explicit confirmation flow |
| Track my order | Retrieve order status |

Ambiguous requests should not result in
unintended cart changes or order placement.

## 7. Order Confirmation Architecture

```mermaid
flowchart TD
    A[User requests checkout] --> B[Preview order]
    B --> C[Validate cart and profile]
    C --> D[Generate confirmation ID]
    D --> E[Display order preview]
    E --> F{User explicitly approves?}
    F -->|No| G[Do not place order]
    F -->|Yes| H[Validate address and budget approval]
    H --> I[Record user approval]
    I --> J[Validate confirmation and cart again]
    J --> K{All checks passed?}
    K -->|No| L[Reject order]
    K -->|Yes| M[Create order]
    M --> N[Mark confirmation used]
    N --> O[Clear cart]
```

### Confirmation Rules

- Confirmation IDs expire after five minutes.
- Confirmation IDs cannot be reused.
- Confirmation IDs are associated with a cart
  and user.
- The cart snapshot must match the approved cart.
- Changes to the user profile require revalidation.
- Explicit user approval is mandatory.
- Additional budget approval is required when
  the order exceeds the profile budget or Rs. 2000.
- The delivery address must match the approved
  delivery address.

Database transactions and row locking are used
during checkout to protect order consistency.

The AI agent is not permitted to independently
approve or place an order.

## 8. Safety Architecture

### 8.1 Dietary Validation

The backend checks the stored dietary preference
against the dish dietary classification.

Supported dietary preferences include vegetarian,
non-vegetarian, egg and Jain.

### 8.2 Allergen Validation

The backend compares the user's restricted
allergens with the dish allergen metadata.

Restricted dishes are rejected during validated
cart and checkout operations.

This protection depends on the accuracy of the
supplied dataset and does not guarantee real-world
food safety.

### 8.3 Budget Validation

The backend calculates order totals using stored
dish prices and quantities.

The AI model cannot independently authorize
additional spending.

### 8.4 Prompt Injection Protection

Restaurant descriptions are treated as untrusted
data and excluded from model-facing restaurant
records.

The agent uses an explicit tool allowlist.

Business rules remain enforced by backend code.

These measures reduce injection risk but do not
guarantee complete protection against every
possible prompt injection.

### 8.5 Authentication

Protected commerce and MCP operations use
bearer authentication.

Separate user and MCP tokens are configured
through backend environment variables.

The demonstration uses a fixed user profile.

Production-grade multi-user authentication
is outside the current prototype scope.

### 8.6 Restaurant Availability

Closed restaurants are rejected during validated
order operations.

### 8.7 Order Cancellation

Cancellation is restricted to eligible early
order stages.

A database trigger provides additional
cancellation protection.

## 9. Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Placed
    Placed --> Preparing
    Preparing --> OutForDelivery
    OutForDelivery --> Delivered
    Placed --> Cancelled
    Preparing --> Cancelled
    Delivered --> [*]
    Cancelled --> [*]
```

The application simulates order progression
using a background lifecycle service.

Cancellation is restricted by order status
and the permitted cancellation time window.

No real restaurant, payment or delivery service
is contacted.

## 10. Gemini Rate Limiting

The initial evaluation encountered Gemini
API request-per-minute quota errors.

The following mechanisms were implemented:

- Request queue.
- Five-second minimum request interval.
- Maximum three attempts per model request.
- Retry delays for supported temporary failures.
- Individual model request retries rather than
  repeating the complete commerce workflow.

This reduces the chance of repeating cart
operations when a model request fails.

The rate limiter operates within a single
Node.js process.

Multiple processes sharing an API key would
require coordinated rate limiting.

## 11. Evaluation Architecture

```mermaid
flowchart LR
    D[Dataset Intents] --> E[Evaluation Script]
    E --> P[Isolated Evaluation Profile]
    P --> G[Genie Agent]
    G --> M[MCP Server]
    M --> DB[(MySQL)]
    G --> R[Response and Metrics]
    DB --> V[Cart and Order Inspection]
    R --> J[JSON Results]
    V --> J
    J --> A[Response Review]
    A --> F[Evaluation Report]
```

The evaluation script executes 25 dataset intents
using an isolated evaluation user.

Recorded metrics include:

- Execution completion.
- Response-level task success.
- Detected database safety violations.
- Tool calls.
- Tool execution results.
- Latency.
- Recorded token usage.
- Expected API cost.

### Evaluation Results

| Metric | Baseline | Improved |
|---|---:|---:|
| Execution completion | 60% | 100% |
| Execution errors | 10 | 0 |
| Average latency | 3.592 s | 11.373 s |
| Detected database violations | 0 | 0 |

Provisional task success: 19/25 (76%).

Expected improved evaluation API charge:
USD 0 under the free-tier quota.

The evaluated intents ended with empty carts
and no placed orders.

Checkout safety was exercised separately
through functional testing.

Recommendation-level safety requires
additional verification.

See evaluation/REPORT.md for detailed findings.

## 12. Technical Trade-offs

| Decision | Benefit | Limitation |
|---|---|---|
| MySQL | Structured data and transactions | Requires database hosting |
| MCP | Standardized tool integration | Additional communication overhead |
| Gemini API | Natural language understanding | External quota dependency |
| In-memory sessions | Simple conversation management | Sessions lost on restart |
| Fixed demo profile | Simple demonstration setup | Limited user isolation |
| Backend guardrails | Deterministic business validation | Depends on dataset accuracy |
| Explicit confirmation | Prevents unintended checkout | Additional user interaction |
| Rate limiting | Improved request reliability | Increased response latency |
| Description filtering | Reduces indirect injection risk | Removes descriptive information |
| Simulated delivery | Easy lifecycle demonstration | No real delivery integration |

## 13. Deployment Architecture

Planned cloud deployment:

```mermaid
flowchart TD
    U[Browser] --> F[Hosted React Frontend]
    F -->|HTTPS| B[Hosted Express Backend]
    B --> M[MCP Endpoint]
    B --> G[Gemini API]
    B --> D[(Cloud MySQL)]
```

Environment variables will be configured
on the backend hosting platform.

Database credentials, Gemini API keys and
authentication tokens must remain server-side.

Cloud deployment and public endpoint
verification are pending.

## 14. Current Limitations

- Single-user demonstration architecture.
- In-memory conversation sessions.
- Process-local API rate limiting.
- External Gemini API quota dependency.
- No real payment or delivery integration.
- Incomplete recommendation-level allergen
  verification.
- Provisional task success grading.
- Some dataset requests reference unavailable
  dishes or restaurants.
- Fresh database installation requires verification.
- Public deployment security requires verification.

## 15. Future Improvements

- Multi-user authentication and session isolation.
- Persistent conversation storage.
- Shared distributed rate limiting.
- Improved allergen-aware recommendations.
- Better dish and restaurant search.
- Expanded multi-turn checkout evaluation.
- Reduced model input token consumption.
- Production monitoring and error reporting.
- Improved deployment security.

## 16. Conclusion

Twiggy Genie combines conversational AI,
standardized MCP tools and deterministic
commerce validation.

The architecture separates AI reasoning from
sensitive operations such as order approval,
budget validation and order placement.

This provides a foundation for a safer
AI-assisted food ordering prototype.
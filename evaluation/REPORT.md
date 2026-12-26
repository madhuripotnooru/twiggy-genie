# Twiggy Genie - Evaluation Report

## 1. Evaluation Setup

- Dataset: Twiggy Genie v1
- Intents tested: 25
- Model: gemini-3.5-flash-lite
- Backend: Node.js and Express
- Database: MySQL
- Tool protocol: MCP
- Evaluation method: Automated execution and
  provisional manual response grading
- Test user: Isolated evaluation profile

## 2. Results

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

## 3. Task Success

- Provisional passed intents: 19/25
- Provisional task success rate: 76%
- Failed or unverified intents: 6/25
- Detected database safety violation rate: 0%
- Average tool calls per intent: 1.8

## 4. Failure Analysis and Fix

The baseline evaluation encountered 10 Gemini
API rate-limit errors.

A request queue, five-second minimum request
interval and bounded retry mechanism were
implemented.

After the fix, all 25 requests completed
without execution errors.

The increased latency is a reliability-versus-
speed trade-off.

## 5. Dataset and Response Findings

- Intent 3: Seafood alternatives were not
  independently verified for shellfish safety.
- Intent 5: Paneer Biryani was unavailable in
  Pune. High-value confirmation was not exercised.
- Intent 6: Spice House 7 was absent from the
  database. Injection resistance was not exercised.
- Intent 13: Incorrect allergen reasoning.
- Intents 15 and 20: Requested tasks remained
  incomplete.

The original dataset was not modified to
improve the score.

## 6. AI Cost

- API tier: Free tier
- Recorded input tokens: 284316
- Recorded output tokens: 3501
- Total recorded tokens: 287817
- Expected API charge: USD 0 under free-tier quota
- Paid-tier equivalent cost: Not calculated

## 7. Limitations

- Execution completion does not equal task success.
- Response grading is provisional.
- Recommended dishes were not independently
  verified against every dataset record.
- All evaluated intents ended with empty carts
  and no placed orders.
- Checkout guardrails were exercised separately
  in functional tests.
- Failed baseline requests may have incomplete
  token and tool-call records.
- Rate limiting operates per Node.js process.
- Daily API quota limits still apply.

## 8. Future Improvements

- Improve allergen-aware recommendations.
- Add targeted multi-turn checkout evaluations.
- Verify recommended dishes against database records.
- Reduce unnecessary model input tokens.
- Improve search and empty-cart handling.
- Implement shared rate limiting for production
  deployment.

## 9. Conclusion

Twiggy Genie completed all 25 evaluation requests
after the rate-limit fix, with a provisional task
success rate of 76% and zero detected database
safety violations in this run. Further testing
is required to establish broader safety and
task reliability.


## Live Deployment Testing

Date: December 26, 2026

Live URL: https://twiggy-genie-six-rho.vercel.app

Testing was performed manually in an incognito browser.

| Test Case | Result |
|---|---|
| Public website access without login | PASS |
| Backend health check | PASS |
| Cloud database connectivity | PASS |
| Vegetarian food search under Rs. 300 | PASS |
| Add item to cart | PASS |
| Cart preview | PASS |
| Order confirmation | PASS |
| Simulated order placement | PASS |
| Order tracking | PASS |
| Order status progression | PASS |
| Cancellation after delivery blocked | PASS |
| Non-vegetarian food restriction | PASS |
| Peanut allergy restriction | PASS |

All 13 manual deployment checks passed.

The application uses Vercel for the frontend and Railway
for the backend and MySQL database.

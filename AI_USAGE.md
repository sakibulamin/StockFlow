# AI Usage Disclosure — StockFlow

AI assistance was used during planning, implementation review and test design. The submitted application is plain HTML5, CSS3 and Vanilla JavaScript, as required by the assessment. AI output was reviewed and adapted; it should not be treated as automatically correct.

## 1. Meaningful prompts used

1. “Design a modular folder structure for a responsive inventory and order management app using only HTML, CSS, Vanilla JavaScript and LocalStorage. Do not use a frontend framework.”
2. “Implement order creation so all requested lines are validated before any stock changes; reject insufficient stock without partial deductions.”
3. “Implement cancellation so stock is restored exactly once, including protection against repeated cancellation.”
4. “Review the status transition rules: Completed must not return to Pending or Processing, and Cancelled orders must remain immutable.”
5. “Create domain-level tests for stock deduction, insufficient stock, cancellation idempotency, non-negative inventory and unique SKU validation.”
6. “Review the dashboard calculations and make sure revenue is based on completed orders only and all metrics are derived from LocalStorage data.”
7. “Prepare an AI usage disclosure, README setup guide and Git/deployment instructions for a static Vanilla JavaScript assessment.”

## 2. Examples of AI-generated code used

- A `createOrder` domain function that validates customer information, line quantities, product existence and stock availability before deducting inventory.
- A `cancelOrder` function with a `stockRestored` guard to prevent duplicate restoration.
- Product validation for unique SKUs, positive prices, non-negative stock and integer thresholds.
- LocalStorage read/write helpers and seeded fictional demo data.
- Node test cases for important inventory and order invariants.

## 3. Modifications and engineering decisions

- Kept all business rules in `js/domain.js`, separate from UI event handling in `js/app.js`.
- Used a validation-first, two-pass order flow so an invalid line cannot leave earlier lines partially deducted.
- Added a `stockRestored` flag and reversed sold-unit counts when an order is cancelled.
- Added stock history and inventory activity records for stock changes made through product editing as well as the inventory adjustment form.
- Used `.test` email addresses and fictional store data; no real customer data or credentials are included.
- Added defensive LocalStorage parsing and a visible warning if persistence fails.

## 4. How generated code was tested

- Automated domain tests are provided in `tests/domain.test.js`; run `npm test`.
- Manual browser test checklist:
  - Create a product, refresh, and confirm it remains.
  - Try duplicate SKU (including different letter casing), negative stock, fractional stock and zero/negative price; confirm validation blocks them.
  - Search, filter and sort the product table.
  - Increase stock, decrease stock, and attempt to reduce below zero.
  - Create an order with enough stock and confirm the stock decreases.
  - Create an order with insufficient stock and confirm no stock changes and no order is added.
  - Cancel a Pending/Processing order and confirm stock restores once; attempt a second cancellation.
  - Complete an order and try to move it back to Pending; confirm the transition is rejected.
  - Confirm dashboard metrics, stock alerts, activity log and CSV exports update.
  - Test responsive layout and dark mode at desktop, tablet and mobile widths.

## 5. Example of an incorrect AI suggestion and handling

An early implementation pattern can be to deduct stock as each order line is processed, then throw an error if a later line has insufficient stock. That can leave earlier products deducted even though the order was never created. This is incorrect for the assessment's business rules. The final implementation first validates every line and aggregate quantity, and only then mutates stock. The test “insufficient stock rejects order without partial deduction” verifies this behavior.

## 6. Human review responsibility

The developer must run the test suite and the manual checklist in the target browser, inspect the generated CSV files, and understand the order/inventory functions before submission. AI assistance does not replace testing or technical interview preparation.

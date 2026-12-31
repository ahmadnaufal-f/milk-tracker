# Milk Pump Wrapped 2026

## Experience

Place a compact invitation above the History date picker. Opening it keeps the selected day intact. Use a full-screen dialog with left and right tap zones, arrow key navigation, a step indicator and an always available close button. During 2026 label the recap as a year in progress. Keep it available after December.

1. Open with the number of distinct days logged and the total session count.
2. Show total milk in liters, its equivalent in 19-liter gallons and a January–December bar chart with exact monthly values available to screen readers.
3. Show the busiest local day, highest total milk volume in a local day and largest single pump with their dates. Use the earliest date for ties. When no positive volume is recorded, show a message in place of the volume record.
4. Show cumulative hours and minutes and a thank you for the time spent.
5. Combine the totals, monthly chart and dated records on one shareable slide. Keep individual records in mL.

Show a loading message, a gentle empty state, a retry on read failure and a warning when cached results may be incomplete.

## Sharing

Prepare the visible slide as a PNG in memory. Exclude controls, the underlying history and account information. Share opens the device share sheet for a user-selected destination. Browsers without file sharing download the PNG instead. Cancelling leaves the slide open.

## Data

Read the current guest or signed-in user's existing sessions only while the dialog is mounted. Query ISO startedAt values from local January 1, 2026 inclusive to local January 1, 2027 exclusive. Group by the local start date, including sessions crossing midnight. Exclude future starts. Recompute on snapshots, including edits and deletions.

Derive an in-memory summary with session count, distinct day count, busiest day (date and session count), biggest milk day and largest pump (each with date and mL), total minutes, total mL and twelve monthly mL totals in calendar order. No new Firestore documents, permissions or AI calls. Test year boundaries, same-day logs, missing months, offline updates and dialog navigation.

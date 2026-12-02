# Battery Box date ranges — v1.105.0

## 1. BOM Inventory Apps Script (once)
BOM Inventory Sheet → Extensions → Apps Script → paste `gas/BatteryBoxAPI.gs` over Code.gs → Save →
Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy (same /exec link).
Until this is done, the new date pickers still show on screen, but emails and the print log ignore them and send the last 30 days.

## 2. Files in this release
- `js/batterybox.js` — From / To ranges on Shipments, Receiving history and Reports
- `gas/BatteryBoxAPI.gs` — v4.2, `from` / `to` on `report` and `printLog`
- `index.html` — version 1.105.0, batterybox.js cache-buster
- `service-worker.js` — cache v1-105-0
- `CHANGELOG.md`, `REDEPLOY_NOTES.md` — docs

Hard refresh after it's live; on phones close and reopen the app once with signal.

# Google Apps Script Backend Setup

1. Open your Google Sheet:
   `https://docs.google.com/spreadsheets/d/1mS7KBCBjfN5RtTFilhwHaw5IW-LiIpqMWAxpY_KrysU/edit`
2. Go to **Extensions → Apps Script**.
3. Replace any existing code in `Code.gs` with the contents of `apps-script/Code.gs`.
4. Click **Save** (`Ctrl+S`), then run `setupSheets` once from the top toolbar to initialize the 6 tabs (`Quick_Capture`, `To_Be_Schedule`, `Waiting_List`, `Some_Day`, `Delegation`, `Scheduled_Tasks`).
5. Click **Deploy → New deployment**:
   - **Select type:** Web app
   - **Execute as:** Me
   - **Who has access:** Anyone
6. Copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
7. Paste that URL into **Settings → Google Sheet Sync** inside the TaskFlow app (or set `VITE_GAS_API_URL` in `.env`).

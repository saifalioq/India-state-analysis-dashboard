# India State Analysis Dashboard

An interactive full-stack geospatial and statistical dashboard for exploring all **36 Indian States and Union Territories** — featuring real-world population projections, gender ratios, **Composite SEDI 2025–26** education rankings, literacy rates, NCRB crime statistics, FY 2025–26 state budgets, current Chief Ministers, official areas, district counts, 5-year trends, and iconic state landmarks.

> Designed to run seamlessly both on **XAMPP (PHP + MySQL)** and as a static site on **GitHub Pages** (automatic fallback to `data/states_data.json`).

---

## Features

| Module | What It Offers |
| :--- | :--- |
| **Dashboard** | Interactive 36-state India GeoJSON map (5-tier population choropleth), Top 5 KPI cards, state landmark card with photo & caption, **More State Information** (Crime, Murder, Budget, Chief Minister, Total Districts, Villages, Area, State Code, **State Rank / SEDI 2025–26**), Population Trend line chart (2022–2026), Gender Ratio doughnut chart, Crime Statistics bar chart, and View Details modal. |
| **Analysis** | 4 highlight KPIs (#1 SEDI, Highest Literacy, Largest Budget, Avg SEDI), Region filter, Chart Metric switcher, live search, Top 10 States bar chart, Regional Average horizontal bar chart, sortable 36-state SEDI table (click any row to open on Map), and CSV export. |
| **Comparison** | Side-by-side **State A vs State B** selector with instant Swap (`⇄`), dual landmark profile cards, grouped Performance Comparison bar chart (0–100 scale), dual 5-year Population Trend line chart, and head-to-head metrics table with winner highlighting. |
| **Reports** | One-click CSV downloads (Master, SEDI 2025–26, Crime, Economy), custom Report Scope & Type builder, live preview sheet with summary strip, and **CSV / JSON / Print PDF** exports. |
| **About** | Project summary, 3 live summary cards (States & UTs, Total Districts, India Population), data transparency note, and developer footer with LinkedIn & GitHub links. |

---

## Project Structure

```text
India_District_Analytics_Web/
├── index.html                  # Main SPA layout (all 5 views)
├── .nojekyll                   # Ensures clean GitHub Pages asset serving
├── css/
│   └── style.css               # Dark navy glassmorphism theme + print styles
├── js/
│   └── app.js                  # Map, charts, filters, exports, API + JSON loader
├── api/
│   ├── db.php                  # MySQL PDO connection helper
│   └── get_state.php           # REST API (all states + single state + 5-yr trend)
├── data/
│   ├── india_states.geojson    # 36 official State/UT boundary polygons (~80 KB)
│   └── states_data.json        # Static snapshot for GitHub Pages (~37 KB)
├── assets/
│   ├── ashoka_emblem.jpg       # Sidebar & About emblem
│   ├── sidebar_monument.jpg    # Sidebar golden monument illustration
│   └── states/IN-*.jpg         # 36 iconic state/UT landmark photos
├── sql/
│   └── schema_and_sample.sql   # Clean MySQL schema + 36-state dataset backup
└── README.md
```

---

## Run Locally (XAMPP + MySQL)

1. Copy or keep the folder inside `C:\xampp\htdocs\India_District_Analytics_Web`.
2. Start **Apache** and **MySQL** in XAMPP Control Panel.
3. Open **phpMyAdmin** and import `sql/schema_and_sample.sql` (creates database `india_state_analytics` with 3 tables: `national_summary`, `states`, `state_yearly_metrics`).
4. Verify credentials in `api/db.php` (defaults: `127.0.0.1`, port `3307`, user `root`, empty password `''`; adjust port to `3306` if your MySQL uses the default port).
5. Open in browser:
   ```
   http://localhost/India_District_Analytics_Web/
   ```

---

## Deploy on GitHub Pages

Because `js/app.js` automatically falls back to `data/states_data.json` when PHP/MySQL is unavailable, all 5 tabs work on GitHub Pages with zero backend required:

```bash
git init
git add .
git commit -m "Initial commit: India State Analysis Dashboard"
git branch -M main
git remote add origin https://github.com/saifalioq/india-state-analysis-dashboard.git
git push -u origin main
```

Then in your GitHub repository: **Settings → Pages → Branch: `main` / `/ (root)` → Save**.

Your live site will be available at:
`https://saifalioq.github.io/india-state-analysis-dashboard/`

---

## Data Sources & Transparency

- **Population Projections (2026):** MoHFW / National Commission on Population (`2011–2036` report)
- **Composite SEDI 2025–26 Rankings:** School Education Development Index — Prof. Arun C. Mehta (*educationforallinindia.com*)
- **Literacy / Education Rate (%):** Periodic Labour Force Survey (PLFS) / MoSPI (Age 7+)
- **Crime Statistics:** National Crime Records Bureau (NCRB) — *Crime in India*
- **State Budgets (FY 2025–26):** PRS India / State Finance Departments
- **Villages:** Census 2011
- **Boundaries & Photos:** `udit-001/india-maps-data` GeoJSON & Wikimedia Commons

> *Note:* Headline state figures (population projections, SEDI 2025–26 rankings, PLFS literacy, FY 2025–26 budgets, Census villages, 2026 Chief Ministers, official area & district counts) reflect published sources. Certain sub-metrics (state rape/murder rates, GDP/HDI/healthcare indices, and 2022–2025 trend backcasts) are derived estimates for visualization.

---

## Author

**Saif Syed**
- LinkedIn: [linkedin.com/in/saif-syed-35239a406](https://www.linkedin.com/in/saif-syed-35239a406/)
- GitHub: [github.com/saifalioq](https://github.com/saifalioq)

© 2026 Saif Syed. All Rights Reserved.

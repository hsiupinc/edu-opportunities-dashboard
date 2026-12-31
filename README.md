# EduPulse — Personal Opportunities Dashboard

A free, zero-dependency dashboard for tracking **college scholarships**, **summer camps**, and **educational websites**.

## Features
- **Category tabs:** Scholarships, Summer Camps, Educational Websites, and Saved Bookmarks
- **Deadline countdowns:** Highlights items closing within 30 days and optionally hides expired deadlines
- **Search & sort:** Filter by keyword/tag and sort by deadline, title, or category
- **Browser bookmarks:** Saved items persist in `localStorage` with no backend needed
- **Free auto-updates:** `scripts/update_feed.py` pulls enabled RSS/Atom feeds from `data/sources.json` and merges new entries into `data/opportunities.json`

## 1. Run Locally (Right Now)
Because the dashboard fetches `data/opportunities.json`, serve the folder with any local static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## 2. Host for Free on GitHub Pages + GitHub Actions
1. Create a new repository on GitHub and push this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial EduPulse dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In your GitHub repo, go to **Settings → Pages**:
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**.
   - Select **Branch: `main`** and **`/ (root)`**, then click **Save**.
   - Your dashboard will be live at `https://<your-username>.github.io/<your-repo>/`.
3. Automated daily updates:
   - Go to **Actions** in your GitHub repo to verify the **Update Opportunities Feed** workflow is enabled.
   - It runs daily at `08:00 UTC` (or anytime you click **Run workflow**).

## 3. Customize Your Sources
- **Manual items:** Add or edit entries directly in `data/opportunities.json`.
- **RSS/Atom feeds:** Add feeds to `data/sources.json` with `"enabled": true`.

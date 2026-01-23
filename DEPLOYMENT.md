# Deployment Guide for Resume Genius

This guide explains how to deploy your application to **Render (Backend)** and **Vercel (Frontend)**, and how to set up **Google AdSense**.

## Prerequisites
- GitHub Account (Code pushed to repository)
- [Render](https://render.com) Account
- [Vercel](https://vercel.com) Account
- [Google AdSense](https://adsense.google.com) Account

---

## Part 1: Backend Deployment (Render)

1.  **Log in to Render** and click **New +** -> **Web Service**.
2.  Connect your GitHub repository.
3.  Choose the **backend** directory if asked, or just select the repo.
4.  Render should detect `render.yaml` or use these settings:
    *   **Runtime:** Python 3
    *   **Build Command:** `pip install -r requirements.txt`
    *   **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
5.  **Environment Variables:**
    Add the following variables (copy values from your `.env` file):
    *   `MONGO_URL`
    *   `GEMINI_API_KEY`
    *   `RAPIDAPI_KEY`
    *   `JWT_SECRET_KEY`
    *   `GOOGLE_CLIENT_ID`
    *   `PYTHON_VERSION` (Set to `3.11.0`)

6.  Click **Deploy Web Service**.
7.  **Copy the Backend URL** (e.g., `https://resume-genius-backend.onrender.com`) once deployed.

---

## Part 2: Frontend Deployment (Vercel)

1.  **Log in to Vercel** and click **Add New...** -> **Project**.
2.  Import your GitHub repository.
3.  **Framework Preset:** Create React App.
4.  **Root Directory:** Click "Edit" and select `frontend`.
5.  **Environment Variables:**
    *   **Name:** `REACT_APP_BACKEND_URL`
    *   **Value:** Paste your Render Backend URL (no trailing slash, e.g., `https://resume-genius-backend.onrender.com`)
6.  Click **Deploy**.

---

## Part 3: Google AdSense Setup

1.  **Sign up/Log in** to [Google AdSense](https://adsense.google.com).
2.  **Add Site:** Enter your deployed Vercel frontend URL (e.g., `resume-genius.vercel.app`).
3.  **Get Publisher ID:**
    *   Find your Publisher ID (starts with `ca-pub-`).
    *   **Update Code:**
        *   Open `frontend/public/index.html`.
        *   Replace `ca-pub-XXXXXXXXXXXXXXXX` with your ID.
        *   Open `frontend/src/components/AdSenseBanner.jsx`.
        *   Replace `ca-pub-XXXXXXXXXXXXXXXX` with your ID.
4.  **Ad Units:**
    *   Create new "Display Ad" units in AdSense dashboard.
    *   Get the `data-ad-slot` ID.
    *   Use the component in your pages:
        ```jsx
        <AdSenseBanner slotId="YOUR_SLOT_ID" />
        ```

### Important Notes
- **Review Time:** Google reviews your site before showing ads. This can take a few days to 2 weeks.
- **Empty Spaces:** Ad blocks will be empty/invisible until your account is approved.
- **Auto Ads:** If you enable "Auto Ads" in AdSense settings, Google will automatically place ads for you without needing the `AdSenseBanner` component.

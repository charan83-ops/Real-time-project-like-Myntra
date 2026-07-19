# Project Deployment Guide for Internship Submission

This document outlines the step-by-step instructions to deploy your backend services to **Render**, host your frontend interface on **Vercel**, and link them together to obtain your submission URLs.

---

## 1. Backend Deployment (Render)

Render is a premium cloud service provider where you can host your Node.js/Express backend server for free.

### Step 1: Sign Up / Sign In
Go to [Render](https://render.com) and sign in using your GitHub account.

### Step 2: Create a New Web Service
1. Click the **"New"** button in the dashboard and select **"Web Service"**.
2. Connect your GitHub repository: `charan83-ops/Real-time-project-like-Myntra`.

### Step 3: Configure Settings
Set the following options precisely:
* **Name:** `myntra-clone-backend`
* **Region:** Choose the region closest to you (e.g., Singapore).
* **Branch:** `main`
* **Root Directory:** `backend` *(CRITICAL: This tells Render to compile and run the backend folder only, ignoring root configurations)*
* **Runtime:** `Node`
* **Build Command:** `npm install`
* **Start Command:** `npm run start`

### Step 4: Configure Environment Variables
Click on the **"Environment"** tab and add the following keys:
1. `PORT` = `5000`
2. `MONGODB_URI` = `mongodb+srv://<username>:<password>@cluster0.mongodb.net/myntra_clone` *(Insert your MongoDB Atlas connection string)*
3. `WEBHOOK_SECRET` = `my_webhook_secret_key`

### Step 5: Deploy
Click **"Deploy Web Service"**. Render will install dependencies and start the server. 
* Copy your live backend link once the status turns green (e.g. `https://myntra-clone-backend.onrender.com`).

---

## 2. Link Frontend to Live Backend

Once your backend is live on Render, you must configure the frontend to talk to it.

### Step 1: Edit `api.ts`
Open `src/utils/api.ts` and set the `DEPLOYED_BACKEND_URL` variable at the top to your Render URL:
```typescript
const DEPLOYED_BACKEND_URL = 'https://myntra-clone-backend.onrender.com';
```

### Step 2: Push Updates to GitHub
Commit this change and push it to update your repository:
```bash
git add src/utils/api.ts
git commit -m "chore: point api client to live Render backend url"
git push origin main
```

---

## 3. Frontend Web Deployment (Vercel)

Vercel will host the web-compiled version of your React Native Expo app.

### Step 1: Sign Up / Sign In
Go to [Vercel](https://vercel.com) and log in using your GitHub account.

### Step 2: Import Project
1. Click **"Add New"** > **"Project"** in the Vercel dashboard.
2. Select your repository: `charan83-ops/Real-time-project-like-Myntra` and click **"Import"**.

### Step 3: Configure Project Build Settings
Configure Vercel as follows:
* **Framework Preset:** `Other` (or `Expo` if available)
* **Root Directory:** Keep as root `.` (Leave empty/default)
* **Build Command:** `npx expo export --platform web`
* **Output Directory:** `dist`

### Step 4: Deploy
Click **"Deploy"**. Vercel will install packages, execute the static web compile, and serve your app.
* Copy your live website URL (e.g., `https://myntra-clone-frontend.vercel.app`).

---

## 4. Final Verification
* Open your Vercel frontend URL.
* Navigate to the **Orders** tab and click **"Seed Mock Order History"**.
* Navigate to the **Theme** tab and click different color cards. 
* Verify that database queries execute successfully and the logs record correctly on your MongoDB Atlas dashboard.

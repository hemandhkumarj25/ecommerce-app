# Deployment Guide

This guide deploys the app on three free hosting services:

| Part | Service | You get |
|---|---|---|
| Database | **MongoDB Atlas** (free M0 cluster) | `MONGO_URI` connection string |
| Backend | **Render** (free web service) | `https://<name>.onrender.com` (**Backend Deployed URL**) |
| Frontend | **Vercel** (free) | `https://<name>.vercel.app` (**Frontend Deployed URL**) |
| Source | **GitHub** (one repo, both folders) | **Backend / Frontend Source code** links |

Do the steps in this order. Each step needs a value from the step before it.

---

## Step 1: Push the code to GitHub

1. Install Git: `winget install --id Git.Git -e`, or download it from https://git-scm.com. Then restart the terminal.
2. Create an **empty** repository at https://github.com/new, for example `ecommerce-app`. Don't add a README.
3. From the `ecommerce-app` folder, run:
   ```bash
   git init
   git add .
   git commit -m "E-commerce web application: React + Node.js + MongoDB"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ecommerce-app.git
   git push -u origin main
   ```
   The `.gitignore` files keep `node_modules/` and `.env` out of the repo.

Your source code links:
- **Backend Source code:** `https://github.com/<your-username>/ecommerce-app/tree/main/backend`
- **Frontend Source code:** `https://github.com/<your-username>/ecommerce-app/tree/main/frontend`

---

## Step 2: Create the MongoDB Atlas database

1. Sign up at https://www.mongodb.com/cloud/atlas/register and create a **free M0** cluster.
2. Under **Database Access**, add a database user with a username and password. Note both down.
3. Under **Network Access**, add the IP address `0.0.0.0/0`. This allows connections from anywhere, which Render needs.
4. Click **Connect → Drivers** and copy the connection string. Insert your password and a database name:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/ecommerce?retryWrites=true&w=majority
   ```
   If your password contains special characters such as `@`, `#` or `/`, URL-encode them.

---

## Step 3: Deploy the backend on Render

1. Sign up at https://render.com with GitHub, then click **New → Web Service** and pick your repo.
2. Fill in the settings:
   | Setting | Value |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | Free |
3. Add **Environment Variables**:
   | Key | Value |
   |---|---|
   | `MONGO_URI` | the Atlas string from Step 2 |
   | `JWT_SECRET` | a long random string, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `NODE_ENV` | `production` |
   | `CLIENT_URL` | leave empty for now; you'll fill it in at Step 5 |
4. Click **Create Web Service**. When the deploy finishes, open `https://<name>.onrender.com/api/health`. It should return `{"status":"ok"}`.
5. **Seed the products and the admin account.** Run this once from your own machine against the Atlas database:
   ```bash
   cd backend
   npm install
   # PowerShell:
   $env:MONGO_URI="<atlas string>"; $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="<choose a strong password>"; npm run seed
   ```

**Backend Deployed URL:** `https://<name>.onrender.com`

> Render's free tier puts the service to sleep after about 15 minutes without traffic. The first request after that takes 30 to 60 seconds to wake it.

---

## Step 4: Deploy the frontend on Vercel

1. Sign up at https://vercel.com with GitHub, then click **Add New → Project** and import the same repo.
2. Fill in the settings:
   | Setting | Value |
   |---|---|
   | Root Directory | `frontend` |
   | Framework Preset | Vite (detected automatically) |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
3. Add the environment variable `VITE_API_URL` = `https://<name>.onrender.com`. Use your Render URL with **no trailing slash and no `/api`**.
4. Click **Deploy**. `vercel.json` already handles client-side routes such as `/cart` and `/orders/123`.

**Frontend Deployed URL:** `https://<name>.vercel.app`

> If you'd rather use Netlify: set the base directory to `frontend`, the build command to `npm run build`, and the publish directory to `frontend/dist`, with the same `VITE_API_URL`. `public/_redirects` already handles routing.

---

## Step 5: Lock CORS to your frontend

Go back to Render, open **Environment**, and set `CLIENT_URL` = `https://<name>.vercel.app`. Render redeploys automatically. After that, the API only accepts browser requests from your frontend.

---

## Step 6: Check that it works

1. Open the Vercel URL. The products should load. On the first visit this may take up to a minute while Render wakes up.
2. Register an account, add items to the cart, check out, and confirm the order appears under **Orders**.
3. Log in as the admin and open **Admin**. You should be able to add and edit products and change an order's status.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Cannot reach the server" | The backend is asleep or down. Open `/api/health` on Render and check its logs. Check that `VITE_API_URL` is correct, then **redeploy** on Vercel, because Vite bakes environment variables in at build time. |
| CORS error in the browser console | `CLIENT_URL` on Render must exactly match the Vercel URL: `https`, no trailing slash. |
| Render log: `Failed to connect to MongoDB` | The `MONGO_URI` or password is wrong, or Atlas Network Access is missing `0.0.0.0/0`. |
| No products | Run the seed command from Step 3.5. |

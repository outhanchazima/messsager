# WhatsApp Bulk Messenger

A WhatsApp messaging application built with Bun, React, and Baileys.

## Local Development

Install dependencies:

```bash
bun install
```

Start a development server:

```bash
bun dev
```

Build for production:

```bash
bun run build
```

Run in production mode:

```bash
bun start
```

## Railway Deployment

This app requires a persistent server and cannot run on serverless platforms like Vercel.

### Deploy to Railway

1. **Install Railway CLI:**

   ```bash
   npm install -g @railway/cli
   ```

2. **Login to Railway:**

   ```bash
   railway login
   ```

3. **Initialize and deploy:**

   ```bash
   railway init
   railway up
   ```

4. **Set up persistent volume (required for WhatsApp auth):**
   - Go to your Railway project dashboard
   - Click on your service
   - Go to Settings → Volumes
   - Add a volume mounted at `/app/auth_info_baileys`

5. **Generate a domain:**
   - In Railway dashboard, go to Settings → Domains
   - Generate a public domain

### Important Notes

- **First-time setup:** After deployment, visit your app and connect WhatsApp by scanning the QR code
- **Persistent auth:** The volume ensures your WhatsApp session persists across deployments
- **Data storage:** Current implementation uses in-memory storage; for production, add a database

## Tech Stack

- [Bun](https://bun.sh) - JavaScript runtime
- React 19 - Frontend framework
- [Baileys](https://github.com/WhiskeySockets/Baileys) - WhatsApp Web API
- TailwindCSS - Styling

## Render Deployment

### Deploy to Render (Free Tier)

1. **Push your code to GitHub**

2. **Go to [render.com](https://render.com) and sign in**

3. **Create a new Web Service:**
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Render will auto-detect the `render.yaml` configuration

4. **Or use the Blueprint:**
   - Click "New" → "Blueprint"
   - Connect your repo - Render reads `render.yaml` automatically

5. **Wait for deployment** (first build takes a few minutes)

6. **Visit your app URL** and scan the QR code to connect WhatsApp

### Notes

- The `render.yaml` includes a persistent disk for WhatsApp auth
- Free tier may spin down after inactivity (15 min cold start)
- For always-on, upgrade to the Starter plan ($7/mo)

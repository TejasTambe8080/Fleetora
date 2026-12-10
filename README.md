# Fleetora — Smart Logistics, HGV OSM Routing & Driver Safety ERP

A full-stack MERN + Python FastAPI AI logistics platform featuring:
- **Landing -> Login / Register -> JWT Role Auth** (`owner` Business Owner & `driver` Fleet Driver)
- **Fleet & Vehicle Dimension Specs** (Height, Length, Width, Tare/Max Payload CRUD)
- **HGV OpenStreetMap (OSM) Route Optimization** (Height, Length, Width & Axle-Weight restriction checks with bypass corridors + OSM hazard markers)
- **Driver Camera Verification** (Live multi-frame video burst + OpenCV Haar Cascades + Random Forest CV detecting face, eyes, facial expression, past alerts & sobriety interlock)
- **Khatabook Trip & Party Ledger** (You Will Get / You Will Give balances, per-trip Diesel/Toll/Bata expenses, and freight collections)
- **Real-Time Notifications** (Task & camera check alerts for Drivers; sobriety alerts, trip starts & deliveries for Owners)
- **GST Tax Invoices** (Downloadable A4 PDF via PDFKit + Email delivery via Nodemailer)

## Repository Structure
- `client/` — React + Vite + Tailwind CSS + Leaflet OSM Frontend (Deploy on **Vercel**)
- `server/` — Node.js + Express + MongoDB Backend API (Deploy on **Render**)
- `ai-service/` — Python + FastAPI + OpenCV + scikit-learn AI & CV Service (Deploy on **Render**)
- `render.yaml` — Render Blueprint for `fleetora-server` and `fleetora-ai`
- `client/vercel.json` — Vercel SPA routing config

## Local Development
1. **AI Microservice (Port 8000):**
   ```bash
   cd ai-service
   pip install -r requirements.txt
   python train_models.py
   python train_driver_cv.py
   uvicorn main:app --reload --port 8000
   ```
2. **Backend API (Port 5000):**
   ```bash
   cd server
   npm install
   npm run seed
   npm start
   ```
3. **Frontend UI (Port 5173):**
   ```bash
   cd client
   npm install
   npm run dev
   ```

## Production Deployment (Vercel + Render + MongoDB Atlas)
1. **Backend & AI (`Render`):** Connect this GitHub repo as a Render Blueprint (`render.yaml`) or create two Web Services (`server/` and `ai-service/`). Set `MONGO_URI` (MongoDB Atlas), `CLIENT_URL` (your Vercel URL), `AI_SERVICE_URL`, and `ML_SERVICE_URL`.
2. **Frontend (`Vercel`):** Import this GitHub repo on Vercel with Root Directory set to `client`, Framework `Vite`, and env vars `VITE_API_URL` and `VITE_AI_URL` pointing to your Render URLs.

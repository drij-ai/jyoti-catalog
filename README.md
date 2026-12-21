# Jyoti Electricals – Product Catalog

A product catalog website built for a real local electricals shop. The shop owner can add products with multiple photos at once, and customers can browse the catalog online.

**Live:** https://jyoti-eletric.vercel.app/

## Features
- Browse products by category with search
- Live stock and latest prices
- Order directly on WhatsApp
- QR code for easy sharing of the catalog
- Owner login: add and manage products, upload multiple images at once (Cloudinary)

## Tech Stack
- **Frontend:** React, Vite (deployed on Vercel)
- **Backend:** Django (deployed on Render)
- **Database:** PostgreSQL on Neon
- **Image storage:** Cloudinary

## Architecture
React (Vercel) → Django REST API (Render) → Neon PostgreSQL
Images are uploaded to Cloudinary and the returned image URLs are stored in the database.

## Run locally
### Backend
cd backend/jyoti-backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add your own values
python manage.py migrate
python manage.py runserver

### Frontend
cd frontend
npm install
cp .env.example .env
npm run dev

## What I learned
- Handling multiple image uploads with Cloudinary
- Configuring CORS between a Vercel frontend and a Render backend
- Deploying a Django + React app and connecting a managed PostgreSQL database

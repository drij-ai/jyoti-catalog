# Jyoti Electricals - Backend (Django REST)

## Local setup
```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then edit values
python manage.py makemigrations catalog
python manage.py migrate
python manage.py createsuperuser
python manage.py seed_demo      # optional starter categories
python manage.py runserver
```
- Admin panel: http://127.0.0.1:8000/admin/
- API: http://127.0.0.1:8000/api/products/

## API endpoints
| Endpoint | Purpose |
|---|---|
| GET /api/products/ | List (search, filter, sort, pagination) |
| GET /api/products/{id}/ | Full detail with images, materials, specs |
| GET /api/categories/ | Categories with product counts |
| GET /api/shop/ | Shop name, WhatsApp number, address |
| GET /api/health/ | Uptime ping |

Query params: `?category=wires-cables&search=polycab&brand=Havells&in_stock=true&min_price=100&max_price=2000&ordering=price&page=2`

## Deploy on Render
- Root directory: this folder
- Build command: `./build.sh`
- Start command: `gunicorn config.wsgi:application`
- Environment variables: copy everything from `.env.example` (set `DJANGO_DEBUG=False`, Neon `DATABASE_URL`, `CLOUDINARY_URL`, your Vercel URL in CORS/CSRF).
- Create admin user once from Render Shell: `python manage.py createsuperuser`
- Add UptimeRobot monitor on `https://<your-app>.onrender.com/api/health/`

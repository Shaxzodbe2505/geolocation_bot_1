import os
from dotenv import load_dotenv

load_dotenv()

# Telegram Bot
BOT_TOKEN = os.getenv("BOT_TOKEN")
WEBAPP_URL = os.getenv("WEBAPP_URL", "https://your-domain.com")
RAILWAY_URL = os.getenv("RAILWAY_URL", "https://your-railway-url.up.railway.app")

# Redis
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 0))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", None)

# Location Settings
LOCATION_EXPIRY = 28800  # 8 soat (sekundlarda)
LOCATION_UPDATE_RADIUS = 5  # metrda (5m dan kam harakatda yangilanmaydi) - yuqori aniqlik

# Geofencing
GEOFENCE_RADIUS = 10  # metrda - yuqori aniqlik

# WebApp polling interval
LOCATION_POLL_INTERVAL = 5  # sekundlarda - har 5 sekundda yangilanadi

# Admin
ADMIN_IDS = [int(id) for id in os.getenv("ADMIN_IDS", "").split(",") if id]
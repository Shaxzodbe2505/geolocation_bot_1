# Railway Deploy Setup

## Required Environment Variables

Railway dashboard da quyidagi environment variables ni o'rnatish kerak:

### 1. BOT_TOKEN
```
8008604715:AAFi0Yyy3r20oKGqixR1TKi1K1WEA_cHOwc
```

### 2. WEBAPP_URL
```
https://gilded-clafoutis-1d69f6.netlify.app/
```

### 3. RAILWAY_URL
```
https://geolocationbot1-production.up.railway.app
```

### 4. REDIS_URL (Railway Redis Service dan olinadi)
Railway Redis service yaratganingizda avtomatik beriladi.
Format: `redis://default:password@hostname:port`

### 5. ADMIN_IDS
```
1963387831
```

### 6. RAILWAY_ENVIRONMENT (Railway avtomatik qo'shadi)
Bu Railway tomonidan avtomatik o'rnatiladi.

## Deploy Steps

1. Railway dashboard ga kiring
2. Environment Variables ga barcha kerakli variable'larni qo'shing
3. Redis service qo'shing (agar yo'q bo'lsa)
4. GitHub/GitLab repo'ni ulang yoki manual deploy qiling
5. Logs ni kuzating

## Webhook URL

Bot avtomatik webhook o'rnatadi:
```
https://geolocationbot1-production.up.railway.app/webhook/YOUR_BOT_TOKEN
```

## Port

Railway avtomatik `PORT` environment variable ni o'rnatadi.
Bot 0.0.0.0:$PORT da listen qiladi.

## Logs tekshirish

```bash
railway logs
```

## Troubleshooting

Agar bot ishlamasa:
1. Railway logs ni tekshiring
2. Environment variables to'g'ri o'rnatilganini tekshiring
3. Redis service ishlab turganini tekshiring
4. Webhook URL to'g'ri o'rnatilganini tekshiring (BotFather /setwebhook)

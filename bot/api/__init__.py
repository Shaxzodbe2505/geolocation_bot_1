from aiohttp import web
import json
from typing import Optional
import hashlib
import hmac
from urllib.parse import parse_qs

from bot.database.redis_client import db
import config


def verify_telegram_webapp_data(init_data: str, bot_token: str) -> bool:
    """
    Telegram Web App dan kelgan ma'lumotlarni tekshirish
    """
    try:
        # init_data ni parse qilish
        parsed_data = parse_qs(init_data)

        # hash ni ajratish
        received_hash = parsed_data.get('hash', [None])[0]
        if not received_hash:
            return False

        # hash ni olib tashlash
        data_check_arr = []
        for key, value in sorted(parsed_data.items()):
            if key != 'hash':
                data_check_arr.append(f"{key}={value[0]}")

        data_check_string = '\n'.join(data_check_arr)

        # Secret key yaratish
        secret_key = hmac.new(
            "WebAppData".encode(),
            bot_token.encode(),
            hashlib.sha256
        ).digest()

        # Hash hisoblash
        calculated_hash = hmac.new(
            secret_key,
            data_check_string.encode(),
            hashlib.sha256
        ).hexdigest()

        return calculated_hash == received_hash
    except Exception as e:
        print(f"Verification error: {e}")
        return False


async def get_user_info(request):
    """
    Foydalanuvchi ma'lumotlarini olish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')

        # Telegram Web App ma'lumotlarini tekshirish (ixtiyoriy)
        init_data = data.get('init_data')
        if init_data and not verify_telegram_webapp_data(init_data, config.BOT_TOKEN):
            return web.json_response(
                {"error": "Invalid Telegram data"},
                status=401
            )

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # Redis dan ma'lumot olish
        user = await db.get_user(int(user_id))

        if not user:
            return web.json_response(
                {"error": "User not found"},
                status=404
            )

        # Foydalanuvchi joylashuvini olish
        location = await db.get_user_location(int(user_id))

        # Response yaratish
        response_data = {
            "id": str(user_id),
            "name": user.get("nickname"),
            "avatar": "😊",
            "status": "online" if location else "offline",
            "role": user.get("role", "parent"),
            "location": location if location else None
        }

        return web.json_response(response_data)

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_friends_list(request):
    """
    Do'stlar ro'yxatini olish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # Do'stlar ro'yxatini olish
        friends = await db.get_friends(int(user_id))

        friends_data = []
        for friend_id in friends:
            friend = await db.get_user(friend_id)
            location = await db.get_user_location(friend_id)

            if friend:
                friends_data.append({
                    "id": str(friend_id),
                    "name": friend.get("nickname"),
                    "avatar": "😊",
                    "status": "online" if location else "offline",
                    "role": friend.get("role", "friend"),
                    "location": location if location else None
                })

        return web.json_response({"friends": friends_data})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def update_location(request):
    """
    Foydalanuvchi joylashuvini yangilash
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')
        latitude = data.get('latitude')
        longitude = data.get('longitude')

        if not all([user_id, latitude, longitude]):
            return web.json_response(
                {"error": "User ID, latitude and longitude required"},
                status=400
            )

        # Joylashuvni saqlash
        await db.save_user_location(
            int(user_id),
            float(latitude),
            float(longitude)
        )

        return web.json_response({
            "success": True,
            "message": "Location updated"
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_all_locations(request):
    """
    Barcha do'stlarning joylashuvini olish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # O'z joylashuvi
        current_user = await db.get_user(int(user_id))
        current_location = await db.get_user_location(int(user_id))

        locations = []

        # O'z joylashuvi
        if current_user and current_location:
            locations.append({
                "id": str(user_id),
                "name": current_user.get("nickname"),
                "avatar": "😊",
                "status": "online",
                "role": current_user.get("role", "parent"),
                "location": current_location
            })

        # Do'stlar joylashuvi
        friends = await db.get_friends(int(user_id))
        for friend_id in friends:
            friend = await db.get_user(friend_id)
            location = await db.get_user_location(friend_id)

            if friend and location:
                locations.append({
                    "id": str(friend_id),
                    "name": friend.get("nickname"),
                    "avatar": "😊",
                    "status": "online",
                    "role": friend.get("role", "friend"),
                    "location": location
                })

        return web.json_response({"locations": locations})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


# CORS middleware
@web.middleware
async def cors_middleware(request, handler):
    """CORS sozlamalari"""
    if request.method == "OPTIONS":
        response = web.Response()
    else:
        try:
            response = await handler(request)
        except web.HTTPException as ex:
            response = ex

    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Max-Age'] = '86400'

    return response


def create_app():
    """API app yaratish"""
    app = web.Application(middlewares=[cors_middleware])

    # Routes
    app.router.add_post('/api/user/info', get_user_info)
    app.router.add_post('/api/friends/list', get_friends_list)
    app.router.add_post('/api/location/update', update_location)
    app.router.add_post('/api/locations/all', get_all_locations)

    return app

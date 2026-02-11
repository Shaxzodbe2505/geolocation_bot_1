from aiohttp import web
import json
from typing import Optional
import hashlib
import hmac
from urllib.parse import parse_qs
import time

from bot.database.redis_client import db
import config
from bot.api.groups import (
    create_group,
    get_user_groups,
    add_group_member
)
from bot.api.geofence import (
    create_geofence as create_geofence_handler,
    get_user_geofences as get_geofences_handler,
    check_geofence_violations,
    delete_geofence as delete_geofence_handler
)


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
                # Status ni location asosida aniqlash
                status = "online" if location else "offline"

                friends_data.append({
                    "id": str(friend_id),
                    "name": friend.get("nickname", f"user_{friend_id}"),
                    "avatar": "😊",
                    "status": status,
                    "role": friend.get("role", "friend"),
                    "location": location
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
        battery = data.get('battery')  # Battery level (optional)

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

        # Battery level saqlash (agar yuborilgan bo'lsa)
        if battery is not None:
            await db.redis.hset(f"user:{user_id}", "battery", int(battery))

        # Location history saqlash (24 soat uchun)
        history_key = f"location_history:{user_id}"
        location_data = {
            "lat": float(latitude),
            "lng": float(longitude),
            "timestamp": int(time.time())
        }
        await db.redis.lpush(history_key, json.dumps(location_data))
        # Faqat 24 soatlik ma'lumotni saqlash (max 1000 ta nuqta)
        await db.redis.ltrim(history_key, 0, 999)
        # 24 soatdan keyin avtomatik o'chirish
        await db.redis.expire(history_key, 86400)

        return web.json_response({
            "success": True,
            "message": "Location updated",
            "battery": battery
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def update_profile(request):
    """
    Foydalanuvchi profilini yangilash (avatar, nickname va photo_url)
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')
        avatar = data.get('avatar')
        nickname = data.get('nickname')
        photo_url = data.get('photo_url')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # User mavjudligini tekshirish
        user = await db.get_user(int(user_id))
        if not user:
            return web.json_response(
                {"error": "User not found"},
                status=404
            )

        # Avatar yangilash
        if avatar:
            await db.redis.hset(f"user:{user_id}", "avatar", avatar)

        # Nickname yangilash
        if nickname:
            await db.update_nickname(int(user_id), nickname.strip())

        # Photo URL saqlash (agar mavjud bo'lsa)
        if photo_url:
            await db.redis.hset(f"user:{user_id}", "photo_url", photo_url)

        return web.json_response({
            "success": True,
            "message": "Profile updated",
            "avatar": avatar,
            "nickname": nickname,
            "photo_url": photo_url
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def set_status(request):
    """
    Foydalanuvchi statusini o'rnatish (Instagram story kabi)
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')
        status_text = data.get('text')
        duration_hours = data.get('duration', 6)  # Default 6 soat

        if not all([user_id, status_text]):
            return web.json_response(
                {"error": "User ID and status text required"},
                status=400
            )

        # User mavjudligini tekshirish
        user = await db.get_user(int(user_id))
        if not user:
            return web.json_response(
                {"error": "User not found"},
                status=404
            )

        # Status saqlash (duration bilan)
        current_time = int(time.time())
        expires_at = current_time + (duration_hours * 3600)  # Soatdan sekundga

        status_data = {
            "text": status_text.strip(),
            "created_at": str(current_time),
            "expires_at": str(expires_at),
            "duration_hours": str(duration_hours)
        }

        await db.redis.hset(f"status:{user_id}", mapping=status_data)
        
        # TTL o'rnatish - status avtomatik o'chishi uchun
        await db.redis.expire(f"status:{user_id}", duration_hours * 3600)

        return web.json_response({
            "success": True,
            "message": "Status set",
            "status": status_data
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_status(request):
    """
    Foydalanuvchi statusini olish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # Status olish
        status_data = await db.redis.hgetall(f"status:{user_id}")

        if not status_data:
            return web.json_response({
                "success": True,
                "status": None
            })

        # Expiry tekshirish
        current_time = int(time.time())
        expires_at = int(status_data.get('expires_at', 0))

        if current_time > expires_at:
            # Status muddati tugagan
            await db.redis.delete(f"status:{user_id}")
            return web.json_response({
                "success": True,
                "status": None
            })

        return web.json_response({
            "success": True,
            "status": {
                "text": status_data.get('text'),
                "created_at": status_data.get('created_at'),
                "expires_at": status_data.get('expires_at'),
                "duration_hours": status_data.get('duration_hours')
            }
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def delete_status(request):
    """
    Foydalanuvchi statusini o'chirish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # Status o'chirish
        await db.redis.delete(f"status:{user_id}")

        return web.json_response({
            "success": True,
            "message": "Status deleted"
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

        # Development rejim uchun default test user
        if not user_id:
            user_id = 1963387831

        # O'z joylashuvi
        current_user = await db.get_user(int(user_id))
        current_location = await db.get_user_location(int(user_id))

        locations = []

        # O'z joylashuvi
        if current_user and current_location:
            # Status olish
            status_data = await db.redis.hgetall(f"status:{user_id}")
            current_time = int(time.time())
            user_status = None

            if status_data and int(status_data.get('expires_at', 0)) > current_time:
                user_status = {
                    "text": status_data.get('text'),
                    "expires_at": status_data.get('expires_at')
                }

            # Battery level olish
            battery_data = await db.redis.hget(f"user:{user_id}", "battery")
            battery = int(battery_data) if battery_data else None

            locations.append({
                "id": str(user_id),
                "name": current_user.get("nickname"),
                "avatar": current_user.get("avatar", "😊"),
                "photo_url": current_user.get("photo_url"),
                "status": "online",
                "role": current_user.get("role", "parent"),
                "location": current_location,
                "userStatus": user_status,
                "battery": battery
            })

        # Do'stlar joylashuvi
        friends = await db.get_friends(int(user_id))
        for friend_id in friends:
            friend = await db.get_user(friend_id)
            location = await db.get_user_location(friend_id)

            if friend:
                # Status olish
                status_data = await db.redis.hgetall(f"status:{friend_id}")
                current_time = int(time.time())
                user_status = None

                if status_data and int(status_data.get('expires_at', 0)) > current_time:
                    user_status = {
                        "text": status_data.get('text'),
                        "expires_at": status_data.get('expires_at')
                    }

                # Battery level olish
                battery_data = await db.redis.hget(f"user:{friend_id}", "battery")
                battery = int(battery_data) if battery_data else None

                # Barcha do'stlarni qo'shish (lokatsiya bor yoki yo'q farqi yo'q)
                locations.append({
                    "id": str(friend_id),
                    "name": friend.get("nickname", f"user_{friend_id}"),
                    "avatar": friend.get("avatar", "😊"),
                    "photo_url": friend.get("photo_url"),
                    "status": "online" if location else "offline",
                    "role": friend.get("role", "friend"),
                    "location": location,  # None bo'lishi mumkin
                    "userStatus": user_status,
                    "battery": battery
                })

        return web.json_response({"locations": locations})

    except Exception as e:
        import traceback
        print(f"ERROR in get_all_locations: {e}")
        print(traceback.format_exc())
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


async def get_admin_stats(request):
    """Admin statistikasini olish"""
    try:
        data = await request.json()
        user_id = data.get('user_id')

        # Admin tekshirish
        if int(user_id) not in config.ADMIN_IDS:
            return web.json_response(
                {"error": "Access denied"},
                status=403
            )

        # Barcha foydalanuvchilarni sanash
        all_keys = await db.redis.keys("user:*")
        total_users = len(all_keys)

        # Online foydalanuvchilarni sanash
        location_keys = await db.redis.keys("location:*")
        online_users = len(location_keys)

        # Barcha do'stliklarni sanash
        friend_keys = await db.redis.keys("friends:*")
        total_friendships = 0
        for key in friend_keys:
            friends_count = await db.redis.scard(key)
            total_friendships += friends_count

        # Statistika
        stats = {
            "total_users": total_users,
            "online_users": online_users,
            "total_friendships": total_friendships // 2,  # Ikki tomonlama
            "offline_users": total_users - online_users
        }

        return web.json_response({"stats": stats})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_all_users(request):
    """Barcha foydalanuvchilarni olish (Admin)"""
    try:
        data = await request.json()
        user_id = data.get('user_id')
        search = data.get('search', '')
        page = int(data.get('page', 1))
        limit = int(data.get('limit', 20))

        # Admin tekshirish
        if int(user_id) not in config.ADMIN_IDS:
            return web.json_response(
                {"error": "Access denied"},
                status=403
            )

        # Barcha foydalanuvchilarni olish
        all_keys = await db.redis.keys("user:*")
        users = []

        for key in all_keys:
            user_id_str = key.decode() if isinstance(key, bytes) else key
            uid = user_id_str.split(":")[-1]
            user = await db.get_user(int(uid))
            location = await db.get_user_location(int(uid))
            friends = await db.get_friends(int(uid))

            if user:
                # Qidiruv filtri
                if search:
                    search_lower = search.lower()
                    nickname = user.get('nickname', '').lower()
                    if search_lower not in nickname and search not in uid:
                        continue

                users.append({
                    "id": str(uid),
                    "nickname": user.get("nickname"),
                    "username": user.get("username"),
                    "first_name": user.get("first_name"),
                    "created_at": user.get("created_at"),
                    "status": "online" if location else "offline",
                    "location": location,
                    "friends_count": len(friends)
                })

        # Pagination
        total = len(users)
        start = (page - 1) * limit
        end = start + limit
        paginated_users = users[start:end]

        return web.json_response({
            "users": paginated_users,
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_user_details(request):
    """Bitta foydalanuvchi haqida batafsil (Admin)"""
    try:
        data = await request.json()
        admin_id = data.get('admin_id')
        target_user_id = data.get('user_id')

        # Admin tekshirish
        if int(admin_id) not in config.ADMIN_IDS:
            return web.json_response(
                {"error": "Access denied"},
                status=403
            )

        user = await db.get_user(int(target_user_id))
        if not user:
            return web.json_response(
                {"error": "User not found"},
                status=404
            )

        location = await db.get_user_location(int(target_user_id))
        friends = await db.get_friends(int(target_user_id))

        # Do'stlar ma'lumotlari
        friends_data = []
        for friend_id in friends:
            friend = await db.get_user(friend_id)
            if friend:
                friends_data.append({
                    "id": str(friend_id),
                    "nickname": friend.get("nickname"),
                    "username": friend.get("username")
                })

        user_details = {
            "id": str(target_user_id),
            "nickname": user.get("nickname"),
            "username": user.get("username"),
            "first_name": user.get("first_name"),
            "created_at": user.get("created_at"),
            "status": "online" if location else "offline",
            "location": location,
            "friends": friends_data,
            "friends_count": len(friends)
        }

        return web.json_response(user_details)

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def send_sos(request):
    """
    SOS xabarini barcha guruh a'zolariga yuborish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        message = data.get('message', 'YORDAM KERAK!')

        if not all([user_id, latitude, longitude]):
            return web.json_response(
                {"error": "user_id, latitude, longitude required"},
                status=400
            )

        # Foydalanuvchi ma'lumotlarini olish
        user = await db.get_user(int(user_id))
        if not user:
            return web.json_response(
                {"error": "User not found"},
                status=404
            )

        # Barcha do'stlarga SOS xabarini yuborish
        friends = await db.get_friends(int(user_id))
        sent_count = 0

        for friend_id in friends:
            try:
                # Telegram bot orqali xabar yuborish
                from bot.main import bot

                sos_text = f"🚨 <b>SOS XABARI!</b>\n\n"
                sos_text += f"👤 <b>{user.get('nickname', 'Foydalanuvchi')}</b> yordam so'ramoqda!\n\n"
                sos_text += f"📍 <b>Joylashuv:</b>\n"
                sos_text += f"Latitude: {latitude}\n"
                sos_text += f"Longitude: {longitude}\n\n"
                sos_text += f"💬 {message}\n\n"
                sos_text += f"🗺️ <a href='https://www.google.com/maps?q={latitude},{longitude}'>Xaritada ochish</a>"

                await bot.send_message(
                    friend_id,
                    sos_text,
                    parse_mode='HTML'
                )
                sent_count += 1
            except Exception as e:
                print(f"Failed to send SOS to {friend_id}: {e}")

        return web.json_response({
            "success": True,
            "message": f"SOS xabari {sent_count} kishiga yuborildi",
            "sent_count": sent_count
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_location_history(request):
    """
    Foydalanuvchi 24 soatlik joylashuv tarixini olish
    """
    try:
        data = await request.json()
        user_id = data.get('user_id')
        hours = int(data.get('hours', 24))  # Default 24 soat

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # Redis dan location history ni olish
        history_key = f"location_history:{user_id}"
        history_data = await db.redis.lrange(history_key, 0, -1)

        if not history_data:
            return web.json_response({
                "success": True,
                "history": []
            })

        # JSON parse qilish va filtrlash
        current_time = int(time.time())
        cutoff_time = current_time - (hours * 3600)

        history = []
        for item in history_data:
            try:
                location = json.loads(item)
                # Faqat so'ralgan vaqt oralig'idagi ma'lumotlarni qaytarish
                if location.get('timestamp', 0) >= cutoff_time:
                    history.append({
                        "lat": location.get('lat'),
                        "lng": location.get('lng'),
                        "timestamp": location.get('timestamp')
                    })
            except json.JSONDecodeError:
                continue

        # Eski ma'lumotlardan yangisiga tartiblash (timeline uchun)
        history.reverse()

        return web.json_response({
            "success": True,
            "history": history,
            "count": len(history)
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


def create_app():
    """API app yaratish"""
    app = web.Application(middlewares=[cors_middleware])

    # Public routes
    app.router.add_post('/api/user/info', get_user_info)
    app.router.add_post('/api/user/update_profile', update_profile)
    app.router.add_post('/api/friends/list', get_friends_list)
    app.router.add_post('/api/location/update', update_location)
    app.router.add_post('/api/locations/all', get_all_locations)

    # Status routes
    app.router.add_post('/api/status/set', set_status)
    app.router.add_post('/api/status/get', get_status)
    app.router.add_post('/api/status/delete', delete_status)

    # SOS route
    app.router.add_post('/api/sos/send', send_sos)

    # Location history route
    app.router.add_post('/api/location/history', get_location_history)

    # Groups routes
    app.router.add_post('/api/groups/create', create_group)
    app.router.add_post('/api/groups/list', get_user_groups)
    app.router.add_post('/api/groups/add_member', add_group_member)

    # Geofence routes
    app.router.add_post('/api/geofence/create', create_geofence_handler)
    app.router.add_post('/api/geofence/list', get_geofences_handler)
    app.router.add_post('/api/geofence/check', check_geofence_violations)
    app.router.add_post('/api/geofence/delete', delete_geofence_handler)

    # Admin routes
    app.router.add_post('/api/admin/stats', get_admin_stats)
    app.router.add_post('/api/admin/users', get_all_users)
    app.router.add_post('/api/admin/user/details', get_user_details)

    return app

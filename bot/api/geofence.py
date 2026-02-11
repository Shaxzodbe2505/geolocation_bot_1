"""Geofence uchun API endpointlari"""
from aiohttp import web
from bot.database.redis_client import db
import math
import json


def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Haversine formula - ikki nuqta orasidagi masofa (metrda)"""
    R = 6371000  # Yer radiusi metrda

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2) ** 2 +
         math.cos(phi1) * math.cos(phi2) *
         math.sin(delta_lambda / 2) ** 2)

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def point_in_polygon(lat: float, lon: float, polygon_points: list) -> bool:
    """Ray casting algorithm - nuqta polygon ichida yoki tashqarida?"""
    x, y = lon, lat
    n = len(polygon_points)
    inside = False

    p1x, p1y = polygon_points[0]['lng'], polygon_points[0]['lat']
    for i in range(1, n + 1):
        p2x, p2y = polygon_points[i % n]['lng'], polygon_points[i % n]['lat']
        if y > min(p1y, p2y):
            if y <= max(p1y, p2y):
                if x <= max(p1x, p2x):
                    if p1y != p2y:
                        xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                    if p1x == p2x or x <= xinters:
                        inside = not inside
        p1x, p1y = p2x, p2y

    return inside


def point_in_rectangle(lat: float, lon: float, bounds: dict) -> bool:
    """Nuqta to'rtburchak ichida yoki tashqarida?"""
    return (bounds['south'] <= lat <= bounds['north'] and
            bounds['west'] <= lon <= bounds['east'])


def is_point_inside_shape(lat: float, lon: float, shape_type: str, shape_data: dict) -> bool:
    """Nuqta shakl ichida yoki tashqarida?"""
    if shape_type == 'circle':
        center = shape_data['center']
        radius = shape_data['radius']
        distance = calculate_distance(lat, lon, center['lat'], center['lng'])
        return distance <= radius
    elif shape_type == 'polygon':
        return point_in_polygon(lat, lon, shape_data['points'])
    elif shape_type == 'rectangle':
        return point_in_rectangle(lat, lon, shape_data['bounds'])
    return False


async def create_geofence(request):
    """Geofence yaratish"""
    try:
        data = await request.json()
        user_id = data.get('user_id')
        target_user_id = data.get('target_user_id')
        name = data.get('name')
        shape_type = data.get('shape_type', 'circle')
        shape_data = data.get('shape_data')
        alert_on_enter = data.get('alert_on_enter', True)
        alert_on_exit = data.get('alert_on_exit', True)

        if not all([user_id, target_user_id, name, shape_type, shape_data]):
            return web.json_response(
                {"error": "All fields required"},
                status=400
            )

        fence_id = await db.create_geofence(
            int(user_id),
            int(target_user_id),
            name,
            shape_type,
            shape_data,
            alert_on_enter,
            alert_on_exit
        )

        return web.json_response({
            "success": True,
            "fence_id": fence_id
        })

    except Exception as e:
        print(f"Geofence create error: {e}")
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_user_geofences(request):
    """Foydalanuvchi geofencelari"""
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        fences = await db.get_user_geofences(int(user_id))

        # Target user ma'lumotlarini qo'shish
        for fence in fences:
            target_user = await db.get_user(int(fence['target_user_id']))
            if target_user:
                fence['target_name'] = target_user.get('nickname')

        return web.json_response({"geofences": fences})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def check_geofence_violations(request):
    """Geofence buzilishlarini tekshirish"""
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        # User joylashuvi
        location = await db.get_user_location(int(user_id))
        if not location:
            return web.json_response({"violations": []})

        # User uchun barcha geofencelar
        fences = await db.get_target_geofences(int(user_id))
        violations = []

        for fence in fences:
            try:
                shape_type = fence.get('shape_type', 'circle')
                shape_data_str = fence.get('shape_data', '{}')
                shape_data = json.loads(shape_data_str)

                # Nuqta shakl ichida yoki tashqarida?
                is_inside = is_point_inside_shape(
                    location['lat'],
                    location['lng'],
                    shape_type,
                    shape_data
                )

                last_status = fence.get('last_status', 'unknown')

                # Status o'zgarganmi?
                if last_status == 'unknown':
                    # Birinchi marta tekshirilmoqda
                    await db.update_geofence_status(fence['id'], 'inside' if is_inside else 'outside')
                elif last_status == 'inside' and not is_inside and fence.get('alert_on_exit') == 'True':
                    # Hududdan chiqdi
                    violations.append({
                        "fence_id": fence['id'],
                        "name": fence['name'],
                        "type": "exit"
                    })
                    await db.update_geofence_status(fence['id'], 'outside')
                elif last_status == 'outside' and is_inside and fence.get('alert_on_enter') == 'True':
                    # Hududga kirdi
                    violations.append({
                        "fence_id": fence['id'],
                        "name": fence['name'],
                        "type": "enter"
                    })
                    await db.update_geofence_status(fence['id'], 'inside')

            except Exception as e:
                print(f"Error checking fence {fence.get('id')}: {e}")
                continue

        return web.json_response({"violations": violations})

    except Exception as e:
        print(f"Check violations error: {e}")
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def delete_geofence(request):
    """Geofence o'chirish"""
    try:
        data = await request.json()
        fence_id = data.get('fence_id')

        if not fence_id:
            return web.json_response(
                {"error": "Fence ID required"},
                status=400
            )

        await db.delete_geofence(fence_id)

        return web.json_response({"success": True})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )

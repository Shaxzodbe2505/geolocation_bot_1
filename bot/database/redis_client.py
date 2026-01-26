import redis.asyncio as redis
from typing import Optional, List, Dict
import time
import config


class RedisClient:
    def __init__(self):
        self.redis = None

    async def connect(self):
        """Redis bilan ulanish"""
        self.redis = await redis.Redis(
            host=config.REDIS_HOST,
            port=config.REDIS_PORT,
            db=config.REDIS_DB,
            password=config.REDIS_PASSWORD,
            decode_responses=True
        )
        return self.redis

    async def close(self):
        """Ulanishni yopish"""
        if self.redis:
            await self.redis.close()

    # USER OPERATIONS
    async def save_user(self, user_id: int, username: str, first_name: str, nickname: str = None):
        """Foydalanuvchini saqlash"""
        user_data = {
            "user_id": user_id,
            "username": username or "",
            "first_name": first_name,
            "nickname": nickname or f"user_{user_id}",
            "created_at": str(int(time.time()))
        }
        await self.redis.hset(f"user:{user_id}", mapping=user_data)
        return user_data

    async def get_user(self, user_id: int) -> Optional[Dict]:
        """Foydalanuvchi ma'lumotlarini olish"""
        user = await self.redis.hgetall(f"user:{user_id}")
        return user if user else None

    async def update_nickname(self, user_id: int, nickname: str):
        """Nickname yangilash"""
        await self.redis.hset(f"user:{user_id}", "nickname", nickname)

    # FRIENDS OPERATIONS
    async def add_friend(self, user_id: int, friend_id: int):
        """Do'st qo'shish (ikki tomonlama)"""
        await self.redis.sadd(f"friends:{user_id}", friend_id)
        await self.redis.sadd(f"friends:{friend_id}", user_id)

    async def remove_friend(self, user_id: int, friend_id: int):
        """Do'stni o'chirish"""
        await self.redis.srem(f"friends:{user_id}", friend_id)
        await self.redis.srem(f"friends:{friend_id}", user_id)

    async def get_friends(self, user_id: int) -> List[int]:
        """Barcha do'stlar ro'yxati"""
        friends = await self.redis.smembers(f"friends:{user_id}")
        return [int(f) for f in friends]

    async def are_friends(self, user_id: int, friend_id: int) -> bool:
        """Do'stmi tekshirish"""
        return await self.redis.sismember(f"friends:{user_id}", friend_id)

    # LOCATION OPERATIONS
    async def save_location(self, user_id: int, latitude: float, longitude: float,
                            live_period: int = None):
        """Joylashuvni saqlash"""
        location_data = {
            "latitude": latitude,
            "longitude": longitude,
            "timestamp": str(int(time.time())),
            "live_period": live_period or config.LOCATION_EXPIRY
        }

        # Joylashuvni saqlash
        await self.redis.hset(f"location:{user_id}", mapping=location_data)

        # Expiry o'rnatish
        if live_period:
            await self.redis.expire(f"location:{user_id}", live_period)

        return location_data

    async def get_location(self, user_id: int) -> Optional[Dict]:
        """Joylashuvni olish"""
        location = await self.redis.hgetall(f"location:{user_id}")
        if location:
            location['latitude'] = float(location['latitude'])
            location['longitude'] = float(location['longitude'])
        return location if location else None

    async def get_user_location(self, user_id: int) -> Optional[Dict]:
        """Foydalanuvchi joylashuvini olish (API uchun)"""
        location = await self.get_location(user_id)
        if location:
            return {
                "lat": location['latitude'],
                "lng": location['longitude'],
                "lastUpdated": location.get('timestamp')
            }
        return None

    async def save_user_location(self, user_id: int, latitude: float, longitude: float):
        """Foydalanuvchi joylashuvini saqlash (API uchun)"""
        return await self.save_location(user_id, latitude, longitude)

    async def delete_location(self, user_id: int):
        """Joylashuvni o'chirish"""
        await self.redis.delete(f"location:{user_id}")

    async def get_friends_locations(self, user_id: int) -> List[Dict]:
        """Do'stlarning joylashuvlarini olish"""
        friends = await self.get_friends(user_id)
        locations = []

        for friend_id in friends:
            location = await self.get_location(friend_id)
            if location:
                user = await self.get_user(friend_id)
                locations.append({
                    "user_id": friend_id,
                    "nickname": user.get("nickname", f"user_{friend_id}"),
                    "first_name": user.get("first_name", ""),
                    **location
                })

        return locations

    # FRIEND REQUEST OPERATIONS
    async def create_friend_request(self, from_user: int, to_user: int):
        """Do'stlik so'rovi yuborish"""
        request_id = f"{from_user}:{to_user}"
        await self.redis.setex(f"friend_request:{request_id}", 86400, "pending")  # 24 soat
        return request_id

    async def accept_friend_request(self, request_id: str):
        """Do'stlik so'rovini qabul qilish"""
        from_user, to_user = request_id.split(":")
        await self.add_friend(int(from_user), int(to_user))
        await self.redis.delete(f"friend_request:{request_id}")

    async def reject_friend_request(self, request_id: str):
        """Do'stlik so'rovini rad etish"""
        await self.redis.delete(f"friend_request:{request_id}")


# Global instance
db = RedisClient()
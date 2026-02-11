"""Guruhlar uchun API endpointlari"""
from aiohttp import web
from bot.database.redis_client import db


async def create_group(request):
    """Guruh yaratish"""
    try:
        data = await request.json()
        user_id = data.get('user_id')
        name = data.get('name')
        members = data.get('members', [])

        if not all([user_id, name]):
            return web.json_response(
                {"error": "User ID and name required"},
                status=400
            )

        group_id = await db.create_group(int(user_id), name, members)

        return web.json_response({
            "success": True,
            "group_id": group_id
        })

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def get_user_groups(request):
    """Foydalanuvchi guruhlari"""
    try:
        data = await request.json()
        user_id = data.get('user_id')

        if not user_id:
            return web.json_response(
                {"error": "User ID required"},
                status=400
            )

        groups = await db.get_user_groups(int(user_id))
        groups_data = []

        for group_id in groups:
            group_info = await db.get_group_info(group_id)
            members = await db.get_group_members(group_id)

            # Members ma'lumotlari
            members_data = []
            for member_id in members:
                member = await db.get_user(member_id)
                location = await db.get_user_location(member_id)
                if member:
                    members_data.append({
                        "id": str(member_id),
                        "name": member.get("nickname"),
                        "avatar": "😊",
                        "status": "online" if location else "offline",
                        "location": location
                    })

            groups_data.append({
                "id": group_id,
                "name": group_info.get("name"),
                "owner_id": group_info.get("owner_id"),
                "created_at": group_info.get("created_at"),
                "members": members_data,
                "members_count": len(members)
            })

        return web.json_response({"groups": groups_data})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )


async def add_group_member(request):
    """Guruhga a'zo qo'shish"""
    try:
        data = await request.json()
        group_id = data.get('group_id')
        user_id = data.get('user_id')

        if not all([group_id, user_id]):
            return web.json_response(
                {"error": "Group ID and User ID required"},
                status=400
            )

        await db.add_group_member(group_id, int(user_id))

        return web.json_response({"success": True})

    except Exception as e:
        return web.json_response(
            {"error": str(e)},
            status=500
        )

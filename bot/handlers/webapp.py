from aiogram import Router, F
from aiogram.types import Message, CallbackQuery
from aiogram.filters import Command
from datetime import datetime
import json

from bot.database.redis_client import db

router = Router()


@router.message(Command("webapp"))
async def cmd_webapp(message: Message):
    """Web App ma'lumotlarini qaytarish"""
    user = await db.get_user(message.from_user.id)

    if not user:
        await message.answer("❌ Avval /start orqali ro'yxatdan o'ting!")
        return

    # Foydalanuvchi ma'lumotlarini tayyorlash
    user_data = {
        "user_id": message.from_user.id,
        "nickname": user.get("nickname"),
        "username": message.from_user.username,
        "first_name": message.from_user.first_name,
        "timestamp": datetime.now().isoformat()
    }

    await message.answer(
        f"<b>Web App ma'lumotlari:</b>\n\n"
        f"User ID: <code>{user_data['user_id']}</code>\n"
        f"Nickname: {user_data['nickname']}\n"
        f"Username: @{user_data['username']}\n"
        f"Ism: {user_data['first_name']}"
    )


@router.callback_query(F.data == "get_webapp_data")
async def get_webapp_data(callback: CallbackQuery):
    """Web App uchun foydalanuvchi ma'lumotlarini qaytarish"""
    user = await db.get_user(callback.from_user.id)

    if not user:
        await callback.answer("❌ Siz ro'yxatdan o'tmagansiz!", show_alert=True)
        return

    # Web App uchun kerakli ma'lumotlar
    user_data = {
        "user_id": callback.from_user.id,
        "nickname": user.get("nickname"),
        "username": callback.from_user.username,
        "first_name": callback.from_user.first_name,
        "avatar": "😊",  # Default avatar
        "role": user.get("role", "parent")
    }

    await callback.answer("✅ Ma'lumotlar yuklandi!", show_alert=False)

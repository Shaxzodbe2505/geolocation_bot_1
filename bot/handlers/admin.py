from aiogram import Router, F
from aiogram.types import Message, CallbackQuery, WebAppInfo
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
import config

from bot.database.redis_client import db
from bot.keyboards.inline import back_to_main

router = Router()


def is_admin(user_id: int) -> bool:
    """Foydalanuvchi admin ekanligini tekshirish"""
    return user_id in config.ADMIN_IDS


def admin_menu():
    """Admin menyu"""
    from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton

    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(
            text="👑 Admin Panel",
            web_app=WebAppInfo(url=f"{config.WEBAPP_URL}admin")
        )],
        [InlineKeyboardButton(text="📊 Statistika", callback_data="admin_stats")],
        [InlineKeyboardButton(text="👥 Foydalanuvchilar", callback_data="admin_users")],
        [InlineKeyboardButton(text="🔙 Ortga", callback_data="main_menu")]
    ])
    return keyboard


@router.message(Command("admin"))
async def cmd_admin(message: Message):
    """Admin panel"""
    if not is_admin(message.from_user.id):
        await message.answer("❌ Bu buyruq faqat adminlar uchun!")
        return

    await message.answer(
        "<b>👑 Admin Panel</b>\n\n"
        "Xush kelibsiz, Admin!\n"
        "Quyidagi bo'limlardan birini tanlang:",
        reply_markup=admin_menu()
    )


@router.callback_query(F.data == "admin_stats")
async def show_admin_stats(callback: CallbackQuery):
    """Admin statistikasini ko'rsatish"""
    if not is_admin(callback.from_user.id):
        await callback.answer("❌ Ruxsat yo'q!", show_alert=True)
        return

    # Barcha foydalanuvchilar
    all_keys = await db.redis.keys("user:*")
    total_users = len(all_keys)

    # Online foydalanuvchilar
    location_keys = await db.redis.keys("location:*")
    online_users = len(location_keys)

    # Do'stliklar
    friend_keys = await db.redis.keys("friends:*")
    total_friendships = 0
    for key in friend_keys:
        friends_count = await db.redis.scard(key)
        total_friendships += friends_count

    text = (
        "<b>📊 Statistika</b>\n\n"
        f"👥 Jami foydalanuvchilar: <b>{total_users}</b>\n"
        f"🟢 Online: <b>{online_users}</b>\n"
        f"⚫ Offline: <b>{total_users - online_users}</b>\n"
        f"🤝 Do'stliklar: <b>{total_friendships // 2}</b>\n"
    )

    try:
        await callback.message.edit_text(text, reply_markup=admin_menu())
    except Exception:
        await callback.message.answer(text, reply_markup=admin_menu())

    await callback.answer()


@router.callback_query(F.data == "admin_users")
async def show_admin_users(callback: CallbackQuery):
    """Foydalanuvchilar ro'yxati"""
    if not is_admin(callback.from_user.id):
        await callback.answer("❌ Ruxsat yo'q!", show_alert=True)
        return

    # Birinchi 10 foydalanuvchini ko'rsatish
    all_keys = await db.redis.keys("user:*")
    users_text = []

    for i, key in enumerate(all_keys[:10]):
        user_id_str = key.decode() if isinstance(key, bytes) else key
        uid = user_id_str.split(":")[-1]
        user = await db.get_user(int(uid))
        location = await db.get_user_location(int(uid))

        if user:
            status = "🟢" if location else "⚫"
            users_text.append(
                f"{i+1}. {status} {user.get('nickname')} (@{user.get('username', 'N/A')})"
            )

    text = (
        "<b>👥 Foydalanuvchilar (10 ta)</b>\n\n"
        + "\n".join(users_text) +
        f"\n\n<i>Jami: {len(all_keys)} foydalanuvchi</i>\n\n"
        "📱 To'liq ro'yxat uchun Admin Panel dan foydalaning."
    )

    try:
        await callback.message.edit_text(text, reply_markup=admin_menu())
    except Exception:
        await callback.message.answer(text, reply_markup=admin_menu())

    await callback.answer()


@router.message(Command("broadcast"))
async def cmd_broadcast(message: Message, state: FSMContext):
    """Hammaga xabar yuborish"""
    if not is_admin(message.from_user.id):
        await message.answer("❌ Bu buyruq faqat adminlar uchun!")
        return

    # Xabar matnini olish
    args = message.text.split(maxsplit=1)
    if len(args) < 2:
        await message.answer(
            "❌ Xabar matnini kiriting!\n\n"
            "Masalan: <code>/broadcast Salom, hammaga!</code>"
        )
        return

    broadcast_text = args[1]

    # Barcha foydalanuvchilarga yuborish
    all_keys = await db.redis.keys("user:*")
    success = 0
    failed = 0

    status_msg = await message.answer(
        f"📤 Xabar yuborilmoqda...\n\n"
        f"Jami: {len(all_keys)}"
    )

    for key in all_keys:
        user_id_str = key.decode() if isinstance(key, bytes) else key
        uid = int(user_id_str.split(":")[-1])

        try:
            await message.bot.send_message(uid, broadcast_text)
            success += 1
        except:
            failed += 1

        # Har 50 ta xabarda yangilanish
        if (success + failed) % 50 == 0:
            await status_msg.edit_text(
                f"📤 Xabar yuborilmoqda...\n\n"
                f"✅ Yuborildi: {success}\n"
                f"❌ Xatolik: {failed}\n"
                f"📊 Jami: {len(all_keys)}"
            )

    await status_msg.edit_text(
        f"✅ <b>Xabar yuborish yakunlandi!</b>\n\n"
        f"✅ Muvaffaqiyatli: {success}\n"
        f"❌ Xatolik: {failed}\n"
        f"📊 Jami: {len(all_keys)}"
    )

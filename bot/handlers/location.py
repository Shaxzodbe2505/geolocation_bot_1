from aiogram import Router, F
from aiogram.types import Message, CallbackQuery, KeyboardButton, ReplyKeyboardMarkup

from bot.database.redis_client import db
from bot.keyboards.inline import location_menu, main_menu, back_to_main

router = Router()


def location_request_keyboard():
    """Joylashuv so'rash klaviaturasi"""
    keyboard = ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="📍 Joriy joylashuv yuborish", request_location=True)],
            [KeyboardButton(text="🔴 Live Location yuborish", request_location=True)],
            [KeyboardButton(text="🔙 Bekor qilish")]
        ],
        resize_keyboard=True,
        one_time_keyboard=True
    )
    return keyboard


@router.callback_query(F.data == "send_location")
async def send_location_menu(callback: CallbackQuery):
    """Joylashuv yuborish menyusi"""
    text = (
        "<b>📍 Joylashuv yuborish</b>\n\n"
        "Qaysi turdagi joylashuv yubormoqchisiz?"
    )
    try:
        await callback.message.edit_text(text, reply_markup=location_menu())
    except Exception:
        await callback.message.answer(text, reply_markup=location_menu())

    await callback.answer()


@router.callback_query(F.data == "send_current_location")
async def request_current_location(callback: CallbackQuery):
    """Joriy joylashuvni so'rash"""
    await callback.message.answer(
        "📍 <b>Joriy joylashuv</b>\n\n"
        "Pastdagi tugmani bosing va bir martalik joylashuvingizni yuboring.\n\n"
        "Bu joylashuv do'stlaringizga ko'rinadi.",
        reply_markup=location_request_keyboard()
    )
    await callback.answer()


@router.callback_query(F.data == "send_live_location")
async def request_live_location(callback: CallbackQuery):
    """Live location so'rash"""
    await callback.message.answer(
        "🔴 <b>Live Location (Jonli joylashuv)</b>\n\n"
        "Joylashuvni yuborgandan so'ng:\n"
        "1. Joylashuvga bosing\n"
        "2. 'Share for...' tugmasini bosing\n"
        "3. '8 hours' ni tanlang\n\n"
        "Shunda do'stlaringiz 8 soat davomida joylashuvingizni jonli kuzata oladilar!",
        reply_markup=location_request_keyboard()
    )
    await callback.answer()


@router.message(F.location)
async def handle_location(message: Message):
    """Joylashuv qabul qilish (joriy va live)"""
    location = message.location
    user = await db.get_user(message.from_user.id)

    if not user:
        await message.answer("❌ Avval /start buyrug'i orqali ro'yxatdan o'ting!")
        return

    # Live location tekshirish
    live_period = location.live_period if location.live_period else None

    # Joylashuvni saqlash
    await db.save_location(
        user_id=message.from_user.id,
        latitude=location.latitude,
        longitude=location.longitude,
        live_period=live_period
    )

    # Do'stlarga xabar yuborish
    friends = await db.get_friends(message.from_user.id)

    if live_period:
        response_text = (
            f"✅ <b>Live Location faollashtirildi!</b>\n\n"
            f"Joylashuvingiz <b>{live_period // 3600} soat</b> davomida do'stlaringizga ko'rinadi.\n\n"
            f"📊 Do'stlar soni: {len(friends)}\n\n"
            f"Ular endi sizni xaritada kuzata oladilar!"
        )

        # Do'stlarga bildirishnoma
        for friend_id in friends:
            try:
                await message.bot.send_message(
                    friend_id,
                    f"🔴 <b>{user.get('nickname')}</b> live location yoqdi!\n\n"
                    f"Xaritada ko'rish uchun /map buyrug'idan foydalaning."
                )
            except:
                pass  # Agar foydalanuvchi botni bloklagan bo'lsa
    else:
        response_text = (
            f"✅ <b>Joylashuv saqlandi!</b>\n\n"
            f"Sizning joriy joylashuvingiz do'stlaringizga ko'rinadi.\n\n"
            f"📊 Do'stlar soni: {len(friends)}"
        )

    await message.answer(response_text, reply_markup=main_menu())


@router.edited_message(F.location)
async def handle_location_update(message: Message):
    """Live location yangilanishi"""
    location = message.location

    # Joylashuvni yangilash
    await db.save_location(
        user_id=message.from_user.id,
        latitude=location.latitude,
        longitude=location.longitude,
        live_period=location.live_period
    )

    # Bu yerda hech narsa yozmasak ham bo'ladi, chunki xarita avtomatik yangilanadi


@router.callback_query(F.data == "delete_location")
async def delete_location(callback: CallbackQuery):
    """Joylashuvni o'chirish"""
    await db.delete_location(callback.from_user.id)

    text = (
        "✅ Joylashuvingiz o'chirildi!\n\n"
        "Endi do'stlaringiz sizni xaritada ko'ra olmaydilar."
    )

    try:
        await callback.message.edit_text(text, reply_markup=back_to_main())
    except Exception:
        await callback.message.answer(text, reply_markup=back_to_main())

    await callback.answer("Joylashuv o'chirildi")


@router.message(F.text == "🔙 Bekor qilish")
async def cancel_location(message: Message):
    """Joylashuv yuborishni bekor qilish"""
    await message.answer(
        "❌ Bekor qilindi.",
        reply_markup=main_menu()
    )
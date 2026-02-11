from aiogram import Router, F
from aiogram.filters import CommandStart, Command
from aiogram.types import Message, CallbackQuery
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup

from bot.database.redis_client import db
from bot.keyboards.inline import main_menu, back_to_main, accept_friend_request

router = Router()


class Registration(StatesGroup):
    nickname = State()


@router.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext):
    """Bot boshlanganda"""
    user = await db.get_user(message.from_user.id)

    # Deep link parametrini olish (do'st qo'shish uchun)
    args = message.text.split()
    friend_id = None
    if len(args) > 1:
        try:
            friend_id = int(args[1])
        except:
            pass

    if user:
        # Foydalanuvchi allaqachon ro'yxatdan o'tgan
        if friend_id and friend_id != message.from_user.id:
            # Do'st qo'shish
            friend = await db.get_user(friend_id)
            if friend and not await db.are_friends(message.from_user.id, friend_id):
                # Do'stlik so'rovi yaratish
                request_id = await db.create_friend_request(message.from_user.id, friend_id)

                try:
                    await message.bot.send_message(
                        friend_id,
                        f"👋 <b>{user.get('nickname')}</b> sizga do'stlik so'rovi yubordi!\n\n"
                        f"Qabul qilasizmi?",
                        reply_markup=accept_friend_request(request_id)
                    )

                    await message.answer(
                        f"✅ Do'stlik so'rovi <b>{friend.get('nickname')}</b> ga yuborildi!\n\n"
                        f"Ular qabul qilishini kutib turing.",
                        reply_markup=main_menu()
                    )
                except:
                    await message.answer(
                        "❌ Do'stingizga xabar yuborib bo'lmadi.",
                        reply_markup=main_menu()
                    )
            else:
                await message.answer(
                    f"Xush kelibsiz, {user.get('nickname')}! 👋",
                    reply_markup=main_menu()
                )
        else:
            await message.answer(
                f"Xush kelibsiz, {user.get('nickname')}! 👋\n\n"
                f"Jigar Bing botiga qaytib kelganingizdan xursandmiz.\n"
                f"Do'stlaringiz joylashuvini kuzatish uchun pastdagi tugmalardan foydalaning.",
                reply_markup=main_menu()
            )
    else:
        # Yangi foydalanuvchi
        if friend_id:
            await state.update_data(friend_id=friend_id)

        await message.answer(
            f"Assalomu alaykum, {message.from_user.first_name}! 👋\n\n"
            f"<b>Jigar Bing</b> botiga xush kelibsiz!\n\n"
            f"Bu bot orqali siz do'stlaringizning jonli joylashuvini xaritada ko'rishingiz mumkin.\n\n"
            f"Keling, avval sizga <b>nickname</b> tanlaymiz.\n"
            f"Nickname kiriting (masalan: jigar_bola):"
        )
        await state.set_state(Registration.nickname)


@router.message(Registration.nickname)
async def process_nickname(message: Message, state: FSMContext):
    """Nickname qabul qilish"""
    nickname = message.text.strip()

    # Nickname validatsiyasi
    if len(nickname) < 3:
        await message.answer("❌ Nickname kamida 3 ta belgidan iborat bo'lishi kerak. Qaytadan kiriting:")
        return

    if len(nickname) > 20:
        await message.answer("❌ Nickname 20 ta belgidan oshmasligi kerak. Qaytadan kiriting:")
        return

    if not nickname.replace("_", "").isalnum():
        await message.answer("❌ Nickname faqat harflar, raqamlar va '_' dan iborat bo'lishi mumkin. Qaytadan kiriting:")
        return

    # Foydalanuvchini saqlash
    await db.save_user(
        user_id=message.from_user.id,
        username=message.from_user.username,
        first_name=message.from_user.first_name,
        nickname=nickname
    )

    # Agar deep link orqali kelgan bo'lsa, do'st qo'shish
    data = await state.get_data()
    friend_id = data.get('friend_id')

    await state.clear()

    await message.answer(
        f"✅ Tabriklaymiz! Siz muvaffaqiyatli ro'yxatdan o'tdingiz.\n\n"
        f"Sizning nickname: <b>{nickname}</b>\n\n"
        f"Endi siz:\n"
        f"• Do'stlar qo'shishingiz\n"
        f"• Joylashuvingizni ulashishingiz\n"
        f"• Do'stlaringizni xaritada kuzatishingiz mumkin!\n\n"
        f"Quyidagi tugmalardan birini tanlang:",
        reply_markup=main_menu()
    )

    # Agar deep link bilan kelgan bo'lsa
    if friend_id:
        friend = await db.get_user(friend_id)
        if friend and friend_id != message.from_user.id:
            request_id = await db.create_friend_request(message.from_user.id, friend_id)

            try:
                await message.bot.send_message(
                    friend_id,
                    f"👋 <b>{nickname}</b> sizga do'stlik so'rovi yubordi!\n\n"
                    f"Qabul qilasizmi?",
                    reply_markup=accept_friend_request(request_id)
                )

                await message.answer(
                    f"✅ Do'stlik so'rovi <b>{friend.get('nickname')}</b> ga yuborildi!",
                    reply_markup=main_menu()
                )
            except:
                pass


@router.callback_query(F.data == "main_menu")
async def main_menu_callback(callback: CallbackQuery):
    """Asosiy menyuga qaytish"""
    user = await db.get_user(callback.from_user.id)

    text = (
        f"<b>Asosiy menyu</b>\n\n"
        f"Nickname: {user.get('nickname')}\n"
        f"Kerakli bo'limni tanlang:"
    )

    try:
        await callback.message.edit_text(text, reply_markup=main_menu())
    except Exception:
        await callback.message.answer(text, reply_markup=main_menu())

    await callback.answer()


@router.message(Command("help"))
async def cmd_help(message: Message):
    """Yordam kommandasi"""
    help_text = """
<b>📖 Jigar Bing - Qo'llanma</b>

<b>Asosiy funksiyalar:</b>

🗺 <b>Xaritani ochish</b> - Do'stlaringizni xaritada ko'rish
👥 <b>Do'stlarim</b> - Do'stlar ro'yxati
➕ <b>Do'st qo'shish</b> - Yangi do'st qo'shish
📍 <b>Joylashuv yuborish</b> - O'z joylashuvingizni ulashish

<b>Joylashuv turlari:</b>
• <b>Joriy joylashuv</b> - Bir martalik joylashuv
• <b>Live Location</b> - 8 soat davomida jonli joylashuv

<b>Maxfiylik:</b>
Faqat do'stlaringiz sizning joylashuvingizni ko'ra oladi.

<b>Yordam uchun:</b>
Savollaringiz bo'lsa, /support buyrug'idan foydalaning.
"""
    await message.answer(help_text, reply_markup=back_to_main())
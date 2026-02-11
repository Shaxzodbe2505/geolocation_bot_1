from aiogram import Router, F
from aiogram.types import Message, CallbackQuery
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.filters import Command

from bot.database.redis_client import db
from bot.keyboards.inline import friends_menu, accept_friend_request, back_to_main, main_menu

router = Router()


class AddFriend(StatesGroup):
    waiting_for_link = State()


@router.callback_query(F.data == "friends_list")
async def show_friends_list(callback: CallbackQuery):
    """Do'stlar ro'yxatini ko'rsatish"""
    friends = await db.get_friends(callback.from_user.id)

    if not friends:
        text = (
            "😔 Sizda hali do'stlar yo'q.\n\n"
            "Do'st qo'shish uchun pastdagi tugmani bosing:"
        )
        # Agar matn o'zgarmagan bo'lsa, faqat callback answer yuborish
        if callback.message.text != text or callback.message.reply_markup != friends_menu():
            try:
                await callback.message.edit_text(text, reply_markup=friends_menu())
            except Exception:
                pass
        await callback.answer()
        return

    # Do'stlar haqida ma'lumot
    friends_info = []
    for friend_id in friends:
        friend = await db.get_user(friend_id)
        location = await db.get_location(friend_id)

        status = "🟢 Online" if location else "⚫️ Offline"
        friends_info.append(
            f"• {friend.get('nickname', f'user_{friend_id}')} - {status}"
        )

    text = (
        f"<b>👥 Do'stlarim ({len(friends)})</b>\n\n"
        + "\n".join(friends_info)
    )

    # Agar matn o'zgarmagan bo'lsa, faqat callback answer yuborish
    if callback.message.text != text:
        try:
            await callback.message.edit_text(text, reply_markup=friends_menu())
        except Exception:
            pass

    await callback.answer("Do'stlar ro'yxati yangilandi")


@router.callback_query(F.data == "add_friend")
async def add_friend_start(callback: CallbackQuery, state: FSMContext):
    """Do'st qo'shish jarayonini boshlash"""
    text = (
        "<b>➕ Do'st qo'shish</b>\n\n"
        "Do'stingizdan olingan havolani yoki ID ni kiriting:\n\n"
        "Bekor qilish uchun /cancel yozing."
    )
    try:
        await callback.message.edit_text(text, reply_markup=back_to_main())
    except Exception:
        await callback.message.answer(text, reply_markup=back_to_main())

    await state.set_state(AddFriend.waiting_for_link)
    await callback.answer()


@router.message(AddFriend.waiting_for_link)
async def process_friend_link(message: Message, state: FSMContext):
    """Do'st havolasini qayta ishlash"""
    if message.text == "/cancel":
        await state.clear()
        await message.answer("❌ Bekor qilindi.", reply_markup=main_menu())
        return

    # Havola yoki ID dan friend_id ni olish
    try:
        # Agar raqam kiritilgan bo'lsa
        if message.text.isdigit():
            friend_id = int(message.text)
        # Agar havola kiritilgan bo'lsa
        elif "t.me/" in message.text or "start=" in message.text:
            # Havoladan ID ni ajratib olish
            parts = message.text.split("start=")
            if len(parts) > 1:
                friend_id = int(parts[1].split("&")[0])
            else:
                raise ValueError("Noto'g'ri havola formati")
        else:
            raise ValueError("Noto'g'ri format")

        # O'zini qo'shishga harakat qilmasligini tekshirish
        if friend_id == message.from_user.id:
            await message.answer(
                "❌ Siz o'zingizni do'st sifatida qo'sha olmaysiz!",
                reply_markup=back_to_main()
            )
            return

        # Do'st mavjudligini tekshirish
        friend = await db.get_user(friend_id)
        if not friend:
            await message.answer(
                "❌ Bu foydalanuvchi botdan foydalanmaydi.\n\n"
                "Do'stingizga botni ishlatishni taklif qiling!",
                reply_markup=back_to_main()
            )
            return

        # Allaqachon do'st emasligini tekshirish
        if await db.are_friends(message.from_user.id, friend_id):
            await message.answer(
                f"ℹ️ Siz allaqachon <b>{friend.get('nickname')}</b> bilan do'stsiz!",
                reply_markup=back_to_main()
            )
            return

        # Do'stlik so'rovi yuborish
        request_id = await db.create_friend_request(message.from_user.id, friend_id)
        user = await db.get_user(message.from_user.id)

        # Do'stga xabar yuborish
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
                "❌ Do'stingizga xabar yuborib bo'lmadi.\n"
                "Ular botni bloklagan bo'lishi mumkin.",
                reply_markup=back_to_main()
            )

        await state.clear()

    except Exception as e:
        await message.answer(
            "❌ Noto'g'ri havola yoki ID!\n\n"
            "Iltimos, to'g'ri havola yoki raqamli ID kiriting.",
            reply_markup=back_to_main()
        )


@router.callback_query(F.data.startswith("accept_friend:"))
async def accept_friend(callback: CallbackQuery):
    """Do'stlik so'rovini qabul qilish"""
    request_id = callback.data.split(":", 1)[1]

    try:
        await db.accept_friend_request(request_id)

        from_user_id, to_user_id = request_id.split(":")
        from_user = await db.get_user(int(from_user_id))
        to_user = await db.get_user(int(to_user_id))

        await callback.message.edit_text(
            f"✅ Siz <b>{from_user.get('nickname')}</b> bilan do'st bo'ldingiz!\n\n"
            f"Endi bir-biringizning joylashuvini ko'rishingiz mumkin."
        )

        # So'rov yuborgan odamga xabar
        try:
            await callback.bot.send_message(
                int(from_user_id),
                f"🎉 <b>{to_user.get('nickname')}</b> sizning do'stlik so'rovingizni qabul qildi!\n\n"
                f"Endi bir-biringizning joylashuvini xaritada ko'rishingiz mumkin.",
                reply_markup=main_menu()
            )
        except:
            pass

        await callback.answer("Do'st qo'shildi!", show_alert=True)

    except Exception as e:
        await callback.message.edit_text(
            "❌ Xatolik yuz berdi. So'rov allaqachon qayta ishlangan bo'lishi mumkin."
        )
        await callback.answer()


@router.callback_query(F.data.startswith("reject_friend:"))
async def reject_friend(callback: CallbackQuery):
    """Do'stlik so'rovini rad etish"""
    request_id = callback.data.split(":", 1)[1]

    await db.reject_friend_request(request_id)

    await callback.message.edit_text(
        "❌ Do'stlik so'rovi rad etildi."
    )
    await callback.answer()


@router.callback_query(F.data == "my_link")
async def my_friend_link(callback: CallbackQuery):
    """O'zining do'st qo'shish havolasini olish"""
    user_id = callback.from_user.id
    bot_username = (await callback.bot.get_me()).username

    link = f"https://t.me/{bot_username}?start={user_id}"

    text = (
        f"<b>🔗 Sizning havolangiz:</b>\n\n"
        f"<code>{link}</code>\n\n"
        f"Bu havolani do'stlaringizga yuboring va ular sizni qo'sha oladilar!\n\n"
        f"Yoki ularga shunchaki <code>{user_id}</code> raqamini bering."
    )

    try:
        await callback.message.edit_text(text, reply_markup=back_to_main())
    except Exception:
        await callback.message.answer(text, reply_markup=back_to_main())

    await callback.answer()


@router.message(Command("cancel"))
async def cancel_command(message: Message, state: FSMContext):
    """Har qanday jarayonni bekor qilish"""
    await state.clear()
    await message.answer("❌ Jarayon bekor qilindi.", reply_markup=main_menu())
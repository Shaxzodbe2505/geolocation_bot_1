from aiogram import Router, F
from aiogram.types import (
    InlineQuery, InlineQueryResultArticle, InlineQueryResultLocation,
    InputTextMessageContent, InputLocationMessageContent
)
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
import logging

import config
from bot.database.redis_client import db

router = Router()
logger = logging.getLogger(__name__)


@router.inline_query()
async def inline_query_handler(inline_query: InlineQuery):
    """
    Inline mode handler - istalgan chatda @bilfriendbot yozganda
    """
    logger.info(f"🔍 Inline query keldi: user={inline_query.from_user.id}, query='{inline_query.query}'")

    # Foydalanuvchi ro'yxatdan o'tganligini tekshirish
    user = await db.get_user(inline_query.from_user.id)
    logger.info(f"👤 User topildi: {user is not None}")

    if not user:
        # Ro'yxatdan o'tmagan foydalanuvchi uchun
        results = [
            InlineQueryResultArticle(
                id='not_registered',
                title='❌ Avval botdan ro\'yxatdan o\'ting',
                description='Botni ishlatish uchun /start bosing',
                input_message_content=InputTextMessageContent(
                    message_text=(
                        '❌ Siz hali botdan ro\'yxatdan o\'tmagansiz!\n\n'
                        'Botni ishlatish uchun:\n'
                        '1. @bilfriendbot ga o\'ting\n'
                        '2. /start bosing\n'
                        '3. Nickname kiriting\n\n'
                        'Keyin inline rejimda ishlata olasiz!'
                    )
                ),
                reply_markup=InlineKeyboardMarkup(
                    inline_keyboard=[
                        [
                            InlineKeyboardButton(
                                text='🤖 Botni ochish',
                                url='https://t.me/bilfriendbot'
                            )
                        ]
                    ]
                ),
                thumbnail_url='https://cdn-icons-png.flaticon.com/512/1828/1828640.png'
            )
        ]

        logger.info("⚠️ User ro'yxatdan o'tmagan, registration message yuborildi")
        await inline_query.answer(results, cache_time=10, is_personal=True)
        return

    # Ro'yxatdan o'tgan foydalanuvchi uchun
    # Do'stlar ro'yxatini olish
    user_friends = user.get('friends', [])
    logger.info(f"👥 Do'stlar soni: {len(user_friends)}")

    results = []

    # Har bir do'st uchun inline result yaratish
    for friend_id in user_friends:
        friend = await db.get_user(friend_id)
        if not friend:
            continue

        friend_nickname = friend.get('nickname', 'Unknown')
        friend_location = friend.get('location', {})
        lat = friend_location.get('latitude')
        lon = friend_location.get('longitude')

        if not lat or not lon:
            # Joylashuv yo'q
            results.append(
                InlineQueryResultArticle(
                    id=f'friend_{friend_id}_no_location',
                    title=f'👤 {friend_nickname}',
                    description='Joylashuv mavjud emas',
                    input_message_content=InputTextMessageContent(
                        message_text=f'👤 <b>{friend_nickname}</b>\n❌ Joylashuv hali yuborilmagan',
                        parse_mode='HTML'
                    ),
                    thumbnail_url='https://cdn-icons-png.flaticon.com/512/1077/1077063.png'
                )
            )
        else:
            # Joylashuv mavjud - Location yuborish
            results.append(
                InlineQueryResultLocation(
                    id=f'friend_{friend_id}_location',
                    latitude=lat,
                    longitude=lon,
                    title=f'📍 {friend_nickname}',
                    reply_markup=InlineKeyboardMarkup(
                        inline_keyboard=[
                            [
                                InlineKeyboardButton(
                                    text='🗺️ Xaritada ochish',
                                    url='https://t.me/bilfriendbot/BILBOT1'
                                )
                            ]
                        ]
                    ),
                    thumbnail_url='https://cdn-icons-png.flaticon.com/512/684/684908.png'
                )
            )

    # Agar do'stlar yo'q bo'lsa
    if not results:
        results.append(
            InlineQueryResultArticle(
                id='no_friends',
                title='👥 Do\'stlar topilmadi',
                description='Avval do\'st qo\'shing',
                input_message_content=InputTextMessageContent(
                    message_text=(
                        '👥 Sizda hali do\'stlar yo\'q!\n\n'
                        'Do\'st qo\'shish uchun:\n'
                        '1. Botga o\'ting\n'
                        '2. "👥 Do\'stlarim" tugmasini bosing\n'
                        '3. Do\'st qo\'shing'
                    ),
                    parse_mode='HTML'
                ),
                reply_markup=InlineKeyboardMarkup(
                    inline_keyboard=[
                        [
                            InlineKeyboardButton(
                                text='🤖 Botni ochish',
                                url='https://t.me/bilfriendbot'
                            )
                        ]
                    ]
                ),
                thumbnail_url='https://cdn-icons-png.flaticon.com/512/1077/1077114.png'
            )
        )

    # Query bo'yicha filter qilish
    query_text = inline_query.query.lower().strip()
    if query_text:
        # Do'st nomi bo'yicha qidirish
        filtered_results = [
            r for r in results
            if query_text in r.title.lower()
        ]
        if not filtered_results:
            filtered_results = results
    else:
        filtered_results = results

    logger.info(f"✅ {len(filtered_results)} ta natija yuborilmoqda")
    try:
        await inline_query.answer(
            filtered_results,
            cache_time=10,
            is_personal=True
        )
        logger.info("✅ Inline query muvaffaqiyatli yuborildi")
    except Exception as e:
        logger.error(f"❌ Inline query yuborishda xatolik: {e}", exc_info=True)

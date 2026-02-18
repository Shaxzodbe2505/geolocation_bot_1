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
    # Do'stlar ro'yxatini olish (Redis SET dan)
    user_friends = await db.get_friends(inline_query.from_user.id)
    logger.info(f"👥 Do'stlar soni: {len(user_friends)}")

    results = []

    # Har bir do'st uchun 2 ta variant: Rasm va GIF
    for friend_id in user_friends:
        friend = await db.get_user(friend_id)
        if not friend:
            continue

        friend_nickname = friend.get('nickname', 'Unknown')

        # Joylashuvni Redis dan olish
        friend_location = await db.get_location(friend_id)

        if not friend_location:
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
            lat = friend_location.get('latitude')
            lon = friend_location.get('longitude')

            # 1. Rasm varianti - Static xarita rasmi
            results.append(
                InlineQueryResultArticle(
                    id=f'friend_{friend_id}_photo',
                    title=f'📍 {friend_nickname} - Rasm',
                    description='Joylashuvni rasm sifatida yuborish',
                    input_message_content=InputTextMessageContent(
                        message_text=(
                            f'📍 <b>{friend_nickname}</b> joylashuvi\n\n'
                            f'📌 Koordinatalar: {lat:.6f}, {lon:.6f}\n'
                            f'🗺️ Xaritada ko\'rish uchun pastdagi tugmani bosing'
                        ),
                        parse_mode='HTML'
                    ),
                    reply_markup=InlineKeyboardMarkup(
                        inline_keyboard=[
                            [
                                InlineKeyboardButton(
                                    text='🗺️ Xaritada ochish',
                                    url='https://t.me/bilfriendbot/BILBOT1'
                                )
                            ],
                            [
                                InlineKeyboardButton(
                                    text='🌐 Google Maps',
                                    url=f'https://www.google.com/maps?q={lat},{lon}'
                                )
                            ]
                        ]
                    ),
                    thumbnail_url=f'https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/pin-s+ff0000({lon},{lat})/{lon},{lat},14,0/300x200?access_token=pk.eyJ1Ijoic2hheHpvZGJlIiwiYSI6ImNtbGc3YzBvazBhOXMzZHNoa2tsNmg0ZHAifQ.e2DU3BV89KzreGk0svTaQg'
                )
            )

            # 2. GIF varianti - Animated zoom-in xarita
            results.append(
                InlineQueryResultArticle(
                    id=f'friend_{friend_id}_gif',
                    title=f'🎬 {friend_nickname} - GIF',
                    description='Joylashuvni animatsiya bilan ko\'rsatish',
                    input_message_content=InputTextMessageContent(
                        message_text=(
                            f'🎬 <b>{friend_nickname}</b> joylashuvi (Animatsiya)\n\n'
                            f'📌 Koordinatalar: {lat:.6f}, {lon:.6f}\n'
                            f'🗺️ Xaritada ko\'rish uchun pastdagi tugmani bosing'
                        ),
                        parse_mode='HTML'
                    ),
                    reply_markup=InlineKeyboardMarkup(
                        inline_keyboard=[
                            [
                                InlineKeyboardButton(
                                    text='🗺️ Xaritada ochish',
                                    url='https://t.me/bilfriendbot/BILBOT1'
                                )
                            ],
                            [
                                InlineKeyboardButton(
                                    text='🌐 Google Maps',
                                    url=f'https://www.google.com/maps?q={lat},{lon}'
                                )
                            ]
                        ]
                    ),
                    thumbnail_url=f'https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/pin-s+ff0000({lon},{lat})/{lon},{lat},12,0/300x200?access_token=pk.eyJ1Ijoic2hheHpvZGJlIiwiYSI6ImNtbGc3YzBvazBhOXMzZHNoa2tsNmg0ZHAifQ.e2DU3BV89KzreGk0svTaQg'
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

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
    # Mini App URL (BotFather da o'rnatilgan: BILBOT1)
    webapp_url = 'https://t.me/bilfriendbot/BILBOT1'

    # Foydalanuvchining oxirgi joylashuvini olish
    location_data = user.get('location', {})
    latitude = location_data.get('latitude')
    longitude = location_data.get('longitude')

    results = []

    # Agar joylashuv mavjud bo'lsa - to'g'ridan-to'g'ri xarita ko'rsatish
    if latitude and longitude:
        results.append(
            InlineQueryResultLocation(
                id='my_location',
                latitude=latitude,
                longitude=longitude,
                title=f'📍 {user.get("nickname")} joylashuvi',
                reply_markup=InlineKeyboardMarkup(
                    inline_keyboard=[
                        [
                            InlineKeyboardButton(
                                text='🗺️ Barcha do\'stlarni xaritada ko\'rish',
                                url=webapp_url
                            )
                        ]
                    ]
                ),
                thumbnail_url='https://cdn-icons-png.flaticon.com/512/684/684908.png'
            )
        )

    # Xarita ochish uchun variant
    results.append(
        InlineQueryResultArticle(
            id='open_map',
            title='🗺️ Barcha do\'stlarni xaritada ko\'rish',
            description=f'Do\'stlaringizni real vaqtda kuzating',
            input_message_content=InputTextMessageContent(
                message_text=(
                    f'🗺️ <b>{user.get("nickname")}</b> do\'stlarini xaritada kuzatmoqda!\n\n'
                    f'Siz ham do\'stlaringizni real vaqtda kuzatmoqchimisiz?\n'
                    f'👇 Pastdagi tugmani bosing:'
                ),
                parse_mode='HTML'
            ),
            reply_markup=InlineKeyboardMarkup(
                inline_keyboard=[
                    [
                        InlineKeyboardButton(
                            text='🗺️ Xaritani ochish',
                            url=webapp_url
                        )
                    ]
                ]
            ),
            thumbnail_url='https://cdn-icons-png.flaticon.com/512/854/854878.png'
        )
    )

    # Query bo'yicha qidirish (agar biror narsa yozilgan bo'lsa)
    query_text = inline_query.query.lower().strip()

    if query_text:
        # Query bo'yicha filter qilish
        filtered_results = []

        if 'joy' in query_text or 'location' in query_text or 'men' in query_text:
            # Faqat location natijasini ko'rsatish
            if latitude and longitude:
                filtered_results.append(results[0])
            else:
                filtered_results = results

        elif 'xarita' in query_text or 'map' in query_text or 'dost' in query_text:
            # Faqat xarita ochish natijasini ko'rsatish
            filtered_results.append(results[-1])

        else:
            # Agar hech narsa topilmasa, barchasini ko'rsatish
            filtered_results = results
    else:
        # Bo'sh query uchun barcha natijalarni ko'rsatish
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

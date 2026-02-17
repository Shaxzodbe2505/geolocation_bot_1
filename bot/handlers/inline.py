from aiogram import Router, F
from aiogram.types import InlineQuery, InlineQueryResultArticle, InputTextMessageContent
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

    results = [
        InlineQueryResultArticle(
            id='open_map',
            title='🗺️ Xaritani ochish',
            description=f'Do\'stlaringizni xaritada ko\'ring',
            input_message_content=InputTextMessageContent(
                message_text=(
                    f'🗺️ <b>{user.get("nickname")}</b> do\'stlarini xaritada ko\'rmoqda!\n\n'
                    f'Siz ham do\'stlaringizni xaritada kuzatmoqchimisiz?\n'
                    f'Pastdagi tugmani bosing:'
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
        ),
        InlineQueryResultArticle(
            id='share_location',
            title='📍 Joylashuvni ulashish',
            description='Hozirgi joylashuvingizni do\'stlar bilan baham ko\'ring',
            input_message_content=InputTextMessageContent(
                message_text=(
                    f'📍 <b>{user.get("nickname")}</b> joylashuvini ulashmoqda!\n\n'
                    f'Siz ham o\'z joylashuvingizni ulashing va xaritada ko\'ring:'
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
                    ],
                    [
                        InlineKeyboardButton(
                            text='🤖 Botni ochish',
                            url='https://t.me/bilfriendbot'
                        )
                    ]
                ]
            ),
            thumbnail_url='https://cdn-icons-png.flaticon.com/512/684/684908.png'
        ),
        InlineQueryResultArticle(
            id='invite_friend',
            title='👥 Do\'stni taklif qilish',
            description='Do\'stingizni botga taklif qiling',
            input_message_content=InputTextMessageContent(
                message_text=(
                    f'👋 <b>{user.get("nickname")}</b> sizni Jigar Bing botiga taklif qilmoqda!\n\n'
                    f'🗺️ Bu bot orqali siz:\n'
                    f'• Do\'stlaringizni xaritada real vaqtda kuzatishingiz\n'
                    f'• O\'z joylashuvingizni ulashishingiz\n'
                    f'• Xavfsiz zonalar yaratishingiz mumkin!\n\n'
                    f'👇 Boshlash:'
                ),
                parse_mode='HTML'
            ),
            reply_markup=InlineKeyboardMarkup(
                inline_keyboard=[
                    [
                        InlineKeyboardButton(
                            text='🚀 Botni boshlash',
                            url=f'https://t.me/bilfriendbot?start={inline_query.from_user.id}'
                        )
                    ],
                    [
                        InlineKeyboardButton(
                            text='🗺️ Xaritani ochish',
                            url=webapp_url
                        )
                    ]
                ]
            ),
            thumbnail_url='https://cdn-icons-png.flaticon.com/512/1077/1077114.png'
        ),
    ]

    # Query bo'yicha qidirish (agar biror narsa yozilgan bo'lsa)
    query_text = inline_query.query.lower().strip()

    if query_text:
        # Query bo'yicha filter qilish
        filtered_results = []

        if 'xarita' in query_text or 'map' in query_text or 'korin' in query_text:
            filtered_results.append(results[0])

        if 'joy' in query_text or 'location' in query_text or 'ulash' in query_text:
            filtered_results.append(results[1])

        if 'taklif' in query_text or 'invite' in query_text or 'dost' in query_text or 'friend' in query_text:
            filtered_results.append(results[2])

        # Agar hech narsa topilmasa, barchasini ko'rsatish
        if not filtered_results:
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

import asyncio
import logging
import os
from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties
from aiohttp import web

import config
from bot.database.redis_client import db
from bot.handlers import start, location, friends, webapp, admin, inline
from bot.api import create_app

# Logging sozlash
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Railway yoki local tekshirish
IS_RAILWAY = os.getenv("RAILWAY_ENVIRONMENT") is not None


async def start_api_server(dp, bot):
    """API server ishga tushirish"""
    from aiohttp import web
    from aiogram.types import Update

    app = create_app()

    # Webhook path
    WEBHOOK_PATH = f"/webhook/{config.BOT_TOKEN}"

    # Railway URL'ni tozalash va to'g'ri format qilish
    railway_url = config.RAILWAY_URL.strip()
    # Agar / bilan tugasa, olib tashlash
    if railway_url.endswith('/'):
        railway_url = railway_url[:-1]
    # https:// qo'shish (agar yo'q bo'lsa)
    if not railway_url.startswith('http'):
        railway_url = f"https://{railway_url}"

    WEBHOOK_URL = f"{railway_url}{WEBHOOK_PATH}"

    logger.info(f"🔧 Railway URL: {railway_url}")
    logger.info(f"🔧 Webhook Path: {WEBHOOK_PATH}")

    # Webhook handler
    async def webhook_handler(request):
        try:
            logger.info(f"Webhook so'rov keldi: {request.path}")

            # JSON ma'lumotni olish
            data = await request.json()
            logger.info(f"Webhook data: {data}")

            # Update yaratish
            update = Update(**data)

            # Update'ni bot'ga yuborish
            await dp.feed_update(bot, update)

            logger.info("Update muvaffaqiyatli handle qilindi")
            return web.Response(text="ok", status=200)
        except Exception as e:
            logger.error(f"Webhook error: {e}", exc_info=True)
            return web.Response(text=str(e), status=200)  # 200 qaytarish kerak!

    # Webhook route qo'shish
    app.router.add_post(WEBHOOK_PATH, webhook_handler)

    # Server ishga tushirish
    runner = web.AppRunner(app)
    await runner.setup()

    # Railway'da PORT environment variable ishlatiladi
    # Railway MUHIM: $PORT variable majburiy!
    port_env = os.getenv("PORT")
    if not port_env:
        logger.error("❌ PORT environment variable topilmadi!")
        port = 8080
    else:
        port = int(port_env)

    port_status = port_env or "NONE"
    logger.info(f"🔧 PORT environment variable: {port_status}")
    logger.info(f"🔧 Using port: {port}")
    logger.info(f"🔧 Binding to: 0.0.0.0:{port}")

    try:
        site = web.TCPSite(runner, '0.0.0.0', port)
        await site.start()
        logger.info(f"✅ TCPSite muvaffaqiyatli ishga tushdi")
    except Exception as e:
        logger.error(f"❌ TCPSite ishga tushirishda xato: {e}", exc_info=True)
        raise

    logger.info(f"🌐 API server ishga tushdi: 0.0.0.0:{port}")
    logger.info(f"🔗 Webhook URL: {WEBHOOK_URL}")
    railway_env = os.getenv('RAILWAY_ENVIRONMENT', 'NONE')
    logger.info(f"🔧 Railway Environment: {railway_env}")

    # Webhook o'rnatish
    try:
        # Eski webhookni o'chirish (agar boshqa URL da bo'lsa)
        await bot.delete_webhook(drop_pending_updates=False)
        logger.info("🗑️ Eski webhook o'chirildi")

        # Yangi webhook o'rnatish
        allowed_updates = dp.resolve_used_update_types()
        logger.info(f"🔧 Allowed updates: {allowed_updates}")

        await bot.set_webhook(
            url=WEBHOOK_URL,
            allowed_updates=allowed_updates,
            drop_pending_updates=False
        )

        # Tekshirish
        webhook_info = await bot.get_webhook_info()
        logger.info("✅ Webhook o'rnatildi")
        logger.info(f"📍 Webhook URL: {webhook_info.url}")
        logger.info(f"📊 Pending updates: {webhook_info.pending_update_count}")
        logger.info(f"📋 Allowed updates list: {webhook_info.allowed_updates}")

        if webhook_info.last_error_message:
            logger.warning(f"⚠️ Last webhook error: {webhook_info.last_error_message}")
    except Exception as e:
        logger.error(f"❌ Webhook o'rnatishda xato: {e}", exc_info=True)
        raise  # Xato bo'lsa, bot ishga tushmasin

    return runner


async def main():
    """Bot ishga tushirish"""
    # Bot va Dispatcher
    bot = Bot(
        token=config.BOT_TOKEN,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML)
    )
    dp = Dispatcher()

    # Redis ulanish
    await db.connect()
    logger.info("✅ Redis bilan ulanish o'rnatildi")

    # Handlerlarni ro'yxatdan o'tkazish
    dp.include_router(inline.router)  # Inline mode - birinchi
    dp.include_router(start.router)
    dp.include_router(location.router)
    dp.include_router(friends.router)
    dp.include_router(webapp.router)
    dp.include_router(admin.router)

    if IS_RAILWAY:
        # Railway - Webhook rejimi
        logger.info("🌐 Railway muhitida ishga tushmoqda (Webhook)")
        api_runner = await start_api_server(dp, bot)
        logger.info("🚀 Bot ishga tushdi! (Webhook rejimida)")

        try:
            # Server to'xtatilmasligi uchun kutish
            await asyncio.Event().wait()
        finally:
            # Yopilishda
            await api_runner.cleanup()
            await db.close()
            await bot.session.close()
            logger.info("👋 Bot to'xtatildi")
    else:
        # Local - Polling rejimi
        logger.info("💻 Local muhitda ishga tushmoqda (Polling)")

        # API server ishga tushirish (webhook'siz)
        from aiohttp import web
        app = create_app()
        runner = web.AppRunner(app)
        await runner.setup()
        site = web.TCPSite(runner, 'localhost', 8080)
        await site.start()
        logger.info("🌐 API server ishga tushdi: http://localhost:8080")

        logger.info("🚀 Bot ishga tushdi! (Polling rejimida)")

        try:
            # Botni polling rejimida ishga tushirish
            await dp.start_polling(bot, allowed_updates=dp.resolve_used_update_types())
        finally:
            # Yopilishda
            await runner.cleanup()
            await db.close()
            await bot.session.close()
            logger.info("👋 Bot to'xtatildi")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("⚠️ Bot to'xtatildi (Ctrl+C)")
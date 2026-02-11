import asyncio
import logging
from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties
from aiohttp import web

import config
from bot.database.redis_client import db
from bot.handlers import start, location, friends, webapp, admin
from bot.api import create_app

# Logging sozlash
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


async def start_api_server():
    """API server ishga tushirish"""
    app = create_app()
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, 'localhost', 8080)
    await site.start()
    logger.info("🌐 API server ishga tushdi: http://localhost:8080")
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

    # API server ishga tushirish
    api_runner = await start_api_server()

    # Handlerlarni ro'yxatdan o'tkazish
    dp.include_router(start.router)
    dp.include_router(location.router)
    dp.include_router(friends.router)
    dp.include_router(webapp.router)
    dp.include_router(admin.router)

    logger.info("🚀 Bot ishga tushdi!")

    try:
        # Botni ishga tushirish
        await dp.start_polling(bot, allowed_updates=dp.resolve_used_update_types())
    finally:
        # Yopilishda
        await api_runner.cleanup()
        await db.close()
        await bot.session.close()
        logger.info("👋 Bot to'xtatildi")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("⚠️ Bot to'xtatildi (Ctrl+C)")
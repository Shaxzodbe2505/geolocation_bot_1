#!/usr/bin/env python3
"""
Railway webhook holatini tekshirish scripti
"""
import asyncio
import os
from aiogram import Bot
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")


async def check_webhook():
    """Webhook holatini tekshirish"""
    bot = Bot(token=BOT_TOKEN)

    try:
        # Webhook info olish
        webhook_info = await bot.get_webhook_info()

        print("=" * 60)
        print("WEBHOOK HOLATI")
        print("=" * 60)
        print(f"URL: {webhook_info.url}")
        print(f"Has custom certificate: {webhook_info.has_custom_certificate}")
        print(f"Pending update count: {webhook_info.pending_update_count}")
        print(f"Last error date: {webhook_info.last_error_date}")
        print(f"Last error message: {webhook_info.last_error_message}")
        print(f"Max connections: {webhook_info.max_connections}")
        print(f"Allowed updates: {webhook_info.allowed_updates}")
        print("=" * 60)

        if not webhook_info.url:
            print("\n⚠️ WEBHOOK O'RNATILMAGAN!")
            print("Bot polling rejimida ishlashi kerak yoki Railway da webhook o'rnatish kerak.")
        elif webhook_info.last_error_message:
            print(f"\n❌ WEBHOOK XATOSI: {webhook_info.last_error_message}")
            print(f"Xato vaqti: {webhook_info.last_error_date}")
        else:
            print("\n✅ Webhook to'g'ri o'rnatilgan!")

    except Exception as e:
        print(f"❌ XATO: {e}")
    finally:
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(check_webhook())

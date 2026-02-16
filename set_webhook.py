#!/usr/bin/env python3
"""
Railway webhook o'rnatish scripti
"""
import asyncio
import os
from aiogram import Bot
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")
RAILWAY_URL = os.getenv("RAILWAY_URL", "https://geolocationbot1-production.up.railway.app")


async def set_webhook():
    """Webhook o'rnatish"""
    bot = Bot(token=BOT_TOKEN)

    # Webhook URL
    webhook_url = f"{RAILWAY_URL}/webhook/{BOT_TOKEN}"

    print("="* 60)
    print("WEBHOOK O'RNATISH")
    print("=" * 60)
    print(f"Bot Token: {BOT_TOKEN[:20]}...")
    print(f"Railway URL: {RAILWAY_URL}")
    print(f"Webhook URL: {webhook_url}")
    print("=" * 60)

    try:
        # Webhook o'rnatish
        result = await bot.set_webhook(
            url=webhook_url,
            allowed_updates=["message", "edited_message", "callback_query"]
        )

        if result:
            print("\nWebhook muvaffaqiyatli o'rnatildi!")

            # Tekshirish
            webhook_info = await bot.get_webhook_info()
            print(f"\nWebhook URL: {webhook_info.url}")
            print(f"Pending updates: {webhook_info.pending_update_count}")
        else:
            print("\nWebhook o'rnatishda xato!")

    except Exception as e:
        print(f"\nXATO: {e}")
    finally:
        await bot.session.close()


async def delete_webhook():
    """Webhook o'chirish (polling uchun)"""
    bot = Bot(token=BOT_TOKEN)

    try:
        result = await bot.delete_webhook()
        if result:
            print("\nWebhook o'chirildi!")
        else:
            print("\nWebhook o'chirishda xato!")
    except Exception as e:
        print(f"\nXATO: {e}")
    finally:
        await bot.session.close()


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "delete":
        print("Webhook o'chirilmoqda...")
        asyncio.run(delete_webhook())
    else:
        asyncio.run(set_webhook())

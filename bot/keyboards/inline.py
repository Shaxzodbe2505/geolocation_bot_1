from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
import config


def main_menu():
    """Asosiy menyu"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🗺 Xaritani ochish", web_app=WebAppInfo(url=config.WEBAPP_URL))],
        [InlineKeyboardButton(text="👥 Do'stlarim", callback_data="friends_list")],
        [InlineKeyboardButton(text="➕ Do'st qo'shish", callback_data="add_friend")],
        [InlineKeyboardButton(text="📍 Joylashuv yuborish", callback_data="send_location")],
        [InlineKeyboardButton(text="⚙️ Sozlamalar", callback_data="settings")]
    ])
    return keyboard

def location_menu():
    """Joylashuv yuborish menyusi"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="📍 Joriy joylashuv", callback_data="send_current_location")],
        [InlineKeyboardButton(text="🔴 Live Location (8 soat)", callback_data="send_live_location")],
        [InlineKeyboardButton(text="🔙 Ortga", callback_data="main_menu")]
    ])
    return keyboard

def friends_menu():
    """Do'stlar menyusi"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="👥 Do'stlar ro'yxati", callback_data="friends_list")],
        [InlineKeyboardButton(text="➕ Do'st qo'shish", callback_data="add_friend")],
        [InlineKeyboardButton(text="🔗 Mening havolam", callback_data="my_link")],
        [InlineKeyboardButton(text="🔙 Ortga", callback_data="main_menu")]
    ])
    return keyboard

def accept_friend_request(request_id: str):
    """Do'stlik so'rovini qabul/rad qilish"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [
            InlineKeyboardButton(text="✅ Qabul qilish", callback_data=f"accept_friend:{request_id}"),
            InlineKeyboardButton(text="❌ Rad etish", callback_data=f"reject_friend:{request_id}")
        ]
    ])
    return keyboard

def settings_menu():
    """Sozlamalar menyusi"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="✏️ Nickname o'zgartirish", callback_data="change_nickname")],
        [InlineKeyboardButton(text="🔕 Bildirishnomalar", callback_data="notifications")],
        [InlineKeyboardButton(text="🗑 Joylashuvni o'chirish", callback_data="delete_location")],
        [InlineKeyboardButton(text="🔙 Ortga", callback_data="main_menu")]
    ])
    return keyboard

def back_to_main():
    """Orqaga qaytish"""
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🔙 Asosiy menyu", callback_data="main_menu")]
    ])
    return keyboard
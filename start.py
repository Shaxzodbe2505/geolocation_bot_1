"""
Bot va API serverni ishga tushirish scripti
Agar server ishlab tursa, xabar beradi
"""
import socket
import sys
import subprocess
import os

def check_port(port):
    """Portni band yoki yo'qligini tekshirish"""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    result = sock.connect_ex(('127.0.0.1', port))
    sock.close()
    return result == 0  # True = band, False = bo'sh

if __name__ == "__main__":
    PORT = 8080

    if check_port(PORT):
        print(f"\n[OK] Server allaqachon ishlayapti: http://localhost:{PORT}")
        print("[!] Serverni to'xtatish uchun: Ctrl+C bosing yoki terminalni yoping")
        print("[!] Yoki 'python stop.py' buyrug'ini bajaring")
        sys.exit(0)
    else:
        print(f"[START] Serverni ishga tushirish... (Port {PORT})")
        try:
            # Bot.main ni ishga tushirish
            subprocess.run([sys.executable, "-m", "bot.main"])
        except KeyboardInterrupt:
            print("\n[STOP] Server to'xtatildi")
            sys.exit(0)

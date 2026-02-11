"""
Ishlab turgan bot serverini to'xtatish
"""
import subprocess
import sys
import platform

def stop_bot():
    """Python bot jarayonlarini topib to'xtatish"""
    system = platform.system()

    try:
        if system == "Windows":
            # Windows: PowerShell yordamida Python jarayonlarini to'xtatish
            print("[INFO] Bot jarayonlarini qidiryapman...")

            # Port 8080 ni band qilgan jarayonni topish
            result = subprocess.run(
                ['powershell', '-Command',
                 'Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess'],
                capture_output=True,
                text=True
            )

            if result.stdout.strip():
                pid = result.stdout.strip()
                print(f"[!] Port 8080 da ishlab turgan jarayon topildi (PID: {pid})")

                # Jarayonni to'xtatish
                subprocess.run(['taskkill', '/PID', pid, '/F'],
                             capture_output=True)
                print("[OK] Bot to'xtatildi")
                return True
            else:
                print("[INFO] Port 8080 da ishlab turgan jarayon topilmadi")
                return False
        else:
            # Linux/Mac: lsof yordamida
            print("[INFO] Bot jarayonlarini qidiryapman...")
            result = subprocess.run(
                ['lsof', '-ti:8080'],
                capture_output=True,
                text=True
            )

            if result.stdout.strip():
                pid = result.stdout.strip()
                print(f"[!] Port 8080 da ishlab turgan jarayon topildi (PID: {pid})")
                subprocess.run(['kill', '-9', pid])
                print("[OK] Bot to'xtatildi")
                return True
            else:
                print("[INFO] Port 8080 da ishlab turgan jarayon topilmadi")
                return False

    except Exception as e:
        print(f"[ERROR] Xato: {e}")
        print("\n[INFO] Qo'lda to'xtatish uchun:")
        print("  Windows: Ctrl+C bosing terminalda")
        print("  Yoki Task Manager dan Python jarayonini to'xtating")
        return False

if __name__ == "__main__":
    stop_bot()

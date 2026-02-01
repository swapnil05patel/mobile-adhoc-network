# utils.py
import socket
import time

def get_local_ip():
    """
    Returns the local IP of the machine without netifaces
    """
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))  # arbitrary external IP
        ip = s.getsockname()[0]
    except Exception:
        ip = "127.0.0.1"
    finally:
        s.close()
    return ip

def log(message):
    """
    Simple logger with timestamp
    """
    print(f"[{time.strftime('%H:%M:%S')}] {message}")

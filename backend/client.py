import socket
from encryption import encrypt, decrypt
import time

def send_message(dest_ip, message, port=5000):
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        start = time.time()
        s.connect((dest_ip, port))
        s.send(encrypt(message).encode())
        reply = s.recv(4096).decode()
        latency = int((time.time() - start) * 1000)  # ms
        print(f"Reply: {decrypt(reply)}, latency={latency}ms")
    except Exception as e:
        print("Error:", e)
    finally:
        s.close()

# send_message("192.168.43.11", "Emergency alert!")

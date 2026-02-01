# encryption.py
from Crypto.Cipher import AES
import base64

KEY = b'ThisIsA16ByteKey'  # 16 bytes key

def pad(s):
    return s + (16 - len(s) % 16) * chr(16 - len(s) % 16)

def unpad(s):
    return s[:-ord(s[-1])]

def encrypt(message):
    message = pad(message)
    cipher = AES.new(KEY, AES.MODE_ECB)
    encoded = base64.b64encode(cipher.encrypt(message.encode())).decode()
    return encoded

def decrypt(enc_message):
    cipher = AES.new(KEY, AES.MODE_ECB)
    decoded = cipher.decrypt(base64.b64decode(enc_message)).decode()
    return unpad(decoded)

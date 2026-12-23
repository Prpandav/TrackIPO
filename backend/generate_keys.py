"""
Helper script to generate secure keys for .env configuration
Run: python generate_keys.py
"""
import secrets
from cryptography.fernet import Fernet

def main():
    fernet_key = Fernet.generate_key().decode()
    jwt_secret = secrets.token_hex(32)

    print("=" * 60)
    print("TrackIPO Security Keys Generator")
    print("=" * 60)
    print("\nCopy and paste these values into your backend/.env file:\n")
    print(f"FERNET_KEY={fernet_key}")
    print(f"JWT_SECRET_KEY={jwt_secret}")
    print("\n" + "=" * 60)
    print("Keep your FERNET_KEY secure! If lost, encrypted PANs cannot be decrypted.")
    print("=" * 60)

if __name__ == "__main__":
    main()

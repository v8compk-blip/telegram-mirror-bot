import asyncio
import os
import time
import threading
from http.server import HTTPServer, BaseHTTPRequestHandler
from telethon import TelegramClient
from telethon.tl.functions.messages import GetHistoryRequest

API_ID = 31363931
API_HASH = '6e2d03775c7c4439411ebe7bfff1c6af'

SOURCE = -1004465512265
TARGET = -1004376531146

PHONE = '923399441990'
OTP = '88373'  # ⚠️ Naya OTP daalna (Telegram se)

client = TelegramClient('session', API_ID, API_HASH)
sent_ids = set()

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'Bot Running!')
    def do_HEAD(self):
        self.send_response(200)
        self.end_headers()

def run_http():
    HTTPServer(('0.0.0.0', 10000), Handler).serve_forever()

async def copy_message(msg):
    if msg.id in sent_ids:
        return False
    try:
        text = msg.text or ""
        if msg.media:
            path = await client.download_media(msg.media)
            if path:
                await client.send_file(TARGET, path, caption=text)
                os.remove(path)
        else:
            await client.send_message(TARGET, text)
        sent_ids.add(msg.id)
        print(f"✅ Copied: {msg.id}")
        return True
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

async def main():
    print("🚀 Starting Mirroring Bot...")
    print("=" * 50)
    print(f"📡 Source: {SOURCE}")
    print(f"🎯 Target: NINJA CRYPTO")
    print("=" * 50)
    
    try:
        print("🔐 Logging in...")
        await client.start(phone=PHONE, code_callback=lambda: OTP)
        print("\n✅ Connected! Monitoring started...\n")
    except Exception as e:
        print(f"❌ Login error: {e}")
        return

    while True:
        try:
            msgs = await client(GetHistoryRequest(
                SOURCE, limit=10, offset_date=None, offset_id=0,
                max_id=0, min_id=0, add_offset=0, hash=0
            ))
            now = time.time()
            copied = 0
            for msg in reversed(msgs.messages):
                if msg and msg.id not in sent_ids:
                    if now - msg.date.timestamp() < 30:
                        if await copy_message(msg):
                            copied += 1
                            await asyncio.sleep(0.3)
            if copied:
                print(f"📊 Copied {copied} messages")
            if len(sent_ids) > 2000:
                sent_ids.clear()
            await asyncio.sleep(6)
        except Exception as e:
            print(f"⚠️ Loop error: {e}")
            await asyncio.sleep(10)

if __name__ == "__main__":
    threading.Thread(target=run_http, daemon=True).start()
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n🛑 Stopped.")

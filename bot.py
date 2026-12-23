import os
import time
import threading
import logging
from flask import Flask, jsonify
import telebot
from telebot.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("GarbaRush")

START_TIME = time.time()

TOKEN = os.environ.get("BOT_TOKEN", "").strip()
GAME_URL = os.environ.get("GAME_URL", "https://mjatech.github.io/garba-rush/").strip()

if not TOKEN or TOKEN.startswith("COLLE_"):
    log.warning("⚠️ BOT_TOKEN non défini — définis la variable d'environnement BOT_TOKEN.")
if GAME_URL and not GAME_URL.startswith("https://"):
    log.error("❌ GAME_URL doit être en HTTPS (exigence Telegram). URL actuelle: %s", GAME_URL)

bot = telebot.TeleBot(TOKEN) if TOKEN else None
app = Flask(__name__)

bot_alive = {"value": False}


@app.route("/")
@app.route("/health")
def health_check():
    return jsonify({
        "status": "ok",
        "service": "GarbaRushGame_bot",
        "polling_alive": bot_alive["value"],
        "uptime_seconds": int(time.time() - START_TIME),
    }), 200


def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port, threaded=True, use_reloader=False)


@bot.message_handler(commands=["start"]) if bot else (lambda f: f)
def send_welcome(message):
    payload = ""
    try:
        parts = (message.text or "").split(maxsplit=1)
        if len(parts) == 2:
            candidate = parts[1].strip()
            if candidate.startswith("ref_"):
                candidate = candidate[4:]
            if len(candidate) <= 20:
                payload = candidate
    except Exception:
        payload = ""

    url = GAME_URL
    if payload:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}startapp={payload}"

    text = (
        "🍛 <em>Bienvenue au Garbadrome, Chef !</em>\n"
        "Prépare l'attiéké et le thon à toute vitesse, grimpe au classement "
        "et gagne des <em>$GARBA</em> !\n\n"
        "🇬🇧 <em>Welcome to the Garbadrome, Chef!</em>\n"
        "Serve customers fast, climb the leaderboard, and earn <em>$GARBA</em> rewards!\n\n"
        "👇 <em>Lance le jeu / Start playing:</em>"
    )
    markup = InlineKeyboardMarkup()
    markup.add(InlineKeyboardButton(
        text="🎮 Jouer / Play Garba Rush",
        web_app=WebAppInfo(url=url)
    ))
    try:
        bot.send_message(message.chat.id, text, parse_mode="Markdown", reply_markup=markup)
    except Exception as e:
        log.exception("Erreur send_welcome: %s", e)


def start_polling():
    if not bot:
        log.error("Bot non démarré : TOKEN manquant.")
        return
    while True:
        try:
            bot_alive["value"] = True
            bot.infinity_polling(timeout=60, long_polling_timeout=60)
        except Exception as e:
            bot_alive["value"] = False
            log.exception("Polling crash, redémarrage dans 5s: %s", e)
            time.sleep(5)


if __name__ == "__main__":
    threading.Thread(target=run_web, daemon=True).start()
    log.info("Bot Garba Rush démarré (web + polling)...")
    start_polling()

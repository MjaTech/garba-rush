import os
import threading
import logging
from flask import Flask
import telebot
from telebot.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("GarbaRush")

# ===== CONFIGURATION =====
TOKEN = os.environ.get("BOT_TOKEN", "").strip()
GAME_URL = os.environ.get("GAME_URL", "").strip()

# Garde-fou : Telegram EXIGE du HTTPS pour les Mini Apps
if TOKEN.startswith("COLLE_") or not TOKEN:
    log.warning("⚠️ BOT_TOKEN non défini — définis la variable d'environnement BOT_TOKEN.")
if GAME_URL and not GAME_URL.startswith("https://"):
    log.error("❌ GAME_URL doit être en HTTPS (exigence Telegram). URL actuelle: %s", GAME_URL)

bot = telebot.TeleBot(TOKEN)
app = Flask(__name__)


@app.route("/")
def health_check():
    return "GarbaRushGame_bot est en ligne !", 200


def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port)


def build_play_markup():
    markup = InlineKeyboardMarkup()
    markup.add(InlineKeyboardButton(
        text="🎮 Jouer / Play Garba Rush",
        web_app=WebAppInfo(url=GAME_URL)
    ))
    return markup


@bot.message_handler(commands=["start"])
def send_welcome(message):
    text = (
        "🍛 <em>Bienvenue au Garbadrome, Chef !</em>\n"
        "Prépare l'attiéké et le thon à toute vitesse, grimpe au classement "
        "et gagne des <em>$GARBA</em> !\n\n"
        "🇬🇧 <em>Welcome to the Garbadrome, Chef!</em>\n"
        "Serve customers fast, climb the leaderboard, and earn <em>$GARBA</em> rewards!\n\n"
        "👇 <em>Lance le jeu / Start playing:</em>"
    )
    try:
        bot.send_message(message.chat.id, text,
                         parse_mode="Markdown", reply_markup=build_play_markup())
    except Exception as e:  # ne jamais crasher le polling
        log.exception("Erreur send_welcome: %s", e)


if __name__ == "__main__":
    threading.Thread(target=run_web, daemon=True).start()
    log.info("Bot Garba Rush démarré...")
    bot.infinity_polling(timeout=60, long_polling_timeout=60)

import os
import threading
from flask import Flask
import telebot
from telebot.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

TOKEN = os.environ.get("BOT_TOKEN", "COLLE_TON_TOKEN_BOTFATHER_ICI")
GAME_URL = os.environ.get("GAME_URL", "https://TON_LIEN_JEU_HTTPS_ICI")

bot = telebot.TeleBot(TOKEN)
app = Flask(__name__)

@app.route('/')
def health_check():
    return "GarbaRushGame_bot est en ligne !", 200

def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port)

@bot.message_handler(commands=['start'])
def send_welcome(message):
    text = (
        "🍛 *Bienvenue au Garbadrome, Chef !*\n"
        "Prépare l'attiéké et le thon à toute vitesse, grimpe dans le classement et gagne des *$GARBA* !\n\n"
        "🇬🇧 *Welcome to the Garbadrome, Chef!*\n"
        "Serve customers fast, climb the leaderboard, and earn *$GARBA* rewards!\n\n"
        "👇 *Lance le jeu / Start playing:*"
    )
    
    markup = InlineKeyboardMarkup()
    play_button = InlineKeyboardButton(
        text="🎮 Jouer / Play Garba Rush",
        web_app=WebAppInfo(url=GAME_URL)
    )
    markup.add(play_button)
    
    bot.send_message(
        message.chat.id,
        text,
        parse_mode="Markdown",
        reply_markup=markup
    )

if __name__ == "__main__":
    threading.Thread(target=run_web, daemon=True).start()
    print("Bot Garba Rush démarré...")
    bot.infinity_polling(timeout=60, long_polling_timeout=60)

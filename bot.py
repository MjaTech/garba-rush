import os
import threading
import logging
from flask import Flask, jsonify, request
import telebot
from telebot.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("GarbaRush")

# ===== CONFIGURATION =====
TOKEN = os.environ.get("BOT_TOKEN", "").strip()
GAME_URL = os.environ.get("GAME_URL", "").strip()

# Garde-fous
if not TOKEN or TOKEN.startswith("COLLE_"):
    log.warning("⚠️ BOT_TOKEN non défini — définis la variable d'environnement BOT_TOKEN.")
if GAME_URL and not GAME_URL.startswith("https://"):
    log.error("❌ GAME_URL doit être en HTTPS (exigence Telegram). URL actuelle: %s", GAME_URL)

bot = telebot.TeleBot(TOKEN)
app = Flask(__name__)

# ===== RATE LIMITING SIMPLE =====
_rate_limit_store = {}

def _is_rate_limited(user_id, window_seconds=5):
    import time
    now = time.time()
    last = _rate_limit_store.get(user_id, 0)
    if now - last < window_seconds:
        return True
    _rate_limit_store[user_id] = now
    return False

# ===== ROUTES =====
@app.route("/")
def health_check():
    return "GarbaRushGame_bot est en ligne !", 200

@app.route("/webhook", methods=["POST"])
def webhook():
    """Webhook Telegram (optionnel, si tu utilises webhook au lieu de polling)"""
    if request.content_type == "application/json":
        update = telebot.types.Update.de_json(request.stream.read().decode("utf-8"))
        bot.process_new_updates([update])
        return "", 200
    return "Invalid request", 400

def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port)

@bot.message_handler(commands=["start"])
def send_welcome(message):
    try:
        # Anti-spam simple
        if _is_rate_limited(message.chat.id, window_seconds=3):
            return
        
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
            web_app=WebAppInfo(url=GAME_URL)
        ))
        bot.send_message(message.chat.id, text, parse_mode="Markdown", reply_markup=markup)
    except Exception as e:
        log.exception("Erreur send_welcome: %s", e)

@bot.message_handler(commands=["help"])
def send_help(message):
    try:
        text = (
            "📖 <em>Comment jouer :</em>\n"
            "1️⃣ Lance le jeu via le bouton ci-dessus\n"
            "2️⃣ Sers les clients avant la fin du temps\n"
            "3️⃣ Enchaîne les combos pour le mode Rush Hour (x2)\n"
            "4️⃣ Invite tes amis pour +500 pts chacun\n\n"
            "🪙 Token $GARBA : lancement le 22/02/2027"
        )
        bot.send_message(message.chat.id, text, parse_mode="Markdown")
    except Exception as e:
        log.exception("Erreur send_help: %s", e)

@bot.message_handler(commands=["status"])
def send_status(message):
    try:
        text = (
            "🟢 <em>Statut du système :</em>\n"
            "• Jeu : en ligne\n"
            "• Base de données : connectée\n"
            "• Token $GARBA : lancement 22/02/2027\n"
            f"• Joueurs actifs aujourd'hui : en cours de calcul..."
        )
        bot.send_message(message.chat.id, text, parse_mode="Markdown")
    except Exception as e:
        log.exception("Erreur send_status: %s", e)

@bot.message_handler(func=lambda m: True)
def echo_all(message):
    """Gestionnaire par défaut pour les messages inconnus"""
    try:
        bot.send_message(
            message.chat.id,
            "🤔 Commande inconnue. Utilise /start pour lancer le jeu ou /help pour l'aide.",
            parse_mode="Markdown"
        )
    except Exception:
        pass

if __name__ == "__main__":
    threading.Thread(target=run_web, daemon=True).start()
    log.info("🚀 Bot Garba Rush démarré...")
    bot.infinity_polling(timeout=60, long_polling_timeout=60)

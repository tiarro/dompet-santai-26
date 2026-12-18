import logging
import os
import re
from pathlib import Path


logger = logging.getLogger(__name__)
link_command = re.compile(r"^/start(?:@\w+)?\s+(ds_[A-Za-z0-9_-]+)\s*$", re.IGNORECASE)
ask_command = re.compile(r"^/dompet(?:@\w+)?(?:\s+|$)", re.IGNORECASE)
finance_question = re.compile(
    r"\b(?:dompet\s+santai|tagihan|jatuh tempo|belum lunas|saldo|anggaran|tabungan|transaksi|"
    r"pemasukan|pengeluaran|arus uang|utang|uang aman|bayar apa|bills?|balance|budget|"
    r"savings|transactions?|income|expenses?)\b|\brp\s*\d",
    re.IGNORECASE,
)


async def gateway_reply(url, key, payload):
    import httpx

    failed = "Dompet Santai belum bisa dihubungi. Coba lagi sebentar."
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.post(url, json=payload, headers={"Authorization": f"Bearer {key}"})
        if response.is_success:
            body = response.json()
            if not isinstance(body, dict):
                return failed
            if payload["action"] == "claim" and body.get("status") == "awaiting_confirmation":
                return "Kembali ke Dompet Santai → Asisten → Telegram. Pilih Periksa sambungan, lalu Konfirmasi sambungan."
            reply = body.get("reply")
            return reply if isinstance(reply, str) and reply.strip() else failed
        if response.status_code == 403:
            return "Hubungkan akun dari Dompet Santai → Asisten → Telegram, lalu konfirmasi sambungannya."
        if payload["action"] == "claim" and response.status_code in (400, 410):
            return "Tautan pengaitan sudah tidak berlaku. Buat tautan Telegram baru dari Dompet Santai."
        if response.status_code == 400:
            return "Ketik pertanyaan keuangan hingga 400 karakter."
        logger.warning("Dompet Santai gateway returned HTTP %d", response.status_code)
    except (httpx.RequestError, ValueError):
        logger.warning("Dompet Santai gateway request failed")
    return failed


def wire(application, adapter):
    from agent.estop import paused_reply
    from dotenv import dotenv_values
    from telegram.ext import ApplicationHandlerStop, MessageHandler, filters

    connection = {**dotenv_values(Path(__file__).with_name("connection.env")), **os.environ}
    env_file = connection.get("DOMPET_SANTAI_ENV_FILE")
    config = {**(dotenv_values(env_file) if env_file else {}), **connection}
    bot = (config.get("NUXT_ASSISTANT_TELEGRAM_BOT") or "").lower()
    key = config.get("NUXT_ASSISTANT_TELEGRAM_GATEWAY_KEY") or ""
    base_url = (config.get("DOMPET_SANTAI_API_URL") or "").rstrip("/")
    if not bot or len(key) < 32 or not base_url:
        logger.warning("Dompet Santai Telegram integration is missing configuration")
        return
    url = f"{base_url}/api/assistant/telegram/bot"

    async def receive(update, context):
        message = update.message
        sender = message.from_user if message else None
        if not sender or sender.is_bot or context.bot.username.lower() != bot or paused_reply() is not None:
            return
        if not adapter._is_user_authorized_from_message(message) or not adapter._is_callback_user_authorized(
            str(sender.id), chat_id=str(message.chat.id), chat_type="dm", user_name=sender.username,
        ):
            return

        text = message.text.strip()
        link = link_command.fullmatch(text)
        payload = {"chatType": "private", "telegramUserId": str(sender.id)}
        if link:
            payload.update(action="claim", parameter=link[1], username=sender.username)
        else:
            question = ask_command.sub("", text, count=1).strip()
            if not question:
                await message.reply_text("Contoh: /dompet Tagihan apa yang belum lunas untuk semua tanggal?", parse_mode=None)
                raise ApplicationHandlerStop
            payload.update(action="ask", question=question)

        reply = await gateway_reply(url, key, payload)
        await message.reply_text(reply, parse_mode=None)
        raise ApplicationHandlerStop

    trigger = filters.Regex(link_command) | filters.Regex(ask_command) | (~filters.COMMAND & filters.Regex(finance_question))
    application.add_handler(MessageHandler(filters.ChatType.PRIVATE & filters.UpdateType.MESSAGE & trigger, receive), group=-1)
    logger.info("Dompet Santai private Telegram handler registered")


def register(ctx):
    ctx.register_telegram_handler(wire)

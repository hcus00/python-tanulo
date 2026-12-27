#!/usr/bin/env python3
"""E-mail-cím kódolása a js/config.js `mail` mezőjébe, hogy a robotok ne gyűjthessék be az oldal forrásából.

Használat: python3 tools/mail_enc.py cim@pelda.hu
A kiírt "x:..." szöveget másold a js/config.js `mail: "..."` mezőjébe. Az oldal csak akkor rakja össze belőle a címet,
amikor a diák a Visszajelzés ablakban az E-mail gombra kattint (lásd fbMail() a js/feedback.js-ben), így a cím
sehol nem szerepel olvashatóan, sem a forrásban, sem az oldal szövegében.

A kódolás egyszerű (megfordítás, XOR 7, base64): nem titkosítás, csak a címet kereső automatáktól véd, amelyek a
forrásban „@”-os szöveget keresnek. Ugyanezt a visszafejtést a js/feedback.js fbMail() függvénye végzi.
"""
import base64, sys


def encode(addr):
    return 'x:' + base64.b64encode(bytes(ord(c) ^ 7 for c in addr[::-1])).decode()


def decode(s):
    return ''.join(chr(b ^ 7) for b in base64.b64decode(s[2:]))[::-1]


if __name__ == '__main__':
    if len(sys.argv) != 2 or '@' not in sys.argv[1] or not sys.argv[1].isascii():
        sys.exit('Használat: python3 tools/mail_enc.py cim@pelda.hu')
    e = encode(sys.argv[1].strip())
    assert decode(e) == sys.argv[1].strip()
    print(e)

#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) com PIL.

Cena: estojo de adaptadores de viagem aberto (zíper, etiqueta),
plugues de vários países nos compartimentos; no GIF um plugue
viaja do compartimento JSON até a tomada CSV e carimba o resultado.
"""
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
L, A = 820, 460


def fonte(tamanho, negrito=False):
    nomes = ["DejaVuSerif-Bold.ttf" if negrito else "DejaVuSerif.ttf",
             "DejaVuSans-Bold.ttf" if negrito else "DejaVuSans.ttf"]
    for nome in nomes:
        for pasta in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
            caminho = pasta + nome
            if os.path.exists(caminho):
                return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


PLUGUES = [
    ("JSON", "tipo A · EUA", "flat"),
    ("CSV", "tipo C · Europa", "round"),
    ("MD", "tipo I · Austrália", "slant"),
    ("HTML", "tipo N · Brasil", "triple"),
    ("XML", "tipo F · Alemanha", "round"),
    ("YAML", "tipo J · Suíça", "triple"),
]


def plugue(dr, x, y, rotulo, sub, tipo, destaque=False):
    cor_borda = (224, 163, 46) if destaque else (34, 48, 60)
    if tipo == "flat":
        for dx in (34, 58):
            dr.rectangle([x + dx, y - 26, x + dx + 9, y + 2], fill=(154, 160, 166))
    elif tipo == "round":
        for dx in (38, 62):
            dr.ellipse([x + dx, y - 26, x + dx + 13, y - 13], fill=(154, 160, 166))
    elif tipo == "slant":
        dr.line([(x + 30, y), (x + 44, y - 26)], fill=(154, 160, 166), width=8)
        dr.line([(x + 74, y), (x + 60, y - 26)], fill=(154, 160, 166), width=8)
    else:
        for dx in (26, 48, 70):
            dr.ellipse([x + dx, y - 24, x + dx + 12, y - 12], fill=(154, 160, 166))
    dr.rounded_rectangle([x, y, x + 104, y + 86], 14, fill=(253, 251, 245),
                         outline=cor_borda, width=5 if destaque else 3)
    dr.rectangle([x + 8, y + 36, x + 96, y + 45], fill=(163, 59, 46))
    dr.text((x + 52, y + 58), rotulo, font=fonte(19, True), fill=(38, 48, 58),
            anchor="mm")
    dr.text((x + 52, y + 98), sub, font=fonte(12), fill=(205, 191, 159), anchor="mm")


def cena(viajante_x=None, carimbo=False):
    img = Image.new("RGB", (L, A), (44, 57, 68))
    dr = ImageDraw.Draw(img)
    for i in range(-A, L, 28):
        dr.line([(i, A), (i + A, 0)], fill=(51, 66, 79), width=13)
    dr.text((410, 34), "ARA 653 — Conversor de Formatos", font=fonte(30, True),
            fill=(242, 232, 213), anchor="mm")
    dr.text((410, 66), "arquivos convertidos em lote · 127.0.0.1:6530 · nada sai da máquina",
            font=fonte(16), fill=(205, 191, 159), anchor="mm")
    # estojo
    dr.rounded_rectangle([60, 92, 760, 404], 28, fill=(70, 88, 106),
                         outline=(34, 48, 60), width=6)
    for x in range(84, 740, 22):  # dentes do zíper
        dr.rectangle([x, 106, x + 11, 118], fill=(201, 168, 106))
    dr.ellipse([700, 112, 726, 138], outline=(232, 217, 174), width=4)
    dr.rounded_rectangle([88, 128, 268, 158], 6, fill=(242, 232, 213),
                         outline=(176, 141, 79), width=2)
    dr.text((98, 135), "estojo do viajante", font=fonte(15), fill=(93, 74, 38))
    for i, (rotulo, sub, tipo) in enumerate(PLUGUES):
        x = 96 + (i % 3) * 226
        y = 196 + (i // 3) * 118
        plugue(dr, x, y, rotulo, sub, tipo, destaque=(rotulo == "CSV"))
    if viajante_x is not None:
        plugue(dr, viajante_x, 300, "→", "convertendo…", "flat", destaque=True)
    if carimbo:
        dr.rounded_rectangle([520, 330, 748, 380], 10, outline=(46, 111, 142), width=4)
        dr.text((634, 355), "JSON → CSV · 3 LINHAS", font=fonte(18, True),
                fill=(120, 190, 220), anchor="mm")
    dr.text((410, 432), "demo: 3/4 convertidos · 9 linhas · 3 avisos de perda · 1 falha isolada",
            font=fonte(16), fill=(242, 232, 213), anchor="mm")
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena(carimbo=True).save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = []
    for i in range(12):
        if i < 9:
            quadros.append(cena(viajante_x=120 + int(430 * i / 8)))
        else:
            quadros.append(cena(carimbo=True))
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=140, loop=0)
    print("print.png e demo.gif gerados (820x460, 12 quadros)")


if __name__ == "__main__":
    main()

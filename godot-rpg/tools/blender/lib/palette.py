"""One palette for the whole game. Values are sRGB hex; meshes store sRGB numbers and the shader linearises."""


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def shade(c, k):
    return tuple(max(0.0, min(1.0, x * k)) for x in c)


# World
LIMEWASH = hx("EFE4CC")
LIMEWASH_SHADE = hx("D9C9A8")
VERDIGRIS = hx("62AD97")
VERDIGRIS_DARK = hx("3C7F73")
COPPER_RAW = hx("B4683F")
BRONZE = hx("C08A42")
BRONZE_DARK = hx("80552A")
TIMBER = hx("7A5439")
TIMBER_DARK = hx("4F3628")
STONE = hx("A9A596")
STONE_DARK = hx("79786F")
BRICK = hx("B4664A")
BRICK_DARK = hx("8A4836")
GRASS = hx("8FA461")
REED = hx("B3A05C")
WILLOW = hx("93AF58")
GLASS_WARM = hx("FFD27A")
AMBER = hx("FFB23E")
ROPE = hx("CDB384")
SOOT = hx("3A3432")

# Maren
SKIN = hx("F6CDB0")
SKIN_SHADE = hx("E3A98B")
HAIR = hx("C9562C")
HAIR_DARK = hx("933A22")
TEAL = hx("1F7C82")
TEAL_DARK = hx("145459")
CREAM = hx("F3E7CB")
LEATHER = hx("8E5A34")
LEATHER_DARK = hx("5C3A26")
CHARCOAL = hx("3C3B46")

# Bram
SKIN_B = hx("DDA17F")
BEARD = hx("A9A7A3")
BEARD_LIGHT = hx("CFCBC2")
SHIRT_B = hx("E4D6B4")
VEST_B = hx("4F5B44")
TROUSER_B = hx("4A3F3A")

# Hushling
BONE = hx("EDE7D8")
REED_ASH = hx("8D8770")
REED_DARK = hx("55524A")
VOID = hx("241F2B")
WRAP = hx("5B5563")

# Detail texture array layers (see kits/textures.py)
L_PLAIN, L_LIMEWASH, L_SHINGLE, L_TIMBER, L_STONE, L_BRICK, L_METAL, L_CLOTH, L_LEATHER, L_HAIR, L_REED, L_COBBLE = range(12)
L_FACE = 14   # characters: UV0 addresses the face sheet
L_GLOW = 15   # unlit emissive

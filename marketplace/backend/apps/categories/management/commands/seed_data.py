"""Seed data for the catalogue.

Categories, sub-categories, dynamic attribute definitions and brands follow the
spec. Storage stays ONE category (no SSD/NVMe/HDD split). Accented characters
are written as unicode escapes to keep the source file pure ASCII.
"""


def _(s):
    """Decode a unicode-escape string. Defined here for clarity."""
    return s


# Brand names (ASCII)
BRANDS = [
    "NVIDIA", "AMD", "Intel", "ASUS", "MSI", "Gigabyte", "ASRock",
    "Corsair", "Kingston", "Samsung", "Western Digital", "Logitech",
    "Razer", "AOC", "LG", "Xiaomi", "Seagate", "Crucial", "Thermaltake",
    "Cooler Master", "Noctua", "DeepCool", "HyperX", "Zotac", "Palit",
    "EVGA", "Sapphire", "PowerColor", "XFX", "Inno3D", "Club 3D",
    "ASUS ROG", "MSI Gaming", "Gigabyte AORUS",
    "NZXT", "Fractal Design", "Phanteks", "Lian Li", "Silverstone", "In-Win", "be quiet!",
    "Seasonic", "Super Flower", "Sharkoon", "Cougar", "Chieftec",
    "EKWB", "Alphacool", "Aqua Computer", "Barrow", "Bykski", "Hardware Labs",
    "G.Skill", "TeamGroup", "Patriot", "Corsair Vengeance", "ADATA XPG",
    "WD Black", "Samsung 980 PRO", "Kingston Fury", "TeamGroup T-Force",
    "SteelSeries", "Roccat", "Logitech G", "ENDGY",
]

# Manufacturers per leaf category (slug -> brand names, ASCII). Brands are not
# linked to categories in the database: this grouping only keeps the list
# reviewable. A brand already listed above or under an earlier category is not
# repeated. Never respell an existing brand ("SilverStone" vs "Silverstone"):
# names that slugify to the same slug are skipped at load time.
BRANDS_BY_CATEGORY = {
    "cpu": ["Intel", "AMD"],
    "gpu": [
        "PNY", "Gainward", "KFA2", "GALAX", "Colorful", "Sparkle", "Manli",
        "Biostar", "Yeston", "Maxsun", "Acer", "Leadtek", "Matrox",
    ],
    "carte-mere": ["Supermicro", "NZXT", "Biostar", "Colorful", "Maxsun"],
    "ram": [
        "ADATA", "XPG", "Lexar", "Silicon Power", "Micron", "SK hynix",
        "Netac", "Klevv", "Mushkin", "V-Color", "Apacer", "Transcend", "GeIL",
        "Timetec", "OLOy", "KingSpec",
    ],
    "stockage": [
        "SanDisk", "Toshiba", "Kioxia", "Sabrent", "Solidigm", "LaCie",
        "HGST", "Verbatim", "Hiksemi", "Lexar", "Silicon Power", "Netac",
        "Transcend", "PNY", "Corsair", "Gigabyte", "MSI", "Fanxiang", "Orico",
    ],
    "alimentation": [
        "FSP", "Antec", "Enermax", "Montech", "XPG", "Gamdias", "Aerocool",
        "1stPlayer", "Xigmatek", "Mars Gaming", "BitFenix", "Zalman",
        "High Power", "Endorfy", "Thermalright",
    ],
    "boitier": [
        "HYTE", "Jonsbo", "Montech", "Antec", "Zalman", "Aerocool", "Xigmatek",
        "Gamdias", "darkFlash", "Kolink", "BitFenix", "Raijintek", "Streacom",
        "GameMax", "Endorfy", "Mars Gaming", "Abkoncore",
        "Thermalright", "Sama",
    ],
    "ventilateurs": [
        "Arctic", "Thermalright", "Scythe", "Gelid", "Akasa", "ID-Cooling",
        "Enermax", "Montech", "Endorfy", "darkFlash", "Aerocool",
        "Phanteks", "Lian Li", "Noiseblocker",
    ],
    "watercooling": [
        "Watercool", "XSPC", "Optimus", "Singularity Computers", "Freezemod",
        "Granzon", "Arctic", "ID-Cooling", "Thermalright", "Corsair",
        "NZXT", "Lian Li", "Mayhems",
    ],
    "refroidissement-a-air": [
        "Thermalright", "Scythe", "ID-Cooling", "Cryorig", "Zalman", "Arctic",
        "Gelid", "PCCooler", "Jonsbo", "Vetroo", "Endorfy", "Raijintek",
        "Akasa", "Thermal Grizzly", "Alpenfoehn",
    ],
    "ecrans": [
        "Acer", "BenQ", "Dell", "Alienware", "HP", "Lenovo", "ViewSonic",
        "Philips", "iiyama", "Sony", "Huawei", "KTC", "Titan Army", "Koorui",
        "Innocn", "HKC", "Gigabyte", "Samsung", "TCL", "Hisense", "Sceptre",
        "Cooler Master", "Corsair", "Redmagic", "Eizo",
    ],
    "claviers": [
        "Keychron", "Ducky", "Wooting", "Glorious", "Redragon", "Akko",
        "Royal Kludge", "Varmilo", "Leopold", "Cherry", "Mountain",
        "Endgame Gear", "NuPhy", "Epomaker", "Havit", "Fantech", "Aula",
        "MonsGeek", "Turtle Beach", "Mad Catz", "Trust", "Genesis", "Krom",
        "Mars Gaming", "Marvo", "Ajazz", "Dareu", "Machenike", "Microsoft",
        "Xtrfy", "Drunkdeer", "Lofree", "Spirit of Gamer",
    ],
    "souris": [
        "Zowie", "Pulsar", "Finalmouse", "Lamzu", "Vaxee", "Ninjutso",
        "G-Wolves", "Attack Shark", "VGN", "Darmoshark", "Glorious",
        "Endgame Gear", "Redragon", "Fantech", "Mad Catz", "Havit", "Marvo",
        "Trust", "Microsoft", "Ajazz", "Xtrfy", "WLmouse", "Logitech",
    ],
    "casques": [
        "Turtle Beach", "Audeze", "Sennheiser", "EPOS", "Beyerdynamic",
        "Audio-Technica", "JBL", "Sony", "Astro", "Fifine", "Onikuma", "Poly",
        "Sades", "Edifier", "Creative", "Philips", "Lenovo",
        "Redragon", "Havit", "Fantech", "Trust", "Marvo", "Jabra", "Kotion Each",
    ],
    "manettes": [
        "Sony", "Microsoft", "Nintendo", "8BitDo", "PowerA", "PDP", "Nacon",
        "GameSir", "Thrustmaster", "Hori", "Scuf", "Victrix", "Flydigi",
        "Machenike", "GuliKit", "BigBig Won", "Snakebyte", "Subsonic", "Valve",
        "Turtle Beach", "Spirit of Gamer", "Redragon", "Fantech", "Trust",
    ],
    "volants": [
        "Thrustmaster", "Fanatec", "Moza Racing", "Simagic", "Simucube",
        "Asetek SimSports", "PXN", "Cammus", "Conspit", "Heusinkveld",
        "Next Level Racing", "Playseat", "GT Omega", "Trak Racer", "Sim-Lab",
        "Hori", "Turtle Beach", "Cube Controls",
    ],
    "joysticks": [
        "Thrustmaster", "VKB", "Virpil", "WinWing", "Honeycomb", "Saitek",
        "CH Products", "Mad Catz", "Turtle Beach", "Qanba", "Mayflash",
        "Hori", "Victrix", "8BitDo",
    ],
    "microphones": [
        "Elgato", "Rode", "Shure", "Blue", "Audio-Technica", "Fifine", "Maono",
        "Samson", "Behringer", "AKG", "Sennheiser", "Thronmax", "Boya",
        "Saramonic", "Neewer", "Tonor", "Movo", "Deity", "Hollyland", "DJI",
        "Zoom", "TC-Helicon", "Focusrite", "Beyerdynamic", "Trust",
    ],
    "webcams": [
        "Elgato", "Microsoft", "AverMedia", "Creative", "Anker", "Insta360",
        "OBSBOT", "Dell", "Lenovo", "HP", "Trust", "Aukey", "NexiGo", "EMEET",
        "Papalook", "Hikvision", "Poly",
    ],
    "cables": [
        "Ugreen", "Anker", "Belkin", "Baseus", "Cable Matters", "StarTech",
        "Amazon Basics", "Orico", "Vention", "Lindy", "Delock", "Goobay",
        "Hama", "Unitek", "Choetech", "Nedis", "TP-Link", "D-Link",
        "CableMod", "Aukey",
    ],
    "cables-rgb": [
        "CableMod", "EZDIY-FAB", "Asiahorse", "darkFlash", "Lian Li",
        "Phanteks", "Corsair", "Thermaltake", "Cooler Master", "NZXT",
    ],
    "adaptateurs": [
        "Ugreen", "Club 3D", "StarTech", "Cable Matters", "j5create",
        "Plugable", "Wavlink", "Satechi", "Inateck", "Sabrent", "Rocketek",
        "Delock", "Lindy", "Vention", "Baseus", "Anker", "Belkin",
    ],
    "accessoires-pc": [
        "Ugreen", "Anker", "Baseus", "Orico", "Satechi", "Rain Design",
        "Nulaxy", "Ergotron", "North Bayou", "Kensington", "Fellowes",
        "Elgato", "Huanuo", "Loctek", "Fleximounts", "BenQ", "Quntis",
        "Lamicall", "Speedlink", "Hama", "Trust", "Vention",
    ],
    "tables-gaming": [
        "Arozzi", "Secretlab", "Flexispot", "Eureka Ergonomic", "Ultradesk",
        "Mars Gaming", "Cougar", "IKEA", "Mr Ironstone", "Bestier",
        "Huzaro", "Spirit of Gamer", "Loctek", "Uplift Desk", "Autonomous",
        "Fezibo", "Devoko", "Sihoo", "Trust", "DXRacer",
    ],
    "chaises-gaming": [
        "Secretlab", "DXRacer", "AndaSeat", "noblechairs", "Corsair", "Razer",
        "Arozzi", "Vertagear", "AKRacing", "GT Omega", "Herman Miller",
        "Steelcase", "Sihoo", "Hbada", "Autofull", "GTRacing", "Homall",
        "Mars Gaming", "Huzaro", "Diablo Chairs", "Nitro Concepts",
        "ThunderX3", "Aerocool", "Genesis", "Fantech", "Respawn",
        "Clutch Chairz", "Ergohuman", "Trust", "Spirit of Gamer",
    ],
    "tapis-de-souris": [
        "Artisan", "Zowie", "Lethal Gaming Gear", "X-raypad", "Pulsar",
        "Glorious", "Endgame Gear", "Skypad", "Esptiger", "Wallhack", "Vaxee",
        "Redragon", "Fantech", "Sharkoon", "Trust", "Cooler Master",
    ],
    "uc-gamer": [
        # "Clone": an assembled PC with no manufacturer brand.
        "Clone",
        "ASUS", "MSI", "Acer", "HP", "Dell", "Alienware", "Lenovo", "Corsair",
        "NZXT", "Thermaltake", "Zotac", "CyberPowerPC", "iBUYPOWER",
        "Skytech", "Maingear", "Origin PC", "PCSpecialist", "Medion",
    ],
    "laptop-gamer": [
        "ASUS", "MSI", "Acer", "Lenovo", "HP", "Dell", "Alienware", "Razer",
        "Gigabyte", "Samsung", "Huawei", "Xiaomi", "Machenike", "Colorful",
        "Medion", "Clevo", "XMG", "Thunderobot", "Maingear", "Framework",
    ],
    "console-portable": [
        # Consoles and handheld gaming PCs
        "Nintendo", "Sony", "Valve", "Microsoft", "ASUS", "Lenovo", "MSI",
        "Acer", "Zotac", "Ayaneo", "GPD", "OneXPlayer", "AOKZOE", "Pimax",
        # Android and cloud-gaming handhelds
        "AYN", "Retroid", "Razer", "Logitech", "Abxylute", "Mangmi",
        # Retro and emulation handhelds
        "Anbernic", "Miyoo", "Powkiddy", "TrimUI", "MagicX", "Data Frog",
        "Analogue", "ModRetro", "Evercade", "Hyperkin", "Panic", "ClockworkPi",
        # Older handhelds still sold second-hand
        "SEGA", "Atari", "SNK", "Bandai", "Nokia", "NVIDIA", "Tiger Electronics",
    ],
}


def _all_brands():
    """Flat brand list: BRANDS first, then BRANDS_BY_CATEGORY, deduplicated
    by slug so respellings ("Asus" vs "ASUS") never reach the database."""
    from django.utils.text import slugify

    seen, result = set(), []
    for name in BRANDS + [b for names in BRANDS_BY_CATEGORY.values() for b in names]:
        slug = slugify(name)
        if slug and slug not in seen:
            seen.add(slug)
            result.append(name)
    return result


ALL_BRANDS = _all_brands()

# Top-level categories: slug -> (label, icon)
TOP_LEVEL = {
    "composants-internes": ("Composants Internes", "cpu"),
    "composants-externes": ("Composants Externes", "monitor"),
    "accessoires": ("Accessoires", "package"),
    "pc-complets": ("PC Complets", "computer"),
}

# Sub-categories per top-level: slug -> label
SUBCATEGORIES = {
    "composants-internes": [
        ("cpu", "Processeurs"),
        ("gpu", "Cartes graphiques"),
        ("carte-mere", "Carte m\u00e8re"),
        ("ram", "RAM"),
        ("stockage", "Stockage"),
        ("alimentation", "Alimentation"),
        ("boitier", "Bo\u00eetier"),
        ("ventilateurs", "Ventilateurs"),
        ("watercooling", "Watercooling"),
        ("refroidissement-a-air", "Refroidissement à air"),
    ],
    "composants-externes": [
        ("ecrans", "\u00c9crans gaming"),
        ("claviers", "Claviers gaming"),
        ("souris", "Souris gaming"),
        ("casques", "Casques gaming"),
        ("manettes", "Manettes"),
        ("volants", "Volants"),
        ("joysticks", "Joysticks"),
        ("microphones", "Microphones"),
        ("webcams", "Webcams"),
    ],
    "accessoires": [
        ("cables", "C\u00e2bles"),
        ("cables-rgb", "C\u00e2bles RGB"),
        ("adaptateurs", "Adaptateurs"),
        ("accessoires-pc", "Accessoires PC"),
        ("tables-gaming", "Tables gaming"),
        ("chaises-gaming", "Chaises gaming"),
        ("tapis-de-souris", "Tapis de souris"),
    ],
    "pc-complets": [
        ("uc-gamer", "UC Gamer"),
        ("laptop-gamer", "Laptop Gamer"),
        ("console-portable", "Console Portable"),
    ],
}

# Attribute definitions per leaf category.
# (key, label, value_type, unit, options, required, filterable)
# value_type: text | number | boolean | select | multiselect
def _attrs(*defs):
    return [list(d) for d in defs]


# Options shared by the PC Complets leaves (uc-gamer, laptop-gamer,
# console-portable). A key reused from another category (rgb, color, layout,
# refresh_rate...) keeps the value_type it has there, because attr_<key>
# filters resolve a key across every category. Option values never contain a
# comma: the catalogue splits attr_<key> on commas (OR of several values).
_PC_COLORS = ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"]
_PC_STORAGE_CAPACITY = ["128 GB", "256 GB", "512 GB", "1 TB", "2 TB", "4 TB", "Plus de 4 TB"]
_PC_STORAGE_TYPE = ["SSD NVMe", "SSD SATA", "HDD", "SSD + HDD"]
_PC_OS = ["Windows 11", "Windows 10", "Linux", "Sans syst\u00e8me"]
_DESKTOP_CPU_SERIES = [
    "Core i3", "Core i5", "Core i7", "Core i9", "Core Ultra 5", "Core Ultra 7",
    "Core Ultra 9", "Ryzen 3", "Ryzen 5", "Ryzen 7", "Ryzen 9", "Threadripper", "Autre",
]
_LAPTOP_CPU_SERIES = [
    "Core i3", "Core i5", "Core i7", "Core i9", "Core Ultra 5", "Core Ultra 7",
    "Core Ultra 9", "Ryzen 3", "Ryzen 5", "Ryzen 7", "Ryzen 9", "Ryzen AI 7",
    "Ryzen AI 9", "Autre",
]
_DESKTOP_GPU_SERIES = [
    "RTX 50", "RTX 40", "RTX 30", "RTX 20", "GTX 16", "GTX 10", "RX 9000",
    "RX 7000", "RX 6000", "RX 5000", "Arc B", "Arc A", "Graphique int\u00e9gr\u00e9", "Autre",
]
_LAPTOP_GPU_SERIES = [
    "RTX 50", "RTX 40", "RTX 30", "RTX 20", "GTX 16", "GTX 10", "Radeon RX",
    "Intel Arc", "Graphique int\u00e9gr\u00e9", "Autre",
]


ATTRIBUTES = {
    # --- CPU (spec section 15) ---
    "cpu": _attrs(
        ("generation", "G\u00e9n\u00e9ration", "text", "", None, False, True),
        ("socket", "Socket", "select", "", ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200", "LGA1151"], True, True),
        ("cores", "Nombre de c\u0153urs", "number", "", None, True, True),
        ("threads", "Nombre de threads", "number", "", None, True, True),
        ("base_clock", "Fr\u00e9quence de base", "number", "GHz", None, False, True),
        ("boost_clock", "Fr\u00e9quence boost", "number", "GHz", None, False, True),
        ("cache", "Cache", "text", "", None, False, False),
        ("tdp", "TDP", "number", "W", None, False, True),
        ("architecture", "Architecture", "text", "", None, False, False),
        ("lithography", "Lithographie", "text", "", None, False, False),
        ("integrated_gpu", "GPU int\u00e9gr\u00e9", "text", "", None, False, False),
        ("cooler_included", "Refroidissement inclus", "boolean", "", None, False, True),
        ("series", "Gamme", "select", "", ["Core i3", "Core i5", "Core i7", "Core i9", "Core Ultra 5", "Core Ultra 7", "Core Ultra 9", "Ryzen 3", "Ryzen 5", "Ryzen 7", "Ryzen 9", "Threadripper", "Pentium / Celeron", "Athlon", "Xeon / EPYC", "Autre"], False, True),
    ),
    # --- GPU (spec section 16) ---
    "gpu": _attrs(
        ("manufacturer", "Fabricant", "select", "", ["NVIDIA", "AMD", "Intel", "Autre"], True, True),
        ("gpu_chip", "GPU", "text", "", None, True, True),
        ("architecture", "Architecture", "text", "", None, False, False),
        ("vram", "VRAM", "number", "GB", None, True, True),
        ("vram_type", "Type de VRAM", "select", "", ["GDDR6", "GDDR6X", "GDDR5", "HBM"], True, True),
        ("memory_bus", "Largeur du bus", "number", "bits", None, False, False),
        ("boost_clock", "Fr\u00e9quence boost", "number", "MHz", None, False, False),
        ("length", "Longueur", "number", "mm", None, False, False),
        ("power_connectors", "Connecteurs d'alimentation", "text", "", None, False, False),
        ("recommended_psu", "Puissance recommand\u00e9e", "number", "W", None, False, True),
        ("power_consumption", "Consommation", "number", "W", None, False, False),
        ("ray_tracing", "Ray tracing", "boolean", "", None, False, True),
        ("upscaling", "DLSS / FSR / XeSS", "text", "", None, False, False),
        ("video_outputs", "Sorties vid\u00e9o", "text", "", None, False, False),
        ("series", "S\u00e9rie", "select", "", ["RTX 50", "RTX 40", "RTX 30", "RTX 20", "GTX 16", "GTX 10", "RX 9000", "RX 7000", "RX 6000", "RX 5000", "Arc B", "Arc A", "Autre"], False, True),
    ),
    # --- Motherboard (spec section 17) ---
    "carte-mere": _attrs(
        ("socket", "Socket", "text", "", None, True, True),
        ("chipset", "Chipset", "text", "", None, True, True),
        ("format", "Format", "select", "", ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX", "Autre"], True, True),
        ("ram_type", "Type de RAM", "select", "", ["DDR3", "DDR4", "DDR5"], True, True),
        ("ram_slots", "Slots RAM", "number", "", None, True, False),
        ("max_ram", "Capacit\u00e9 RAM maximale", "number", "GB", None, False, False),
        ("m2_slots", "Slots M.2", "number", "", None, False, False),
        ("sata_ports", "Ports SATA", "number", "", None, False, False),
        ("wifi", "Wi-Fi", "boolean", "", None, False, True),
        ("bluetooth", "Bluetooth", "boolean", "", None, False, True),
        ("ethernet", "Ethernet", "text", "", None, False, False),
        ("pcie5_slot", "Slot PCIe 5.0", "boolean", "", None, False, True),
        ("rgb", "RGB", "boolean", "", None, False, True),
    ),
    # --- RAM (spec section 18) ---
    "ram": _attrs(
        ("capacity", "Capacit\u00e9 totale", "number", "GB", None, True, True),
        ("sticks", "Nombre de barrettes", "number", "", None, True, False),
        ("per_stick", "Capacit\u00e9 par barrette", "number", "GB", None, False, False),
        ("ram_type", "Type", "select", "", ["DDR3", "DDR4", "DDR5"], True, True),
        ("speed", "Fr\u00e9quence", "number", "MT/s", None, True, True),
        ("cas_latency", "CAS Latency / CL", "text", "", None, True, True),
        ("timings", "Timings complets", "text", "", None, False, False),
        ("voltage", "Tension", "number", "V", None, False, False),
        ("format", "Format", "select", "", ["DIMM", "SO-DIMM"], True, False),
        ("ecc", "ECC", "boolean", "", None, False, False),
        ("xmp", "Profil XMP", "boolean", "", None, False, False),
        ("expo", "Profil EXPO", "boolean", "", None, False, False),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("heatsink_height", "Hauteur du dissipateur", "number", "mm", None, False, False),
    ),
    # --- Storage (ONE category, spec section 19) ---
    "stockage": _attrs(
        ("storage_type", "Type", "select", "", ["SSD SATA", "SSD NVMe", "HDD"], True, True),
        ("capacity", "Capacit\u00e9", "text", "", None, True, True),
        ("interface", "Interface", "select", "", ["SATA", "PCIe", "USB", "SAS"], True, True),
        ("format", "Format", "text", "", None, False, False),
        ("pcie_gen", "G\u00e9n\u00e9ration PCIe", "select", "", ["Gen3", "Gen4", "Gen5", "N/A"], False, True),
        ("read_speed", "Vitesse de lecture", "number", "MB/s", None, False, True),
        ("write_speed", "Vitesse d'\u00e9criture", "number", "MB/s", None, False, False),
        ("dram", "DRAM", "boolean", "", None, False, True),
        ("tbw", "TBW", "number", "TB", None, False, False),
        ("rpm", "RPM (HDD)", "number", "rpm", None, False, True),
        ("nand", "M\u00e9moire NAND", "text", "", None, False, False),
        ("form_factor", "Facteur de forme", "select", "", ["M.2 2280", "M.2 2242", "M.2 2230", "2,5 pouces", "3,5 pouces", "Externe / portable"], False, True),
        ("heatsink", "Dissipateur inclus", "boolean", "", None, False, True),
    ),
    # --- PSU (spec section 20) ---
    "alimentation": _attrs(
        ("power", "Puissance", "number", "W", None, True, True),
        ("certification", "Certification 80 PLUS", "select", "", ["White", "Bronze", "Silver", "Gold", "Platinum", "Titanium"], True, True),
        ("format", "Format", "select", "", ["ATX", "SFX", "SFX-L", "Autre"], True, True),
        ("modular", "Modulaire", "boolean", "", None, True, True),
        ("semi_modular", "Semi-modulaire", "boolean", "", None, False, False),
        ("atx30", "ATX 3.0", "boolean", "", None, False, True),
        ("atx31", "ATX 3.1", "boolean", "", None, False, True),
        ("pcie5", "PCIe 5.0", "boolean", "", None, False, False),
        ("12vhpwr", "Connecteur 12VHPWR", "boolean", "", None, False, False),
        ("12v2x6", "Connecteur 12V-2x6", "boolean", "", None, False, False),
        ("sata_connectors", "Connecteurs SATA", "number", "", None, False, False),
        ("pcie_connectors", "Connecteurs PCIe", "number", "", None, False, False),
        ("length", "Longueur", "number", "mm", None, False, False),
        ("warranty", "Garantie", "text", "", None, False, False),
    ),
    # --- Monitor (spec section 21) ---
    "ecrans": _attrs(
        ("size", "Taille", "number", 'pouces', None, True, True),
        ("resolution", "R\u00e9solution", "select", "", ["1920x1080", "2560x1440", "3840x2160", "2560x1080", "3440x1440", "Autre"], True, True),
        ("aspect_ratio", "Ratio", "select", "", ["16:9", "21:9", "16:10", "4:3", "32:9"], False, True),
        ("refresh_rate", "Fr\u00e9quence", "number", "Hz", None, True, True),
        ("panel_type", "Type de dalle", "select", "", ["IPS", "VA", "TN", "OLED"], True, True),
        ("response_time", "Temps de r\u00e9ponse", "number", "ms", None, False, False),
        ("curved", "Courbure", "boolean", "", None, False, True),
        ("hdr", "HDR", "boolean", "", None, False, True),
        ("freesync", "FreeSync", "boolean", "", None, False, True),
        ("gsync", "G-Sync", "boolean", "", None, False, True),
        ("hdmi_ports", "Ports HDMI", "number", "", None, False, False),
        ("displayport_ports", "Ports DisplayPort", "number", "", None, False, False),
        ("usb_c", "USB-C", "boolean", "", None, False, True),
        ("height_adjustable", "Pied r\u00e9glable en hauteur", "boolean", "", None, False, True),
        ("speakers", "Haut-parleurs int\u00e9gr\u00e9s", "boolean", "", None, False, True),
    ),
    # --- Keyboard (spec section 22) ---
    "claviers": _attrs(
        ("layout", "Layout", "select", "", ["AZERTY", "QWERTY"], True, True),
        ("format", "Format", "select", "", ["60%", "65%", "75%", "TKL", "Full size", "Autre"], True, True),
        ("switch_type", "Type de switch", "text", "", None, True, True),
        ("connection", "Connexion", "select", "", ["Filaire", "Sans fil", "Filaire + sans fil"], True, True),
        ("bluetooth", "Bluetooth", "boolean", "", None, False, True),
        ("wireless_24g", "2.4 GHz", "boolean", "", None, False, False),
        ("backlight", "R\u00e9tro\u00e9clairage", "boolean", "", None, False, False),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("hot_swappable", "Hot-swappable", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Mouse (spec section 23) ---
    "souris": _attrs(
        ("dpi", "DPI", "number", "DPI", None, True, True),
        ("sensor", "Capteur", "text", "", None, True, True),
        ("polling_rate", "Polling rate", "number", "Hz", None, False, True),
        ("buttons", "Nombre de boutons", "number", "", None, False, False),
        ("weight", "Poids", "number", "g", None, False, False),
        ("connection", "Connexion", "select", "", ["Filaire", "Sans fil", "Filaire + sans fil"], True, True),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("hand", "Ergonomie", "select", "", ["Droitier", "Ambidextre", "Gaucher"], False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Controller (spec section 24) ---
    "manettes": _attrs(
        ("platform", "Plateforme compatible", "text", "", None, True, True),
        ("connection", "Connexion", "select", "", ["Filaire", "Sans fil", "Filaire + sans fil"], True, True),
        ("bluetooth", "Bluetooth", "boolean", "", None, False, True),
        ("vibration", "Vibration", "boolean", "", None, False, True),
        ("buttons", "Nombre de boutons", "number", "", None, False, False),
        ("pc_compatible", "Compatibilit\u00e9 PC", "boolean", "", None, False, True),
        ("battery_life", "Autonomie", "number", "h", None, False, False),
        ("hall_effect", "Joysticks \u00e0 effet Hall", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Case (spec section 25) ---
    "boitier": _attrs(
        ("format", "Format", "select", "", ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX", "Autre"], True, True),
        ("max_gpu", "GPU maximum", "number", "mm", None, False, False),
        ("max_cooler", "CPU cooler maximum", "number", "mm", None, False, False),
        ("included_fans", "Ventilateurs inclus", "number", "", None, False, False),
        ("usb_c", "USB-C", "boolean", "", None, False, True),
        ("glass_panel", "Panneau en verre tremp\u00e9", "boolean", "", None, False, True),
        ("dimensions", "Dimensions", "text", "", None, False, False),
        ("case_type", "Type de bo\u00eetier", "select", "", ["Mini tour", "Moyen tour", "Grand tour", "Mini-ITX / SFF", "Open frame"], False, True),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Fans ---
    "ventilateurs": _attrs(
        ("size", "Format", "select", "mm", ["120", "140", "200"], True, True),
        ("quantity", "Nombre de ventilateurs", "number", "", None, True, False),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("airflow", "D\u00e9bit", "text", "", None, False, False),
        ("noise", "Niveau sonore", "text", "dB", None, False, False),
        ("pwm", "PWM", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Watercooling ---
    "watercooling": _attrs(
        ("type", "Type", "select", "", ["AIO", "Custom loop", "Semi-custom"], True, True),
        ("radiator_size", "Taille radiator", "select", "mm", ["240", "280", "360", "420"], True, True),
        ("socket_compatible", "Socket compatible", "text", "", None, True, True),
        ("pump_included", "Pompe incluse", "boolean", "", None, False, False),
        ("rgb", "RGB", "boolean", "", None, False, True),
    ),
    # --- CPU Cooling ---
    "refroidissement-a-air": _attrs(
        ("type", "Type", "select", "", ["Air (tower)", "AIO", "Low-profile"], True, True),
        ("socket", "Socket compatible", "text", "", None, True, True),
        ("heatpipes", "Nombre de heatpipes", "number", "", None, False, False),
        ("tdp_support", "TDP support\u00e9", "number", "W", None, False, True),
        ("height", "Hauteur", "number", "mm", None, False, False),
        ("rgb", "RGB", "boolean", "", None, False, True),
    ),
    # --- Racing Wheels ---
    "volants": _attrs(
        ("platform", "Plateforme", "text", "", None, True, True),
        ("force_feedback", "Retour de force", "boolean", "", None, False, True),
        ("pedals_included", "P\u00e9dales incluses", "boolean", "", None, False, True),
        ("connection", "Connexion", "select", "", ["USB", "Bluetooth", "Wired", "Sans fil"], True, True),
        ("rotation", "Angle de rotation", "number", "\u00b0", None, False, False),
        ("drive_type", "Motorisation", "select", "", ["Direct Drive", "Courroie", "Engrenages"], False, True),
    ),
    # --- Joysticks ---
    "joysticks": _attrs(
        ("platform", "Plateforme", "text", "", None, True, True),
        ("num_axes", "Nombre d'axes", "number", "", None, True, False),
        ("hotas", "HOTAS", "boolean", "", None, False, True),
        ("connection", "Connexion", "select", "", ["USB", "Bluetooth", "Sans fil"], True, True),
    ),
    # --- Mousepads ---
    "tapis-de-souris": _attrs(
        ("size", "Taille", "select", "", ["S", "M", "L", "XL", "XXL"], True, True),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("surface", "Surface", "select", "", ["Tissu", "Hard", "Hybride"], True, True),
        ("base", "Base", "select", "", ["Caoutchouc", "Aluminium", "Silicone"], True, True),
        ("waterproof", "Imperm\u00e9able", "boolean", "", None, False, False),
    ),
    # --- Gaming Chairs ---
    "chaises-gaming": _attrs(
        ("max_height", "Taille max utilisateur", "number", "cm", None, True, True),
        ("max_load", "Charge max", "number", "kg", None, False, False),
        ("recline", "Inclinaison max", "number", "\u00b0", None, False, False),
        ("armrests", "Accoudoirs ajustables", "select", "", ["2D", "3D", "4D", "Non"], True, True),
        ("lumbar", "Support lombaire", "boolean", "", None, False, True),
        ("material", "Mat\u00e9riau", "select", "", ["Tissu", "Mesh", "Cuir synth\u00e9tique", "Cuir v\u00e9ritable"], False, True),
        ("footrest", "Repose-pieds", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- Microphones ---
    "microphones": _attrs(
        ("type", "Type", "select", "", ["USB", "XLR", "USB-C"], True, True),
        ("condenser", "Condenser", "boolean", "", None, False, True),
        ("polar_pattern", "Polar pattern", "select", "", ["Cardioid", "Omnidirectional", "Bidirectional", "Stereo"], True, True),
        ("plug_and_play", "Plug and play", "boolean", "", None, False, False),
        ("sample_rate", "Fr\u00e9quence d'\u00e9chantillonnage", "text", "kHz", None, False, False),
        ("arm_included", "Bras articul\u00e9 inclus", "boolean", "", None, False, True),
    ),
    # --- Webcams ---
    "webcams": _attrs(
        ("resolution", "R\u00e9solution", "select", "", ["720p", "1080p", "1440p", "4K"], True, True),
        ("framerate", "Images par seconde", "select", "fps", ["30", "60", "120"], True, True),
        ("fov", "Champ de vision", "select", "\u00b0", ["65", "78", "90", "120"], False, True),
        ("mic", "Microphone int\u00e9gr\u00e9", "boolean", "", None, False, True),
        ("connection", "Connexion", "select", "", ["USB-A", "USB-C", "Bluetooth"], True, True),
        ("autofocus", "Autofocus", "boolean", "", None, False, True),
    ),
    # --- Cables ---
    "cables": _attrs(
        ("cable_type", "Type de c\u00e2ble", "select", "", ["USB-A", "USB-C", "HDMI", "DisplayPort", "Ethernet", "Audio 3.5mm", "Autre"], True, True),
        ("length", "Longueur", "number", "m", None, True, True),
        ("version_usb", "Version USB", "select", "", ["USB 2.0", "USB 3.0", "USB 3.1", "USB 3.2", "USB4", "N/A"], False, True),
    ),
    # --- RGB Cables ---
    "cables-rgb": _attrs(
        ("cable_type", "Type de c\u00e2ble", "select", "", ["USB-A", "USB-C", "SATA", "Autre"], True, True),
        ("length", "Longueur", "number", "m", None, True, True),
        ("controller", "Contr\u00f4leur inclus", "boolean", "", None, False, False),
        ("sync", "Sync (ARGB / RGB)", "select", "", ["ARGB (3-pin)", "RGB (4-pin)", "Les deux"], False, True),
    ),
    # --- Adapters ---
    "adaptateurs": _attrs(
        ("adapter_type", "Type", "select", "", ["HDMI vers DisplayPort", "DisplayPort vers HDMI", "USB-C vers HDMI", "HDMI vers VGA", "USB-A vers USB-C", "Autre"], True, True),
        ("directional", "Directionnel", "boolean", "", None, False, False),
        ("length", "Longueur", "number", "m", None, False, False),
        ("connector", "Connecteur", "text", "", None, True, True),
    ),
    # --- PC Accessories ---
    "accessoires-pc": _attrs(
        ("category", "Cat\u00e9gorie", "select", "", ["Hub USB", "Support / pied", "Bureau rise", "Organiseur c\u00e2bles", "Autre"], True, True),
        ("material", "Mat\u00e9riau", "text", "", None, False, False),
        ("laptop_desktop", "Pour", "select", "", ["PC Portable", "PC Bureau", "Universel"], True, True),
    ),
    # --- Gaming Tables ---
    "tables-gaming": _attrs(
        ("dimensions", "Dimensions", "text", "", None, True, True),
        ("format", "Format / forme", "select", "", ["Droit", "En L", "En U", "Autre"], True, True),
        ("material", "Mat\u00e9riau", "select", "", ["MDF", "Bois", "M\u00e9tal", "Verre", "Autre"], True, True),
        ("max_load", "Charge max", "number", "kg", None, False, True),
        ("adjustable_height", "Hauteur r\u00e9glable", "boolean", "", None, False, True),
        ("rgb", "Eclairage RGB", "boolean", "", None, False, True),
        ("cable_management", "Gestion des c\u00e2bles", "boolean", "", None, False, False),
    ),
    # --- Headsets (spec §23 — casques gaming) ---
    "casques": _attrs(
        ("type", "Type", "select", "", ["Circum-aural", "Supra-aural", "Intra-auriculaire"], True, True),
        ("connection", "Connexion", "select", "", ["Filaire", "Sans fil", "Filaire + sans fil"], True, True),
        ("mic", "Microphone", "select", "", ["Integr\u00e9", "Amovible", "Aucun"], True, True),
        ("rgb", "RGB", "boolean", "", None, False, True),
        ("anc", "ANC (r\u00e9duction de bruit)", "boolean", "", None, False, True),
        ("platform", "Plateforme", "text", "", None, False, True),
        ("surround", "Son surround 7.1", "boolean", "", None, False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "Rose", "Rouge", "Bleu", "Autre"], False, True),
    ),
    # --- PC Complets: gaming desktop (UC) ---
    "uc-gamer": _attrs(
        ("processor", "Processeur", "text", "", None, True, False),
        ("cpu_series", "Gamme du processeur", "select", "", _DESKTOP_CPU_SERIES, False, True),
        ("graphics_card", "Carte graphique", "text", "", None, True, False),
        ("gpu_series", "S\u00e9rie de la carte graphique", "select", "", _DESKTOP_GPU_SERIES, False, True),
        ("gpu_vram", "VRAM", "number", "GB", None, False, True),
        ("ram_capacity", "M\u00e9moire RAM", "number", "GB", None, True, True),
        ("ram_type", "Type de RAM", "select", "", ["DDR3", "DDR4", "DDR5"], False, True),
        ("ram_speed", "Fr\u00e9quence de la RAM", "number", "MT/s", None, False, False),
        ("storage_capacity", "Stockage principal", "select", "", _PC_STORAGE_CAPACITY, True, True),
        ("storage_type", "Type de stockage", "select", "", _PC_STORAGE_TYPE, False, True),
        ("storage_details", "D\u00e9tail du stockage", "text", "", None, False, False),
        ("motherboard", "Carte m\u00e8re", "text", "", None, False, False),
        ("psu_power", "Alimentation", "number", "W", None, False, False),
        ("cooling_type", "Refroidissement", "select", "", ["Ventirad (air)", "Watercooling AIO", "Watercooling custom"], False, True),
        ("case_type", "Format du bo\u00eetier", "select", "", ["Mini tour", "Moyen tour", "Grand tour", "Mini-ITX / SFF"], False, True),
        ("os", "Syst\u00e8me d'exploitation", "select", "", _PC_OS, False, True),
        ("wifi", "Wi-Fi", "boolean", "", None, False, True),
        ("bluetooth", "Bluetooth", "boolean", "", None, False, False),
        ("rgb", "\u00c9clairage RGB", "boolean", "", None, False, True),
        ("peripherals_included", "P\u00e9riph\u00e9riques inclus", "multiselect", "", ["\u00c9cran", "Clavier", "Souris", "Casque", "Tapis de souris", "Haut-parleurs", "Webcam"], False, True),
        ("color", "Couleur du bo\u00eetier", "select", "", _PC_COLORS, False, True),
        ("warranty", "Garantie", "text", "", None, False, False),
    ),
    # --- PC Complets: gaming laptop ---
    "laptop-gamer": _attrs(
        ("processor", "Processeur", "text", "", None, True, False),
        ("cpu_series", "Gamme du processeur", "select", "", _LAPTOP_CPU_SERIES, False, True),
        ("graphics_card", "Carte graphique", "text", "", None, True, False),
        ("gpu_series", "S\u00e9rie de la carte graphique", "select", "", _LAPTOP_GPU_SERIES, False, True),
        ("gpu_vram", "VRAM", "number", "GB", None, False, True),
        ("gpu_tgp", "TGP de la carte graphique", "number", "W", None, False, False),
        ("ram_capacity", "M\u00e9moire RAM", "number", "GB", None, True, True),
        ("ram_type", "Type de RAM", "select", "", ["DDR4", "DDR5", "LPDDR4X", "LPDDR5", "LPDDR5X"], False, True),
        ("ram_upgradable", "RAM extensible", "boolean", "", None, False, False),
        ("storage_capacity", "Stockage principal", "select", "", _PC_STORAGE_CAPACITY, True, True),
        ("storage_type", "Type de stockage", "select", "", _PC_STORAGE_TYPE, False, True),
        ("screen_size", "Taille de l'\u00e9cran", "number", "pouces", None, True, True),
        ("screen_resolution", "R\u00e9solution de l'\u00e9cran", "select", "", ["1920x1080 (Full HD)", "1920x1200 (WUXGA)", "2560x1440 (QHD)", "2560x1600 (QHD+)", "2880x1800 (2.8K)", "3840x2160 (4K UHD)", "3840x2400 (4K+)", "Autre"], False, True),
        ("refresh_rate", "Fr\u00e9quence de l'\u00e9cran", "number", "Hz", None, False, True),
        ("panel_type", "Type de dalle", "select", "", ["IPS", "OLED", "Mini-LED", "VA", "TN"], False, True),
        ("layout", "Clavier", "select", "", ["AZERTY", "QWERTY"], False, True),
        ("rgb", "Clavier r\u00e9tro\u00e9clair\u00e9 RGB", "boolean", "", None, False, True),
        ("mux_switch", "MUX Switch / Advanced Optimus", "boolean", "", None, False, False),
        ("os", "Syst\u00e8me d'exploitation", "select", "", _PC_OS, False, True),
        ("battery_capacity", "Batterie", "number", "Wh", None, False, False),
        ("weight", "Poids", "number", "kg", None, False, False),
        ("ports", "Connectique", "text", "", None, False, False),
        ("warranty", "Garantie", "text", "", None, False, False),
    ),
    # --- PC Complets: handheld console ---
    "console-portable": _attrs(
        ("console_model", "Mod\u00e8le", "select", "", [
            "Nintendo Switch 2", "Nintendo Switch OLED", "Nintendo Switch",
            "Nintendo Switch Lite", "Steam Deck OLED", "Steam Deck LCD",
            "ASUS ROG Ally / Ally X", "ROG Xbox Ally / Ally X",
            "Lenovo Legion Go / Go 2 / Go S", "MSI Claw", "PlayStation Portal",
            "PlayStation Vita / PSP", "Nintendo 3DS / 2DS",
            "Console r\u00e9tro (Anbernic / Miyoo / Retroid)", "Autre",
        ], True, True),
        ("storage_capacity", "Stockage interne", "select", "", ["32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"], True, True),
        ("screen_size", "Taille de l'\u00e9cran", "number", "pouces", None, False, False),
        ("panel_type", "Type d'\u00e9cran", "select", "", ["LCD / IPS", "OLED"], False, True),
        ("refresh_rate", "Fr\u00e9quence de l'\u00e9cran", "number", "Hz", None, False, False),
        ("processor", "Processeur", "text", "", None, False, False),
        ("ram_capacity", "M\u00e9moire RAM", "number", "GB", None, False, False),
        ("os", "Syst\u00e8me d'exploitation", "select", "", ["Nintendo", "SteamOS", "Windows 11", "Android", "Linux", "Autre"], False, True),
        ("battery_life", "Autonomie", "number", "h", None, False, False),
        ("microsd", "Lecteur microSD", "boolean", "", None, False, False),
        ("tv_output", "Sortie TV / \u00e9cran externe", "boolean", "", None, False, True),
        ("games_included", "Jeux inclus", "boolean", "", None, False, True),
        ("games_list", "Liste des jeux inclus", "text", "", None, False, False),
        ("accessories_included", "Accessoires inclus", "multiselect", "", ["Chargeur", "Station d'accueil (dock)", "\u00c9tui de transport", "Manettes suppl\u00e9mentaires", "Carte microSD", "Protection d'\u00e9cran", "Bo\u00eete d'origine"], False, True),
        ("color", "Couleur", "select", "", ["Noir", "Blanc", "Gris", "N\u00e9on (rouge / bleu)", "Rose", "Rouge", "Bleu", "Autre"], False, True),
        ("warranty", "Garantie", "text", "", None, False, False),
    ),
}

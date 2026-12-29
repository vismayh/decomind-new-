
from flask import Blueprint, request, jsonify
import os
import pandas as pd
import re


recommendation_bp = Blueprint("recommendation", __name__)


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "dataset", "furniture.csv")

# Dataset prices are in USD.
# Fixed conversion rate for project/demo purposes.
USD_TO_INR = 85


# ============================================================
# LOAD DATASET
# ============================================================

try:
    df = pd.read_csv(DATASET_PATH, sep="\t", engine="python")
    print(f"Furniture dataset loaded successfully: {len(df)} products")

except Exception as e:
    print("Furniture dataset loading error:", e)
    df = pd.DataFrame()


# ============================================================
# DATA CLEANING
# ============================================================

if not df.empty:
    required_columns = [
        "title",
        "brand",
        "categories",
        "description",
        "primary_image",
        "url",
        "price",
    ]

    for column in required_columns:
        if column not in df.columns:
            df[column] = ""

    df["title"] = df["title"].fillna("")
    df["brand"] = df["brand"].fillna("Unknown")
    df["categories"] = df["categories"].fillna("")
    df["description"] = df["description"].fillna("")
    df["primary_image"] = df["primary_image"].fillna("")
    df["url"] = df["url"].fillna("")

    # --------------------------------------------------------
    # PRICE CLEANING
    # --------------------------------------------------------

    df["price"] = (
        df["price"]
        .astype(str)
        .str.replace("$", "", regex=False)
        .str.replace(",", "", regex=False)
        .str.strip()
    )

    df["price"] = pd.to_numeric(df["price"], errors="coerce")
    df = df.dropna(subset=["price"]).reset_index(drop=True)

    # Original USD price
    df["price_usd"] = df["price"]

    # Converted INR price
    df["price_inr"] = (df["price_usd"] * USD_TO_INR).round(2)

    # --------------------------------------------------------
    # PRODUCT ID
    # --------------------------------------------------------

    if "id" in df.columns:
        df["id"] = pd.to_numeric(df["id"], errors="coerce")
        df["id"] = df["id"].fillna(
            pd.Series(df.index, index=df.index)
        )
    else:
        df["id"] = df.index

    df["id"] = df["id"].astype(int)

    # --------------------------------------------------------
    # COMBINED SEARCH TEXT
    # --------------------------------------------------------

    df["search_text"] = (
        df["title"].astype(str)
        + " "
        + df["brand"].astype(str)
        + " "
        + df["categories"].astype(str)
        + " "
        + df["description"].astype(str)
    ).str.lower()


# ============================================================
# BUDGET PARSER
# ============================================================

def parse_budget_range(budget):
    """
    Return (minimum INR, maximum INR) for the selected budget.
    The upper limit is deliberately large for unrestricted budgets.
    """
    unlimited = 999999999

    if budget is None:
        return 0, unlimited

    if isinstance(budget, (int, float)):
        amount = max(0, float(budget))
        return 0, amount

    raw = str(budget).strip()

    if not raw or raw.lower() in ("all", "all budgets", "none"):
        return 0, unlimited

    raw = (
        raw.replace("–", "-")
        .replace("—", "-")
        .replace("−", "-")
    )

    normalized = re.sub(r"[^a-z0-9.+-]", "", raw.lower())
    numbers = re.findall(r"\d+(?:\.\d+)?", normalized)

    if not numbers:
        return 0, unlimited

    values = [float(number) for number in numbers]

    if "under" in normalized or "below" in normalized:
        return 0, values[0]

    if "above" in normalized or "over" in normalized or "+" in normalized:
        return values[0], unlimited

    if len(values) >= 2:
        minimum, maximum = values[0], values[1]

        if minimum > maximum:
            minimum, maximum = maximum, minimum

        return minimum, maximum

    return 0, values[0]


def parse_budget(budget):
    """Compatibility wrapper: return the maximum budget as before."""
    return parse_budget_range(budget)[1]


def matches_product_colour(value, selected_colour):
    """
    Match the recommendation page's colour filters against dataset colours.
    Unknown/custom palette values are not used to exclude products.
    """
    if selected_colour is None:
        return True

    selected = str(selected_colour).strip().lower()

    if not selected or selected == "all":
        return True

    colour_groups = {
        "neutral": (
            "beige", "brown", "white", "cream", "ivory",
            "grey", "gray", "taupe", "natural", "oak",
            "tan", "black", "sand", "wood",
        ),
        "white": ("white", "ivory", "cream"),
        "beige": ("beige", "tan", "taupe", "cream", "natural"),
        "brown": ("brown", "espresso", "walnut", "oak", "wood", "chocolate"),
        "green": ("green",),
        "black": ("black",),
        "grey": ("grey", "gray", "silver", "slate"),
        "blue": ("blue", "navy"),
    }

    # Custom hex colours cannot be reliably matched to colour names.
    if selected.startswith("#"):
        return True

    keywords = colour_groups.get(selected)

    if keywords is None:
        return True

    product_colour = str(value if value is not None else "").lower()
    return any(keyword in product_colour for keyword in keywords)


# ============================================================
# ROOM KEYWORDS
# ============================================================

ROOM_KEYWORDS = {
    "living room": [
        "living room", "sofa", "couch", "coffee table", "tv stand",
        "television", "recliner", "sectional", "ottoman",
        "accent chair", "side table",
    ],
    "bedroom": [
        "bedroom", "bed", "nightstand", "night stand", "dresser",
        "wardrobe", "mattress", "bedside", "chest", "vanity",
    ],
    "kitchen": [
        "kitchen", "kitchen island", "cabinet", "counter",
        "bar stool", "stool", "dining",
    ],
    "dining room": [
        "dining", "dining room", "dining table", "dining chair",
        "bar table", "bar stool",
    ],
    "office": [
        "office", "desk", "office chair", "computer desk",
        "workstation", "bookcase", "filing", "conference",
    ],
}


# ============================================================
# STYLE KEYWORDS
# ============================================================

STYLE_KEYWORDS = {
    "modern": [
        "modern", "contemporary", "minimal", "simple", "clean", "sleek",
    ],
    "minimalist": [
        "minimalist", "minimal", "simple", "clean", "sleek", "compact",
    ],
    "contemporary": [
        "contemporary", "modern", "sleek", "stylish", "clean",
    ],
    "traditional": [
        "traditional", "classic", "wood", "ornate", "antique", "elegant",
    ],
    "scandinavian": [
        "scandinavian", "nordic", "minimal", "wood", "simple", "natural",
    ],
}


# ============================================================
# FURNITURE KEYWORDS
# ============================================================

FURNITURE_KEYWORDS = [
    "sofa", "chair", "table", "desk", "bed", "cabinet", "wardrobe",
    "dresser", "nightstand", "bookshelf", "bookcase", "shelf",
    "ottoman", "stool", "bench", "recliner", "sectional", "tv stand",
    "coffee table", "dining table", "dining chair", "office chair",
    "computer desk", "side table", "console table", "storage",
    "drawer", "chest",
]


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def normalize_text(value):
    if value is None:
        return ""
    try:
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):
        pass

    return str(value).lower().strip()


def contains_keyword(text, keyword):
    return keyword.lower() in text


def get_room_score(product_text, room):
    if not room:
        return 0

    room = normalize_text(room)
    keywords = ROOM_KEYWORDS.get(room, [room])
    score = 0

    for keyword in keywords:
        if contains_keyword(product_text, keyword):
            score += 10

    return min(score, 40)


def get_style_score(product_text, style, product_style=""):
    if not style:
        return 0

    selected_style = normalize_text(style)
    actual_style = normalize_text(product_style)

    style_aliases = {
        "modern": {"modern", "contemporary"},
        "contemporary": {"contemporary", "modern"},
        "minimalist": {"minimalist", "minimal"},
        "scandinavian": {"scandinavian", "nordic"},
        "traditional": {"traditional", "classic"},
        "farmhouse": {"farmhouse", "rustic", "country rustic"},
        "rustic": {"rustic", "farmhouse", "country rustic"},
    }

    accepted_styles = style_aliases.get(
        selected_style, {selected_style}
    )

    if actual_style:
        actual_parts = {
            part.strip()
            for part in re.split(r"[,;/|]", actual_style)
            if part.strip()
        }

        if actual_style in accepted_styles:
            return 30

        if actual_parts.intersection(accepted_styles):
            return 25

    keywords = STYLE_KEYWORDS.get(selected_style, [selected_style])

    title_score = sum(
        1 for keyword in keywords
        if keyword in normalize_text(product_text)
    )

    return min(title_score * 4, 12)


def get_furniture_score(product_text):
    score = 0

    for keyword in FURNITURE_KEYWORDS:
        if keyword in product_text:
            score += 3

    return min(score, 20)


def get_search_score(product_text, search):
    if not search:
        return 0

    search = normalize_text(search)
    product_text = normalize_text(product_text)

    words = [word for word in search.split() if len(word) >= 2]

    if not words:
        return 0

    score = 0

    for word in words:
        if word in product_text:
            score += 8

    return min(score, 25)


def get_budget_score(price_inr, budget_inr):
    if budget_inr <= 0:
        return 0

    if price_inr > budget_inr:
        return 0

    percentage = price_inr / budget_inr

    if percentage >= 0.70:
        return 15
    if percentage >= 0.50:
        return 12
    if percentage >= 0.30:
        return 9

    return 6


# ============================================================
# STRICT PRODUCT-TYPE VALIDATION
# ============================================================

PRODUCT_TYPE_RULES = {
    "bed": {
        "pattern": r"\bbeds?\b",
        "exclude": [
            "bedside", "nightstand", "night stand",
            "bedroom decor", "bed replacement", "replacement part",
            "repair part", "bed skirt", "bed sheet", "mattress protector",
        ],
    },
    "sofa": {
        "pattern": r"\b(sofas?|couches|couch|sectionals?|loveseats?)\b",
        "exclude": [
            "sofa cover", "couch cover", "replacement part",
            "repair part", "sofa leg", "couch leg",
        ],
    },
    "couch": {
        "pattern": r"\b(sofas?|couches|couch|sectionals?|loveseats?)\b",
        "exclude": [
            "sofa cover", "couch cover", "replacement part",
            "repair part", "sofa leg", "couch leg",
        ],
    },
    "chair": {
        "pattern": r"\b(chairs?|armchairs?|recliners?)\b",
        "exclude": [
            "chair cover", "chair cushion cover", "replacement part",
            "repair part", "chair leg", "chair mat",
        ],
    },
    "wardrobe": {
        "pattern": r"\b(wardrobes?|closets?|armoires?)\b",
        "exclude": [
            "wardrobe handle", "replacement part",
            "repair part", "wardrobe organizer",
        ],
    },
    "desk": {
        "pattern": r"\b(desks?|writing desks?|computer desks?)\b",
        "exclude": [
            "desk mat", "desk pad", "desk organizer",
            "replacement part", "repair part", "desk lamp", "desk shelf",
        ],
    },
}


def is_correct_product_type(row, strict_query):
    """
    Require the requested product type in the title.
    Avoid matches caused only by incidental description/category words.
    """
    rule = PRODUCT_TYPE_RULES.get(strict_query)

    if not rule:
        return True

    title = normalize_text(row.get("title", ""))
    category = normalize_text(row.get("categories", ""))

    if not re.search(rule["pattern"], title):
        return False

    combined_text = f"{title} {category}"

    if any(term in combined_text for term in rule["exclude"]):
        return False

    if strict_query == "bed":
        if re.search(r"\b(bedroom|bedside)\b", title):
            return False

    if strict_query == "chair":
        wrong_types = [
            "ottoman", "footstool", "step stool",
            "bar stool", "vanity stool",
        ]

        if any(term in title for term in wrong_types):
            return False

    return True


# ============================================================
# PRODUCT SCORING
# ============================================================

def calculate_product_score(row, style, room, search, budget_inr):
    product_text = normalize_text(row.get("search_text", ""))
    title_text = normalize_text(row.get("title", ""))
    category_text = normalize_text(row.get("categories", ""))
    room_name = normalize_text(room)

    # Use the product title and category for room classification.
    product_identity = f"{title_text} {category_text}"

    essential_keywords = {
        "living room": [
            "sofa", "couch", "sectional", "recliner", "loveseat",
            "coffee table", "tv stand", "entertainment center",
            "accent chair", "armchair",
        ],
        "bedroom": [
            "bed frame", "platform bed", "bed", "mattress", "wardrobe",
            "dresser", "nightstand", "night stand", "bedside table",
            "chest of drawers",
        ],
        "kitchen": [
            "kitchen cabinet", "kitchen island", "pantry cabinet",
            "bar stool", "kitchen cart",
        ],
        "dining room": [
            "dining table", "dining chair", "dining set", "dining bench",
            "sideboard", "buffet cabinet",
        ],
        "office": [
            "office desk", "computer desk", "writing desk",
            "office chair", "bookcase", "filing cabinet", "computer table",
        ],
    }

    supporting_keywords = [
        "area rug", "rug", "carpet", "wood flooring",
        "hardwood flooring", "laminate flooring", "vinyl flooring",
        "floor tile", "floor tiles", "flooring", "curtain", "curtains",
        "floor lamp", "table lamp", "mirror",
    ]

    accessory_keywords = [
        "tray", "clip-on", "clip on", "armrest holder",
        "remote control holder", "cup holder", "coaster", "vase",
        "ornament", "wall art", "plant pot",
    ]

    irrelevant_product_keywords = [
        "replacement lever", "release lever", "replacement part",
        "spare part", "furniture connector", "couch connector",
        "sectional connector", "upholstery webbing", "elastic webbing",
        "upholstery repair", "repair kit", "bean bag filler",
        "foam filling", "furniture hardware", "support leg for bed frame",
        "bed frame connectors", "bed rail fittings", "replacement screws",
        "mattress bag", "mattress cover", "cover for bed frame",
        "bed frame cover", "bed frame hardware", "doormat", "door mat",
        "welcome mat", "bath mat", "novelty mat",
    ]

    bedroom_irrelevant_keywords = [
        "desktop apothecary cabinet", "desktop medicine cabinet",
        "tabletop medicine cabinet", "desktop chest drawer",
        "desktop organizer", "desk organizer",
    ]

    is_irrelevant_bedroom_item = (
        room_name == "bedroom"
        and any(
            keyword in product_identity
            for keyword in bedroom_irrelevant_keywords
        )
    )

    is_irrelevant_product = any(
        keyword in product_identity
        for keyword in irrelevant_product_keywords
    )

    # Score room relevance from product identity, not the full description.
    room_score = get_room_score(product_identity, room)

    essential_matches = essential_keywords.get(room_name, [])

    is_essential = any(
        keyword in product_identity
        for keyword in essential_matches
    )

    is_accessory = any(
        keyword in product_identity
        for keyword in accessory_keywords
    )

    secondary_keywords = [
        "side table", "end table", "accent table", "console table",
        "sofa table", "foot stool", "footstool", "ottoman", "pouf",
    ]

    is_secondary_item = any(
        keyword in product_identity
        for keyword in secondary_keywords
    )

    if is_essential and not is_accessory and not is_secondary_item:
        room_priority_score = 35
    elif is_essential and not is_accessory and is_secondary_item:
        room_priority_score = 12
    elif any(
        keyword in product_identity
        for keyword in supporting_keywords
    ):
        room_priority_score = 10
    else:
        room_priority_score = 0

    style_score = get_style_score(
        product_text, style, row.get("style", "")
    )

    furniture_score = get_furniture_score(product_text)
    search_score = get_search_score(product_text, search)

    # Exact product-title matches take priority for furniture searches.
    if search:
        search_terms = [
            word for word in normalize_text(search).split()
            if len(word) >= 2
        ]

        for word in search_terms:
            if word in title_text:
                search_score += 20
            elif word in category_text:
                search_score += 12

    # Penalize small accessories when a room is selected.
    if room_name and is_accessory and not search:
        furniture_score = min(furniture_score, 3)
        room_priority_score = 0

    # Apply room-specific ranking only when no product search is entered.
    if room_name and not search:
        room_relevance_keywords = {
            "living room": [
                "sofa", "couch", "sectional", "recliner", "loveseat",
                "coffee table", "tv stand", "entertainment center",
                "accent chair", "armchair", "side table", "end table",
                "console table", "ottoman", "pouf", "floor lamp", "area rug",
            ],
            "bedroom": [
                "bed frame", "platform bed", "mattress", "wardrobe",
                "dresser", "nightstand", "night stand", "bedside table",
                "chest of drawers", "bedside lamp", "bedroom bench",
                "vanity table",
            ],
            "kitchen": [
                "kitchen cabinet", "kitchen island", "pantry cabinet",
                "kitchen cart", "kitchen table", "kitchen storage",
            ],
            "dining room": [
                "dining table", "dining chair", "dining set", "dining bench",
                "sideboard", "buffet cabinet", "bar table",
            ],
            "office": [
                "office desk", "computer desk", "writing desk",
                "office chair", "bookcase", "filing cabinet",
                "computer table", "workstation",
            ],
        }

        relevant_keywords = room_relevance_keywords.get(room_name, [])

        is_room_relevant = any(
            keyword in product_identity
            for keyword in relevant_keywords
        )

        if relevant_keywords and not is_room_relevant:
            room_priority_score -= 50

    budget_score = get_budget_score(row["price_inr"], budget_inr)

    total_score = (
        room_score
        + room_priority_score
        + style_score
        + furniture_score
        + search_score
        + budget_score
    )

    # Keep spare parts out of room recommendations, but allow
    # users to find them when they explicitly search for them.
    if (is_irrelevant_product or is_irrelevant_bedroom_item) and not search:
        return 0

    return total_score


# ============================================================
# RECOMMENDATION API
# ============================================================

@recommendation_bp.route("/api/recommendations", methods=["POST"])
def get_recommendations():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "status": "error",
                "message": "No recommendation data received",
            }), 400

        style = str(data.get("style", "")).strip()
        room = str(data.get("room", "")).strip()
        brand = str(data.get("brand", "")).strip()
        search = str(data.get("search", "")).strip()
        color_palette = data.get("color_palette")
        original_budget = data.get("budget")

        budget_min_inr, budget_inr = parse_budget_range(original_budget)

        # Style is optional so users can search furniture independently.
        if df.empty:
            return jsonify({
                "status": "error",
                "message": "Furniture dataset is not available",
            }), 500

        # ====================================================
        # STEP 1 — BUDGET FILTER
        # ====================================================

        filtered = df[
            (df["price_inr"] >= budget_min_inr)
            & (df["price_inr"] <= budget_inr)
        ].copy()

        # ====================================================
        # STEP 1B — COLOUR PREFERENCE
        # ====================================================

        # Colour is a ranking preference, not a strict exclusion.
        if "color" in filtered.columns:
            filtered["_color_match"] = filtered["color"].apply(
                lambda value: matches_product_colour(value, color_palette)
            )
        else:
            filtered["_color_match"] = False

        # ====================================================
        # STEP 2 — BRAND FILTER
        # ====================================================

        if brand:
            filtered = filtered[
                filtered["brand"].astype(str).str.contains(
                    brand,
                    case=False,
                    na=False,
                )
            ].copy()

        # ====================================================
        # STEP 2A — SEARCH FILTER
        # ====================================================

        if search:
            search_query = normalize_text(search)

            title_text = filtered["title"].fillna("").astype(str)
            category_text = filtered["categories"].fillna("").astype(str)

            search_aliases = {
                "sofa": ["sofa", "couch", "sectional", "loveseat"],
                "couch": ["couch", "sofa", "sectional", "loveseat"],
                "side table": ["side table", "end table", "accent table"],
                "end table": ["end table", "side table", "accent table"],
                "coffee table": ["coffee table", "center table"],
                "dining table": [
                    "dining table", "dining room table",
                    "table and 4 chairs", "table and chairs", "dining set",
                ],
                "bed": ["bed frame", "platform bed", "bed"],
                "wardrobe": ["wardrobe", "closet", "armoire"],
                "desk": ["desk", "computer desk", "writing desk"],
                "chair": ["chair", "armchair", "accent chair"],
            }

            aliases = search_aliases.get(search_query)

            if aliases:
                title_matches = title_text.apply(
                    lambda value: any(
                        alias in normalize_text(value) for alias in aliases
                    )
                )

                category_matches = category_text.apply(
                    lambda value: any(
                        alias in normalize_text(value) for alias in aliases
                    )
                )

                if title_matches.any():
                    filtered = filtered[title_matches].copy()
                elif category_matches.any():
                    filtered = filtered[category_matches].copy()
                else:
                    filtered = filtered.iloc[0:0].copy()

            else:
                search_columns = [
                    "title", "brand", "categories", "description",
                    "color", "material", "style",
                ]

                available_columns = [
                    column for column in search_columns
                    if column in filtered.columns
                ]

                search_terms = [
                    word for word in search_query.split()
                    if len(word) >= 2
                ]

                if search_terms:
                    sofa_terms = {
                        "sofa", "sofas", "couch", "couches",
                        "sectional", "sectionals", "loveseat", "loveseats",
                    }

                    sofa_intent = any(
                        term in sofa_terms for term in search_terms
                    )

                    if sofa_intent:
                        sofa_keywords = [
                            "sofa", "couch", "sectional", "loveseat",
                        ]

                        title_values = filtered["title"].fillna("").astype(str).apply(
                            normalize_text
                        )

                        category_values = filtered["categories"].fillna("").astype(str).apply(
                            normalize_text
                        )

                        sofa_type_matches = (
                            title_values.apply(
                                lambda value: any(
                                    keyword in value for keyword in sofa_keywords
                                )
                            )
                            | category_values.apply(
                                lambda value: any(
                                    keyword in value for keyword in sofa_keywords
                                )
                            )
                        )

                        filtered = filtered[sofa_type_matches].copy()

                    search_corpus = filtered.apply(
                        lambda row: normalize_text(" ".join(
                            str(row.get(column, "") or "")
                            for column in available_columns
                        )),
                        axis=1,
                    )

                    term_aliases = {
                        "sofa": ["sofa", "couch", "sectional", "loveseat"],
                        "couch": ["couch", "sofa", "sectional", "loveseat"],
                        "wooden": ["wooden", "wood"],
                        "wood": ["wood", "wooden"],
                        "wardrobe": ["wardrobe", "closet", "armoire"],
                        "closet": ["closet", "wardrobe", "armoire"],
                        "chair": ["chair", "armchair"],
                        "armchair": ["armchair", "chair"],
                        "bed": ["bed", "bed frame", "platform bed"],
                        "tv": ["tv", "television"],
                    }

                    def matches_all_terms(text):
                        return all(
                            any(
                                alternative in text
                                for alternative in term_aliases.get(term, [term])
                            )
                            for term in search_terms
                        )

                    term_matches = search_corpus.apply(matches_all_terms)
                    filtered = filtered[term_matches].copy()

                else:
                    filtered = filtered.iloc[0:0].copy()

            # Keep sofa searches focused on actual sofa products.
            if any(
                term in {
                    "sofa", "sofas", "couch", "couches",
                    "sectional", "sectionals", "loveseat", "loveseats",
                }
                for term in search_query.split()
            ):
                title_values = filtered["title"].fillna("").astype(str).apply(
                    normalize_text
                )

                category_values = filtered["categories"].fillna("").astype(str).apply(
                    normalize_text
                )

                sofa_keywords = ["sofa", "couch", "sectional", "loveseat"]
                sofa_category_keywords = [
                    "sofas", "couches", "sectional sofas", "loveseats",
                ]

                excluded_keywords = [
                    "table", "tray", "clip", "footstool", "foot stool",
                    "ottoman", "accent chair", "armchair", "repair",
                    "replacement", "connector", "bracket", "webbing",
                    "filler", "filling", "supply kit", "power supply",
                    "tension spring", "mechanism", "spare part", "desk",
                ]

                is_sofa_title = title_values.apply(
                    lambda title: any(
                        word in title for word in sofa_keywords
                    )
                )

                is_sofa_category = category_values.apply(
                    lambda category: any(
                        word in category for word in sofa_category_keywords
                    )
                )

                is_excluded_product = title_values.apply(
                    lambda title: any(
                        word in title for word in excluded_keywords
                    )
                )

                filtered = filtered[
                    is_sofa_title & is_sofa_category & ~is_excluded_product
                ].copy()

                colour_aliases = {
                    "beige": ["beige", "tan", "taupe", "cream", "natural"],
                    "white": ["white", "ivory", "cream"],
                    "brown": ["brown", "espresso", "walnut", "oak", "wood", "tan"],
                    "black": ["black"],
                    "grey": ["grey", "gray", "silver", "slate"],
                    "gray": ["grey", "gray", "silver", "slate"],
                    "green": ["green"],
                    "blue": ["blue", "navy"],
                    "red": ["red", "burgundy"],
                    "pink": ["pink", "rose"],
                    "yellow": ["yellow", "gold"],
                    "orange": ["orange"],
                    "purple": ["purple", "violet"],
                }

                query_words = set(search_query.split())

                requested_colour = next(
                    (
                        colour for colour, aliases in colour_aliases.items()
                        if colour in query_words
                    ),
                    None,
                )

                if requested_colour and "color" in filtered.columns:
                    filtered = filtered[
                        filtered["color"].fillna("").astype(str).apply(
                            lambda value: (
                                bool(normalize_text(value))
                                and matches_product_colour(value, requested_colour)
                            )
                        )
                    ].copy()

            # Remove accessories from side-table searches.
            if search_query in {"side table", "end table"}:
                title_values = filtered["title"].fillna("").astype(str).apply(
                    normalize_text
                )

                accessory_keywords = [
                    "clip tray", "clip-on tray", "arm clip",
                    "remote holder", "remote control holder",
                    "table organizer", "cup holder", "replacement part",
                    "repair kit", "connector", "upholstery", "webbing", "filler",
                ]

                is_accessory = title_values.apply(
                    lambda title: any(
                        keyword in title for keyword in accessory_keywords
                    )
                )

                filtered = filtered[~is_accessory].copy()

            # Keep coffee-table searches focused on actual coffee tables.
            if search_query == "coffee table":
                title_values = filtered["title"].fillna("").astype(str).apply(
                    normalize_text
                )

                excluded_keywords = [
                    "console table", "console sofa table", "sofa table",
                    "storage ottoman", "ottoman bench", "foot stool",
                    "footstool", "sofa arm", "clip tray", "remote holder",
                    "replacement part", "repair kit", "connector",
                    "upholstery", "webbing", "filler",
                ]

                is_excluded = title_values.apply(
                    lambda title: any(
                        keyword in title for keyword in excluded_keywords
                    )
                )

                filtered = filtered[~is_excluded].copy()

            # Remove non-chair materials and accessories from chair searches.
            if search_query == "chair":
                title_values = filtered["title"].fillna("").astype(str).apply(
                    normalize_text
                )

                excluded_keywords = [
                    "shredded memory foam filling", "bean bag filler",
                    "foam filling", "upholstery elastic webbing",
                    "elastic webbing", "chair repair", "chair repair kit",
                    "furniture repair", "repair modification",
                    "replacement part", "repair supplies",
                    "upholstery supplies", "upholstery webbing",
                ]

                is_excluded = title_values.apply(
                    lambda title: any(
                        keyword in title for keyword in excluded_keywords
                    )
                )

                filtered = filtered[~is_excluded].copy()

            # ====================================================
            # STEP 2B — STRICT PRODUCT-TYPE VALIDATION
            # ====================================================
            # Filter only exact product types supported by the rules.
            # Keep this after search filtering and before scoring.

            strict_query = normalize_text(search_query).strip()

            if strict_query in PRODUCT_TYPE_RULES:
                filtered = filtered[
                    filtered.apply(
                        lambda row: is_correct_product_type(row, strict_query),
                        axis=1,
                    )
                ].copy()

        # ====================================================
        # STEP 3 — CALCULATE INTELLIGENCE SCORE
        # ====================================================

        if not filtered.empty:
            filtered["recommendation_score"] = filtered.apply(
                lambda row: calculate_product_score(
                    row,
                    style,
                    room,
                    search,
                    budget_inr,
                ),
                axis=1,
            )

        # ====================================================
        # STEP 4 — REMOVE LOW-RELEVANCE PRODUCTS
        # ====================================================

        if not filtered.empty:
            # Prefer colour matches while keeping other candidates available.
            filtered["recommendation_score"] = (
                filtered["recommendation_score"]
                + filtered["_color_match"].astype(int) * 5
            )

            filtered = filtered[
                filtered["recommendation_score"] > 0
            ].copy()

        # ====================================================
        # STEP 5 — SORT BY AI-STYLE SCORE
        # ====================================================

        if not filtered.empty:
            filtered = filtered.sort_values(
                by=["recommendation_score", "price_inr"],
                ascending=[False, True],
            )

        # ====================================================
        # STEP 6 — RETURN TOP PRODUCTS
        # ====================================================

        result_columns = [
            "id", "title", "brand", "price_usd", "price_inr",
            "categories", "description", "primary_image", "url",
            "recommendation_score",
        ]

        if filtered.empty:
            recommendations = []
        else:
            result = filtered[result_columns].head(40).copy()
            result = result.fillna("")
            result["id"] = result["id"].astype(int)
            result["recommendation_score"] = (
                result["recommendation_score"].astype(int)
            )
            recommendations = result.to_dict(orient="records")

        # ====================================================
        # RESPONSE
        # ====================================================

        print("----------------------------------------")
        print("DECOMIND RECOMMENDATION ENGINE")
        print(f"Style: {style}")
        print(f"Room: {room}")
        print(f"Budget: ₹{budget_inr}")
        print(f"Search: {search}")
        print(f"Brand: {brand}")
        print(f"Results: {len(recommendations)}")
        print("----------------------------------------")

        return jsonify({
            "status": "success",
            "message": "Intelligent furniture recommendations generated",
            "filters": {
                "style": style,
                "room": room,
                "brand": brand,
                "search": search,
                "budget_inr": budget_inr,
                "budget_min_inr": budget_min_inr,
                "color_palette": color_palette,
            },
            "count": len(recommendations),
            "currency": "INR",
            "exchange_rate": USD_TO_INR,
            "recommendation_engine": "DECOMIND Intelligent Scoring Engine",
            "recommendations": recommendations,
        }), 200

    except Exception as e:
        print("Recommendation API Error:", e)

        return jsonify({
            "status": "error",
            "message": str(e),
        }), 500


# ============================================================
# PRODUCT DETAILS API
# ============================================================

@recommendation_bp.route("/api/product/<int:product_id>", methods=["GET"])
def get_product(product_id):
    try:
        if df.empty:
            return jsonify({
                "error": "Furniture dataset is not available",
            }), 500

        product = df[df["id"] == product_id]

        if product.empty:
            return jsonify({
                "error": "Product not found",
                "product_id": product_id,
            }), 404

        result = product.iloc[0].to_dict()

        for key, value in result.items():
            try:
                if pd.isna(value):
                    result[key] = ""
            except (TypeError, ValueError):
                pass

        result["id"] = int(result["id"])
        result["price_usd"] = float(result["price_usd"])
        result["price_inr"] = float(result["price_inr"])

        return jsonify(result), 200

    except Exception as e:
        print("Product API Error:", e)

        return jsonify({
            "error": str(e),
        }), 500

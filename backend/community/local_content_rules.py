
"""Conservative FoodKindl food relevance rules."""

import re
import unicodedata

FOOD = set("""
food foods meal meals recipe recipes cook cooks cooking cooked
bake baked baking dinner lunch breakfast brunch snack snacks
dish dishes restaurant restaurants cafe cafes coffee tea chai
biryani rice chicken curry curries dosa idli sambar chutney
chapati roti paratha naan dal paneer pasta pizza bread cake
cakes dessert desserts chocolate vegetable vegetables fruit fruits
salad salads soup soups sandwich sandwiches fish seafood egg eggs
milk butter cheese yogurt curd coconut spice spices masala pepper
salt sugar ginger garlic onion onions tomato tomatoes potato
potatoes lentils beans flour wheat oats ragi millet appam stew
puttu kadala avial rasam payasam pongal upma poha vada kappa
beef mutton pork vegetarian vegan cuisine cuisines culinary
tasting dining dine tasted taste tasty delicious homemade kitchen
ingredients ingredient plate plates thali mango banana apple
lemon juice drink drinks smoothie kebab momo momos noodles
sauce oil ghee nutrition nutrients nutritional nourishment
protein proteins carbohydrate carbohydrates vitamins minerals
diet dietary agriculture farming edible consumption nourishment
foodkindl foodwalk foodwalks foodie foodies
""".lower().split())

CONTEXT = set("""
a an and or the this that these those my our your their his her
i we you they he she it am is are was were be been being have has
had do does did will would can could should may might to of for
from in on at with by as about into over under up out down through
along during after before near today yesterday tomorrow tonight
morning evening afternoon day days weekend week weekends sunday
monday tuesday wednesday thursday friday saturday made make making
preparing prepared prepare enjoy enjoyed enjoying love loved loving
like liked likes good great best wonderful amazing favorite
favourite nice new old local traditional authentic style kerala
south north indian india bengaluru bangalore karnataka family
friends friend together shared share sharing try tried trying
recommend recommended everyone people community someone anyone
join joined inviting invite meet meeting walk walks trail trails
explore exploring discovery discover visit visited visiting home
house apartment small simple easy quick slow hot cold spicy mild
crispy soft healthy yummy very so really too also only just some
any all more most much many one two three four five extra little
less not no yes want wanted looking look forward plan plans planned
around first next last thanks thank please here there how what
when where why who which add mix serve served serving cut chopped
boil boiled fry fried roast roasted grill grilled steam steamed
wash eat eaten eating ordered order ordering worth again time
experience special fresh fantastic excellent beautiful freshly
island street market markets connections connection generations
meaningful social experiences gatherings sharing purpose
""".lower().split())

RISK = re.compile(
    r"https?://|www\.|@|(?:\d[\s().+-]*){7,}|"
    r"\b(?:porn|nude|nudes|naked|sex|kill|murder|weapon|"
    r"scam|spam|crypto|bitcoin|betting|gambling|hate|"
    r"idiot|stupid|abuse|threat|fuck|shit|suicide)\b",
    re.I,
)

OFF_TOPIC = re.compile(
    r"\b(?:cricket|football|gaming|video games?|"
    r"stock trading|mobile phone|smartphone|car sale|"
    r"buy this car|political rally|election campaign)\b",
    re.I,
)

REACTIONS = set("""
great good nice lovely wonderful amazing awesome delicious
yummy tasty excellent thanks thank you so much looks look
very really beautiful fantastic yes absolutely love it
congratulations well done would like to join interested
count me in sounds fun
""".split())

MAX_TEXT_LENGTH = 12000


def _tokens(text):
    value = unicodedata.normalize(
        "NFKC", text or ""
    ).casefold().strip()

    words = re.findall(r"[a-z]+", value)

    return value, words


def classify_text(text):
    value, words = _tokens(text)

    if not value or len(value) > MAX_TEXT_LENGTH:
        return (
            "pending_review",
            None,
            "Text is empty or exceeds review limits.",
        )

    if RISK.search(value):
        return (
            "pending_review",
            None,
            "Sensitive or promotional content requires review.",
        )

    related_words = set(words) & FOOD

    if not related_words and OFF_TOPIC.search(value):
        return (
            "rejected",
            0,
            "Post appears unrelated to food.",
        )

    # Fast path for simple, familiar food-related posts.
    if (
        related_words
        and not OFF_TOPIC.search(value)
        and re.fullmatch(r"[a-z0-9\s.,!?;:'\-]+", value)
        and set(words) <= FOOD | CONTEXT
    ):
        return (
            "published",
            80,
            "Passed basic local food-topic rules.",
        )

    # Long articles and unfamiliar vocabulary are evaluated
    # by the semantic classifier in ai_moderation.py.
    return (
        "pending_review",
        None,
        "Semantic food relevance review required.",
    )


def classify_reply(text):
    value, words = _tokens(text)

    if not value:
        return True

    if RISK.search(value) or len(value) > 500:
        return False

    if (
        words
        and re.fullmatch(r"[a-z\s.,!?'-]+", value)
        and set(words) <= REACTIONS
    ):
        return True

    return classify_text(text)[0] == "published"

"""Conservative, dependency-free food-topic rules. Not an AI safety classifier."""
import re
import unicodedata

FOOD = set("""food foods meal meals recipe recipes cook cooks cooking cooked
bake baked baking dinner lunch breakfast brunch snack snacks dish dishes
restaurant restaurants cafe cafes coffee tea chai biryani rice chicken curry
curries dosa idli sambar chutney chapati roti paratha naan dal paneer pasta
pizza bread cake cakes dessert desserts sweet sweets chocolate ice cream
vegetable vegetables fruit fruits salad salads soup soups sandwich sandwiches
fish seafood egg eggs milk butter cheese yogurt curd coconut spice spices
masala pepper salt sugar ginger garlic onion onions tomato tomatoes potato
potatoes lentils beans flour wheat oats ragi millet dosa appam stew puttu
kadala avial rasam payasam pongal upma poha vada Kerala puttu kappa beef
mutton pork vegetarian vegan cuisine cuisines culinary tasting dining
dine tasted taste tasty delicious homemade kitchen ingredients ingredient
plate plates thali filter fresh mango banana apple lemon juice drink drinks
smoothie kebab momo momos noodles sauce oil ghee dal rice
""".lower().split())
# Each token must be known vocabulary for automatic approval.
CONTEXT = set("""a an and or the this that these those my our your their his her
i we you they he she it am is are was were be been being have has had do does
did will would can could should may might to of for from in on at with by
as about into over under up out down through along during after before near
today yesterday tomorrow tonight morning evening afternoon day days weekend
week weekends sunday monday tuesday wednesday thursday friday saturday
made make making preparing prepared prepare enjoy enjoyed enjoying love
loved loving like liked likes good great best wonderful amazing favorite
favourite nice new old local traditional authentic style kerala south north
indian india bengaluru bangalore karnataka family friends friend together
shared share sharing try tried trying recommend recommended everyone
people community someone anyone join joined inviting invite meet meeting walk walks
trail trails explore exploring discovery discover visit visited visiting
home homemade house apartment small simple easy quick slow hot cold
spicy mild crispy soft healthy yummy very so really too also only just
some any all more most much many one two three four five extra little
less not no yes want wanted looking look forward plan plans planned
around first next last thanks thank please here there how what when where
why who which recipe ingredients add mix serve served serving cut chopped
boil boiled fry fried roast roasted grill grilled steam steamed wash eat
eaten eating had have ordered order ordering worth again time experience
special fresh fantastic excellent beautiful delicious cooked freshly
island street market markets foodwalk foodwalks foodie foodies foodkindl
""".lower().split())
RISK = re.compile(r"https?://|www\.|@|(?:\d[\s().+-]*){7,}|\b(?:porn|nude|nudes|naked|sex|kill|murder|weapon|scam|spam|crypto|bitcoin|betting|gambling|hate|idiot|stupid|abuse|threat|fuck|shit|suicide)\b", re.I)
OFF_TOPIC = re.compile(r"\b(?:cricket|football|gaming|video games?|stock trading|mobile phone|smartphone|car sale|buy this car|political rally|election campaign)\b", re.I)
REACTIONS = set("""great good nice lovely wonderful amazing awesome delicious
yummy tasty excellent thanks thank you so much looks look very really
beautiful fantastic yes absolutely love it congratulations well done
would like to join interested count me in sounds fun""".split())

def _tokens(text):
    value = unicodedata.normalize("NFKC", text or "").casefold().strip()
    words = re.findall(r"[a-z]+", value)
    return value, words

def classify_text(text):
    """Return (status, rule score, reason). Scores are not confidence values."""
    value, words = _tokens(text)
    if not value or len(value) > 500 or len(words) > 90:
        return "pending_review", None, "Text needs manual review."
    if RISK.search(value):
        return "pending_review", None, "Potentially sensitive or promotional content; review required."
    related_words = set(words) & FOOD
    # No unknown characters, unknown vocabulary, or explicit off-topic cues
    # may be automatically approved. Unrecognised languages are reviewed.
    if (related_words and not OFF_TOPIC.search(value)
            and re.fullmatch(r"[a-z0-9\s.,!?;:'\-]+", value)
            and set(words) <= FOOD | CONTEXT):
        return "published", 80, "Passed basic local food-topic rules; community review remains available."
    if not related_words and OFF_TOPIC.search(value):
        return "rejected", 0, "Post appears unrelated to food. Please revise it or request review."
    return "pending_review", None, "Food relevance or safety could not be established by local rules."

def classify_reply(text):
    value, words = _tokens(text)
    if not value:
        return True
    if RISK.search(value) or len(value) > 500:
        return False
    if (words and re.fullmatch(r"[a-z\s.,!?'-]+", value)
            and set(words) <= REACTIONS):
        return True
    return classify_text(text)[0] == "published"

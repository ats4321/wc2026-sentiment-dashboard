import nltk
from nltk.sentiment.vader import SentimentIntensityAnalyzer

# Download vader_lexicon on first import
nltk.download("vader_lexicon", quiet=True)

_sia = None


def get_sia():
    global _sia
    if _sia is None:
        _sia = SentimentIntensityAnalyzer()
    return _sia


def analyze(text: str) -> dict:
    """Returns dict with compound and label."""
    scores = get_sia().polarity_scores(text)
    compound = scores["compound"]
    label = classify(compound)
    return {"compound": compound, "label": label}


def classify(compound: float) -> str:
    if compound > 0.05:
        return "positive"
    elif compound < -0.05:
        return "negative"
    return "neutral"

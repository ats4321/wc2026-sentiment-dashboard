from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    team = Column(String, nullable=False, index=True)
    excerpt = Column(String(280), nullable=False)
    compound_score = Column(Float, nullable=False)
    label = Column(String(10), nullable=False)  # "positive", "negative", "neutral"
    timestamp = Column(DateTime, nullable=False, index=True)
    source = Column(String, nullable=True)
    upvotes = Column(Integer, default=0)
    post_id = Column(String, nullable=True, unique=True)  # Reddit post ID for dedup

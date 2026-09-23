import pandas as pd
import joblib

from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

dados = pd.read_csv("dataset.csv")

modelo = Pipeline([
    ("tfidf", TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, 2)
    )),
    ("classificador", LogisticRegression())
])

modelo.fit(dados["texto"], dados["intencao"])

joblib.dump(modelo, "modelo.pkl")

print("Modelo treinado!")
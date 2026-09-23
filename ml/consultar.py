import sys
import json
import joblib

modelo = joblib.load("modelo.pkl")

texto = sys.argv[1]

intencao = modelo.predict([texto])[0]

print(json.dumps({
    "intencao": intencao
}, ensure_ascii=False))
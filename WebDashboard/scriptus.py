#!/usr/bin/env python3
import os
import requests
from flask import Flask, Response, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='.')
CORS(app)

# ── ENGINE NEURAL REAL: LLAMA 3 VIA GROQ CLOUD (CHEIA TA CONECTATĂ) ──
GROQ_API_KEY = [api key]
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# ══════════════════════════════════════════════
#  PROXY NEURAL SYMBIOSYS (META LLAMA 3 - GROQ)
# ══════════════════════════════════════════════
@app.route('/api/chat', methods=['POST'])
def chat():
    body = request.get_json()
    
    user_text = ""
    if "messages" in body and len(body["messages"]) > 0:
        user_text = body["messages"][-1].get("content", "")
    elif "prompt" in body:
        user_text = body["prompt"]
        
    system_prompt = body.get("system", "Ești nucleul AI SymbioSys (InfoEducatie 2026). Răspunzi scurt și tehnic în limba română.")

    # Structura oficială compatibilă OpenAI/Groq pentru Llama 3
    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_text}
        ],
        "temperature": 0.5,
        "max_tokens": 400
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    try:
        
        resp = requests.post(GROQ_URL, headers=headers, json=payload, timeout=20)
        ai_data = resp.json()

        if "error" in ai_data:
            print(f"\n[GROQ API ERROR]: {ai_data['error']}\n")
            return jsonify({"error": ai_data["error"].get("message", "Eroare rețea Groq")}), 500

       
        ai_text = ai_data["choices"][0]["message"]["content"]
        
        
        print(f"\n[AI GENERATION SUCCESS] -> Răspuns trimis către site.")
        
        return jsonify({
            "content": [
                {"text": ai_text}
            ]
        })

    except Exception as e:
        print(f"\n[Excepție Server]: {str(e)}\n")
        return jsonify({"error": f"Eroare backend local: {str(e)}"}), 500

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('.', filename)

if __name__ == '__main__':
    print(f"\n=======================================================")
    print(f"  ⚡ INTELIGENȚĂ NEURONALĂ INTEGRATĂ COMPLET!")
    print(f"  Model: Meta Llama 3 (8B Tokens Cloud Infrastructure)")
    print(f"  Adresă locală: http://localhost:5000")
    print(f"=======================================================\n")
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
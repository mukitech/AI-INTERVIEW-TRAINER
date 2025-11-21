import google.generativeai as genai
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Request
from pydantic import BaseModel
from typing import List, Dict
import os
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware
from PyPDF2 import PdfReader
import time
from emotion_module import router as emotion_router  # ✅ Emotion router

# Load environment variables
load_dotenv()

app = FastAPI(title="AI Interview Trainer")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini API
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))  # type: ignore


# -------------------------------
# 📄 Extract text from PDF
# -------------------------------
def extract_text_from_pdf(file: UploadFile) -> str:
    pdf_reader = PdfReader(file.file)
    text = ""
    for page in pdf_reader.pages:
        text += page.extract_text() or ""
    return text.strip()


# -------------------------------
# 🧠 Generate Questions
# -------------------------------
@app.post("/generate-questions")
async def generate_questions(
    difficulty: str = Form(...),
    file: UploadFile = File(None),
    resume_text: str = Form(None)
):
    try:
        if file:
            extracted_text = extract_text_from_pdf(file)
        elif resume_text:
            extracted_text = resume_text
        else:
            raise HTTPException(status_code=400, detail="Please upload a resume or provide text.")

        prompt = f"""
        You are an expert interviewer.
        Generate exactly 8 {difficulty}-level interview questions based on the following resume:
        {extracted_text}

        Rules:
        - Only output questions (no intro or headers)
        - Each question must be numbered 1–8.
        """

        model = genai.GenerativeModel("models/gemini-2.5-flash-preview-05-20") # type: ignore
        response = model.generate_content(prompt)
        questions_text = response.text.strip().splitlines()

        cleaned = [q.split('.', 1)[-1].strip() for q in questions_text if q.strip()]
        formatted_output = [q for q in cleaned]


        return {"questions": formatted_output}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------------
# 🎙️ Transcribe Audio
# -------------------------------
@app.post("/transcribe_audio")
async def transcribe_audio(file: UploadFile = File(...)):
    try:
        with open("temp_audio.webm", "wb") as f:
            f.write(await file.read())

        model = genai.GenerativeModel("models/gemini-2.5-flash-preview-05-20") # type: ignore
        audio_file = genai.upload_file("temp_audio.webm")  # type: ignore

        while audio_file.state.name == "PROCESSING":
            time.sleep(2)
            audio_file = genai.get_file(audio_file.name)  # type: ignore

        response = model.generate_content(["Transcribe this audio:", audio_file])
        return {"text": response.text.strip()}

    except Exception as e:
        return {"text": f"Transcription error: {str(e)}"}


# -------------------------------
# 💬 Analyze Individual Answer
# -------------------------------
@app.post("/analyze_answer")
async def analyze_answer(request: Request):
    try:
        data = await request.json()
        question = data.get("question")
        answer = data.get("answer")

        if not question or not answer:
            raise HTTPException(status_code=400, detail="Missing question or answer")

        prompt = f"""
        You are an HR interviewer evaluating a candidate.
        Question: {question}
        Answer: {answer}

        Provide feedback in 2–3 sentences covering:
        - Clarity
        - Relevance
        - Confidence
        - Tone

        Be specific and constructive.
        """

        model = genai.GenerativeModel("models/gemini-2.5-flash-preview-05-20") # type: ignore
        response = model.generate_content(prompt)
        return {"feedback": response.text.strip()}

    except Exception as e:
        return {"error": str(e)}


# -------------------------------
# 📊 Interview Summary Evaluation
# -------------------------------
class SummaryData(BaseModel):
    data: List[Dict]


@app.post("/save-interview-summary")
async def save_summary(summary: SummaryData):
    try:
        data = summary.data

        prompt = f"""
        You are an advanced interview evaluator AI.
        Below is the entire interview transcript with detected emotions, stress, and body language.
        Analyze each answer and generate a detailed report.

        Data:
        {data}

        Return a JSON structure with:
        {{
          "overall_feedback": "string",
          "scores": {{
            "Communication": number (1–10),
            "Technical": number (1–10),
            "Confidence": number (1–10),
            "Stress_Level": number (1–10, lower = better)
          }},
          "strengths": ["string"],
          "improvements": ["string"],
          "summary_points": ["string"]
        }}
        """

        model = genai.GenerativeModel("models/gemini-2.5-flash-preview-05-20") # type: ignore
        response = model.generate_content(prompt)
        return {"summary": response.text.strip()}

    except Exception as e:
        print("❌ Summary generation error:", e)
        return {"error": str(e)}


# -------------------------------
# 🧾 Final Feedback (for summary page)
# -------------------------------
@app.post("/final-feedback")
async def final_feedback(request: Request):
    try:
        body = await request.json()
        full_data = body.get("full_data", [])

        prompt = f"""
        You are an expert interview evaluator AI.
        Analyze this interview transcript and emotion data carefully.

        Data:
        {full_data}

        Your task: generate feedback that assesses the candidate’s performance in
        communication, technical ability, confidence, and stress handling.

        ⚠️ STRICT OUTPUT RULES:
        Return ONLY valid JSON, nothing else.
        Structure:
        {{
          "overall_feedback": "string",
          "scores": {{
            "Communication": number (1–10),
            "Technical": number (1–10),
            "Confidence": number (1–10),
            "Stress_Level": number (1–10, lower = better)
          }},
          "strengths": ["string"],
          "improvements": ["string"],
          "summary_points": ["string"]
        }}
        """

        model = genai.GenerativeModel("models/gemini-2.5-flash-preview-05-20")  # type: ignore
        response = model.generate_content(prompt)

        text_response = response.text.strip()

        # Clean up and ensure valid JSON
        import json, re
        cleaned_json = re.sub(r"```(json)?", "", text_response).strip()
        summary_data = json.loads(cleaned_json)

        return {"summary": summary_data}

    except Exception as e:
        print("❌ Final feedback generation error:", e)
        raise HTTPException(status_code=500, detail=str(e))



# ✅ Include Emotion Router
app.include_router(emotion_router, prefix="/emotion", tags=["Emotion Detection"])

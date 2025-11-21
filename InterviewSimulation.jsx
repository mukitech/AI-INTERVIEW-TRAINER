import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import axios from "axios";

const InterviewSimulation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  const webcamRef = useRef(null);
  const mediaStream = useRef(null);
  const mediaRecorderRef = useRef(null);
  const intervalRef = useRef(null);

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [emotionData, setEmotionData] = useState([]);
  const [error, setError] = useState("");

  // ✅ Extract and clean questions
  useEffect(() => {
  if (state?.questions) {
    let incoming = state.questions;

    // ✅ Step 1: Ensure it's an array
    if (typeof incoming === "string") {
      // If backend accidentally sent one long string
      incoming = incoming
        .split(/(?=\d+\.\s)/)
        .map((q) => q.replace(/^\d+\.\s*/, "").trim())
        .filter((q) => q.length > 3);
    }

    // ✅ Step 2: Clean question text
    const cleaned = incoming.map((q) =>
      q
        .replace(/###|---/g, "")
        .replace(/Here are.*?:/gi, "")
        .trim()
    );

    setQuestions(cleaned);
    setEmotionData(
      cleaned.map(() => ({
        question: "",
        answer: "",
        ai_feedback: "",
      }))
    );
  }
}, [state]);



  // ✅ Camera access
  useEffect(() => {
    const startCamera = async () => {
      try {
        mediaStream.current = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
      } catch {
        setError("Camera or microphone access denied.");
      }
    };
    startCamera();

    return () => {
      if (mediaStream.current) {
        mediaStream.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // 🎥 Start recording
  const handleStartRecording = async () => {
    setIsRecording(true);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    mediaStream.current = stream;

    const recorder = new MediaRecorder(stream);
    const chunks = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);

    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      const formData = new FormData();
      formData.append("file", blob, "response.webm");

      try {
        const res = await fetch("http://127.0.0.1:8000/transcribe_audio", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        const transcript = data.text || "No transcription found.";

        await handleAnalyzeAnswer(questions[currentIndex], transcript);
      } catch (err) {
        console.error("Transcription error:", err);
      }
    };

    recorder.start();
    mediaRecorderRef.current = recorder;

    // 🔁 Emotion detection every 5s
    intervalRef.current = setInterval(async () => {
      const imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) return;

      const blob = await (await fetch(imageSrc)).blob();
      const file = new File([blob], "frame.jpg", { type: "image/jpeg" });
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await axios.post("http://127.0.0.1:8000/emotion/analyze-emotion", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setEmotionData((prev) => {
          const updated = [...prev];
          updated[currentIndex] = {
            ...updated[currentIndex],
            emotion: res.data,
          };
          return updated;
        });
      } catch (err) {
        console.error("Emotion detection error:", err);
      }
    }, 5000);
  };

  // 🛑 Stop recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }

    clearInterval(intervalRef.current);
    setIsRecording(false);

    if (mediaStream.current) {
      mediaStream.current.getTracks().forEach((t) => t.stop());
    }

    // ✅ Save emotion summary
    axios
      .post("http://127.0.0.1:8000/save-interview-summary", {
        data: emotionData,
      })
      .then(() => console.log("✅ Emotion summary sent"))
      .catch((err) => console.error("Summary error:", err));
  };

  // 🧠 Analyze the answer
  const handleAnalyzeAnswer = async (question, answer) => {
    try {
      const res = await fetch("http://127.0.0.1:8000/analyze_answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, answer }),
      });
      const data = await res.json();
      const feedback = data.feedback || "⚠️ Could not analyze the answer.";

      // ✅ Save both transcript & feedback for the specific question
      setEmotionData((prev) => {
        const updated = [...prev];
        updated[currentIndex] = {
          question,
          answer,
          ai_feedback: feedback,
          emotion: prev[currentIndex]?.emotion || null,
        };
        return updated;
      });
    } catch (error) {
      console.error("AI analysis error:", error);
    }
  };

  // ➡️ Next question
  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      finalizeInterview();
    }
  };

  // 🧾 Generate final summary
  const finalizeInterview = async () => {
    try {
      const response = await axios.post("http://127.0.0.1:8000/final-feedback", {
        full_data: emotionData,
      });

      navigate("/summary", {
        state: { summary: response.data.summary },
      });
    } catch (err) {
      console.error("Final feedback error:", err);
      navigate("/summary", {
        state: { summary: { error: "Failed to load summary" } },
      });
    }
  };

  if (error) return <div style={{ padding: 20, color: "red" }}>{error}</div>;

  return (
    <div style={{ background: "#f4f6f8", minHeight: "100vh", padding: "30px" }}>
      <h1 style={{ color: "#007bff", textAlign: "center" }}>🎥 AI Interview Simulation</h1>

      <div style={{ display: "flex", justifyContent: "center", marginBottom: "15px" }}>
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={320}
          height={240}
          videoConstraints={{ width: 320, height: 240, facingMode: "user" }}
          style={{ borderRadius: "8px" }}
        />
      </div>

      {questions.length > 0 ? (
        <div
          style={{
            background: "#fff",
            padding: "20px",
            borderRadius: "10px",
            boxShadow: "0 3px 8px rgba(0,0,0,0.1)",
            width: "70%",
            margin: "0 auto",
          }}
        >
          <h3>
            Question {currentIndex + 1} / {questions.length}
          </h3>
          <p style={{ fontSize: "18px" }}>{questions[currentIndex]}</p>

          <div style={{ marginTop: "20px" }}>
            {!isRecording ? (
              <button
                onClick={handleStartRecording}
                style={{
                  background: "#007bff",
                  color: "#fff",
                  padding: "10px 25px",
                  borderRadius: "6px",
                  border: "none",
                }}
              >
                🎙️ Start Recording
              </button>
            ) : (
              <button
                onClick={handleStopRecording}
                style={{
                  background: "#dc3545",
                  color: "#fff",
                  padding: "10px 25px",
                  borderRadius: "6px",
                  border: "none",
                }}
              >
                ⏹️ Stop Recording
              </button>
            )}

            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              style={{
                marginLeft: "15px",
                background: "#ffc107",
                color: "#000",
                padding: "10px 25px",
                borderRadius: "6px",
                border: "none",
              }}
              disabled={currentIndex === 0}
            >
              ⬅️ Previous
            </button>

            <button
              onClick={nextQuestion}
              style={{
                marginLeft: "15px",
                background: "#28a745",
                color: "#fff",
                padding: "10px 25px",
                borderRadius: "6px",
                border: "none",
              }}
            >
              Next ➡️
            </button>
          </div>

          {/* ✅ Display current question’s saved data */}
          {emotionData[currentIndex]?.answer && (
            <div
              style={{
                background: "#f8f9fa",
                marginTop: "25px",
                padding: "15px",
                borderRadius: "8px",
              }}
            >
              <h4>🧠 Transcription:</h4>
              <p>{emotionData[currentIndex].answer}</p>
            </div>
          )}

          {emotionData[currentIndex]?.ai_feedback && (
            <div
              style={{
                background: "#eaf4ff",
                marginTop: "20px",
                padding: "15px",
                borderRadius: "8px",
              }}
            >
              <h4>🗣️ AI Feedback:</h4>
              <p>{emotionData[currentIndex].ai_feedback}</p>
            </div>
          )}
        </div>
      ) : (
        <p style={{ textAlign: "center" }}>Loading questions...</p>
      )}
    </div>
  );
};

export default InterviewSimulation;

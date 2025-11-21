import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function App() {
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [difficulty, setDifficulty] = useState("basic");
  const [questions, setQuestions] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGenerate = async () => {
  setLoading(true);

  try {
    let response;

    if (resumeFile) {
      // If a file is uploaded, use FormData
      const formData = new FormData();
      formData.append("file", resumeFile);
      formData.append("difficulty", difficulty);

      response = await fetch("http://127.0.0.1:8000/generate-questions", {
        method: "POST",
        body: formData,
      });
    } else if (resumeText.trim()) {
      // If user pasted text, use JSON
      response = await fetch("http://127.0.0.1:8000/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: resumeText,
          difficulty: difficulty,
        }),
      });
    } else {
      alert("Please upload a resume or paste some text!");
      setLoading(false);
      return;
    }

    // Wait for proper JSON response
    const data = await response.json();

    if (data.questions) {
  let formattedQuestions = [];

  if (Array.isArray(data.questions)) {
    formattedQuestions = data.questions.map((q) => q.trim());
  } else if (typeof data.questions === "string") {
    formattedQuestions = data.questions
      .split(/(?=\d+\.\s)/)
      .map((q) => q.replace(/^\d+\.\s*/, "").trim())
      .filter((q) => q.length > 0);
  }

  setQuestions(formattedQuestions);
}
 else {
      console.error("Unexpected backend response:", data);
      setQuestions(["No questions found in backend response."]);
    }
  } catch (error) {
    console.error("Error generating questions:", error);
    setQuestions(["Error: Could not fetch questions. Check your backend."]);
  } finally {
    setLoading(false);
  }
};



  return (
    <div
      style={{
        padding: "40px",
        fontFamily: "Arial, sans-serif",
        textAlign: "center",
        backgroundColor: "#f9fafc",
        minHeight: "100vh",
      }}
    >
      <h1 style={{ color: "#007bff" }}>AI Interview Trainer</h1>
      <p>Upload your resume or paste text, choose difficulty, and generate questions.</p>

      <div style={{ marginTop: "20px" }}>
        <input
          type="file"
          accept=".pdf"
          onChange={(e) => setResumeFile(e.target.files[0])}
          style={{ marginBottom: "15px" }}
        />
      </div>

      <textarea
        rows="5"
        cols="60"
        placeholder="Or paste your resume/job description here..."
        value={resumeText}
        onChange={(e) => setResumeText(e.target.value)}
        style={{ padding: "10px", width: "80%", marginBottom: "20px" }}
      />

      <div style={{ marginBottom: "20px" }}>
        <label style={{ marginRight: "10px" }}>Select Difficulty:</label>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          style={{ padding: "5px", borderRadius: "5px" }}
        >
          <option value="basic">Basic</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading}
        style={{
          padding: "10px 25px",
          backgroundColor: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        {loading ? "Generating..." : "Generate Questions"}
      </button>

      {questions && (
        <div
          style={{
            marginTop: "30px",
            backgroundColor: "white",
            padding: "20px",
            width: "80%",
            margin: "30px auto",
            borderRadius: "10px",
            boxShadow: "0 4px 8px rgba(0,0,0,0.1)",
            textAlign: "left",
          }}
        >
          <h3>Generated Questions:</h3>
          <ol style={{ lineHeight: "1.8", fontSize: "15px", paddingLeft: "20px" }}>
  {Array.isArray(questions)
    ? questions.map((q, i) => <li key={i}>{q}</li>)
    : <li>{questions}</li>}
</ol>

          <button
            onClick={() => navigate("/interview", { state: { questions } })}
            style={{
              padding: "10px 25px",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              marginTop: "15px",
            }}
          >
            Start Interview
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

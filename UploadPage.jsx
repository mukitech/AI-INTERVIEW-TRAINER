import React, { useState } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, Brain } from "lucide-react";

const UploadPage = () => {
  const [fileName, setFileName] = useState("");
  const [difficulty, setDifficulty] = useState("basic");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resumeText, setResumeText] = useState("");

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("difficulty", difficulty);

    try {
      setLoading(true);
      const response = await fetch("http://127.0.0.1:8000/generate-questions", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      if (result.questions) {
        // Ensure proper formatting (split lines or punctuation)
        const formattedQuestions = result.questions
          .split(/\d+\.\s/)
          .filter((q) => q.trim() !== "")
          .map((q) => q.trim().replace(/\s+/g, " "));
        setQuestions(formattedQuestions);
      } else {
        alert("No questions generated. Please check backend logs.");
      }
    } catch (err) {
      console.error("Error generating questions:", err);
      alert("Failed to generate questions. Check server connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!resumeText.trim()) {
      alert("Please upload a resume or paste text first!");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("http://127.0.0.1:8000/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: resumeText,
          difficulty: difficulty,
        }),
      });

      const result = await response.json();
      if (result.questions) {
        const formattedQuestions = result.questions
          .split(/\d+\.\s/)
          .filter((q) => q.trim() !== "")
          .map((q) => q.trim().replace(/\s+/g, " "));
        setQuestions(formattedQuestions);
      } else {
        alert("No questions generated. Please check backend response.");
      }
    } catch (err) {
      console.error("Error:", err);
      alert("Failed to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = () => {
    alert("Interview started!");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gray-800/40 backdrop-blur-xl rounded-2xl p-10 shadow-2xl w-full max-w-2xl border border-gray-700"
      >
        <h2 className="text-2xl font-bold text-center mb-6 flex justify-center items-center gap-2">
          <Brain className="w-6 h-6 text-cyan-400" />
          AI Interview Trainer
        </h2>

        {/* File Upload */}
        <label
          htmlFor="resume"
          className="cursor-pointer border-2 border-dashed border-cyan-400 rounded-xl p-6 flex flex-col items-center justify-center hover:bg-gray-700/40 transition"
        >
          <Upload className="w-10 h-10 mb-2 text-cyan-300" />
          <span className="text-sm text-gray-300">
            {fileName || "Click or drag to upload your resume"}
          </span>
          <input
            id="resume"
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {/* Resume Text Box */}
        <textarea
          placeholder="Or paste your resume/job description here..."
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          className="w-full bg-gray-700 text-white rounded-lg p-3 mt-5 outline-none focus:ring-2 focus:ring-cyan-400"
          rows="4"
        />

        {/* Difficulty Selector */}
        <div className="mt-4">
          <label className="text-sm text-gray-400 mb-1 block">
            Select Difficulty
          </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full bg-gray-700 text-white rounded-lg p-2 outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <option value="basic">Basic</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        {/* Generate Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleSubmit}
          disabled={loading}
          className="mt-8 w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white py-3 rounded-xl font-semibold shadow-lg disabled:opacity-70"
        >
          {loading ? "Generating..." : "Generate Questions"}
        </motion.button>

        {/* File Name Display */}
        {fileName && (
          <div className="mt-4 text-sm text-gray-400 flex items-center justify-center gap-2">
            <FileText className="w-4 h-4 text-cyan-300" /> {fileName}
          </div>
        )}

        {/* Generated Questions */}
        {questions && questions.length > 0 && (
  <div className="mt-8 text-left">
    <h3 className="font-bold mb-3 text-lg">Generated Questions:</h3>
    <div className="bg-gray-700/30 rounded-xl p-5 max-h-80 overflow-y-auto text-gray-200">
      <ol className="list-decimal pl-5 space-y-2">
        {Array.isArray(questions)
          ? questions.map((q, index) => (
              <li key={index} className="mb-1 leading-relaxed">
                {q}
              </li>
            ))
          : result.questions
              ?.split(/(?=\d+\.\s)/) // ✅ Lookahead regex — doesn’t lose the first question
              .filter((q) => q.trim() !== "")
              .map((q, index) => (
                <li key={index} className="mb-1 leading-relaxed">
                  {q.replace(/^\d+\.\s*/, "").trim()}
                </li>
              ))}
      </ol>
    </div>

    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleStartInterview}
      className="mt-5 bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg font-semibold shadow-lg"
    >
      Start Interview
    </motion.button>
  </div>
)}
      </motion.div>
    </div>
  );
};

export default UploadPage;

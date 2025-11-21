import React from "react";
import { useLocation } from "react-router-dom";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const SummaryPage = () => {
  const { state } = useLocation();
  const summary = state?.summary; // ✅ Directly use data from navigate()

  if (!summary)
    return (
      <div className="flex justify-center items-center h-screen text-red-500">
        ❌ No summary data received. Please complete the interview first.
      </div>
    );

  const chartData = [
    { category: "Communication", score: summary.scores?.Communication || 0 },
    { category: "Technical", score: summary.scores?.Technical || 0 },
    { category: "Confidence", score: summary.scores?.Confidence || 0 },
    { category: "Stress Level", score: summary.scores?.Stress_Level || 0 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white py-10 flex flex-col items-center animate-fade-in">
      <h1 className="text-3xl font-bold text-indigo-600 mb-6">
        📊 Interview Performance Summary
      </h1>

      {/* 🧠 Overall Feedback */}
      <div className="bg-white rounded-2xl shadow-lg p-6 w-full md:w-2/3 mb-6 border-l-4 border-indigo-500">
        <h2 className="text-xl font-semibold text-gray-700 mb-2">
          Overall Feedback
        </h2>
        <p className="text-gray-600 leading-relaxed">
          {summary.overall_feedback || "No feedback available"}
        </p>
      </div>

      {/* 🎯 Radar Chart */}
      <div className="bg-white rounded-2xl shadow-md p-6 w-full md:w-2/3 mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          Performance Overview
        </h2>
        <ResponsiveContainer width="100%" height={350}>
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="category" />
            <PolarRadiusAxis angle={30} domain={[0, 10]} />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#4f46e5"
              fill="#6366f1"
              fillOpacity={0.6}
            />
            <Tooltip />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* 💪 Strengths */}
      <div className="bg-white rounded-2xl shadow-md p-6 w-full md:w-2/3 mb-6 border-l-4 border-green-500">
        <h2 className="text-xl font-semibold text-green-600 mb-3">Strengths 💪</h2>
        <ul className="list-disc pl-6 text-gray-700 space-y-2">
          {summary.strengths?.length
            ? summary.strengths.map((item, idx) => <li key={idx}>{item}</li>)
            : <li>No strengths data</li>}
        </ul>
      </div>

      {/* ⚙️ Improvements */}
      <div className="bg-white rounded-2xl shadow-md p-6 w-full md:w-2/3 border-l-4 border-red-500">
        <h2 className="text-xl font-semibold text-red-600 mb-3">
          Areas to Improve ⚙️
        </h2>
        <ul className="list-disc pl-6 text-gray-700 space-y-2">
          {summary.improvements?.length
            ? summary.improvements.map((item, idx) => <li key={idx}>{item}</li>)
            : <li>No improvement data</li>}
        </ul>
      </div>

      {/* 🔍 Highlights */}
      {summary.summary_points && (
        <div className="bg-white rounded-2xl shadow-md p-6 w-full md:w-2/3 mt-6 border-l-4 border-indigo-400">
          <h2 className="text-xl font-semibold text-indigo-600 mb-3">
            Interview Highlights 🔍
          </h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-2">
            {summary.summary_points.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SummaryPage;

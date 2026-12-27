import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QUESTIONS, OPTIONS } from "./questions";
import { ultraGlass } from "./theme";

export default function Assessment({ onComplete, onLogout }) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]); // one value (0-3) per question

  const handleAnswer = (value) => {
    const next = [...answers];
    next[current] = value;
    setAnswers(next);

    if (current < QUESTIONS.length - 1) {
      setCurrent(current + 1);
    } else {
      const score = next.reduce((sum, v) => sum + v, 0);
      onComplete(score, next);
    }
  };

  const progress = (current / QUESTIONS.length) * 100;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "24px",
      }}
    >
      <motion.div
        style={{
          ...ultraGlass,
          background: "rgba(255, 255, 255, 0.75)",
          padding: "40px 36px",
          width: "100%",
          maxWidth: "480px",
        }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <div
            style={{
              color: "#0D9488",
              fontSize: "13px",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "1px",
            }}
          >
            Question {current + 1} of {QUESTIONS.length}
          </div>
          {onLogout && (
            <button className="link-button" onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={QUESTIONS.length}
          aria-valuenow={current}
          style={{
            height: "6px",
            background: "rgba(15, 23, 42, 0.08)",
            borderRadius: "6px",
            overflow: "hidden",
            marginBottom: "28px",
          }}
        >
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4 }}
            style={{ height: "100%", background: "#14B8A6" }}
          />
        </div>

        <p style={{ margin: "0 0 8px", color: "#64748B", fontSize: "13px" }}>
          Think about the past week. There are no right or wrong answers.
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            style={{
              fontSize: "22px",
              fontWeight: 800,
              color: "#1E293B",
              marginBottom: "32px",
              minHeight: "92px",
              lineHeight: 1.4,
            }}
          >
            {QUESTIONS[current]}
          </motion.div>
        </AnimatePresence>

        {OPTIONS.map((opt) => {
          const selected = answers[current] === opt.value;
          return (
            <motion.button
              key={opt.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleAnswer(opt.value)}
              aria-pressed={selected}
              style={{
                width: "100%",
                padding: "16px",
                marginBottom: "12px",
                backgroundColor: selected ? "rgba(20,184,166,0.12)" : "#F8FAFC",
                color: selected ? "#0D9488" : "#475569",
                border: `2px solid ${selected ? "#14B8A6" : "#E2E8F0"}`,
                borderRadius: "14px",
                fontSize: "16px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {opt.label}
            </motion.button>
          );
        })}

        <div style={{ minHeight: "32px", marginTop: "4px" }}>
          {current > 0 && (
            <button
              className="link-button"
              style={{ padding: "8px 0" }}
              onClick={() => setCurrent(current - 1)}
            >
              ← Previous question
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

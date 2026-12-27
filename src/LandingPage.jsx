import React from "react";
import { motion } from "framer-motion";

import { ultraGlass } from "./theme";

export default function LandingPage({ onStart }) {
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
          padding: "clamp(28px, 6vw, 56px) clamp(20px, 5vw, 48px)",
          width: "100%",
          maxWidth: "700px",
          textAlign: "center",
        }}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 120 }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1
            style={{
              margin: "0 0 16px 0",
              fontSize: "clamp(40px, 9vw, 56px)",
              fontWeight: "800",
              letterSpacing: "-2px",
              background: "linear-gradient(135deg, #0F172A 0%, #0D9488 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Mentisura
          </h1>
          <p
            style={{
              color: "#475569",
              fontSize: "clamp(16px, 3.5vw, 20px)",
              fontWeight: "500",
              marginBottom: "48px",
              lineHeight: "1.5",
            }}
          >
            An intelligent, gamified ecosystem designed to regulate your nervous
            system and build daily mental resilience.
          </p>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "24px",
            marginBottom: "48px",
            textAlign: "left",
          }}
        >
          <div
            style={{
              padding: "24px",
              background: "rgba(255,255,255,0.5)",
              borderRadius: "20px",
            }}
          >
            <h3
              style={{
                margin: "0 0 8px 0",
                color: "#0F172A",
                fontSize: "18px",
              }}
            >
              AI-Tailored Quests
            </h3>
            <p
              style={{
                margin: 0,
                color: "#475569",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              Dynamic daily tasks based on your live cognitive baseline.
            </p>
          </div>
          <div
            style={{
              padding: "24px",
              background: "rgba(255,255,255,0.5)",
              borderRadius: "20px",
            }}
          >
            <h3
              style={{
                margin: "0 0 8px 0",
                color: "#0F172A",
                fontSize: "18px",
              }}
            >
              Persistent Growth
            </h3>
            <p
              style={{
                margin: 0,
                color: "#475569",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              Track your streaks, earn XP, and level up your mental wellness.
            </p>
          </div>
          <div
            style={{
              padding: "24px",
              background: "rgba(255,255,255,0.5)",
              borderRadius: "20px",
            }}
          >
            <h3
              style={{
                margin: "0 0 8px 0",
                color: "#0F172A",
                fontSize: "18px",
              }}
            >
              Daily Check-in
            </h3>
            <p
              style={{
                margin: 0,
                color: "#475569",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              A two-minute reflection that shapes the day's plan.
            </p>
          </div>
        </div>

        <motion.button
          whileHover={{
            scale: 1.03,
            boxShadow: "0 10px 25px -5px rgba(13, 148, 136, 0.4)",
          }}
          whileTap={{ scale: 0.97 }}
          onClick={onStart}
          style={{
            padding: "20px 40px",
            background: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)",
            color: "white",
            border: "none",
            borderRadius: "50px",
            fontWeight: "700",
            fontSize: "18px",
            cursor: "pointer",
            marginBottom: "24px",
          }}
        >
          Start Your Wellness Journey
        </motion.button>

        <p
          style={{
            margin: "0 auto 40px",
            maxWidth: "480px",
            fontSize: "12px",
            lineHeight: 1.5,
            color: "#64748B",
          }}
        >
          Mentisura is a self-care companion, not a medical service, and does
          not provide diagnosis or treatment. If you are in crisis, please
          contact a local helpline or emergency services.
        </p>

        <div
          style={{
            borderTop: "1px solid rgba(15, 23, 42, 0.1)",
            paddingTop: "32px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <p
            style={{
              margin: 0,
              color: "#0F172A",
              fontWeight: "600",
              fontSize: "15px",
            }}
          >
            Contact & Support
          </p>
          <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
            Founder: Krishna Tyagi
          </p>
          <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
            Email:{" "}
            <a
              href="mailto:tyagikrishna626@gmail.com"
              style={{ color: "#0D9488" }}
            >
              tyagikrishna626@gmail.com
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "./firebase";
import { ultraGlass, primaryButton, gradientText } from "./theme";

const inputStyle = {
  width: "100%",
  padding: "18px 24px",
  borderRadius: "50px",
  border: "1px solid rgba(255, 255, 255, 0.5)",
  background: "rgba(255, 255, 255, 0.5)",
  fontSize: "15px",
  outline: "none",
  color: "#0F172A",
  transition: "all 0.3s ease",
};

const friendlyError = (err) => {
  switch (err?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in.";
    case "auth/weak-password":
      return "Please choose a password with at least 6 characters.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network problem. Check your connection and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
};

export default function Login({ onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      // Routing after success is handled by onAuthStateChanged in App.
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(friendlyError(err));
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        padding: "24px",
      }}
    >
      <motion.div
        style={{
          ...ultraGlass,
          padding: "56px 48px",
          width: "100%",
          maxWidth: "420px",
          position: "relative",
          overflow: "hidden",
        }}
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", damping: 25, stiffness: 120 }}
      >
        <h1
          style={{
            margin: "0 0 12px 0",
            fontSize: "42px",
            fontWeight: "800",
            textAlign: "center",
            letterSpacing: "-1.5px",
            ...gradientText,
          }}
        >
          Mentisura
        </h1>
        <p
          style={{
            color: "#475569",
            textAlign: "center",
            marginBottom: "40px",
            fontSize: "16px",
            fontWeight: "500",
          }}
        >
          Fluid mental wellness.
        </p>

        <form
          onSubmit={handleAuth}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
          <input
            type="email"
            aria-label="Email address"
            autoComplete="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
            required
          />
          <input
            type="password"
            aria-label="Password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            placeholder="Password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
            required
          />

          {error && (
            <span
              role="alert"
              style={{
                color: "#DC2626",
                fontSize: "13px",
                textAlign: "center",
                fontWeight: "500",
              }}
            >
              {error}
            </span>
          )}

          <motion.button
            whileHover={{ scale: loading ? 1 : 1.03 }}
            whileTap={{ scale: loading ? 1 : 0.97 }}
            type="submit"
            disabled={loading}
            style={{
              ...primaryButton,
              marginTop: "12px",
              opacity: loading ? 0.7 : 1,
              cursor: loading ? "default" : "pointer",
            }}
          >
            {loading
              ? "Please wait..."
              : isRegistering
              ? "Create Account"
              : "Enter Experience"}
          </motion.button>
        </form>

        <div style={{ textAlign: "center", marginTop: "28px" }}>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError("");
            }}
          >
            {isRegistering
              ? "Already have an account? Sign in"
              : "Need an account? Sign up"}
          </button>
        </div>
        {onBack && (
          <div style={{ textAlign: "center" }}>
            <button type="button" className="link-button" onClick={onBack}>
              Back
            </button>
          </div>
        )}

        <p
          style={{
            margin: "20px 0 0",
            fontSize: "12px",
            lineHeight: 1.5,
            color: "#64748B",
            textAlign: "center",
          }}
        >
          Mentisura is a self-care tool, not a medical service. Your check-in
          answers are processed by an AI service to personalise your tasks.
        </p>
      </motion.div>
    </div>
  );
}

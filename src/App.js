import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { getDateKey } from "./utils";
import AmbientBackground from "./AmbientBackground";
import LandingPage from "./LandingPage";
import Login from "./Login";
import Assessment from "./Assessment";
import DailyDashboard from "./DailyDashboard";
import { primaryButton } from "./theme";

const Centered = ({ children }) => (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      gap: "16px",
      justifyContent: "center",
      alignItems: "center",
      padding: "24px",
      textAlign: "center",
      color: "#475569",
      fontWeight: 600,
    }}
  >
    {children}
  </div>
);

export default function App() {
  // "boot" = waiting for Firebase to tell us whether someone is signed in
  const [view, setView] = useState("boot");
  const [userId, setUserId] = useState(null);
  const [severityScore, setSeverityScore] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [wantsLogin, setWantsLogin] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Keep the session across refreshes and route based on today's log.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserId(null);
        setView(wantsLogin ? "login" : "landing");
        return;
      }
      setUserId(user.uid);
      setError("");
      setView("checking");
      try {
        const todayRef = doc(db, "users", user.uid, "dailyLogs", getDateKey());
        const todaySnap = await getDoc(todayRef);
        setView(todaySnap.exists() ? "dashboard" : "assessment");
      } catch (err) {
        console.error("Could not load today's log:", err);
        setError(
          "We couldn't reach your data. Check your connection and try again."
        );
        setView("error");
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const handleStart = () => {
    setWantsLogin(true);
    setView("login");
  };

  const handleLogout = async () => {
    setWantsLogin(false);
    setSeverityScore(0);
    setAnswers([]);
    await signOut(auth);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ minHeight: "100vh" }}>
        <AmbientBackground />

        <AnimatePresence mode="wait">
          {(view === "boot" || view === "checking") && (
            <motion.div key="loading" exit={{ opacity: 0 }}>
              <Centered>Loading your space...</Centered>
            </motion.div>
          )}

          {view === "error" && (
            <motion.div key="error">
              <Centered>
                <span>{error}</span>
                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    style={{ ...primaryButton, padding: "14px 28px" }}
                    onClick={() => setAttempt((a) => a + 1)}
                  >
                    Try again
                  </button>
                  <button className="link-button" onClick={handleLogout}>
                    Sign out
                  </button>
                </div>
              </Centered>
            </motion.div>
          )}

          {view === "landing" && (
            <motion.div
              key="landing"
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              transition={{ duration: 0.3 }}
            >
              <LandingPage onStart={handleStart} />
            </motion.div>
          )}

          {view === "login" && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              {/* On success, onAuthStateChanged above takes over the routing */}
              <Login
                onBack={() => {
                  setWantsLogin(false);
                  setView("landing");
                }}
              />
            </motion.div>
          )}

          {view === "assessment" && (
            <motion.div
              key="assess"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Assessment
                onLogout={handleLogout}
                onComplete={(score, givenAnswers) => {
                  setSeverityScore(score);
                  setAnswers(givenAnswers);
                  setView("dashboard");
                }}
              />
            </motion.div>
          )}

          {view === "dashboard" && userId && (
            <motion.div
              key="dash"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <DailyDashboard
                userId={userId}
                severityScore={severityScore}
                answers={answers}
                onLogout={handleLogout}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

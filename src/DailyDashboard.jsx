import React, { useState, useEffect, useRef, useCallback } from "react";
import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  increment,
} from "firebase/firestore";
import { motion } from "framer-motion";
import { generateDailyPlan } from "./ai";
import {
  getDateKey,
  getYesterdayKey,
  getSeverity,
  isHighSeverity,
} from "./utils";
import { MAX_SCORE } from "./questions";
import { ultraGlass, primaryButton } from "./theme";

const XP_PER_LEVEL = 100;

const pill = {
  ...ultraGlass,
  padding: "12px 24px",
  fontSize: "15px",
  fontWeight: 700,
  color: "#0D9488",
};

export default function DailyDashboard({
  severityScore,
  answers,
  userId,
  onLogout,
}) {
  const today = useRef(getDateKey()).current;
  const yesterday = useRef(getYesterdayKey()).current;

  const [dailyData, setDailyData] = useState(null);
  const [stats, setStats] = useState({
    xp: 0,
    streak: 0,
    lastCompletedDate: null,
  });
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [retrying, setRetrying] = useState(false);
  const [toast, setToast] = useState("");
  const startedRef = useRef(false); // guards against StrictMode's double effect
  const busyRef = useRef(false);

  const userRef = doc(db, "users", userId);
  const todayRef = doc(db, "users", userId, "dailyLogs", today);

  // Last few days, trimmed to what the AI actually needs.
  const fetchHistory = useCallback(async () => {
    const q = query(
      collection(db, "users", userId, "dailyLogs"),
      orderBy("date", "desc"),
      limit(4)
    );
    const snap = await getDocs(q);
    const history = [];
    snap.forEach((d) => {
      const x = d.data();
      if (x.date === today) return;
      history.push({
        date: x.date,
        score: x.baselineScore,
        questsCompleted: x.completedTasks?.length || 0,
        questsTotal: x.quests?.length || 0,
      });
    });
    return history.slice(0, 3);
  }, [userId, today]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const init = async () => {
      try {
        const [userSnap, todaySnap] = await Promise.all([
          getDoc(userRef),
          getDoc(todayRef),
        ]);

        let nextStats = { xp: 0, streak: 0, lastCompletedDate: null };
        if (userSnap.exists()) {
          const u = userSnap.data();
          nextStats = {
            xp: u.userXp || 0,
            streak: u.streak || 0,
            lastCompletedDate: u.lastCompletedDate || null,
          };
        } else {
          await setDoc(userRef, {
            userXp: 0,
            streak: 0,
            lastCompletedDate: null,
          });
        }
        setStats(nextStats);

        if (todaySnap.exists()) {
          let data = todaySnap.data();
          // An earlier AI outage saved a placeholder plan: try the AI again.
          if (data.isFallback) {
            const history = await fetchHistory();
            const plan = await generateDailyPlan({
              score: data.baselineScore ?? 0,
              answers: data.answers || [],
              history,
              today,
            });
            if (!plan.isFallback) {
              const patch = {
                summary: plan.summary,
                quests: plan.quests,
                isFallback: false,
              };
              await setDoc(todayRef, patch, { merge: true });
              data = { ...data, ...patch };
            }
          }
          setDailyData({ completedTasks: [], quests: [], ...data });
        } else {
          const history = await fetchHistory();
          const plan = await generateDailyPlan({
            score: severityScore,
            answers,
            history,
            today,
          });
          const newDailyData = {
            date: today,
            baselineScore: severityScore,
            answers: Array.isArray(answers) ? answers : [],
            summary: plan.summary,
            quests: plan.quests,
            completedTasks: [],
            isFallback: !!plan.isFallback,
          };
          await setDoc(todayRef, newDailyData);
          setDailyData(newDailyData);
        }
        setStatus("ready");
      } catch (err) {
        console.error("Dashboard init failed:", err);
        setStatus("error");
      }
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 12000);
  };

  const retryAI = async () => {
    if (retrying || !dailyData) return;
    setRetrying(true);
    try {
      const history = await fetchHistory();
      const plan = await generateDailyPlan({
        score: dailyData.baselineScore ?? 0,
        answers: dailyData.answers || [],
        history,
        today,
      });
      if (plan.isFallback) {
        showToast(
          plan.error
            ? `AI error: ${plan.error}`
            : "The AI is still unavailable. Please try again in a bit."
        );
      } else {
        const patch = {
          summary: plan.summary,
          quests: plan.quests,
          isFallback: false,
        };
        await setDoc(todayRef, patch, { merge: true });
        setDailyData({ ...dailyData, ...patch });
      }
    } catch (err) {
      console.error(err);
      showToast("Couldn't save the new plan. Please try again.");
    }
    setRetrying(false);
  };

  const toggleTask = async (quest) => {
    if (!dailyData || busyRef.current) return;
    busyRef.current = true;

    const prevData = dailyData;
    const prevStats = stats;

    const wasDone = dailyData.completedTasks.includes(quest.id);
    const nextCompleted = wasDone
      ? dailyData.completedTasks.filter((id) => id !== quest.id)
      : [...dailyData.completedTasks, quest.id];
    const xpDelta = wasDone ? -quest.xp : quest.xp;

    const allDone = (ids) => dailyData.quests.every((q) => ids.includes(q.id));
    const wasAll = allDone(dailyData.completedTasks);
    const nowAll = allDone(nextCompleted);

    const dailyPatch = { completedTasks: nextCompleted };
    const userPatch = { userXp: increment(xpDelta) };
    let nextStats = { ...stats, xp: Math.max(0, stats.xp + xpDelta) };
    let nextDaily = { ...dailyData, completedTasks: nextCompleted };

    if (nowAll && !wasAll) {
      // Finished today's quests: extend (or start) the streak.
      const newStreak =
        stats.lastCompletedDate === today
          ? stats.streak
          : stats.lastCompletedDate === yesterday
          ? stats.streak + 1
          : 1;
      const snapshot = {
        streak: stats.streak,
        last: stats.lastCompletedDate || null,
      };
      dailyPatch.streakSnapshot = snapshot;
      userPatch.streak = newStreak;
      userPatch.lastCompletedDate = today;
      nextStats = { ...nextStats, streak: newStreak, lastCompletedDate: today };
      nextDaily.streakSnapshot = snapshot;
    } else if (wasAll && !nowAll && dailyData.streakSnapshot) {
      // Un-ticked a quest after finishing: undo today's streak credit.
      const snap = dailyData.streakSnapshot;
      userPatch.streak = snap.streak;
      userPatch.lastCompletedDate = snap.last;
      nextStats = {
        ...nextStats,
        streak: snap.streak,
        lastCompletedDate: snap.last,
      };
    }

    setDailyData(nextDaily);
    setStats(nextStats);

    try {
      await Promise.all([
        setDoc(todayRef, dailyPatch, { merge: true }),
        setDoc(userRef, userPatch, { merge: true }),
      ]);
    } catch (err) {
      console.error("Saving progress failed:", err);
      setDailyData(prevData);
      setStats(prevStats);
      showToast("Couldn't save your progress. Check your connection.");
    }
    busyRef.current = false;
  };

  if (status === "loading") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          color: "#475569",
          fontWeight: 600,
        }}
      >
        Personalising your day...
      </div>
    );
  }

  if (status === "error" || !dailyData) {
    return (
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
        <span>
          We couldn't load your dashboard. Please check your connection.
        </span>
        <button
          style={{ ...primaryButton, padding: "14px 28px" }}
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </div>
    );
  }

  const xp = Math.max(0, stats.xp);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const levelProgress = ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100;
  // A streak that wasn't continued yesterday or today has lapsed.
  const displayStreak =
    stats.lastCompletedDate === today || stats.lastCompletedDate === yesterday
      ? stats.streak
      : 0;

  const quests = dailyData.quests || [];
  const completed = dailyData.completedTasks || [];
  const allCompleted =
    quests.length > 0 && quests.every((q) => completed.includes(q.id));
  const severity = getSeverity(dailyData.baselineScore);
  const high = isHighSeverity(dailyData.baselineScore);

  return (
    <div
      style={{ maxWidth: "800px", margin: "0 auto", padding: "48px 20px 32px" }}
    >
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="stack-mobile"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "40px",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "36px",
              fontWeight: 800,
              color: "#0F172A",
              margin: "0 0 4px 0",
              letterSpacing: "-1px",
            }}
          >
            Mentisura
          </h1>
          <p style={{ margin: 0, color: "#475569", fontWeight: 600 }}>
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <div style={pill} title="Consecutive days with all quests completed">
            🔥 {displayStreak} {displayStreak === 1 ? "Day" : "Days"}
          </div>
          <div style={{ ...pill, minWidth: "170px" }}>
            Level {level} · {xp} XP
            <div
              style={{
                height: "5px",
                marginTop: "6px",
                borderRadius: "5px",
                background: "rgba(13,148,136,0.15)",
                overflow: "hidden",
              }}
            >
              <motion.div
                animate={{ width: `${levelProgress}%` }}
                style={{ height: "100%", background: "#14B8A6" }}
              />
            </div>
          </div>
          {onLogout && (
            <button className="link-button" onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>
      </motion.header>

      {high && (
        <motion.div
          role="note"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            ...ultraGlass,
            background: "rgba(254, 242, 242, 0.85)",
            border: "1px solid rgba(220, 38, 38, 0.25)",
            padding: "24px 28px",
            marginBottom: "24px",
            borderRadius: "24px",
          }}
        >
          <strong style={{ color: "#991B1B" }}>
            You don't have to carry this alone.
          </strong>
          <p
            style={{
              margin: "8px 0 0",
              color: "#475569",
              fontSize: "14px",
              lineHeight: 1.6,
            }}
          >
            Your check-in suggests a lot of strain right now. Talking to someone
            you trust or a professional can really help. In India you can call{" "}
            <strong>Tele-MANAS at 14416</strong> (free, 24/7). Elsewhere, find a
            local helpline at{" "}
            <a
              href="https://findahelpline.com"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#0D9488" }}
            >
              findahelpline.com
            </a>
            . If you are in immediate danger, contact your local emergency
            number.
          </p>
        </motion.div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          ...ultraGlass,
          padding: "clamp(24px, 5vw, 40px)",
          marginBottom: "32px",
          background:
            "linear-gradient(135deg, rgba(20, 184, 166, 0.92) 0%, rgba(13, 148, 136, 0.92) 100%)",
          color: "white",
          border: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "12px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "24px", letterSpacing: "-0.5px" }}>
            Today's Baseline
          </h2>
          <span
            style={{
              background: "rgba(255,255,255,0.2)",
              padding: "4px 14px",
              borderRadius: "20px",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {severity.label} · {dailyData.baselineScore ?? 0}/{MAX_SCORE}
          </span>
        </div>
        <p
          style={{
            margin: 0,
            opacity: 0.96,
            fontSize: "16px",
            lineHeight: 1.6,
          }}
        >
          {dailyData.summary}
        </p>
      </motion.section>

      {dailyData.isFallback && (
        <div
          role="status"
          style={{
            ...ultraGlass,
            borderRadius: "20px",
            padding: "16px 20px",
            marginBottom: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            fontSize: "14px",
            color: "#475569",
          }}
        >
          <span>
            These are standard quests because the AI coach couldn't be reached.
          </span>
          <button
            onClick={retryAI}
            disabled={retrying}
            style={{
              ...primaryButton,
              padding: "10px 22px",
              fontSize: "14px",
              opacity: retrying ? 0.7 : 1,
            }}
          >
            {retrying ? "Trying..." : "Try AI again"}
          </button>
        </div>
      )}

      {allCompleted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", damping: 20 }}
          style={{
            ...ultraGlass,
            padding: "36px",
            textAlign: "center",
            marginBottom: "24px",
          }}
        >
          <div style={{ fontSize: "44px", marginBottom: "8px" }}>✨</div>
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: "26px",
              letterSpacing: "-0.5px",
            }}
          >
            All quests complete
          </h2>
          <p
            style={{
              margin: 0,
              color: "#475569",
              fontSize: "16px",
              lineHeight: 1.6,
            }}
          >
            Nice work. Small, consistent steps add up. Rest now and come back
            tomorrow for a fresh check-in.
          </p>
        </motion.div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {quests.map((q, i) => {
          const isDone = completed.includes(q.id);
          return (
            <motion.button
              key={q.id}
              type="button"
              aria-pressed={isDone}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: isDone ? 0.55 : 1, x: 0 }}
              transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleTask(q)}
              style={{
                ...ultraGlass,
                padding: "clamp(20px, 4vw, 28px)",
                display: "flex",
                alignItems: "center",
                gap: "20px",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                color: "inherit",
                borderLeft: isDone
                  ? "6px solid #14B8A6"
                  : "1px solid rgba(255,255,255,0.6)",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "2px solid #14B8A6",
                  background: isDone ? "#14B8A6" : "transparent",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  color: "white",
                  fontWeight: "bold",
                }}
              >
                {isDone && "✓"}
              </span>
              <span style={{ flex: 1 }}>
                <span
                  style={{
                    display: "block",
                    margin: "0 0 6px 0",
                    fontSize: "19px",
                    fontWeight: 700,
                    color: "#0F172A",
                    textDecoration: isDone ? "line-through" : "none",
                  }}
                >
                  {q.title}
                </span>
                <span
                  style={{
                    display: "block",
                    color: "#475569",
                    fontSize: "15px",
                    lineHeight: 1.5,
                  }}
                >
                  {q.desc}
                </span>
              </span>
              <span
                style={{
                  flexShrink: 0,
                  background: "rgba(20, 184, 166, 0.12)",
                  color: "#0D9488",
                  padding: "8px 16px",
                  borderRadius: "20px",
                  fontWeight: 700,
                  fontSize: "14px",
                }}
              >
                +{q.xp}
              </span>
            </motion.button>
          );
        })}
      </div>

      <p
        style={{
          margin: "40px auto 0",
          maxWidth: "520px",
          textAlign: "center",
          fontSize: "12px",
          lineHeight: 1.6,
          color: "#64748B",
        }}
      >
        Mentisura is a self-care companion, not a medical service. Suggestions
        are AI-generated and are not a diagnosis or treatment. If you're
        struggling, please reach out to a qualified professional.
      </p>

      {toast && (
        <div
          role="alert"
          style={{
            position: "fixed",
            bottom: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#0F172A",
            color: "white",
            padding: "12px 20px",
            borderRadius: "14px",
            fontSize: "14px",
            fontWeight: 600,
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            maxWidth: "90vw",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

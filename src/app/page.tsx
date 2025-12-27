"use client";

import { useEffect, useMemo, useState } from "react";
import { auth, db } from "./lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { format } from "date-fns";
import { GOALS, estimateCaloriesBurnedFromSteps } from "./lib/goals";

type DailyLog = {
  date: string; // YYYY-MM-DD
  caloriesIn: number;
  proteinG: number;
  waterOz: number;
  steps: number;
  workoutMin: number;
  weightLb: number | null;
  notes: string;
  updatedAt?: any;
  createdAt?: any;
};

const todayKey = () => format(new Date(), "yyyy-MM-dd");

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "#121a2a",
        border: "1px solid #1f2a44",
        borderRadius: 16,
        padding: 14,
      }}
    >
      {children}
    </div>
  );
}

function StatBar({
  label,
  value,
  goal,
}: {
  label: string;
  value: number;
  goal: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / goal) * 100)));
  return (
    <div style={{ marginTop: 10 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 13,
          opacity: 0.9,
        }}
      >
        <div>{label}</div>
        <div>
          {value} / {goal} ({pct}%)
        </div>
      </div>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: "#0b0f19",
          marginTop: 6,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            borderRadius: 999,
            background: "#4f8cff",
          }}
        />
      </div>
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);

  // auth form
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authErr, setAuthErr] = useState<string>("");

  // log form
  const [log, setLog] = useState<DailyLog>(() => ({
    date: todayKey(),
    caloriesIn: 0,
    proteinG: 0,
    waterOz: 0,
    steps: 0,
    workoutMin: 0,
    weightLb: null,
    notes: "",
  }));

  const [status, setStatus] = useState<string>("");
  const [loadingLog, setLoadingLog] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoadingLog(true);
      setStatus("");
      const date = todayKey();
      const ref = doc(db, "users", user.uid, "logs", date);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setLog(snap.data() as DailyLog);
      } else {
        setLog((prev) => ({ ...prev, date }));
      }
      setLoadingLog(false);
    })();
  }, [user]);

  const burned = useMemo(
    () => estimateCaloriesBurnedFromSteps(log.steps || 0),
    [log.steps]
  );
  const caloriesRemaining = useMemo(
    () => Math.max(0, GOALS.calories - (log.caloriesIn || 0)),
    [log.caloriesIn]
  );
  const waterRemaining = useMemo(
    () => Math.max(0, GOALS.waterOz - (log.waterOz || 0)),
    [log.waterOz]
  );
  const stepsRemaining = useMemo(
    () => Math.max(0, GOALS.steps - (log.steps || 0)),
    [log.steps]
  );

  async function handleAuth() {
    setAuthErr("");
    try {
      if (authMode === "signup") {
        await createUserWithEmailAndPassword(auth, email.trim(), pw);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), pw);
      }
    } catch (e: any) {
      setAuthErr(e?.message ?? "Auth error");
    }
  }

  async function saveToday() {
    if (!user) return;
    setStatus("Saving...");
    const date = todayKey();
    const ref = doc(db, "users", user.uid, "logs", date);

    const payload: DailyLog = {
      ...log,
      date,
      updatedAt: serverTimestamp(),
    };

    const existing = await getDoc(ref);
    if (!existing.exists()) (payload as any).createdAt = serverTimestamp();

    await setDoc(ref, payload, { merge: true });
    setStatus("Saved ✅");
    setTimeout(() => setStatus(""), 1200);
  }

  const pageStyle: React.CSSProperties = {
    minHeight: "100vh",
    background: "#0b0f19",
    color: "white",
    padding: 16,
    display: "flex",
    justifyContent: "center",
  };

  const wrapStyle: React.CSSProperties = { width: "100%", maxWidth: 520 };

  if (!user) {
    return (
      <main style={pageStyle}>
        <div style={wrapStyle}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Cut Tracker</h1>
          <p style={{ opacity: 0.85, marginTop: 0 }}>
            Log calories, water, steps, workouts, weight.
          </p>

          <Card>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button
                onClick={() => setAuthMode("signin")}
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 12,
                  border:
                    authMode === "signin"
                      ? "1px solid #4f8cff"
                      : "1px solid #1f2a44",
                  background: authMode === "signin" ? "#15233d" : "#121a2a",
                  color: "white",
                }}
              >
                Sign in
              </button>
              <button
                onClick={() => setAuthMode("signup")}
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 12,
                  border:
                    authMode === "signup"
                      ? "1px solid #4f8cff"
                      : "1px solid #1f2a44",
                  background: authMode === "signup" ? "#15233d" : "#121a2a",
                  color: "white",
                }}
              >
                Sign up
              </button>
            </div>

            <label style={{ fontSize: 13, opacity: 0.9 }}>Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              inputMode="email"
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                marginTop: 6,
                background: "#0b0f19",
                color: "white",
                border: "1px solid #1f2a44",
              }}
              placeholder="you@email.com"
            />

            <label
              style={{
                fontSize: 13,
                opacity: 0.9,
                marginTop: 12,
                display: "block",
              }}
            >
              Password
            </label>
            <input
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              type="password"
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                marginTop: 6,
                background: "#0b0f19",
                color: "white",
                border: "1px solid #1f2a44",
              }}
              placeholder="••••••••"
            />

            <button
              onClick={handleAuth}
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                marginTop: 14,
                background: "#4f8cff",
                color: "white",
                border: "none",
                fontWeight: 700,
              }}
            >
              {authMode === "signup" ? "Create account" : "Sign in"}
            </button>

            {authErr ? (
              <p style={{ color: "#ff7b7b", marginTop: 10, fontSize: 13 }}>
                {authErr}
              </p>
            ) : null}
          </Card>

          <p style={{ opacity: 0.65, fontSize: 12, marginTop: 12 }}>
            iPhone tip: open the live site in Safari, then Share → Add to Home
            Screen.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <div style={wrapStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div>
            <h1 style={{ fontSize: 22, marginBottom: 0 }}>Today</h1>
            <div style={{ opacity: 0.75, fontSize: 13 }}>{log.date}</div>
          </div>
          <button
            onClick={() => signOut(auth)}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "#121a2a",
              border: "1px solid #1f2a44",
              color: "white",
            }}
          >
            Sign out
          </button>
        </div>

        <div style={{ marginTop: 12 }}>
          <Card>
            <div style={{ fontSize: 14, opacity: 0.9 }}>Goals</div>
            <StatBar label="Calories" value={log.caloriesIn} goal={GOALS.calories} />
            <StatBar label="Protein (g)" value={log.proteinG} goal={GOALS.proteinG} />
            <StatBar label="Water (oz)" value={log.waterOz} goal={GOALS.waterOz} />
            <StatBar label="Steps" value={log.steps} goal={GOALS.steps} />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginTop: 14,
                fontSize: 13,
              }}
            >
              <div
                style={{
                  background: "#0b0f19",
                  border: "1px solid #1f2a44",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ opacity: 0.75 }}>Remaining calories</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {caloriesRemaining}
                </div>
              </div>
              <div
                style={{
                  background: "#0b0f19",
                  border: "1px solid #1f2a44",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ opacity: 0.75 }}>Remaining water (oz)</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {waterRemaining}
                </div>
              </div>
              <div
                style={{
                  background: "#0b0f19",
                  border: "1px solid #1f2a44",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ opacity: 0.75 }}>Remaining steps</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {stepsRemaining}
                </div>
              </div>
              <div
                style={{
                  background: "#0b0f19",
                  border: "1px solid #1f2a44",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ opacity: 0.75 }}>Est. burn (steps)</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {burned} kcal
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div style={{ marginTop: 12 }}>
          <Card>
            <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 10 }}>
              Log (quick inputs)
              {loadingLog ? (
                <span style={{ marginLeft: 8, opacity: 0.7 }}>(loading)</span>
              ) : null}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                ["Calories In", "caloriesIn", "numeric"],
                ["Protein (g)", "proteinG", "numeric"],
                ["Water (oz)", "waterOz", "numeric"],
                ["Steps", "steps", "numeric"],
                ["Workout (min)", "workoutMin", "numeric"],
              ].map(([label, key, mode]) => (
                <div key={key}>
                  <label style={{ fontSize: 12, opacity: 0.85 }}>{label}</label>
                  <input
                    value={(log as any)[key] ?? 0}
                    onChange={(e) =>
                      setLog((p) => ({ ...p, [key]: num(e.target.value) } as any))
                    }
                    inputMode={mode as any}
                    style={{
                      width: "100%",
                      padding: 12,
                      borderRadius: 12,
                      marginTop: 6,
                      background: "#0b0f19",
                      color: "white",
                      border: "1px solid #1f2a44",
                    }}
                  />
                </div>
              ))}

              <div>
                <label style={{ fontSize: 12, opacity: 0.85 }}>Weight (lb)</label>
                <input
                  value={log.weightLb ?? ""}
                  onChange={(e) =>
                    setLog((p) => ({
                      ...p,
                      weightLb: e.target.value === "" ? null : num(e.target.value),
                    }))
                  }
                  inputMode="decimal"
                  placeholder="optional"
                  style={{
                    width: "100%",
                    padding: 12,
                    borderRadius: 12,
                    marginTop: 6,
                    background: "#0b0f19",
                    color: "white",
                    border: "1px solid #1f2a44",
                  }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ fontSize: 12, opacity: 0.85 }}>Notes</label>
                <input
                  value={log.notes}
                  onChange={(e) => setLog((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="snacks, soda, cravings, wins..."
                  style={{
                    width: "100%",
                    padding: 12,
                    borderRadius: 12,
                    marginTop: 6,
                    background: "#0b0f19",
                    color: "white",
                    border: "1px solid #1f2a44",
                  }}
                />
              </div>
            </div>

            <button
              onClick={saveToday}
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                marginTop: 14,
                background: "#4f8cff",
                color: "white",
                border: "none",
                fontWeight: 800,
              }}
            >
              Save Today
            </button>

            {status ? (
              <div style={{ marginTop: 10, fontSize: 13, opacity: 0.85 }}>
                {status}
              </div>
            ) : null}

            <a
              href="/history"
              style={{
                display: "block",
                textAlign: "center",
                marginTop: 12,
                color: "#9cc3ff",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              View history →
            </a>
          </Card>
        </div>

        <p style={{ opacity: 0.6, fontSize: 12, marginTop: 12 }}>
          Step calories are an estimate (pace/incline changes it). Use it as a trend
          indicator, not a perfect truth meter.
        </p>
      </div>
    </main>
  );
}

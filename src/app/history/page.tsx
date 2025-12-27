"use client";

import { useEffect, useState } from "react";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import Link from "next/link";

type DailyLog = {
  date: string;
  caloriesIn: number;
  proteinG: number;
  waterOz: number;
  steps: number;
  workoutMin: number;
  weightLb: number | null;
  notes: string;
};

export default function HistoryPage() {
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const q = query(
        collection(db, "users", user.uid, "logs"),
        orderBy("date", "desc"),
        limit(14)
      );
      const snap = await getDocs(q);
      setItems(snap.docs.map((d) => d.data() as DailyLog));
      setLoading(false);
    })();
  }, [user]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0b0f19",
        color: "white",
        padding: 16,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 520 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h1 style={{ fontSize: 22 }}>History</h1>
          <Link
            href="/"
            style={{
              color: "#9cc3ff",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            ← Today
          </Link>
        </div>

        {!user ? (
          <p style={{ opacity: 0.8 }}>
            You’re signed out. Go back and sign in.
          </p>
        ) : loading ? (
          <p style={{ opacity: 0.8 }}>Loading...</p>
        ) : items.length === 0 ? (
          <p style={{ opacity: 0.8 }}>No logs yet. Go log today.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {items.map((x) => (
              <div
                key={x.date}
                style={{
                  background: "#121a2a",
                  border: "1px solid #1f2a44",
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                  }}
                >
                  <div style={{ fontWeight: 900 }}>{x.date}</div>
                  <div style={{ opacity: 0.8, fontSize: 13 }}>
                    {x.weightLb ? `${x.weightLb} lb` : "—"}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 8,
                    fontSize: 13,
                    opacity: 0.9,
                    lineHeight: 1.5,
                  }}
                >
                  Calories: <b>{x.caloriesIn}</b> • Protein: <b>{x.proteinG}g</b>{" "}
                  • Water: <b>{x.waterOz}oz</b>
                  <br />
                  Steps: <b>{x.steps}</b> • Workout: <b>{x.workoutMin} min</b>
                  {x.notes ? (
                    <>
                      <br />
                      Notes: <span style={{ opacity: 0.9 }}>{x.notes}</span>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

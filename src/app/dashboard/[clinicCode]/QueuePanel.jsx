"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { Users, UserCheck, ArrowRight, Play, RefreshCw, Clock, ShieldCheck, CalendarCheck2, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function QueuePanel({ clinicId }) {
  const [tokens, setTokens] = useState([]);
  const [currentToken, setCurrentToken] = useState(0);
  const [calling, setCalling] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [queueOpen, setQueueOpen] = useState(true);
  const [treatedToday, setTreatedToday] = useState(0);
  const [togglingQueue, setTogglingQueue] = useState(false);

  const fetchQueue = async () => {
    const res = await fetch(`/api/token/${clinicId}`);
    const data = await res.json();

    setTokens(data.tokens);
    setCurrentToken(data.currentToken);
    setTreatedToday(data.treatedToday || 0);
    setQueueOpen(data.queueOpen !== false);
  };

  useEffect(() => {
    fetchQueue();

    let socket;

    const setupSocket = async () => {
      await fetch("/api/socket");

      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || `http://${window.location.hostname}:4001`;

      socket = io(socketUrl, {
        path: "/api/socket"
      });

      socket.emit("join-clinic", clinicId);

      socket.on("queue-updated", () => {
        fetchQueue();
      });
    };

    setupSocket();

    return () => {
      if (socket) socket.disconnect();
    };
  }, [clinicId]);

  const callNext = async () => {
    setCalling(true);
    try {
      await fetch("/api/token/call-next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicId })
      });
      fetchQueue();
    } finally {
      setTimeout(() => setCalling(false), 500);
    }
  };

  const completeCurrent = async () => {
    setCompleting(true);
    try {
      await fetch("/api/token/complete-current", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicId })
      });
      fetchQueue();
    } finally {
      setTimeout(() => setCompleting(false), 500);
    }
  };

  const waitingTokens = tokens.filter(t => t.status === "waiting");

  const toggleQueueStatus = async () => {
    setTogglingQueue(true);
    try {
      const res = await fetch("/api/clinic/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicId, queueOpen: !queueOpen })
      });
      if (res.ok) {
        setQueueOpen(!queueOpen);
      }
      fetchQueue();
    } finally {
      setTimeout(() => setTogglingQueue(false), 400);
    }
  };

  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Current Token Called */}
        <div className="glass-strong rounded-3xl p-8 shadow-md flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]" />
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3A7BD5]/10 to-[#00D2FF]/10 flex items-center justify-center text-[#00B4D8] mb-4">
            <UserCheck className="w-7 h-7" />
          </div>
          <h2 className="text-slate-500 font-medium mb-2 text-sm uppercase tracking-wider">Current Token Called</h2>
          <motion.div 
            key={currentToken}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-6xl font-black text-[#1a2332] tabular-nums"
          >
            {currentToken === 0 ? "—" : currentToken}
          </motion.div>
        </div>

        {/* Waiting Count */}
        <div className="glass-strong rounded-3xl p-8 shadow-md flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00D2FF] to-[#48bb78]" />
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00D2FF]/10 to-[#48bb78]/10 flex items-center justify-center text-[#00B4D8] mb-4 z-10">
            <Users className="w-7 h-7" />
          </div>
          <h2 className="text-slate-500 font-medium mb-2 text-sm uppercase tracking-wider z-10">Patients Waiting</h2>
          <div className="text-6xl font-black text-[#1a2332] z-10 tabular-nums">
            {waitingTokens.length}
          </div>
        </div>

        {/* Treated Today */}
        <div className="glass-strong rounded-3xl p-8 shadow-md flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#7c3aed] to-[#22d3ee]" />
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/10 to-cyan-400/10 flex items-center justify-center text-violet-500 mb-4 z-10">
            <CalendarCheck2 className="w-7 h-7" />
          </div>
          <h2 className="text-slate-500 font-medium mb-2 text-sm uppercase tracking-wider z-10">Treated Today (IST)</h2>
          <div className="text-6xl font-black text-[#1a2332] z-10 tabular-nums">
            {treatedToday}
          </div>
        </div>
      </div>

      {/* Queue Actions */}
      <div className="flex flex-col md:flex-row justify-center gap-3 py-2">
        <button
          onClick={callNext}
          disabled={!queueOpen || waitingTokens.length === 0 || calling}
          className="group relative flex items-center gap-4 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] disabled:from-slate-300 disabled:to-slate-400 text-white px-12 py-5 rounded-2xl font-bold text-xl transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 disabled:transform-none disabled:shadow-sm overflow-hidden cursor-pointer disabled:cursor-not-allowed"
        >
          {calling ? (
            <RefreshCw className="w-7 h-7 animate-spin" />
          ) : (
            <Play className="w-7 h-7 fill-current" />
          )}
          <span>
            {calling
              ? "Calling..."
              : currentToken === 0
                ? "Call First Patient"
                : "Call Next Patient"}
          </span>
          <div className="absolute inset-0 bg-white/15 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out" />
        </button>

        <button
          onClick={completeCurrent}
          disabled={currentToken === 0 || completing}
          className="group relative flex items-center gap-3 bg-white border border-slate-200 text-slate-700 px-8 py-5 rounded-2xl font-bold text-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {completing ? <RefreshCw className="w-6 h-6 animate-spin" /> : <UserCheck className="w-6 h-6" />}
          <span>{completing ? "Completing..." : "Complete Current"}</span>
        </button>

        <button
          onClick={toggleQueueStatus}
          disabled={togglingQueue}
          className={`group relative flex items-center gap-3 px-8 py-5 rounded-2xl font-bold text-lg transition-all shadow-md hover:shadow-lg disabled:opacity-60 ${
            queueOpen
              ? "bg-rose-50 border border-rose-200 text-rose-700"
              : "bg-emerald-50 border border-emerald-200 text-emerald-700"
          }`}
        >
          {togglingQueue ? <RefreshCw className="w-6 h-6 animate-spin" /> : <ShieldCheck className="w-6 h-6" />}
          <span>
            {togglingQueue ? "Updating..." : queueOpen ? "Close Queue" : "Open Queue"}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-4 border border-white/60">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Queue State</p>
          <p className={`text-lg font-bold ${queueOpen ? "text-emerald-600" : "text-rose-600"}`}>
            {queueOpen ? "Accepting Patients" : "Closed for New Joiners"}
          </p>
        </div>
        <div className="glass rounded-2xl p-4 border border-white/60">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Current Throughput</p>
          <p className="text-lg font-bold text-[#1a2332]">{treatedToday} completed today</p>
        </div>
        <div className="glass rounded-2xl p-4 border border-white/60">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Live Activity</p>
          <p className="text-lg font-bold text-[#1a2332] inline-flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00B4D8]" />
            {waitingTokens.length} waiting now
          </p>
        </div>
      </div>

      {/* Queue List */}
      <div className="glass-strong rounded-3xl p-8 shadow-md">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-[#1a2332]">Patients in Queue</h3>
          <span className="bg-gradient-to-r from-[#3A7BD5]/10 to-[#00D2FF]/10 text-[#00B4D8] text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00D2FF] animate-pulse" />
            Live Status
          </span>
        </div>

        {waitingTokens.length === 0 ? (
          <div className="text-center py-16 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <Clock className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-lg font-medium text-slate-400">No patients currently waiting</p>
            <p className="text-sm text-slate-400 mt-1">Patients will appear here when they join the queue</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {waitingTokens.map((t, idx) => (
                <motion.div 
                  key={t._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ delay: idx * 0.05 }}
                  className="flex items-center justify-between p-4 rounded-2xl bg-white/50 border border-white/60 hover:bg-white/70 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#3A7BD5]/10 to-[#00D2FF]/10 text-[#00B4D8] font-bold text-xl flex items-center justify-center">
                      {t.tokenNumber}
                    </div>
                    <div>
                      <p className="font-semibold text-[#1a2332] text-lg">{t.patientName}</p>
                      <p className="text-sm text-slate-400">Position #{idx + 1}</p>
                    </div>
                  </div>
                  
                  {idx === 0 && (
                    <div className="flex items-center gap-2 text-[#00B4D8] font-semibold text-sm">
                      <span>Up next</span>
                      <ArrowRight className="w-4 h-4 animate-pulse" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
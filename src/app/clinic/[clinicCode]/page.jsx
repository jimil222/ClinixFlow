"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { io } from "socket.io-client";
import { Bell, BellRing, Activity, Hospital, LogOut, Sparkles, Timer, Users } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export default function ClinicQueue() {
  const params = useParams();
  const clinicCode = params.clinicCode;

  const [clinic, setClinic] = useState(null);
  const [tokenNumber, setTokenNumber] = useState(null);
  const [patientName, setPatientName] = useState("");
  const [currentToken, setCurrentToken] = useState(0);
  const [isJoined, setIsJoined] = useState(false);
  const [leavingQueue, setLeavingQueue] = useState(false);
  
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [enablingAlerts, setEnablingAlerts] = useState(false);
  const [checkingPushHealth, setCheckingPushHealth] = useState(false);
  const [pushHealthChecks, setPushHealthChecks] = useState([]);

  const clearLocalQueueState = () => {
    localStorage.removeItem(`clinixflow-token-${clinicCode}`);
    setIsJoined(false);
    setTokenNumber(null);
    setPatientName("");
    setAlertsEnabled(false);
  };

  // Restore saved token from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(`clinixflow-token-${clinicCode}`);
    if (saved) {
      try {
        const { tokenNumber: savedToken, patientName: savedName } = JSON.parse(saved);
        setTokenNumber(savedToken);
        setPatientName(savedName);
        setIsJoined(true);
      } catch {}
    }
  }, [clinicCode]);

  useEffect(() => {
    const fetchClinic = async () => {
      const res = await fetch(`/api/clinic/${clinicCode}`);
      const data = await res.json();
      if (data.clinic) {
        setClinic(data.clinic);
        setCurrentToken(data.currentToken);
      }
    };

    fetchClinic();

    let socket;
    const setupSocket = async () => {
      await fetch("/api/socket");
      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || `http://${window.location.hostname}:4001`;

      socket = io(socketUrl, { path: "/api/socket" });
      
      if (clinic?._id) {
        socket.emit("join-clinic", clinic._id);
      }

      socket.on("queue-updated", () => {
        fetchClinic();
      });
    };

    setupSocket();

    return () => {
      if (socket) socket.disconnect();
    };
  }, [clinicCode, clinic?._id]);

  useEffect(() => {
    const syncTokenStatus = async () => {
      if (!isJoined || !clinic?._id || !tokenNumber) return;

      try {
        const res = await fetch("/api/token/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clinicId: clinic._id,
            tokenNumber
          })
        });

        if (res.status === 404) {
          clearLocalQueueState();
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (data?.token?.status === "completed" || data?.token?.status === "left") {
          clearLocalQueueState();
          toast("Your queue session is closed. You can rejoin when needed.");
        }
      } catch (error) {
        console.error("Failed to sync token status:", error);
      }
    };

    syncTokenStatus();
  }, [isJoined, clinic?._id, tokenNumber, currentToken]);

  useEffect(() => {
    const checkSub = async () => {
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            setAlertsEnabled(true);
          }
        }
      }
    };
    checkSub();
  }, []);

  const joinQueue = async (e) => {
    e.preventDefault();
    if (!patientName.trim()) return;

    const res = await fetch("/api/token/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clinicId: clinic._id,
        patientName
      })
    });

    const data = await res.json();
    if (res.ok) {
      setTokenNumber(data.tokenNumber);
      setIsJoined(true);
      localStorage.setItem(`clinixflow-token-${clinicCode}`, JSON.stringify({
        tokenNumber: data.tokenNumber,
        patientName: patientName.trim()
      }));
    } else {
      toast.error(data?.error || "Unable to join queue right now.");
    }
  };

  const leaveQueue = async () => {
    if (!clinic?._id || !tokenNumber) return;
    setLeavingQueue(true);
    try {
      const res = await fetch("/api/token/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicId: clinic._id,
          tokenNumber
        })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Failed to leave queue");
        return;
      }
      clearLocalQueueState();
      toast.success("You have left the queue.");
    } catch (error) {
      toast.error("Failed to leave queue");
    } finally {
      setLeavingQueue(false);
    }
  };

  const enableAlerts = async (silent = false) => {
    try {
      if (!silent) setEnablingAlerts(true);
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        if (!silent) toast.error("Push notifications are not supported in your browser.");
        return;
      }

      let swReg = await navigator.serviceWorker.getRegistration();
      if (!swReg) {
        await navigator.serviceWorker.register("/sw.js");
      }
      
      // Ensure the service worker is active and ready before subscribing
      swReg = await navigator.serviceWorker.ready;

      const res = await fetch("/api/push/public-key");
      const { publicKey } = await res.json();

      let subscription = await swReg.pushManager.getSubscription();

      // Always renew subscription with current VAPID key pair.
      // Browsers can keep returning an old subscription created with previous keys,
      // which causes "VAPID credentials do not correspond" on send.
      if (subscription) {
        try {
          await subscription.unsubscribe();
        } catch (unsubscribeError) {
          console.log("Failed to unsubscribe old push subscription:", unsubscribeError);
        }
      }

      subscription = await swReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });

      const subRes = await fetch("/api/token/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicId: clinic._id,
          tokenNumber: tokenNumber,
          subscription
        })
      });

      const subData = await subRes.json();
      console.log("Subscribe response:", subRes.status, subData);

      if (!subRes.ok) {
        if (!silent) toast.error(`Alert setup failed: ${subData.error || subData.details || "Unknown error"}`);
        return;
      }

      setAlertsEnabled(true);
      if (!silent) toast.success("Alerts enabled! You will be notified when your turn is near.");

    } catch (err) {
      console.error(err);
      if (!silent) {
        if (err.message.includes("permission denied")) {
          toast.error("Notification permission denied. Please enable it in your browser settings.");
        } else {
          toast.error("Failed to enable alerts.");
        }
      }
    } finally {
      if (!silent) setEnablingAlerts(false);
    }
  };

  const runPushHealthCheck = async () => {
    const checks = [];
    const addCheck = (label, ok, detail) => {
      checks.push({ label, ok, detail });
    };

    setCheckingPushHealth(true);
    setPushHealthChecks([]);

    try {
      const hasSupport = "serviceWorker" in navigator && "PushManager" in window;
      addCheck("Browser push support", hasSupport, hasSupport ? "Supported" : "Not supported");
      if (!hasSupport) {
        setPushHealthChecks(checks);
        return;
      }

      const permission = Notification.permission;
      const permissionAllowed = permission === "granted";
      addCheck("Notification permission", permissionAllowed, `Current: ${permission}`);
      if (!permissionAllowed) {
        setPushHealthChecks(checks);
        return;
      }

      const swReg = await navigator.serviceWorker.ready;
      addCheck("Service worker ready", true, "Ready");

      const subscription = await swReg.pushManager.getSubscription();
      const hasSubscription = !!subscription;
      addCheck(
        "Browser subscription",
        hasSubscription,
        hasSubscription ? "Active subscription found" : "No subscription found"
      );
      if (!hasSubscription) {
        setPushHealthChecks(checks);
        return;
      }

      if (!clinic?._id || !tokenNumber) {
        addCheck("Current queue token context", false, "Join queue first");
        setPushHealthChecks(checks);
        return;
      }

      const subRes = await fetch("/api/token/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicId: clinic._id,
          tokenNumber,
          subscription
        })
      });

      let subData = {};
      try {
        subData = await subRes.json();
      } catch {
        subData = {};
      }

      addCheck(
        "Backend subscription link",
        subRes.ok,
        subRes.ok
          ? "Subscription linked to current token"
          : `Failed: ${subData.error || subData.details || "Unknown error"}`
      );
    } catch (error) {
      addCheck("Health check runtime", false, error?.message || "Unexpected error");
    } finally {
      setPushHealthChecks(checks);
      setCheckingPushHealth(false);
    }
  };

  // Keep the current token mapped to the browser's existing push subscription.
  // This fixes the case where a patient gets a new token on the same browser:
  // alerts look active in UI, but backend still points to an old token.
  useEffect(() => {
    const syncSubscriptionForCurrentToken = async () => {
      if (!isJoined || !tokenNumber || !clinic?._id) return;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;

      try {
        const swReg = await navigator.serviceWorker.ready;
        const existingSubscription = await swReg.pushManager.getSubscription();
        if (existingSubscription) {
          await enableAlerts(true);
        }
      } catch (error) {
        console.error("Failed to sync push subscription for current token:", error);
      }
    };

    syncSubscriptionForCurrentToken();
  }, [isJoined, tokenNumber, clinic?._id]);



  if (!clinic) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] flex items-center justify-center text-white animate-pulse">
          <Hospital className="w-6 h-6" />
        </div>
        <p className="text-slate-500 font-medium">Loading clinic details...</p>
      </div>
    </div>
  );

  const patientsAhead = Math.max(tokenNumber ? tokenNumber - currentToken - 1 : 0, 0);
  const isQueueOpen = clinic?.queueOpen !== false;

  return (
    <div className="min-h-screen flex flex-col items-center p-6 md:p-12">
      {/* Header */}
      <div className="text-center mb-10 w-full max-w-md">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] flex items-center justify-center text-white mx-auto mb-4 shadow-md">
          <Hospital className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-[#1a2332]">{clinic.name}</h1>
        <p className="text-slate-500">Dr. {clinic.doctorName}</p>
        <p className="text-xs text-slate-400 mt-1">{clinic.address}</p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isQueueOpen ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
            {isQueueOpen ? "Queue Open" : "Queue Closed"}
          </span>
        </div>
      </div>

      <div className="w-full max-w-md">
        {!isJoined ? (
          <div className="glass-strong rounded-3xl p-8 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]" />
            <h2 className="text-xl font-bold text-[#1a2332] mb-6">Join the Queue</h2>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-white/60 p-3 border border-white/70">
                <Users className="w-4 h-4 text-[#00B4D8] mb-1" />
                <p className="text-[10px] text-slate-500">Ahead</p>
                <p className="text-sm font-bold text-[#1a2332]">{Math.max(currentToken, 0) === 0 ? 0 : "Live"}</p>
              </div>
              <div className="rounded-xl bg-white/60 p-3 border border-white/70">
                <Timer className="w-4 h-4 text-[#00B4D8] mb-1" />
                <p className="text-[10px] text-slate-500">Updates</p>
                <p className="text-sm font-bold text-[#1a2332]">Realtime</p>
              </div>
              <div className="rounded-xl bg-white/60 p-3 border border-white/70">
                <Sparkles className="w-4 h-4 text-[#00B4D8] mb-1" />
                <p className="text-[10px] text-slate-500">Alerts</p>
                <p className="text-sm font-bold text-[#1a2332]">Push</p>
              </div>
            </div>
            
            <div className="mb-6 p-4 bg-gradient-to-r from-[#3A7BD5]/5 to-[#00D2FF]/5 rounded-2xl flex items-center justify-between border border-[#00D2FF]/10">
              <span className="text-[#00B4D8] font-medium text-sm">Currently Serving</span>
              <span className="text-[#1a2332] font-black text-2xl tabular-nums">{currentToken === 0 ? "—" : currentToken}</span>
            </div>

            <form onSubmit={joinQueue} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Your Name</label>
                <input
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                disabled={!isQueueOpen}
                className="w-full bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg hover:shadow-xl mt-2"
              >
                {isQueueOpen ? "Get Token" : "Queue Closed"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Live Queue Tracker badge */}
            <div className="flex justify-center">
              <div className="glass rounded-full px-4 py-1.5 flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#00D2FF] animate-pulse" />
                <span className="text-xs font-bold text-[#00B4D8] uppercase tracking-wider">Live Queue Tracker</span>
              </div>
            </div>

            {/* Digital Pass Card */}
            <div className="glass-strong rounded-3xl p-8 shadow-2xl relative overflow-hidden flex flex-col items-center text-center">
              {/* Top gradient accent */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]" />
              
              {/* Pattern background */}
              <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: "radial-gradient(#3A7BD5 1px, transparent 1px)", backgroundSize: "20px 20px" }} />

              <p className="text-slate-500 font-medium mb-1 text-sm uppercase tracking-wider">Your Token Number</p>
              <div className="text-8xl font-black text-[#1a2332] mb-8 tracking-tighter tabular-nums">
                {tokenNumber}
              </div>

              <div className="w-full grid grid-cols-2 gap-4 border-t border-slate-200/60 pt-6">
                <div>
                  <p className="text-xs text-slate-400 uppercase font-semibold mb-1.5">Current Inside</p>
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={currentToken}
                      initial={{ y: -20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 20, opacity: 0 }}
                      className="text-3xl font-bold text-[#00B4D8] tabular-nums"
                    >
                      {currentToken === 0 ? "—" : currentToken}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase font-semibold mb-1.5">Ahead of You</p>
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={patientsAhead}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-3xl font-bold text-[#1a2332] tabular-nums"
                    >
                      {patientsAhead}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* It's Your Turn */}
            {tokenNumber === currentToken ? (
              <div className="space-y-4">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-6 rounded-3xl shadow-lg flex items-center gap-4"
                >
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center shrink-0 backdrop-blur-md">
                    <Activity className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">It's your turn!</h3>
                    <p className="text-emerald-50">Please proceed to the doctor's cabin.</p>
                  </div>
                </motion.div>
                <button
                  onClick={() => {
                    clearLocalQueueState();
                  }}
                  className="w-full glass-strong text-[#00B4D8] font-semibold py-3 rounded-xl hover:bg-white/90 transition-all text-center shadow-sm"
                >
                  Rejoin Queue for Another Visit
                </button>
                <button
                  onClick={leaveQueue}
                  disabled={leavingQueue}
                  className="w-full bg-rose-50 text-rose-700 font-semibold py-3 rounded-xl border border-rose-200 hover:bg-rose-100 transition-all"
                >
                  {leavingQueue ? "Leaving..." : "Leave Queue"}
                </button>
              </div>
            ) : tokenNumber < currentToken ? (
              <div className="space-y-4">
                <div className="glass-strong text-slate-500 p-6 rounded-3xl text-center shadow-md">
                  Your token has already been called.
                </div>
                <button
                  onClick={() => {
                    clearLocalQueueState();
                  }}
                  className="w-full bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] text-white font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all"
                >
                  Rejoin Queue
                </button>
                <button
                  onClick={leaveQueue}
                  disabled={leavingQueue}
                  className="w-full bg-rose-50 text-rose-700 font-semibold py-3 rounded-xl border border-rose-200 hover:bg-rose-100 transition-all"
                >
                  {leavingQueue ? "Leaving..." : "Leave Queue"}
                </button>
              </div>
            ) : (
              <button
                onClick={leaveQueue}
                disabled={leavingQueue}
                className="w-full bg-rose-50 text-rose-700 font-semibold py-3 rounded-xl border border-rose-200 hover:bg-rose-100 transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <LogOut className="w-4 h-4" />
                  {leavingQueue ? "Leaving..." : "Leave Queue"}
                </span>
              </button>
            )}

            {/* Push Notifications */}
            {!alertsEnabled && (
              <div className="glass-strong rounded-3xl p-6 shadow-md">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-400 text-white rounded-full flex items-center justify-center shrink-0 shadow-md">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#1a2332]">Don't miss your turn</h4>
                    <p className="text-sm text-slate-500 mt-1">
                      Get a notification when you are 2 patients away. You can safely close the browser.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => enableAlerts(false)}
                  disabled={enablingAlerts}
                  className="w-full bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                >
                  {enablingAlerts ? "Setting up..." : "Enable Browser Alerts"}
                </button>
              </div>
            )}

            {alertsEnabled && (
              <div className="glass rounded-2xl p-4 flex items-center gap-3 text-sm font-medium text-[#00B4D8] border border-[#00D2FF]/20">
                <BellRing className="w-5 h-5 shrink-0" />
                Alerts are active. We'll notify you when it's almost your turn.
              </div>
            )}

            {/* Push Health Check */}
            <div className="glass-strong rounded-3xl p-6 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-bold text-[#1a2332]">Push Health Check</h4>
                  <p className="text-sm text-slate-500 mt-1">
                    Verifies permission, service worker, browser subscription, and backend link.
                  </p>
                </div>
              </div>

              <button
                onClick={runPushHealthCheck}
                disabled={checkingPushHealth}
                className="w-full mt-4 bg-slate-900 text-white font-semibold py-3 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-70"
              >
                {checkingPushHealth ? "Checking..." : "Run Push Health Check"}
              </button>

              {pushHealthChecks.length > 0 && (
                <div className="mt-4 space-y-2">
                  {pushHealthChecks.map((check) => (
                    <div
                      key={check.label}
                      className={`rounded-xl px-3 py-2 text-sm border ${
                        check.ok
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      <span className="font-semibold">{check.ok ? "PASS" : "FAIL"}:</span>{" "}
                      {check.label} - {check.detail}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import QueuePanel from "./QueuePanel";
import { Hospital, Loader2, LayoutDashboard, QrCode, LogOut, Menu, X, MapPin } from "lucide-react";

export default function Dashboard() {
  const params = useParams();
  const router = useRouter();
  const clinicCode = params.clinicCode;

  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("queue");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/clinic/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }

        const data = await res.json();
        
        if (data.clinic.clinicCode !== clinicCode) {
          router.push(`/dashboard/${data.clinic.clinicCode}`);
          return;
        }

        setClinic(data.clinic);
      } catch (err) {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [clinicCode, router]);

  const handleLogout = async () => {
    await fetch("/api/clinic/logout", { method: "POST" });
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#00B4D8]" />
          <p className="text-slate-500 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!clinic) return null;

  const sidebarItems = [
    { id: "queue", label: "Queue", icon: LayoutDashboard },
    { id: "qrcode", label: "QR Code", icon: QrCode },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Mobile menu toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 glass-strong rounded-xl flex items-center justify-center shadow-md"
      >
        {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-40 w-72 
        bg-gradient-to-b from-[#3A7BD5] to-[#00D2FF] 
        text-white flex flex-col 
        transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        {/* Brand */}
        <div className="p-6 pt-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Hospital className="w-6 h-6" />
            </div>
            <span className="font-bold text-xl tracking-tight">ClinixFlow</span>
          </div>

          {/* Clinic info card */}
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <h3 className="font-bold text-lg truncate">{clinic.name}</h3>
            <p className="text-white/80 text-sm">Dr. {clinic.doctorName}</p>
            <div className="flex items-center gap-1 mt-2 text-white/60 text-xs">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{clinic.address}</span>
            </div>
            <div className="mt-2 bg-white/20 rounded-lg px-2.5 py-1 text-xs font-mono inline-block">
              Code: {clinic.clinicCode}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 mt-4">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl mb-1.5 text-left font-medium transition-all
                  ${isActive 
                    ? "bg-white/25 backdrop-blur-md shadow-sm" 
                    : "hover:bg-white/10"
                  }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-200/40 hover:bg-rose-500/30 transition-colors font-semibold text-white"
          >
            <LogOut className="w-5 h-5" />
            Logout Staff Session
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto p-6 md:p-10">
          {/* Page header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[#1a2332]">
              {activeTab === "queue" ? "Queue Management" : "Clinic QR Code"}
            </h2>
            <p className="text-slate-500 mt-1">
              {activeTab === "queue" 
                ? `Welcome back, Dr. ${clinic.doctorName}` 
                : "Share this QR code with your patients to join the queue"}
            </p>
          </div>

          {activeTab === "queue" && <QueuePanel clinicId={clinic._id} />}

          {activeTab === "qrcode" && (
            <div className="glass-strong rounded-3xl p-10 shadow-lg flex flex-col items-center">
              <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
                {clinic.qrCodeURL ? (
                  <img src={clinic.qrCodeURL} alt="Clinic QR Code" className="w-64 h-64" />
                ) : (
                  <div className="w-64 h-64 flex items-center justify-center text-slate-400">
                    QR Code not available
                  </div>
                )}
              </div>
              <h3 className="text-xl font-bold text-[#1a2332] mb-2">{clinic.name}</h3>
              <p className="text-slate-500 text-sm mb-4">
                Patients can scan this QR code to join your queue instantly.
              </p>
              <div className="glass rounded-xl px-6 py-3 font-mono text-lg text-[#1a2332] font-semibold">
                {`${typeof window !== "undefined" ? window.location.origin : ""}/clinic/${clinic.clinicCode}`}
              </div>
              <a
                href={clinic.qrCodeURL}
                download={`ClinixFlow-${clinic.clinicCode}.png`}
                className="mt-6 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] text-white font-semibold px-8 py-3 rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                Download QR Code
              </a>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
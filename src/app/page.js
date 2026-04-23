 "use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Hospital, ArrowRight, Activity, Clock, ShieldCheck, Zap } from "lucide-react";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const redirectIfAuthenticated = async () => {
      try {
        const res = await fetch("/api/clinic/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data?.clinic?.clinicCode) {
          router.replace(`/dashboard/${data.clinic.clinicCode}`);
        }
      } catch {
        // Keep user on landing if auth check fails.
      }
    };

    redirectIfAuthenticated();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col overflow-hidden">
      {/* Navigation */}
      <nav className="glass-strong fixed w-full top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-[#1a2332]">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] flex items-center justify-center text-white">
              <Hospital className="w-5 h-5" />
            </div>
            ClinixFlow
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-[#00B4D8] transition-colors">
              Sign In
            </Link>
            <Link 
              href="/create-clinic" 
              className="text-sm font-semibold bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] hover:from-[#2f6bbf] hover:to-[#00B4D8] text-white px-5 py-2 rounded-full transition-all shadow-md hover:shadow-lg"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-28 pb-16">
        <div className="text-center max-w-3xl w-full">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-[#00B4D8] text-sm font-semibold mb-8 shadow-sm">
            <Zap className="w-4 h-4" /> The Future of Queue Management
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight text-[#1a2332]">
            Manage patient flow{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]">
              effortlessly.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-500 mb-10 leading-relaxed max-w-2xl mx-auto">
            Eliminate crowded waiting rooms. Let your patients track their turn in real-time from their phones, and receive push notifications when you're ready.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/create-clinic" 
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] text-white px-8 py-4 rounded-full font-bold text-lg transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              Create Free Clinic <ArrowRight className="w-5 h-5" />
            </Link>
            <Link 
              href="/login" 
              className="w-full sm:w-auto flex items-center justify-center gap-2 glass hover:bg-white/80 px-8 py-4 rounded-full font-bold text-lg transition-all text-[#1a2332]"
            >
              Login to Dashboard
            </Link>
          </div>
        </div>

        {/* Features grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-28 max-w-5xl w-full">
          <div className="glass-strong p-8 rounded-3xl shadow-md hover:shadow-xl transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] flex items-center justify-center text-white mb-5">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-[#1a2332]">Zero Wait Anxiety</h3>
            <p className="text-slate-500 leading-relaxed">Patients know exactly when it's their turn with live mobile tracking.</p>
          </div>
          <div className="glass-strong p-8 rounded-3xl shadow-md hover:shadow-xl transition-shadow transform md:-translate-y-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00B4D8] to-[#00D2FF] flex items-center justify-center text-white mb-5">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-[#1a2332]">Real-time Sync</h3>
            <p className="text-slate-500 leading-relaxed">Instant updates across all devices via WebSockets. No refreshing needed.</p>
          </div>
          <div className="glass-strong p-8 rounded-3xl shadow-md hover:shadow-xl transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3A7BD5] to-[#48bb78] flex items-center justify-center text-white mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-[#1a2332]">Secure & Private</h3>
            <p className="text-slate-500 leading-relaxed">Doctors manage the queue securely with JWT-based authentication.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-sm text-slate-400">
        © 2026 ClinixFlow Technologies
      </footer>
    </div>
  );
}

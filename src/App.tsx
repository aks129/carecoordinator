/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Bot, 
  Calendar, 
  Dna, 
  FileText, 
  ClipboardList, 
  ShieldCheck, 
  Loader,
  AlertCircle,
  Share2
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import AgentChat from "./components/AgentChat";
import FhirExplorer from "./components/FhirExplorer";
import Scheduler from "./components/Scheduler";
import DocParser from "./components/DocParser";
import FormFiller from "./components/FormFiller";
import FastenConnector from "./components/FastenConnector";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "chat" | "fhir" | "scheduler" | "parser" | "form" | "fasten">("dashboard");
  const [prefilledSpecialty, setPrefilledSpecialty] = useState<string>("");

  // Patient EHR State fetched from fullstack server
  const [patientData, setPatientData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  // Chat tracking
  const [chatHistory, setChatHistory] = useState<any[]>([]);

  // Pull patient details from server
  const refreshEhrData = async () => {
    try {
      const response = await fetch("/api/patient");
      if (!response.ok) {
        throw new Error("EHR server is offline or restarting.");
      }
      const data = await response.json();
      setPatientData(data);
      setErrorStatus(null);
    } catch (err: any) {
      console.error("EHR link connection failure: ", err);
      setErrorStatus("Failed to synchronize with clinical server. Verify the Node dev server is online.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshEhrData();
  }, []);

  // API Callbacks passed to sub-modules
  const handleSendMessage = async (msg: string) => {
    const freshHistory = [...chatHistory, { sender: "user", text: msg }];
    setChatHistory(freshHistory);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, chatHistory: freshHistory })
    });

    if (!response.ok) {
      throw new Error("Failed to query care agent");
    }

    const data = await response.json();
    setChatHistory([...freshHistory, { sender: "coordinator", text: data.text }]);
    return data.text;
  };

  const handleBookAppointment = async (practitionerId: string, description: string, startDateTimeStr: string) => {
    try {
      const response = await fetch("/api/appointments/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ practitionerId, description, startDateTimeStr })
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || "Failed to schedule appointment.",
          conflict: data.conflictDetails
        };
      }

      // Sync updated EHR
      await refreshEhrData();
      return { success: true, appointment: data.appointment };

    } catch (err) {
      return { success: false, error: "Network scheduler timeout." };
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    await fetch("/api/appointments/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appointmentId })
    });
    await refreshEhrData();
  };

  const handleUploadDocument = async (fileName: string, fileType: string, base64Data: string) => {
    try {
      const response = await fetch("/api/document/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, fileType, base64Data })
      });

      if (!response.ok) {
        return { success: false };
      }

      const data = await response.json();
      await refreshEhrData();
      return { success: true, document: data.document };
    } catch (err) {
      return { success: false };
    }
  };

  const handlePrefillForm = async (formType: "referral" | "intake", clinicianNotes: string, recipientId: string) => {
    const response = await fetch("/api/form/prefill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formType, clinicianNotes, recipientId })
    });

    if (!response.ok) {
      throw new Error("AI Form filling failed.");
    }

    return await response.json();
  };

  // Switch to Scheduler tab directly with specialty pre-locked from dashboard
  const handleResolveCareGap = (specialty: string) => {
    setPrefilledSpecialty(specialty);
    setActiveTab("scheduler");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <Loader className="h-10 w-10 text-indigo-600 animate-spin" />
        <div className="text-center">
          <p className="text-xs font-bold text-slate-700">Connecting to HIPAA Clinical Care Node...</p>
          <p className="text-[10px] text-slate-400 mt-1">Booting full-stack environment variables & initializing database state.</p>
        </div>
      </div>
    );
  }

  if (errorStatus) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="h-12 w-12 bg-rose-50 border border-rose-100 rounded-2xl flex items-center justify-center text-rose-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-800">Connection Interrupted</p>
          <p className="text-xs text-slate-500 max-w-md">{errorStatus}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-natural-bg text-natural-dark antialiased flex flex-col font-sans selection:bg-natural-primary/20 selection:text-natural-dark">
      
      {/* Top Banner, Navigation and HIPAA compliance flags */}
      <header className="bg-white/80 backdrop-blur-md border-b border-natural-border sticky top-0 z-30 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-natural-primary rounded-xl flex items-center justify-center text-white shadow-md">
            <Bot className="h-5.5 w-5.5 text-natural-card" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#5a5a40] uppercase tracking-wider font-sans">Beluma Health</h1>
            <p className="text-[11px] text-natural-secondary font-medium tracking-wide">Autonomous AI Health Agent</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-natural-primary text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 shadow-sm select-none">
            <ShieldCheck className="h-4 w-4 text-emerald-300" /> SECURE (HIPAA & HITRUST COMPLIANT)
          </span>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Navigation Sidebar (3 Cols) */}
        <nav className="lg:col-span-3 space-y-4 bg-white border border-natural-border p-6 rounded-3xl shadow-sm print:hidden">
          
          {/* Elegant Patient Profile Card from Natural Tones Theme */}
          <div className="text-center pb-5 border-b border-natural-border-light mb-4">
            <div className="w-16 h-16 bg-natural-primary rounded-full mx-auto mb-3 flex items-center justify-center text-white text-2xl font-serif italic shadow-sm">
              EV
            </div>
            <h2 className="text-base font-semibold text-natural-primary font-sans">Eugene Vestel</h2>
            <p className="text-[10px] text-natural-secondary tracking-widest uppercase mt-1 font-semibold">Patient ID: #FHIR-992120</p>
          </div>

          <div className="space-y-1">
            <h3 className="px-3 pb-2 text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest">Navigation Rail</h3>
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "dashboard" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <LayoutDashboard className="h-4.5 w-4.5" />
              EHR Core Dashboard
            </button>

            <button
              onClick={() => setActiveTab("chat")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "chat" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <Bot className="h-4.5 w-4.5" />
              AI Coordinator Chat
            </button>

            <button
              onClick={() => setActiveTab("scheduler")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "scheduler" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <Calendar className="h-4.5 w-4.5" />
              Conflict Scheduler
            </button>

            <button
              onClick={() => setActiveTab("parser")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "parser" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <FileText className="h-4.5 w-4.5" />
              Clinical OCR Ingest
            </button>

            <button
              onClick={() => setActiveTab("form")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "form" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <ClipboardList className="h-4.5 w-4.5" />
              Clinical Form Pre-filler
            </button>

            <button
              onClick={() => setActiveTab("fhir")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "fhir" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <Dna className="h-4.5 w-4.5" />
              FHIR JSON Database
            </button>

            <button
              onClick={() => setActiveTab("fasten")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeTab === "fasten" ? "bg-natural-primary text-white shadow-sm" : "text-natural-secondary hover:bg-natural-bg hover:text-natural-dark"
              }`}
            >
              <Share2 className="h-4.5 w-4.5" />
              EHR Data Connector
            </button>
          </div>
        </nav>

        {/* Modular View Component Canvas (9 Cols) */}
        <main className="lg:col-span-9">
          {activeTab === "dashboard" && (
            <Dashboard 
              patient={patientData.patient}
              careGaps={patientData.careGaps}
              observations={patientData.observations}
              carePlan={patientData.carePlan}
              appointments={patientData.appointments}
              onResolveGap={handleResolveCareGap}
              onNavigateToConnect={() => setActiveTab("fasten")}
            />
          )}

          {activeTab === "chat" && (
            <AgentChat onSendMessage={handleSendMessage} />
          )}

          {activeTab === "scheduler" && (
            <Scheduler 
              practitioners={patientData.practitioners}
              appointments={patientData.appointments}
              personalCalendar={patientData.personalCalendar}
              selectedPrefilledSpecialty={prefilledSpecialty}
              onBookAppointment={handleBookAppointment}
              onCancelAppointment={handleCancelAppointment}
            />
          )}

          {activeTab === "parser" && (
            <DocParser 
              documents={patientData.uploadedDocuments}
              onUploadDocument={handleUploadDocument}
            />
          )}

          {activeTab === "form" && (
            <FormFiller 
              practitioners={patientData.practitioners}
              onPrefillForm={handlePrefillForm}
            />
          )}

          {activeTab === "fhir" && (
            <FhirExplorer 
              patient={patientData.patient}
              conditions={patientData.conditions}
              observations={patientData.observations}
              immunizations={patientData.immunizations}
              carePlan={patientData.carePlan}
              appointments={patientData.appointments}
              practitioners={patientData.practitioners}
            />
          )}

          {activeTab === "fasten" && (
            <FastenConnector 
              patient={patientData.patient}
              onRefreshData={refreshEhrData}
            />
          )}
        </main>

      </div>
    </div>
  );
}


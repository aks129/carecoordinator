import React, { useState, useEffect } from "react";
import { 
  Link, 
  ExternalLink, 
  Github, 
  Database, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw, 
  AlertCircle,
  Cpu,
  Globe,
  Radio,
  FileCode,
  Share2,
  Heart,
  TrendingUp,
  Moon,
  Smartphone,
  Flame,
  Activity,
  Search,
  Lock,
  ArrowRight,
  Sparkles,
  ClipboardList,
  Eye,
  Key
} from "lucide-react";

interface FastenConnectorProps {
  patient: any;
  onRefreshData: () => Promise<void>;
}

interface WearableDevice {
  id: string;
  name: string;
  brand: string;
  metric: string;
  value: string;
  status: "synced" | "disconnected" | "syncing";
  lastSynced: string;
  unit: string;
}

interface ClinicalPortal {
  id: string;
  name: string;
  system: "Epic" | "Cerner" | "Athena" | "Lighthouse VA" | "Kaiser";
  location: string;
  logoColor: string;
}

export default function FastenConnector({ patient, onRefreshData }: FastenConnectorProps) {
  // Connection states
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "handshaking" | "success" | "error">("idle");
  const [activeTab, setActiveTab] = useState<"connect" | "wearables" | "bundle">("connect");
  
  // Provider directory state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPortal, setSelectedPortal] = useState<ClinicalPortal | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  
  // FHIR authentication form state
  const [username, setUsername] = useState("eugene_vestel1968");
  const [password, setPassword] = useState("•••••••••");
  const [isConnectingEndpoint, setIsConnectingEndpoint] = useState(false);

  // Connected results
  const [connectedPortals, setConnectedPortals] = useState<string[]>([]);
  const [diagnosticLogs, setDiagnosticLogs] = useState<string[]>([
    "System: Initializing Beluma Personal Health Core...",
    "System: Standing by for secure Fasten Connect EHR synchronization pipeline."
  ]);

  // Wearables state for Eugene Vestel
  const [wearables, setWearables] = useState<WearableDevice[]>([
    { id: "dexcom", name: "Dexcom G7 CGM", brand: "Dexcom Inc.", metric: "Blood Glucose", value: "112", unit: "mg/dL", status: "synced", lastSynced: "10 mins ago" },
    { id: "apple_health", name: "Apple Watch Series 9", brand: "Apple Health", metric: "Heart Rate (Resting)", value: "64", unit: "BPM", status: "synced", lastSynced: "4 mins ago" },
    { id: "fitbit", name: "Fitbit Charge 6", brand: "Fitbit", metric: "Daily Active Motion", value: "8,920", unit: "Steps", status: "synced", lastSynced: "1 hour ago" },
    { id: "oura", name: "Oura Ring Gen 3", brand: "Oura", metric: "Sleep Efficiency", value: "88", unit: "%", status: "synced", lastSynced: "8 hours ago" }
  ]);

  const clinicalPortals: ClinicalPortal[] = [
    { id: "epic-sandbox", name: "Epic Systems Developer Sandbox", system: "Epic", location: "Verona, WI", logoColor: "bg-red-500" },
    { id: "mayo-clinic", name: "Mayo Clinic Patient Portal", system: "Epic", location: "Rochester, MN", logoColor: "bg-blue-600" },
    { id: "cleveland-clinic", name: "Cleveland Clinic MyChart", system: "Epic", location: "Cleveland, OH", logoColor: "bg-emerald-600" },
    { id: "kaiser-permanente", name: "Kaiser Permanente My Health Manager", system: "Kaiser", location: "Oakland, CA", logoColor: "bg-cyan-600" },
    { id: "mount-sinai", name: "Mount Sinai Health System", system: "Epic", location: "New York, NY", logoColor: "bg-indigo-600" },
    { id: "mass-general", name: "Massachusetts General Brigham", system: "Epic", location: "Boston, MA", logoColor: "bg-teal-600" },
    { id: "johns-hopkins", name: "Johns Hopkins Medicine", system: "Epic", location: "Baltimore, MD", logoColor: "bg-sky-600" },
    { id: "lighthouse-va", name: "VA Patient Portal (My HealtheVet)", system: "Lighthouse VA", location: "Washington, DC", logoColor: "bg-[#112e51]" }
  ];

  const filteredPortals = clinicalPortals.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.system.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startConnectFlow = (portal: ClinicalPortal) => {
    setSelectedPortal(portal);
    setIsAuthModalOpen(true);
  };

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnectingEndpoint(true);
    setSyncStatus("handshaking");
    setIsAuthModalOpen(false);

    const providerName = selectedPortal?.name || "EHR Sandbox";
    setDiagnosticLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Fasten: Initializing connection redirection to ${providerName}...`,
      `[${new Date().toLocaleTimeString()}] Fasten: Generating SHA-256 PKCE Code Verifier for security...`,
      `[${new Date().toLocaleTimeString()}] Fasten: Secure token endpoint detected - redirecting clinical scopes...`
    ]);

    // Simulated callback sequence
    setTimeout(() => {
      setDiagnosticLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Fasten Callback: Code exchanged for Access Token (Issuer: Fasten Connect)`,
        `[${new Date().toLocaleTimeString()}] Fasten Sync: Establishing encrypted tunnel with FHIR Server endpoint...`,
        `[${new Date().toLocaleTimeString()}] Fasten API: REST request issued -> GET /fhir/r4/Patient/19681014`,
        `[${new Date().toLocaleTimeString()}] Fasten API: REST request issued -> GET /fhir/r4/Observation?category=laboratory`,
        `[${new Date().toLocaleTimeString()}] Fasten API: Parsing blood glucose, HbA1c, and metabolic markers...`
      ]);
    }, 1000);

    setTimeout(async () => {
      try {
        await onRefreshData(); // Trigger patient data refresh to simulate actual import
        
        setDiagnosticLogs(prev => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] Fasten Sync Success: Connected with ${providerName}!`,
          `[${new Date().toLocaleTimeString()}] Ingested 1 Patient demographics envelope, 6 observation vectors.`,
          `[${new Date().toLocaleTimeString()}] Memory Store: Integrated into Eugene Vestel's longitudinal wellness profile.`
        ]);
        
        if (selectedPortal) {
          setConnectedPortals(prev => [...new Set([...prev, selectedPortal.id])]);
        }
        setSyncStatus("success");
        setIsConnectingEndpoint(false);
      } catch (err) {
        setDiagnosticLogs(prev => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] Error: Fasten synchronization handshake interrupted.`
        ]);
        setSyncStatus("error");
        setIsConnectingEndpoint(false);
      }
    }, 2400);
  };

  const handleDeviceSync = (deviceId: string) => {
    setWearables(prev => prev.map(d => d.id === deviceId ? { ...d, status: "syncing" } : d));
    setDiagnosticLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] BLE handshake triggered for ${deviceId} biometric telemetry...`
    ]);

    setTimeout(() => {
      setWearables(prev => prev.map(d => {
        if (d.id === deviceId) {
          let newValue = d.value;
          if (d.id === "dexcom") newValue = String(Math.floor(105 + Math.random() * 15));
          if (d.id === "apple_health") newValue = String(Math.floor(62 + Math.random() * 8));
          if (d.id === "fitbit") newValue = String(Number(d.value.replace(",", "")) + Math.floor(Math.random() * 150));
          return {
            ...d,
            value: d.id === "fitbit" ? Number(newValue).toLocaleString() : newValue,
            status: "synced",
            lastSynced: "Just Now"
          };
        }
        return d;
      }));

      setDiagnosticLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Wearable metric: device [${deviceId}] sync complete.`
      ]);
    }, 1100);
  };

  // Helper simulated FHIR bundle response containing genuine HL7 FHIR structures
  const generatedFhirBundle = {
    resourceType: "Bundle",
    id: "fasten-connect-retrieved-bundle-eugene",
    type: "searchset",
    timestamp: new Date().toISOString(),
    total: 3,
    entry: [
      {
        fullUrl: "urn:uuid:patient-eugene-vestel",
        resource: {
          resourceType: "Patient",
          id: "eugene-vestel-1968",
          active: true,
          name: [{ use: "official", family: "Vestel", given: ["Eugene"] }],
          telecom: [{ system: "email", value: "Eugene.Vestel@gmail.com", use: "home" }],
          gender: "male",
          birthDate: "1968-10-14",
          managingOrganization: { display: "Beluma Primary Diagnostics Clinic" }
        }
      },
      {
        fullUrl: "urn:uuid:observation-hba1c",
        resource: {
          resourceType: "Observation",
          id: "lab-hba1c-index",
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "4548-4", display: "Hemoglobin A1c/Hemoglobin.total in Blood" }] },
          subject: { reference: "Patient/eugene-vestel-1968" },
          effectiveDateTime: "2026-05-15T08:30:00Z",
          valueQuantity: { value: 7.2, unit: "%", system: "http://unitsofmeasure.org", code: "%" },
          referenceRange: [{ low: { value: 4.0, unit: "%" }, high: { value: 5.6, unit: "%" }, text: "Normal glycemic index" }]
        }
      },
      {
        fullUrl: "urn:uuid:observation-device-glucose",
        resource: {
          resourceType: "Observation",
          id: "cgm-dexcom-glucose",
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "2339-0", display: "Glucose in Blood" }] },
          device: { display: "Dexcom G7 Personal CGM Transmitter" },
          effectiveDateTime: new Date().toISOString(),
          valueQuantity: { value: 112, unit: "mg/dL", system: "http://unitsofmeasure.org", code: "mg/dL" }
        }
      }
    ]
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header Panel */}
      <div className="bg-white rounded-3xl border border-natural-border p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 bg-natural-primary/10 border border-natural-border px-2.5 py-1 rounded-lg text-natural-primary w-fit text-[10px] font-bold uppercase tracking-wider mb-2">
            <Radio className="h-3.5 w-3.5 animate-pulse text-natural-primary" /> Connected Live Health Core
          </div>
          <h2 className="text-xl font-bold font-serif italic text-natural-primary">Integrated Fasten Connect Hub</h2>
          <p className="text-xs text-natural-secondary max-w-xl">
            Beluma retrieves live clinical EHR assets directly from healthcare portals utilizing an integrated inside-app Fasten Connect framework and captures wearables IoT data.
          </p>
        </div>

        {/* Tab switcher buttons */}
        <div className="flex items-center gap-1 bg-natural-bg/40 p-1 rounded-xl border border-natural-border-light select-none">
          <button
            onClick={() => setActiveTab("connect")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "connect" ? "bg-natural-primary text-white shadow-xs" : "text-natural-secondary hover:text-natural-dark"
            }`}
          >
            <Share2 className="className h-3.5 w-3.5" /> Clinical Portals
          </button>
          
          <button
            onClick={() => setActiveTab("wearables")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "wearables" ? "bg-natural-primary text-white shadow-xs" : "text-natural-secondary hover:text-natural-dark"
            }`}
          >
            <Smartphone className="className h-3.5 w-3.5" /> IoT Wearables ({wearables.length})
          </button>

          <button
            onClick={() => setActiveTab("bundle")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "bundle" ? "bg-natural-primary text-white shadow-xs" : "text-natural-secondary hover:text-natural-dark"
            }`}
          >
            <Database className="className h-3.5 w-3.5" /> Retrieved Payload
          </button>
        </div>
      </div>

      {activeTab === "connect" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Main Select Provider Section (7 Columns) */}
          <div className="lg:col-span-7 bg-white border border-natural-border rounded-3xl p-6 shadow-sm space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">Fasten Health Provider Search</h3>
                <p className="text-xs text-natural-secondary mt-0.5">Explore hospitals & clinics supporting standardized HL7 FHIR APIs inside Fasten Health Connect.</p>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-natural-secondary" />
                <input
                  type="text"
                  placeholder="Search over clinical systems (e.g. Mayo, VA, Kaiser, Epic Sandbox)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#fdfcf8] border border-natural-border rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-natural-dark focus:outline-none focus:border-natural-primary transition placeholder:text-natural-secondary"
                />
              </div>

              {/* Directory Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
                {filteredPortals.map((portal) => {
                  const isConnected = connectedPortals.includes(portal.id);
                  return (
                    <div 
                      key={portal.id}
                      onClick={() => !isConnected && startConnectFlow(portal)}
                      className={`p-3.5 border rounded-2xl transition duration-150 flex flex-col justify-between space-y-3 ${
                        isConnected 
                          ? "bg-emerald-50/50 border-emerald-300 pointer-events-none" 
                          : "bg-[#fdfcf8] border-natural-border-light hover:border-natural-primary hover:bg-natural-bg/10 cursor-pointer"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${portal.logoColor}`} />
                          <span className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest">{portal.system} Gate</span>
                        </div>
                        <div>
                          <h4 className="font-serif text-sm font-bold text-natural-dark leading-snug">{portal.name}</h4>
                          <p className="text-[10px] text-natural-secondary mt-0.5">{portal.location}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-natural-border-light/50 flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-natural-secondary">Fasten Connect</span>
                        {isConnected ? (
                          <span className="text-[9px] font-bold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Active Sync
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-natural-primary flex items-center gap-0.5 hover:translate-x-0.5 transition duration-150">
                            Configure Core <ArrowRight className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inbuilt credentials assistant details */}
            <div className="p-4 bg-natural-bg/30 border border-natural-border rounded-2xl flex items-center gap-3">
              <Eye className="h-5 w-5 text-natural-primary shrink-0" />
              <div>
                <p className="text-xs font-bold text-natural-primary">Developer Test Mode Credentials</p>
                <p className="text-[10px] text-natural-secondary leading-snug font-normal">
                  To trace live synchronization pipelines, choose the <strong>Epic Systems Developer Sandbox</strong> and accept the Fasten authentication sequence parameters.
                </p>
              </div>
            </div>
          </div>

          {/* Sync Terminal Right Screen (5 Columns) */}
          <div className="lg:col-span-5 bg-white border border-natural-border rounded-3xl p-5 shadow-sm space-y-4 flex flex-col h-full min-h-[460px]">
            <div className="border-b border-natural-border-light pb-3">
              <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">Secure handshaking monitoring</h3>
              <p className="text-[10px] text-natural-secondary mt-0.5">Real-time status readout of Fasten Cloud Run backend integrations.</p>
            </div>

            {/* Live Sync Status Widget */}
            <div className={`p-4 rounded-2xl border flex items-start gap-3 transition-all duration-300 ${
              syncStatus === "success" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                : syncStatus === "handshaking"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : syncStatus === "error"
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : "bg-natural-bg/50 border-natural-border text-natural-primary"
            }`}>
              {syncStatus === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : syncStatus === "handshaking" ? (
                <RefreshCw className="h-5 w-5 text-amber-500 shrink-0 mt-0.5 animate-spin" />
              ) : syncStatus === "error" ? (
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <Radio className="h-5 w-5 text-natural-primary shrink-0 mt-0.5 animate-pulse" />
              )}
              <div className="space-y-1 text-xs leading-normal font-semibold">
                <p className="font-bold">
                  {syncStatus === "success" && "EHR Systems Synced"}
                  {syncStatus === "handshaking" && "OAuth 2.0 In Progress..."}
                  {syncStatus === "error" && "Sync Failover"}
                  {syncStatus === "idle" && "Fasten Connection Standby"}
                </p>
                <p className="font-normal text-[11px] text-natural-secondary">
                  {syncStatus === "success" && "Patient records and observations successfully imported into internal database state."}
                  {syncStatus === "handshaking" && "Exchanging oauth_code for secure access vectors via Fasten Auth Core."}
                  {syncStatus === "error" && "Credentials handshakes timed out. Verify endpoints."}
                  {syncStatus === "idle" && "Select a Clinical Portal directory provider on the left to start Connect."}
                </p>
              </div>
            </div>

            {/* Terminal Console */}
            <div className="flex-1 flex flex-col bg-[#1e1e17] border border-[#2b2b1e] rounded-2xl p-4 overflow-hidden">
              <p className="text-[9px] font-extrabold text-[#7a7a60] uppercase tracking-wider mb-2.5 font-mono border-b border-[#2b2b1e] pb-1.5 flex items-center justify-between">
                <span>Fasten Connect Integrator CLI</span>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </p>
              <div className="flex-1 overflow-y-auto font-mono text-[10px] text-[#e6e4cf] space-y-1.5 leading-normal max-h-[180px] lg:max-h-[220px]">
                {diagnosticLogs.map((log, lIdx) => (
                  <div key={lIdx} className="border-l-2 border-natural-primary/50 pl-2">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {activeTab === "wearables" && (
        <div className="space-y-5">
          {/* Wearables Grid */}
          <div className="bg-white rounded-3xl border border-natural-border p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-natural-primary" /> Multi-Source Consumer Health Integration
              </h3>
              <p className="text-xs text-natural-secondary mt-0.5">Authorize real-time synchronization loops for personal continuous sensor streams.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {wearables.map((device) => {
                const isDeviceSyncing = device.status === "syncing";
                
                return (
                  <div 
                    key={device.id} 
                    className="p-4 border border-natural-border-light rounded-2xl bg-[#fdfcf8] hover:border-natural-border transition flex flex-col justify-between space-y-4 relative overflow-hidden"
                  >
                    <span className={`absolute top-0 right-0 h-1.5 w-16 ${
                      isDeviceSyncing ? "bg-amber-400" : "bg-emerald-500"
                    }`} />

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest leading-none">
                          {device.brand}
                        </span>
                        <button
                          onClick={() => handleDeviceSync(device.id)}
                          disabled={isDeviceSyncing}
                          className="text-natural-primary hover:text-[#40402e] shrink-0 hover:bg-natural-bg/40 p-1 rounded-lg transition"
                        >
                          <RefreshCw className={`h-3 w-3 ${isDeviceSyncing ? "animate-spin text-amber-500" : ""}`} />
                        </button>
                      </div>

                      <div>
                        <h4 className="font-bold text-natural-dark text-xs">{device.name}</h4>
                        <p className="text-[11px] text-natural-secondary font-medium tracking-wide">{device.metric}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-natural-border-light/60">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-serif italic font-bold text-natural-primary">
                          {device.value}
                        </span>
                        <span className="text-[10px] font-bold text-natural-secondary">
                          {device.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-natural-secondary font-sans">
                        <span>{device.status}</span>
                        <span>{device.lastSynced}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Device Sync Protocol Detail info */}
          <div className="bg-white border border-natural-border p-6 rounded-3xl space-y-3 shadow-xs">
            <h4 className="text-xs font-bold text-natural-primary flex items-center gap-1.5 font-sans uppercase">
              <Activity className="h-4.5 w-4.5 text-natural-primary" /> Longitudinal Synthesis Protocol
            </h4>
            <p className="text-xs text-natural-secondary font-normal leading-relaxed">
              Beluma binds smart active telemetry records continuously against baseline diagnostic FHIR structures. Glucose variability vectors read direct from Dexcom transmitters calculate daily time-in-range variables. High heart rate warnings triggered via wearable monitors notify Beluma to proactively trigger clinic diagnostics checks or scheduling calls.
            </p>
          </div>
        </div>
      )}

      {activeTab === "bundle" && (
        <div className="bg-white border border-natural-border rounded-3xl p-6 shadow-sm space-y-4">
          <div className="border-b border-natural-border-light pb-3">
            <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">HL7 FHIR JSON Data Payload</h3>
            <p className="text-xs text-natural-secondary mt-0.5">Direct representation of the decrypted data model retrieved under Fasten schema specifications.</p>
          </div>

          <div className="relative overflow-hidden bg-[#1e1e17] border border-[#2b2b1e] rounded-2xl p-5 shadow-inner">
            <div className="absolute right-4 top-4 flex gap-2">
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[9px] font-extrabold uppercase tracking-widest text-[#e6e4cf]">
                Live Encrypted Payload
              </span>
            </div>
            
            <pre className="text-xs font-mono text-[#e6e4cf] leading-relaxed font-normal selection:bg-natural-primary selection:text-white overflow-auto max-h-[400px]">
              {JSON.stringify(generatedFhirBundle, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* --- RENDER SIMULATED OUTDOOR OAUTH MODAL DIALOG --- */}
      {isAuthModalOpen && selectedPortal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white border border-natural-border rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-150">
            
            {/* Branding Header */}
            <div className="flex items-center justify-between border-b border-natural-border-light pb-3.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 bg-[#40402e] rounded-xl flex items-center justify-center text-[#f7f5eb]">
                  <Share2 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-[#7a7a60] uppercase tracking-widest leading-none">Fasten Connect</h4>
                  <span className="text-[10px] text-natural-secondary font-semibold font-serif italic">Secure Gateway Login</span>
                </div>
              </div>
              <button 
                onClick={() => setIsAuthModalOpen(false)}
                className="text-natural-secondary hover:text-natural-dark text-xs font-bold px-2 py-1 rounded hover:bg-natural-bg transition cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-1.5 p-3.5 bg-amber-50/50 border border-amber-100 rounded-2xl">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0" />
                <h5 className="text-xs font-bold text-amber-900">FHIR Client Handshake Detected</h5>
              </div>
              <p className="text-[10px] text-amber-800 leading-normal font-normal">
                Connecting to <strong>{selectedPortal.name}</strong>. Fasten Health is requesting authorization to read direct diagnostic resources.
              </p>
            </div>

            {/* Login fields */}
            <form onSubmit={submitAuth} className="space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider block">Patient / Clinician Username</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-[#fdfcf8] border border-natural-border focus:border-natural-primary focus:outline-none rounded-xl py-2 px-3 text-xs text-natural-dark font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider block">Access Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#fdfcf8] border border-natural-border focus:border-natural-primary focus:outline-none rounded-xl py-2 px-3 text-xs text-natural-dark font-medium"
                  />
                </div>
              </div>

              {/* Scopes description list */}
              <div className="space-y-2 pt-2 border-t border-natural-border-light/60">
                <span className="text-[9px] font-extrabold text-[#7a7a60] uppercase tracking-wider block">Requested OAuth Scopes</span>
                <div className="grid grid-cols-1 gap-1 text-[10px] text-natural-secondary font-medium">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>patient/*.read (Demographics Index)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>observation/*.read (Labs & Biometrics)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>careplan/*.read (Recommended Clinical Path)</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <button
                type="submit"
                className="w-full py-3 bg-natural-primary hover:bg-[#40402e] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 select-none shadow-sm cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" /> Authorize & Ingest FHIR Model
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

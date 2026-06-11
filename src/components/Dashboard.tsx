import React from "react";
import { 
  Activity, 
  Heart, 
  AlertCircle, 
  CheckCircle, 
  Calendar, 
  TrendingUp,
  ChevronRight,
  ClipboardList,
  Sparkles,
  Stethoscope,
  ShieldCheck,
  User,
  ArrowRight,
  Share2,
  ExternalLink,
  Github
} from "lucide-react";
import { Provider, HEDISCareGap, FHIRPatient, FHIRObservation, FHIRCarePlan } from "../types";

interface DashboardProps {
  patient: FHIRPatient;
  careGaps: HEDISCareGap[];
  observations: FHIRObservation[];
  carePlan: FHIRCarePlan;
  appointments: any[];
  onResolveGap: (specialty: string) => void;
  onNavigateToConnect?: () => void;
}

export default function Dashboard({ 
  patient, 
  careGaps, 
  observations, 
  carePlan, 
  appointments,
  onResolveGap,
  onNavigateToConnect
}: DashboardProps) {
  
  // Extract latest metrics
  const getLatestObservationValue = (nameSubstring: string): string => {
    const matched = observations
      .filter(o => o.code.text.toLowerCase().includes(nameSubstring.toLowerCase()))
      .sort((a, b) => new Date(b.effectiveDateTime).getTime() - new Date(a.effectiveDateTime).getTime());
    
    if (matched.length === 0) return "N/A";
    const latest = matched[0];
    
    if (latest.valueQuantity) {
      return `${latest.valueQuantity.value} ${latest.valueQuantity.unit}`;
    }
    
    if (latest.component) {
      // Handle blood pressure components
      const sys = latest.component.find(c => c.code.text.includes("Systolic"))?.valueQuantity.value;
      const dia = latest.component.find(c => c.code.text.includes("Diastolic"))?.valueQuantity.value;
      return sys && dia ? `${sys}/${dia} mmHg` : "N/A";
    }
    
    return latest.valueCodeableConcept?.text || "N/A";
  };

  const getObservationTrend = (nameSubstring: string) => {
    const matched = observations
      .filter(o => o.code.text.toLowerCase().includes(nameSubstring.toLowerCase()))
      .sort((a, b) => new Date(a.effectiveDateTime).getTime() - new Date(b.effectiveDateTime).getTime());
    
    if (matched.length < 2) return null;
    const oldest = matched[0];
    const newest = matched[matched.length - 1];

    let oldVal = 0, newVal = 0;
    if (oldest.valueQuantity && newest.valueQuantity) {
      oldVal = oldest.valueQuantity.value;
      newVal = newest.valueQuantity.value;
    } else if (oldest.component && newest.component) {
      oldVal = oldest.component.find(c => c.code.text.includes("Systolic"))?.valueQuantity.value || 0;
      newVal = newest.component.find(c => c.code.text.includes("Systolic"))?.valueQuantity.value || 0;
    }

    const diff = newVal - oldVal;
    return {
      direction: diff < 0 ? "improving" : "increasing",
      value: Math.abs(diff).toFixed(1),
      isGood: nameSubstring.toLowerCase().includes("hba1c") || nameSubstring.toLowerCase().includes("blood pressure") 
        ? diff < 0 // Decreases represent clinical improvement
        : diff < 0
    };
  };

  const a1cValue = getLatestObservationValue("hba1c");
  const bpValue = getLatestObservationValue("blood pressure");
  const ldlValue = getLatestObservationValue("ldl");

  const a1cTrend = getObservationTrend("hba1c");
  const bpTrend = getObservationTrend("blood pressure");
  const ldlTrend = getObservationTrend("ldl");

  const openAppointments = appointments.filter(a => a.status === "booked");
  const compliantCount = careGaps.filter(g => g.status === "Compliant").length;
  const totalGapsCount = careGaps.length;
  const complianceRate = Math.round((compliantCount / totalGapsCount) * 100);

  return (
    <div className="space-y-6">
      {/* Patient Header Summary */}
      <div className="bg-white rounded-3xl border border-natural-border p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-natural-bg border border-natural-border flex items-center justify-center text-natural-primary">
            <User className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="text-xl font-bold font-serif italic text-natural-primary">{patient.name[0].text}</h1>
              <div className="flex flex-wrap gap-1.5 mt-1 sm:mt-0">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-natural-bg text-natural-primary uppercase border border-natural-border-light">Patient Representative</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#fdfcf8] text-natural-primary border border-natural-border flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> HIPAA Compliant Session
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-1 mt-2 text-xs text-natural-secondary font-medium">
              <div><span className="text-natural-secondary/60">DOB:</span> 1978-08-14 (Age 47)</div>
              <div><span className="text-natural-secondary/60">Gender:</span> Male</div>
              <div><span className="text-natural-secondary/60">MRN:</span> VEST-78281</div>
              <div><span className="text-natural-secondary/60">Insurance:</span> BCBS of NY</div>
            </div>
          </div>
        </div>

        {/* Dynamic Compliance Gauge */}
        <div className="flex items-center gap-4 bg-[#fdfcf8] border border-natural-border rounded-2xl p-3 md:p-4 self-stretch md:self-auto min-w-[200px]">
          <div className="relative h-12 w-12 flex items-center justify-center">
            {/* SVG Progress Circle in Natural Tones theme */}
            <svg className="absolute inset-0 h-12 w-12 transform -rotate-90">
              <circle cx="24" cy="24" r="20" stroke="#f5f5f0" strokeWidth="4" fill="transparent" />
              <circle cx="24" cy="24" r="20" stroke="#5a5a40" strokeWidth="4" fill="transparent"
                strokeDasharray={`${2 * Math.PI * 20}`}
                strokeDashoffset={`${2 * Math.PI * 20 * (1 - complianceRate / 100)}`}
              />
            </svg>
            <span className="text-xs font-extrabold text-natural-primary font-mono">{complianceRate}%</span>
          </div>
          <div>
            <p className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider">HEDIS Compliance</p>
            <p className="text-xs font-bold text-natural-primary">{compliantCount} of {totalGapsCount} Gaps Resolved</p>
          </div>
        </div>
      </div>

      {/* Beluma Health Live Ingestion Gateway Status Alert Banner */}
      <div className="bg-[#fcfcf0] rounded-3xl border border-natural-border p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 bg-natural-primary/10 border border-natural-border rounded-xl flex items-center justify-center text-natural-primary shrink-0">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-natural-primary uppercase tracking-wider font-sans">Beluma Health Live Ingestion Gateway</h4>
            <p className="text-[11px] text-natural-secondary leading-relaxed mt-0.5 font-normal">
              Unified medical portal synchronized via the Beluma open-source Fasten Health & Wearable EHR gateway.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 self-stretch md:self-auto justify-end">
          <button
            onClick={onNavigateToConnect}
            className="px-4 py-2 bg-natural-primary hover:bg-[#40402e] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm select-none cursor-pointer border border-transparent"
          >
            Launch Live EHR Connector
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Vitals Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric Card 1: HbA1c */}
        <div className="bg-white rounded-2xl border border-natural-border p-5 shadow-sm flex flex-col justify-between hover:border-natural-primary/50 hover:shadow-md transition-all duration-300">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider">HbA1c Glycemic Index</span>
              <h3 className="text-3xl font-extrabold font-mono text-[#5a5a40]">{a1cValue}</h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#fdfcf8] border border-natural-border flex items-center justify-center text-natural-primary">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-natural-border-light flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-lg">Target: &lt; 7.0%</span>
            {a1cTrend && (
              <span className={`text-xs flex items-center gap-1 font-semibold ${a1cTrend.isGood ? "text-emerald-700" : "text-amber-700"}`}>
                <TrendingUp className={`h-3 w-3 ${a1cTrend.isGood ? "rotate-180" : ""}`} />
                {a1cTrend.value}% {a1cTrend.direction === "improving" ? "lower" : "higher"}
              </span>
            )}
          </div>
        </div>

        {/* Metric Card 2: Blood Pressure */}
        <div className="bg-white rounded-2xl border border-natural-border p-5 shadow-sm flex flex-col justify-between hover:border-natural-primary/50 hover:shadow-md transition-all duration-300">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider">Blood Pressure Panel</span>
              <h3 className="text-3xl font-extrabold font-mono text-[#5a5a40]">{bpValue}</h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#fdfcf8] border border-natural-border flex items-center justify-center text-natural-primary">
              <Heart className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-natural-border-light flex items-center justify-between">
            <span className="text-[11px] font-semibold text-natural-primary bg-natural-bg px-2 py-0.5 rounded-lg border border-natural-border">Target: &lt; 130/80</span>
            {bpTrend && (
              <span className={`text-xs flex items-center gap-1 font-semibold ${bpTrend.isGood ? "text-emerald-700" : "text-amber-700"}`}>
                <TrendingUp className={`h-3 w-3 ${bpTrend.isGood ? "rotate-180" : ""}`} />
                {bpTrend.value} mmHg {bpTrend.direction === "improving" ? "lower" : "higher"}
              </span>
            )}
          </div>
        </div>

        {/* Metric Card 3: LDL Cholesterol */}
        <div className="bg-white rounded-2xl border border-natural-border p-5 shadow-sm flex flex-col justify-between hover:border-natural-primary/50 hover:shadow-md transition-all duration-300">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-wider">LDL Lipoprotein (LDL-C)</span>
              <h3 className="text-3xl font-extrabold font-mono text-[#5a5a40]">{ldlValue}</h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#fdfcf8] border border-natural-border flex items-center justify-center text-natural-primary">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-natural-border-light flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg">Target: &lt; 100 mg/dL</span>
            {ldlTrend && (
              <span className={`text-xs flex items-center gap-1 font-semibold ${ldlTrend.isGood ? "text-emerald-700" : "text-amber-700"}`}>
                <TrendingUp className={`h-3 w-3 ${ldlTrend.isGood ? "rotate-180" : ""}`} />
                {ldlTrend.value} mg/dL {ldlTrend.direction === "improving" ? "lower" : "higher"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Core Gaps & Care Plan split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: HEDIS Care Gaps */}
        <div className="bg-white rounded-3xl border border-natural-border shadow-sm lg:col-span-2 overflow-hidden">
          <div className="px-6 py-5 border-b border-natural-border-light flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#fdfcf8]/50">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-natural-primary" />
              <h2 className="text-base font-bold font-serif italic text-natural-primary">Active HEDIS Preventive Care Gaps</h2>
            </div>
            <span className="px-2.5 py-1 bg-natural-primary text-white font-bold rounded-lg text-[10px] uppercase tracking-wider">
              Quality Action Items
            </span>
          </div>

          <div className="divide-y divide-natural-border-light">
            {careGaps.map((gap) => (
              <div key={gap.id} className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-natural-bg/20 transition-all">
                <div className="space-y-1 md:max-w-[70%]">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${gap.status === 'Compliant' ? 'bg-emerald-600' : 'bg-amber-600 animate-pulse'}`} />
                    <h4 className="font-bold text-natural-dark text-sm">{gap.name}</h4>
                    <span className="px-2 py-0.5 bg-natural-bg border border-natural-border text-natural-primary font-mono text-[9px] rounded-lg font-semibold uppercase tracking-wider">{gap.hedisCode}</span>
                  </div>
                  <p className="text-xs text-natural-secondary leading-relaxed font-normal">{gap.description}</p>
                  <p className="text-[11px] text-natural-primary/80 italic mt-1 bg-[#fdfcf8] p-2 rounded-lg border border-natural-border-light">
                    <strong className="text-natural-primary font-bold">Clinician Guidance:</strong> {gap.reason}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-stretch md:self-auto justify-between md:justify-end border-t border-natural-border-light md:border-0 pt-3 md:pt-0">
                  <div className="text-right">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase inline-block ${
                      gap.status === 'Compliant' 
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                        : 'bg-amber-50 text-amber-800 border border-amber-100'
                    }`}>
                      {gap.status}
                    </span>
                    {gap.dueDate && (
                      <p className="text-[10px] text-natural-secondary mt-1">Due: {gap.dueDate}</p>
                    )}
                  </div>

                  {gap.status !== 'Compliant' && (
                    <button
                      onClick={() => onResolveGap(gap.recommendedSpecialty)}
                      className="px-3 py-1.5 rounded-xl border border-natural-primary bg-natural-primary text-white hover:bg-[#40402e] font-bold text-xs transition duration-200 flex items-center gap-1 shadow-sm cursor-pointer"
                    >
                      Resolve Gap
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Column: Care Plan & Active Medications */}
        <div className="space-y-6">
          
          {/* Active Care Plan Card */}
          <div className="bg-white rounded-3xl border border-natural-border shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Stethoscope className="h-5 w-5 text-natural-primary" />
              <h3 className="text-sm font-bold text-natural-primary font-sans uppercase tracking-wider">Plan Progress</h3>
            </div>
            
            <p className="text-xs text-natural-secondary leading-relaxed mb-4">
              {carePlan.description}
            </p>

            <div className="space-y-2">
              {carePlan.activity?.map((act, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl border border-natural-border-light bg-[#fdfcf8] text-xs text-natural-dark">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${
                      act.detail.status === "completed" ? "bg-emerald-600" : "bg-amber-500"
                    }`} />
                    <span className="font-semibold text-natural-dark leading-tight">{act.detail.code.text}</span>
                  </div>
                  <span className="text-[9px] font-bold text-natural-secondary tracking-wider uppercase">{act.detail.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Active Appointments Card */}
          <div className="bg-white rounded-3xl border border-natural-border shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-natural-primary" />
                <h3 className="text-sm font-bold text-natural-primary font-sans uppercase tracking-wider">Scheduled</h3>
              </div>
            </div>

            {openAppointments.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-natural-border rounded-2xl bg-natural-bg/20">
                <Calendar className="h-6 w-6 text-natural-secondary/40 mx-auto mb-2" />
                <p className="text-xs text-natural-secondary">No scheduled appointments.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {openAppointments.map((app: any) => {
                  const practitionerName = app.participant.find((p: any) => p.actor.reference.includes("Practitioner"))?.actor.display || "Clinician";
                  const startLocal = new Date(app.start).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={app.id} className="p-3 bg-natural-bg/40 rounded-xl border border-natural-border-light flex items-start gap-3">
                      <div className="h-8 w-8 rounded-lg bg-[#5a5a40]/10 flex items-center justify-center text-natural-primary flex-shrink-0 text-[10px] font-bold">
                        EHR
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-natural-primary leading-tight">{practitionerName}</h4>
                        <p className="text-[11px] text-natural-secondary leading-normal">{app.description}</p>
                        <p className="text-[10px] text-natural-primary font-bold mt-1 font-mono bg-white inline-block px-1.5 py-0.5 rounded border border-natural-border-light">{startLocal}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

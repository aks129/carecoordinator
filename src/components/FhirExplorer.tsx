import React, { useState } from "react";
import { Dna, Clipboard, Check, Filter, Layers, ChevronRight, Code } from "lucide-react";

interface FhirExplorerProps {
  patient: any;
  conditions: any[];
  observations: any[];
  immunizations: any[];
  carePlan: any;
  appointments: any[];
  practitioners: any[];
}

export default function FhirExplorer({
  patient,
  conditions,
  observations,
  immunizations,
  carePlan,
  appointments,
  practitioners
}: FhirExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Patient");
  const [copied, setCopied] = useState(false);

  const getCategorizedData = () => {
    switch (selectedCategory) {
      case "Patient":
        return patient;
      case "Practitioner":
        return practitioners;
      case "Condition":
        return conditions;
      case "Observation":
        return observations;
      case "Immunization":
        return immunizations;
      case "CarePlan":
        return carePlan;
      case "Appointment":
        return appointments;
      default:
        return patient;
    }
  };

  const handleCopy = () => {
    const dataString = JSON.stringify(getCategorizedData(), null, 2);
    navigator.clipboard.writeText(dataString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const categories = [
    { name: "Patient", count: 1, type: "Demographics" },
    { name: "Practitioner", count: practitioners.length, type: "Care Team" },
    { name: "Condition", count: conditions.length, type: "Diagnoses" },
    { name: "Observation", count: observations.length, type: "Vitals & Labs" },
    { name: "Immunization", count: immunizations.length, type: "Vaccines" },
    { name: "CarePlan", count: 1, type: "Interventions" },
    { name: "Appointment", count: appointments.length, type: "Visits" }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 bg-white rounded-3xl border border-natural-border shadow-sm p-6 h-[calc(100vh-14rem)] overflow-hidden">
      
      {/* Category Sidebar Selector */}
      <div className="lg:col-span-1 border-r border-[#ecece0] pr-4 space-y-4 flex flex-col h-full overflow-y-auto">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Dna className="h-5 w-5 text-natural-primary" />
            <h3 className="font-bold text-natural-primary text-base font-serif italic">FHIR Resources</h3>
          </div>
          <p className="text-[11px] text-natural-secondary">HL7 FHIR JSON database mapping portal.</p>
        </div>

        <div className="space-y-1.5 flex-1 select-none">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setSelectedCategory(cat.name)}
              className={`w-full flex items-center justify-between p-3 rounded-2xl text-left border transition duration-150 cursor-pointer ${
                selectedCategory === cat.name
                  ? "bg-natural-primary border-natural-primary text-white shadow-sm"
                  : "bg-[#fdfcf8] border-natural-border-light text-natural-secondary hover:bg-natural-bg/30 hover:border-natural-border"
              }`}
            >
              <div className="space-y-0.5">
                <p className="text-xs font-bold leading-tight">{cat.name}</p>
                <p className={`text-[9px] font-extrabold uppercase ${selectedCategory === cat.name ? "text-natural-bg/90" : "text-natural-secondary"}`}>
                  {cat.type}
                </p>
              </div>
              <span className={`px-2 py-0.5 font-bold rounded-lg font-mono text-[10px] ${
                selectedCategory === cat.name ? "bg-[#40402e] text-[#f7f5eb]" : "bg-natural-bg/50 border border-natural-border-light text-natural-primary"
              }`}>
                {cat.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Code Viewer View Area */}
      <div className="lg:col-span-3 flex flex-col h-full overflow-hidden">
        
        {/* Code Bar Controls */}
        <div className="flex items-center justify-between pb-3 border-b border-natural-border-light mb-4 bg-white">
          <div className="flex items-center gap-2">
            <Code className="h-4.5 w-4.5 text-natural-primary" />
            <span className="text-xs font-bold text-natural-dark uppercase tracking-wider">{selectedCategory} Schema Payload</span>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-natural-border text-natural-primary hover:bg-[#fdfcf8] text-xs font-bold select-none transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied JSON
              </>
            ) : (
              <>
                <Clipboard className="h-3.5 w-3.5" />
                Copy JSON
              </>
            )}
          </button>
        </div>

        {/* JSON Sandbox Area */}
        <div className="flex-1 overflow-auto bg-[#1e1e17] border border-[#2b2b1e] rounded-2xl p-5 shadow-inner">
          <pre className="text-xs font-mono text-[#e6e4cf] leading-relaxed font-medium selection:bg-[#40402e] selection:text-white">
            {JSON.stringify(getCategorizedData(), null, 2)}
          </pre>
        </div>
      </div>

    </div>
  );
}

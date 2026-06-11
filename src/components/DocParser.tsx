import React, { useState } from "react";
import { 
  UploadCloud, 
  FileText, 
  CheckCircle, 
  Sparkles, 
  Grid, 
  HelpCircle, 
  Dna, 
  Loader, 
  RefreshCw,
  Award
} from "lucide-react";
import { MedicalDocument } from "../types";

interface DocParserProps {
  documents: MedicalDocument[];
  onUploadDocument: (fileName: string, fileType: string, base64Data: string) => Promise<{ success: boolean; document?: any }>;
}

export default function DocParser({ documents, onUploadDocument }: DocParserProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"history" | "upload">("upload");

  // Sample medical document presets to make it easy to test
  const reportPresets = [
    {
      title: "Ophthalmology Retina Report (June 2026)",
      fileName: "Dilated_Retina_Report_06_2026.txt",
      fileType: "text/plain",
      desc: "Resolves Diabetic Retinal Eye Exam Care Gap",
      body: "Westside Vision Center\nPatient: Eugene Vestel (DOB: 1978-08-14)\nDate of Exam: 2026-06-01\nClinical Procedure: Dilated Binocular Retinal Examination\nFindings: Negative for retinopathy. Normal macula, normal retinal vasculature structure. Intact optic disk. No diabetic retinopathy lesions detected. Recommendation: Check again in 12 months."
    },
    {
      title: "Midtown Cardiology Labs (lipid progress)",
      fileName: "LDL_Panel_Sheet_05_2026.txt",
      fileType: "text/plain",
      desc: "Refreshes Lipid Panel observations with better LDL levels",
      body: "Midtown Cardiac Group\nPatient Eugene Vestel\nLab Date: 2026-05-18\nOrder Item: Lipid Profile Panel with Reflex LDL-C\nResults:\nTotal Cholesterol: 165 mg/dL\nLDL-C (Calculated): 82 mg/dL\nHDL-C: 48 mg/dL\nTriglycerides: 140 mg/dL\nClinician Notes: Excellent lipid panel compliance. LDL-C has decreased from prior 125, showing superb response to Atorvastatin 20mg daily dose."
    },
    {
      title: "Seasonal Vaccination Card (Flu shot)",
      fileName: "Flu_Booster_Receipt_10_2025.txt",
      fileType: "text/plain",
      desc: "Resolves Autumn seasonal Influenza immunization gap",
      body: "Manhattan Family Medicine\nPatient Identifier: Eugene Vestel\nService Date: 2025-10-18\nClinical Service: Administration of seasonal influenza inactivated trivalent vaccine, preservative-free. NDC: 49281-0422-50. Dosage: 0.5 mL IM left deltoid. Administered by Aris Sclavenitis, MD."
    }
  ];

  const triggerUpload = async (preset: typeof reportPresets[0]) => {
    setIsUploading(true);
    setProgressMessage(`Reading file: ${preset.fileName}...`);
    
    try {
      // Encode plaintext as base64 to leverage our full OCR routing
      const encoded = btoa(unescape(encodeURIComponent(preset.body)));
      setProgressMessage("AI OCR analyzing text structures & mapping FHIR variables...");
      
      const res = await onUploadDocument(preset.fileName, preset.fileType, encoded);
      if (res.success) {
        setProgressMessage("");
        setActiveTab("history");
      }
    } catch (err) {
      setProgressMessage("Parsing failure.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-natural-border shadow-sm h-[calc(100vh-14rem)] flex flex-col md:flex-row overflow-hidden">
      
      {/* Selector side panel */}
      <div className="md:w-1/3 border-r border-natural-border-light p-5 space-y-4 flex flex-col h-full overflow-y-auto bg-natural-bg/10">
        <div>
          <div className="flex items-center gap-1.5 mb-1.5 bg-natural-primary bg-opacity-10 border border-natural-border px-2 py-0.5 rounded-lg text-natural-primary w-fit text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="h-3 w-3" /> Gemini Cognitive OCR
          </div>
          <h3 className="font-bold text-natural-primary text-base font-serif italic">Clinical Doc Ingestion</h3>
          <p className="text-xs text-natural-secondary leading-normal mt-1">
            Accepts reports, vaccine card receipts, or diagnostic charts. Integrates values back into Eugene's live EHR.
          </p>
        </div>

        <div className="space-y-2 select-none flex-1">
          <button
            onClick={() => setActiveTab("upload")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-left cursor-pointer transition ${
              activeTab === "upload" ? "bg-natural-primary text-white shadow-sm" : "bg-white border border-natural-border-light text-natural-secondary hover:bg-natural-bg/40"
            }`}
          >
            Upload Presets Lab Report
          </button>
          
          <button
            onClick={() => setActiveTab("history")}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-left cursor-pointer transition ${
              activeTab === "history" ? "bg-natural-primary text-white shadow-sm" : "bg-white border border-natural-border-light text-natural-secondary hover:bg-natural-bg/40"
            }`}
          >
            EHR File Log History ({documents.length})
          </button>
        </div>
      </div>

      {/* Main Sandbox Area */}
      <div className="flex-1 p-6 h-full overflow-y-auto">
        {activeTab === "upload" ? (
          <div className="space-y-6">
            <div className="border border-dashed border-natural-border bg-natural-bg/25 rounded-2xl p-6 text-center space-y-4">
              <UploadCloud className="h-10 w-10 text-natural-primary/40 mx-auto" />
              <div>
                <p className="text-xs font-bold text-natural-dark">Drag/Drop clinical medical PDFs or image scans</p>
                <p className="text-[10px] text-natural-secondary mt-1">Supports txt, pdf, png up to 25MB. Files processed under HIPAA protocols.</p>
              </div>
            </div>

            {/* Test Presets list */}
            <div className="space-y-3">
              <div className="flex items-center gap-1">
                <HelpCircle className="h-4 w-4 text-natural-secondary" />
                <h4 className="font-extrabold text-[#7a7a60] text-[10px] uppercase tracking-wider">Quick Clinic Diagnostics Mock presets</h4>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {reportPresets.map((preset, idx) => (
                  <div
                    key={idx}
                    className="p-4 border border-natural-border-light rounded-2xl bg-white hover:border-natural-border shadow-xs hover:shadow-md transition duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-natural-primary shrink-0" />
                        <h5 className="font-bold text-natural-dark text-xs">{preset.title}</h5>
                      </div>
                      <p className="text-[11px] text-natural-secondary">{preset.desc}</p>
                      <pre className="font-mono text-[9px] text-natural-secondary text-left bg-natural-bg/30 p-2 rounded-lg border border-natural-border-light max-h-[60px] overflow-ellipsis overflow-hidden leading-tight">
                        {preset.body.substring(0, 160)}...
                      </pre>
                    </div>

                    <button
                      onClick={() => triggerUpload(preset)}
                      disabled={isUploading}
                      className="px-3.5 py-2 whitespace-nowrap bg-natural-primary hover:bg-[#40402e] disabled:opacity-50 font-bold rounded-xl text-white text-xs select-none shadow-xs cursor-pointer inline-flex items-center gap-1 shrink-0 self-start sm:self-auto"
                    >
                      {isUploading ? (
                        <>
                          <Loader className="h-3 w-3 animate-spin text-white opacity-80" /> Ingesting...
                        </>
                      ) : (
                        "OCR Ingest"
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {isUploading && (
              <div className="p-4 bg-natural-bg border border-natural-border rounded-xl flex items-center gap-3">
                <RefreshCw className="h-5 w-5 animate-spin text-natural-primary shrink-0" />
                <div>
                  <p className="text-xs font-bold text-natural-primary">Dynamic Synchronization in progress</p>
                  <p className="text-[11px] text-natural-secondary mt-0.5">{progressMessage}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* History tab */
          <div className="space-y-4">
            <h4 className="font-bold text-natural-primary text-sm pb-2 border-b border-natural-border-light font-serif italic">EHR Mapped Logs</h4>
            
            {documents.length === 0 ? (
              <p className="text-xs text-natural-secondary font-medium">No documents processed during this session.</p>
            ) : (
              <div className="space-y-4">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-5 border border-natural-border rounded-2xl bg-[#fdfcf8] shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                        <div>
                          <h5 className="font-bold text-natural-dark text-xs">{doc.fileName}</h5>
                          <p className="text-[10px] text-natural-secondary font-medium">Received at {new Date(doc.uploadedAt).toLocaleString()}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {doc.status}
                      </span>
                    </div>

                    <div className="p-3 bg-white border border-natural-border-light rounded-xl space-y-1">
                      <p className="text-natural-primary font-mono text-[9px] uppercase tracking-widest font-extrabold">AI OCR Diagnostic Clinical Summary</p>
                      <p className="text-xs text-natural-dark leading-relaxed font-normal italic">"{doc.summary}"</p>
                    </div>

                    {doc.extractedObservations && doc.extractedObservations.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[9px] font-extrabold text-[#7a7a60] uppercase tracking-wider">Identified Variables Injected in EHR</p>
                        <div className="flex flex-wrap gap-2">
                          {doc.extractedObservations.map((obs, oIdx) => (
                            <span key={oIdx} className="px-2.5 py-1 bg-white border border-natural-border-light rounded-lg font-bold text-[10px] text-natural-primary flex items-center gap-1 shadow-2xs">
                              <Dna className="h-3 w-3 text-natural-primary" />
                              <strong className="text-natural-dark font-normal">{obs.name}:</strong> {obs.value} ({obs.date})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}

import React, { useState } from "react";
import { 
  FileText, 
  Sparkles, 
  Check, 
  Printer, 
  Loader, 
  AlertCircle, 
  User, 
  Award,
  BookOpen,
  ArrowRight
} from "lucide-react";
import { FHIRPractitioner } from "../types";

interface FormFillerProps {
  practitioners: FHIRPractitioner[];
  onPrefillForm: (formType: "referral" | "intake", clinicianNotes: string, recipientId: string) => Promise<any>;
}

export default function FormFiller({ practitioners, onPrefillForm }: FormFillerProps) {
  const [formType, setFormType] = useState<"referral" | "intake">("referral");
  const [recipientId, setRecipientId] = useState<string>(
    practitioners.find(p => p.specialty.toLowerCase().includes("ophthalmology"))?.id || practitioners[0]?.id || ""
  );
  const [clinicianNotes, setClinicianNotes] = useState(
    "Check routine diabetic retinopathy symptoms. Patient exhibits an active HbA1c index of 7.2% and is compliant with Metformin, but has not completed retinal screening within standard HEDIS timelines."
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<any>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGeneratedData(null);
    try {
      const data = await onPrefillForm(formType, clinicianNotes, recipientId);
      setGeneratedData(data);
    } catch (err) {
      console.error("Failed to generate prefilled form files: ", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-white rounded-3xl border border-natural-border shadow-sm p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 print:border-0 print:p-0 print:shadow-none print:bg-white">
      
      {/* Parameters Panel (Left - column span 5) - hidden during print */}
      <div className="lg:col-span-11 xl:col-span-5 space-y-5 print:hidden">
        <div className="pb-3 border-b border-natural-border-light">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-natural-primary bg-opacity-10 text-natural-primary text-[10px] font-bold uppercase tracking-wider mb-2 border border-natural-border">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" /> EHR Automated Mapping
          </div>
          <h3 className="font-bold text-natural-primary text-base font-serif italic">Pre-fill Intake & Clinical Referral Forms</h3>
          <p className="text-xs text-natural-secondary leading-normal mt-1">
            Uses Gemini on the server-side to coordinate, map, and translate Eugene's FHIR record variables into fully populated electronic forms with clinical descriptions.
          </p>
        </div>

        {/* Form selection */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-extrabold text-[#7a7a60] uppercase tracking-wider">Select Administrative Template</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={() => {
                setFormType("referral");
                setClinicianNotes("Check routine diabetic retinopathy symptoms. Patient exhibits an active HbA1c index of 7.2% and is compliant with Metformin, but has not completed retinal screening within standard HEDIS timelines.");
              }}
              className={`py-3 px-4 text-xs font-bold rounded-xl border text-center transition cursor-pointer ${
                formType === "referral"
                  ? "bg-natural-bg border-natural-primary text-natural-primary font-extrabold shadow-sm"
                  : "bg-white border-natural-border-light text-natural-secondary hover:bg-natural-bg/30"
              }`}
            >
              Outpatient Referral
            </button>
            <button
              onClick={() => {
                setFormType("intake");
                setClinicianNotes("Patient checks in for comprehensive endocrinology assessment. Reports compliance with metformin and lisinopril medications. Denies active physical neural tingling.");
              }}
              className={`py-3 px-4 text-xs font-bold rounded-xl border text-center transition cursor-pointer ${
                formType === "intake"
                  ? "bg-natural-bg border-natural-primary text-natural-primary font-extrabold shadow-sm"
                  : "bg-white border-natural-border-light text-natural-secondary hover:bg-natural-bg/30"
              }`}
            >
              Admission Intake
            </button>
          </div>
        </div>

        {/* Recipient select (only for Referral form) */}
        {formType === "referral" && (
          <div className="space-y-1.5">
            <label className="text-[10px] font-extrabold text-[#7a7a60] uppercase tracking-wider">Recipient Practitioner Specialty</label>
            <select
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              className="w-full bg-natural-bg/40 border border-natural-border rounded-xl px-3 py-2.5 text-xs text-natural-dark outline-hidden focus:border-natural-primary"
            >
              {practitioners.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name.text} ({doc.specialty})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Custom notes box */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-extrabold text-[#7a7a60] uppercase tracking-wider">Clinician Narrative / Notes Context</label>
          <textarea
            value={clinicianNotes}
            onChange={(e) => setClinicianNotes(e.target.value)}
            rows={5}
            placeholder="Add relevant clinician context..."
            className="w-full border border-natural-border bg-white rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-hidden focus:border-natural-primary resize-none font-normal"
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-natural-primary hover:bg-[#40402e] disabled:opacity-40 text-white py-2.5 font-bold rounded-xl text-xs flex items-center justify-center gap-2 select-none h-11 transition shadow-sm cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader className="h-4 w-4 animate-spin text-white opacity-85" />
              Synthesizing EHR Data Mapping...
            </>
          ) : (
            "Generate Prefilled Form via AI"
          )}
        </button>
      </div>

      {/* Populated Document Preview Panel (Right - column span 7) */}
      <div className="lg:col-span-11 xl:col-span-7 border border-natural-border rounded-3xl p-6 shadow-sm min-h-[500px] flex flex-col justify-between bg-[#fdfcf8] print:border-0 print:p-0 print:shadow-none print:bg-white print:h-auto">
        
        {isGenerating ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 py-16">
            <Loader className="h-10 w-10 text-natural-primary animate-spin" />
            <div>
              <p className="text-xs font-bold text-natural-dark">Translating Patient HL7 FHIR records...</p>
              <p className="text-[10px] text-natural-secondary mt-1">Gemini is compiling active medication logs, demographics, and vitals trend indices.</p>
            </div>
          </div>
        ) : generatedData ? (
          <div className="space-y-5 flex-1 print:space-y-4">
            
            {/* Form Title bar */}
            <div className="flex items-center justify-between pb-3 border-b-2 border-natural-primary print:pb-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-natural-primary print:hidden" />
                <h4 className="font-bold font-serif italic text-natural-primary text-sm uppercase tracking-wider">
                  {formType === "referral" ? "HIPAA Outpatient Clinical Referral Report" : "Clinical Admissions Intake Checklist"}
                </h4>
              </div>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-natural-border text-xs font-bold text-natural-primary hover:bg-natural-bg/50 shrink-0 shadow-2xs cursor-pointer print:hidden select-none"
              >
                <Printer className="h-3.5 w-3.5" /> Print / PDF
              </button>
            </div>

            {/* Mapped clinical spreadsheet layout */}
            <div className="bg-white border border-natural-border-light p-6 rounded-2xl space-y-4 print:border-0 print:p-0">
              
              {/* Patient Identifiers Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-natural-border-light pb-3">
                <div className="text-[11px] leading-relaxed">
                  <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Patient Demographics</p>
                  <p className="text-natural-dark font-extrabold font-serif text-xs my-0.5">Name: {generatedData.patientName}</p>
                  <p className="text-natural-dark">DOB: {generatedData.patientDOB}</p>
                  {generatedData.patientGender && <p className="text-natural-dark">Gender: {generatedData.patientGender}</p>}
                  <p className="text-natural-dark">Phone: {generatedData.patientPhone}</p>
                </div>
                
                <div className="text-[11px] leading-relaxed">
                  <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">EHR Credentials</p>
                  <p className="text-natural-dark">Address: {generatedData.patientAddress}</p>
                  <p className="text-natural-primary font-bold">Insurance: {generatedData.patientInsurance || "BCBS NY Policy BCB-7728198"}</p>
                  <p className="text-natural-secondary italic mt-0.5">Date Mapped: {generatedData.dateCreated}</p>
                </div>
              </div>

              {/* Specific template blocks */}
              {formType === "referral" ? (
                <div className="space-y-3 text-[11px] leading-relaxed">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Referring Clinician</p>
                      <p className="text-natural-primary font-bold font-serif">{generatedData.referringProvider}</p>
                    </div>
                    <div>
                      <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Receiving Specialist</p>
                      <p className="text-natural-primary font-bold font-serif">{generatedData.receivingProvider}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Reason for Referral</p>
                    <p className="text-natural-dark font-semibold text-xs leading-relaxed">{generatedData.reasonForReferral}</p>
                  </div>

                  <div>
                    <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Clinical Core Summary</p>
                    <p className="text-natural-dark bg-[#fdfcf8] p-3 rounded-xl border border-natural-border-light leading-relaxed font-normal italic">
                      {generatedData.clinicalSummary}
                    </p>
                  </div>
                </div>
              ) : (
                /* Intake Form specific */
                <div className="space-y-3 text-[11px] leading-relaxed">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Emergency Contact</p>
                      <p className="text-natural-primary font-bold">
                        {generatedData.emergencyContact?.name} ({generatedData.emergencyContact?.relationship})
                      </p>
                      <p className="text-natural-dark">{generatedData.emergencyContact?.phone}</p>
                    </div>
                    <div>
                      <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Clinical Sensitivities</p>
                      <p className="text-rose-800 font-bold bg-rose-50 border border-rose-100 px-2 py-0.5 rounded inline-block">NKDA (No Known Drug Allergies)</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Current Clinical Symptomatology Index</p>
                    <p className="text-natural-dark">{generatedData.currentSymptoms}</p>
                  </div>

                  <div>
                    <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px]">Diagnoses & Medical History Mapped</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {generatedData.pastMedicalHistory?.map((hist: string, index: number) => (
                        <span key={index} className="px-2 py-0.5 bg-natural-bg/50 border border-natural-border-light rounded-lg font-bold text-[10px] text-natural-primary">
                          {hist}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Medication Dossier (Shared) */}
              <div className="border-t border-natural-border-light pt-3">
                <p className="text-natural-secondary font-bold uppercase tracking-wide text-[9px] mb-1.5">Active Pharmacological Grid</p>
                
                {formType === "referral" ? (
                  <div className="flex flex-wrap gap-1">
                    {generatedData.medicationsList?.map((med: string, mIdx: number) => (
                      <span key={mIdx} className="px-2.5 py-1 bg-[#fdfcf8] border border-natural-border-light rounded-xl text-natural-dark font-semibold text-[10px]">
                        💊 {med}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {generatedData.activeMedications?.map((med: any, mIdx: number) => (
                      <div key={mIdx} className="flex justify-between p-2 rounded-xl bg-natural-bg/30 border border-natural-border-light text-[11px] leading-tight">
                        <span className="font-extrabold text-natural-dark">💊 {med.name}</span>
                        <span className="text-natural-secondary font-medium">Dosage: {med.dosage} ({med.frequency})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Diagnostic signature stamping placeholder */}
              <div className="pt-6 mt-4 border-t border-natural-border-light flex flex-col sm:flex-row justify-between text-[10px] font-bold text-natural-secondary uppercase tracking-widest leading-none gap-4">
                <div className="space-y-4">
                  <p>Authorized E-Signature Stamp</p>
                  <p className="text-natural-primary font-mono text-[9px] lowercase font-semibold bg-natural-bg/40 px-2 py-1 rounded inline-block">secured::eugene_representative_ai::digital_token_signed</p>
                </div>
                <div className="space-y-6 border-t border-natural-border pt-2 w-[160px] text-center">
                  <p>Physician Signature Line</p>
                </div>
              </div>

            </div>

          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 py-16 text-natural-secondary/70">
            <BookOpen className="h-10 w-10 text-natural-secondary/40" />
            <div>
              <p className="text-xs font-bold text-natural-dark">Administrative Pre-fill Canvas</p>
              <p className="text-[10px] text-natural-secondary mt-1">Configure clinicians narrative details on the left, then click Generate to map coordinates.</p>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}

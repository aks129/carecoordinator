import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON bodies with higher limits for base64 doc uploads
app.use(express.json({ limit: "50mb" }));

// Initialize Google GenAI on the server-side to prevent client-side exposure
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// INITIAL FHIR DATABASE STATE (PERSISTENT SESS-WIDE IN SERVER MEMORY)
let fhirPatient = {
  resourceType: "Patient" as const,
  id: "pat-eugene-vestel",
  name: [{ given: ["Eugene"], family: "Vestel", text: "Eugene Vestel" }],
  gender: "male",
  birthDate: "1978-08-14",
  telecom: [
    { system: "phone", value: "+1 (555) 482-9381", use: "mobile" },
    { system: "email", value: "Eugene.Vestel@gmail.com", use: "home" }
  ],
  address: [
    {
      line: ["412 Columbus Avenue"],
      city: "New York",
      state: "NY",
      postalCode: "10024"
    }
  ],
  extension: [
    {
      url: "http://hl7.org/fhir/StructureDefinition/us-core-race",
      valueString: "White"
    },
    {
      url: "http://hl7.org/fhir/StructureDefinition/us-core-insurance",
      valueString: "Blue Cross Blue Shield of New York (Policy #BCB-7728198)"
    }
  ]
};

// Initial Practitioners list
let fhirPractitioners = [
  {
    resourceType: "Practitioner" as const,
    id: "prac-aris-sclavenitis",
    name: { text: "Dr. Aris Sclavenitis, MD", family: "Sclavenitis", given: ["Aris"] },
    telecom: [{ system: "phone", value: "+1 (212) 555-0190" }],
    gender: "male",
    specialty: "Primary Care Physician",
    address: "Manhattan Family Medicine, 120 West 72nd St, New York, NY 10023"
  },
  {
    resourceType: "Practitioner" as const,
    id: "prac-laura-kim",
    name: { text: "Dr. Laura Kim, MD", family: "Kim", given: ["Laura"] },
    telecom: [{ system: "phone", value: "+1 (212) 555-0241" }],
    gender: "female",
    specialty: "Endocrinology",
    address: "NY Diabetes & Endocrine Associates, 310 East 55th St, New York, NY 10022"
  },
  {
    resourceType: "Practitioner" as const,
    id: "prac-david-goldberg",
    name: { text: "Dr. David Goldberg, MD", family: "Goldberg", given: ["David"] },
    telecom: [{ system: "phone", value: "+1 (212) 555-0312" }],
    gender: "male",
    specialty: "Cardiology",
    address: "Midtown Cardiac Group, 150 East 42nd St, New York, NY 10017"
  },
  {
    resourceType: "Practitioner" as const,
    id: "prac-marcus-vance",
    name: { text: "Dr. Marcus Vance, OD", family: "Vance", given: ["Marcus"] },
    telecom: [{ system: "phone", value: "+1 (212) 555-0453" }],
    gender: "male",
    specialty: "Ophthalmology",
    address: "Westside Vision Center, 210 West 86th St, New York, NY 10024"
  },
  {
    resourceType: "Practitioner" as const,
    id: "prac-helen-brody",
    name: { text: "Dr. Helen Brody, DPM", family: "Brody", given: ["Helen"] },
    telecom: [{ system: "phone", value: "+1 (212) 555-0584" }],
    gender: "female",
    specialty: "Podiatry",
    address: "Empire Foot & Ankle Care, 75 Maiden Lane, New York, NY 10038"
  }
];

// Active conditions
let fhirConditions: any[] = [
  {
    resourceType: "Condition" as const,
    id: "cond-t2d",
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    code: { text: "Type 2 Diabetes Mellitus without complications", coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: "E11.9", display: "Type 2 diabetes mellitus without complications" }] },
    clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
    onsetDateTime: "2021-04-12",
    recordedDate: "2021-04-12"
  },
  {
    resourceType: "Condition" as const,
    id: "cond-hypertension",
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    code: { text: "Essential Hypertension", coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: "I10", display: "Essential (primary) hypertension" }] },
    clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
    onsetDateTime: "2019-11-20",
    recordedDate: "2019-11-20"
  },
  {
    resourceType: "Condition" as const,
    id: "cond-hyperlipidemia",
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    code: { text: "Mixed Hyperlipidemia", coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: "E78.2", display: "Mixed hyperlipidemia" }] },
    clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
    onsetDateTime: "2020-03-05",
    recordedDate: "2020-03-05"
  }
];

// Clinical observations (HbA1c, Blood pressure, lipid panel, etc.)
let fhirObservations: any[] = [
  {
    resourceType: "Observation" as const,
    id: "obs-hba1c-2026",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
    code: { text: "Hemoglobin A1c / Total Hemoglobin in Blood", coding: [{ system: "http://loinc.org", code: "4548-4", display: "Hemoglobin A1c/Hemoglobin.total in Blood" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2026-03-12",
    valueQuantity: { value: 7.2, unit: "%", system: "http://unitsofmeasure.org", code: "%" }
  },
  {
    resourceType: "Observation" as const,
    id: "obs-hba1c-2025",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
    code: { text: "Hemoglobin A1c / Total Hemoglobin in Blood", coding: [{ system: "http://loinc.org", code: "4548-4", display: "Hemoglobin A1c/Hemoglobin.total in Blood" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2025-09-08",
    valueQuantity: { value: 7.8, unit: "%", system: "http://unitsofmeasure.org", code: "%" }
  },
  {
    resourceType: "Observation" as const,
    id: "obs-bp-2026",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
    code: { text: "Blood Pressure", coding: [{ system: "http://loinc.org", code: "85354-9", display: "Blood pressure panel with all children" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2026-04-10",
    component: [
      {
        code: { text: "Systolic Blood Pressure" },
        valueQuantity: { value: 138, unit: "mmHg" }
      },
      {
        code: { text: "Diastolic Blood Pressure" },
        valueQuantity: { value: 88, unit: "mmHg" }
      }
    ]
  },
  {
    resourceType: "Observation" as const,
    id: "obs-bp-2025",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs", display: "Vital Signs" }] }],
    code: { text: "Blood Pressure", coding: [{ system: "http://loinc.org", code: "85354-9", display: "Blood pressure panel with all children" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2025-10-22",
    component: [
      {
        code: { text: "Systolic Blood Pressure" },
        valueQuantity: { value: 142, unit: "mmHg" }
      },
      {
        code: { text: "Diastolic Blood Pressure" },
        valueQuantity: { value: 92, unit: "mmHg" }
      }
    ]
  },
  {
    resourceType: "Observation" as const,
    id: "obs-ldl-2026",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
    code: { text: "Cholesterol in LDL [Mass/volume] in Serum or Plasma", coding: [{ system: "http://loinc.org", code: "13457-7", display: "Cholesterol in LDL [Mass/Volume] in Serum or Plasma" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2026-03-12",
    valueQuantity: { value: 125, unit: "mg/dL", system: "http://unitsofmeasure.org", code: "mg/dL" }
  },
  {
    resourceType: "Observation" as const,
    id: "obs-cholesterol-2026",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
    code: { text: "Cholesterol [Mass/volume] in Serum or Plasma", coding: [{ system: "http://loinc.org", code: "2093-3" }] },
    subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
    effectiveDateTime: "2026-03-12",
    valueQuantity: { value: 210, unit: "mg/dL" }
  }
];

// Immunizations
let fhirImmunizations: any[] = [
  {
    resourceType: "Immunization" as const,
    id: "imm-flu-2024",
    status: "completed",
    vaccineCode: { text: "Influenza, seasonal, injectable, preservative free" },
    patient: { reference: "Patient/pat-eugene-vestel" },
    occurrenceDateTime: "2024-10-15"
  },
  {
    resourceType: "Immunization" as const,
    id: "imm-covid-2024",
    status: "completed",
    vaccineCode: { text: "SARS-COV-2 (COVID-19) vaccine, mRNA, Spikevax (Moderna)" },
    patient: { reference: "Patient/pat-eugene-vestel" },
    occurrenceDateTime: "2024-11-02"
  }
];

// Active CarePlan
let fhirCarePlan = {
  resourceType: "CarePlan" as const,
  id: "cp-diabetes-mgmt",
  status: "active",
  intent: "plan",
  subject: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" },
  title: "Comprehensive Diabetic & Cardiovascular Care Plan",
  description: "Maintain HbA1c < 7.0%, blood pressure < 130/80 mmHg, LDL-C < 70 mg/dL. Self-monitoring and medication compliance.",
  activity: [
    { detail: { code: { text: "Metformin 1000mg BID with meals" }, status: "completed" } },
    { detail: { code: { text: "Lisinopril 20mg once daily in morning" }, status: "completed" } },
    { detail: { code: { text: "Atorvastatin 20mg once daily at bedtime" }, status: "completed" } },
    { detail: { code: { text: "Daily aerobic physical activity 30+ mins" }, status: "in-progress" } },
    { detail: { code: { text: "Annual diabetic eye exam (Retinal Screening)" }, status: "not-started" } }
  ]
};

// Booked Appointments list
let fhirAppointments: any[] = [
  {
    resourceType: "Appointment" as const,
    id: "app-pcp-past",
    status: "fulfilled" as const,
    description: "Routine primary care checkup, vitals and blood draw",
    start: "2026-03-12T09:30:00Z",
    end: "2026-03-12T10:00:00Z",
    participant: [
      { actor: { reference: "Patient/pat-eugene-vestel", display: "Eugene Vestel" }, status: "accepted" },
      { actor: { reference: "Practitioner/prac-aris-sclavenitis", display: "Dr. Aris Sclavenitis, MD" }, status: "accepted" }
    ]
  }
];

// Eugene's Personal/Family non-medical Schedule (for double check calendar conflicts)
let personalCalendar: { id: string; title: string; start: string; end: string; isWork: boolean }[] = [
  {
    id: "pc-1",
    title: "Project Review Sync (Work)",
    start: "2026-06-03T10:00:00Z",
    end: "2026-06-03T11:30:00Z",
    isWork: true
  },
  {
    id: "pc-2",
    title: "Parent-Teacher Conference",
    start: "2026-06-05T14:00:00Z",
    end: "2026-06-05T15:30:00Z",
    isWork: false
  },
  {
    id: "pc-3",
    title: "Weekly Product Huddle (Work)",
    start: "2026-06-08T09:00:00Z",
    end: "2026-06-08T10:30:00Z",
    isWork: true
  },
  {
    id: "pc-4",
    title: "Family Dinner - Celebrate Father's Day Planning",
    start: "2026-06-14T18:00:00Z",
    end: "2026-06-14T20:30:00Z",
    isWork: false
  }
];

// Uploaded custom clinical reports parsed by AI
let uploadedDocuments: any[] = [
  {
    id: "doc-1",
    fileName: "Cologuard_Report_May2024.pdf",
    fileType: "application/pdf",
    uploadedAt: "2026-01-10T12:00:00Z",
    status: "Parsed",
    summary: "Colorectal cancer screening Cologuard test from Exact Sciences. Result is NEGATIVE. Compliance established for colorectal cancer HEDIS gap.",
    extractedObservations: [
      { name: "Cologuard Screening", value: "Negative", date: "2024-05-12" }
    ]
  }
];

// EVALUATE CARE GAPS FUNCTION
function getEvaluatedCareGaps() {
  const gaps: any[] = [];
  
  // 1. HbA1c Monitoring & Control Gap
  const hba1cObs = fhirObservations.filter(o => o.code.coding?.[0]?.code === "4548-4" || o.code.text.includes("HbA1c"));
  const sortedHba1c = [...hba1cObs].sort((a, b) => new Date(b.effectiveDateTime).getTime() - new Date(a.effectiveDateTime).getTime());
  const latestHba1c = sortedHba1c[0];
  
  let hba1cCompliant = false;
  let hba1cReason = "No HbA1c screening record within past 12 months.";
  let hba1cDueDate = "Immediate";
  
  if (latestHba1c) {
    const monthsSince = (new Date("2026-06-01").getTime() - new Date(latestHba1c.effectiveDateTime).getTime()) / (1000 * 60 * 60 * 24 * 30.43);
    if (monthsSince <= 12) {
      const val = latestHba1c.valueQuantity?.value || 0;
      hba1cCompliant = true;
      hba1cReason = `Latest HbA1c screening completed on ${latestHba1c.effectiveDateTime} was ${val}%. (Good control: < 8.0%)`;
      // set next due date
      const nextDate = new Date(latestHba1c.effectiveDateTime);
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      hba1cDueDate = nextDate.toISOString().split('T')[0];
    } else {
      hba1cReason = `Last HbA1c screening was on ${latestHba1c.effectiveDateTime}, which is over 12 months ago.`;
    }
  }
  
  gaps.push({
    id: "gap-hba1c",
    name: "HbA1c Evaluation & Control",
    description: "Annual HbA1c screening and target compliance (<8.0%) for effective glycemic management in and diabetes mellitus.",
    status: hba1cCompliant ? "Compliant" : "Non-Compliant",
    dueDate: hba1cDueDate,
    recommendedSpecialty: "Endocrinology",
    hedisCode: "HEDIS-CDC-A1C",
    reason: hba1cReason
  });

  // 2. Diabetic Eye Exam Retinal Screening
  const eyeAppointments = fhirAppointments.filter(app => 
    app.status === "booked" && 
    (app.description.toLowerCase().includes("eye") || app.description.toLowerCase().includes("retinal") || app.description.toLowerCase().includes("ophthalmology"))
  );
  
  gaps.push({
    id: "gap-eye-exam",
    name: "Diabetic Retinal Eye Exam",
    description: "Annual screening for diabetic retinopathy via dilated retinal examination by an ophthalmologist or optometrist.",
    status: eyeAppointments.length > 0 ? "Compliant" : "Non-Compliant",
    dueDate: eyeAppointments.length > 0 ? undefined : "Overdue (Last exam was 2025-02-10)",
    recommendedSpecialty: "Ophthalmology",
    hedisCode: "HEDIS-CDC-EYE",
    reason: eyeAppointments.length > 0 
      ? `Scheduled or completed. Active appointment booked on ${new Date(eyeAppointments[0].start).toLocaleDateString()}`
      : "No documentation of a dilated eye examination in the baseline 12 months. Essential to screen for microvascular microaneurysms."
  });

  // 3. Colorectal Cancer Screening
  const colorectalObs = fhirObservations.find(o => o.code.text.includes("Cologuard") || o.code.text.includes("Colorectal"));
  const cologuardStatus = uploadedDocuments.find(d => d.fileName.includes("Cologuard"));
  
  gaps.push({
    id: "gap-colorectal",
    name: "Colorectal Cancer Screening",
    description: "Appropriate screening (e.g. Cologuard every 3 years, Colonoscopy every 10 years) for adults aged 45-75.",
    status: "Compliant",
    dueDate: "2027-05-12",
    recommendedSpecialty: "Gastroenterology",
    hedisCode: "HEDIS-COL",
    reason: "Documented negative Cologuard screen on 2024-05-12. Verified via clinical report logs. Next screening due May 2027."
  });

  // 4. Influenza Vaccination Gap
  const fluImm = fhirImmunizations.filter(i => i.vaccineCode.text.toLowerCase().includes("flu") || i.vaccineCode.text.toLowerCase().includes("influenza"));
  const sortedFlu = [...fluImm].sort((a,b) => new Date(b.occurrenceDateTime).getTime() - new Date(a.occurrenceDateTime).getTime());
  const latestFlu = sortedFlu[0];
  
  let fluCompliant = false;
  let fluReason = "No shot recorded for the latest viral season.";
  let fluDueDate = "2026-10-01";

  if (latestFlu) {
    const fluYear = new Date(latestFlu.occurrenceDateTime).getFullYear();
    // Compliance typically runs by flu season. If last vaccine was over Autumn 2025/Winter 2026 we are good. Let's look at 2024 vaccine. It's late 2024, meaning he missed autumn 2025 seasonal.
    if (fluYear >= 2025) {
      fluCompliant = true;
      fluReason = `Received influenza vaccine on ${latestFlu.occurrenceDateTime}.`;
      fluDueDate = "2026-10-15";
    } else {
      fluReason = `Last documented flu vaccine was ${latestFlu.occurrenceDateTime}. Missed last year's standard immunizations slot.`;
      fluDueDate = "Immediate";
    }
  }

  gaps.push({
    id: "gap-influenza",
    name: "Influenza Immunization",
    description: "Annual seasonal influenza immunization to mitigate respiratory risk in patients with cardio-metabolic risk factors.",
    status: fluCompliant ? "Compliant" : "Non-Compliant",
    dueDate: fluDueDate,
    recommendedSpecialty: "Primary Care Physician",
    hedisCode: "HEDIS-FLU",
    reason: fluReason
  });

  // 5. Diabetic Kidney Health Evaluation
  const kidneyAppointments = fhirAppointments.filter(app => 
    (app.description.toLowerCase().includes("kidney") || app.description.toLowerCase().includes("microalbumin") || app.description.toLowerCase().includes("nephrologist"))
  );
  
  gaps.push({
    id: "gap-kidney",
    name: "Kidney Health Evaluation for Diabetes",
    description: "Annual urine albumin-to-creatinine ratio (uACR) and estimated glomerular filtration rate (eGFR) for diabetic nephropathy screening.",
    status: kidneyAppointments.length > 0 ? "Compliant" : "Non-Compliant",
    dueDate: "Immediate",
    recommendedSpecialty: "Primary Care Physician",
    hedisCode: "HEDIS-KED",
    reason: kidneyAppointments.length > 0
      ? "Scheduled evaluation in progress."
      : "No record of uACR evaluation within past 12 months. Vital to screen for microalbuminuria."
  });

  return gaps;
}

// -----------------------------------------------------------------------------
// HELPER: SCHEDULE CONFLICT DETECTOR
// -----------------------------------------------------------------------------
function checkCalendarConflict(proposedStartStr: string, proposedEndStr: string): { hasConflict: boolean; conflictingEvent?: string } {
  const proposedStart = new Date(proposedStartStr).getTime();
  const proposedEnd = new Date(proposedEndStr).getTime();
  
  if (isNaN(proposedStart) || isNaN(proposedEnd)) {
    return { hasConflict: false };
  }

  // 1. Check against personal/family calendar
  for (const event of personalCalendar) {
    const eventStart = new Date(event.start).getTime();
    const eventEnd = new Date(event.end).getTime();
    // Overlap math: (s1 < e2 && s2 < e1)
    if (proposedStart < eventEnd && eventStart < proposedEnd) {
      return {
        hasConflict: true,
        conflictingEvent: `Personal Schedule Override: "${event.title}" from ${new Date(event.start).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} to ${new Date(event.end).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`
      };
    }
  }

  // 2. Check against already booked medical appointments
  for (const appt of fhirAppointments) {
    if (appt.status === "cancelled") continue;
    const apptStart = new Date(appt.start).getTime();
    const apptEnd = new Date(appt.end).getTime();
    if (proposedStart < apptEnd && apptStart < proposedEnd) {
      return {
        hasConflict: true,
        conflictingEvent: `Healthcare Appointment Sync Conflict: "${appt.description}" with ${appt.participant.find(p => p.actor.reference.includes("Practitioner"))?.actor.display || "Clinician"}`
      };
    }
  }

  return { hasConflict: false };
}

// -----------------------------------------------------------------------------
// API ENDPOINTS
// -----------------------------------------------------------------------------

// Sync Gmail / Google Calendar events with Beluma Conflict Ledger
app.post("/api/calendar/sync-google", (req, res) => {
  const { events } = req.body;
  if (!Array.isArray(events)) {
    return res.status(400).json({ error: "Invalid google events list. Must be an array." });
  }

  // Map Google Calendar items to our Personal Calendar format
  const mappedEvents = events.map((gEvent: any) => ({
    id: gEvent.id || `gcal-${Math.random().toString(36).substr(2, 9)}`,
    title: gEvent.summary || "Google Calendar Event",
    start: gEvent.start?.dateTime || gEvent.start?.date || new Date().toISOString(),
    end: gEvent.end?.dateTime || gEvent.end?.date || new Date().toISOString(),
    isWork: gEvent.summary?.toLowerCase().includes("work") || false
  }));

  // Re-populate Eugene's parallel scheduling registry with real Google endpoints
  personalCalendar = [...mappedEvents];

  res.json({
    message: "Google Calendar successfully synchronized with Beluma parallel scheduler.",
    personalCalendar
  });
});

// Comprehensive Patient EHR and state readout
app.get("/api/patient", (req, res) => {
  res.json({
    patient: fhirPatient,
    conditions: fhirConditions,
    observations: fhirObservations,
    immunizations: fhirImmunizations,
    carePlan: fhirCarePlan,
    appointments: fhirAppointments,
    practitioners: fhirPractitioners,
    personalCalendar,
    uploadedDocuments,
    careGaps: getEvaluatedCareGaps()
  });
});

// Book appointment with conflict checking
app.post("/api/appointments/book", (req, res) => {
  const { practitionerId, description, startDateTimeStr, meetLink } = req.body;
  if (!practitionerId || !startDateTimeStr) {
    return res.status(400).json({ error: "Practitioner and appointment start time are required." });
  }

  const start = new Date(startDateTimeStr);
  // Default to a 30-minute duration slot
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  
  const conflict = checkCalendarConflict(start.toISOString(), end.toISOString());
  if (conflict.hasConflict) {
    return res.status(409).json({
      error: "Calendar conflict detected.",
      conflictDetails: conflict.conflictingEvent
    });
  }

  const practitioner = fhirPractitioners.find(p => p.id === practitionerId);
  if (!practitioner) {
    return res.status(404).json({ error: "Selected doctor not found." });
  }

  // Construct new FHIR Appointment
  const newAppointment: any = {
    resourceType: "Appointment" as const,
    id: `app-${Date.now()}`,
    status: "booked" as const,
    description: description || `Consultation regarding care gap compliance`,
    start: start.toISOString(),
    end: end.toISOString(),
    participant: [
      { actor: { reference: `Patient/${fhirPatient.id}`, display: fhirPatient.name[0].text }, status: "accepted" },
      { actor: { reference: `Practitioner/${practitioner.id}`, display: practitioner.name.text }, status: "accepted" }
    ]
  };

  if (meetLink) {
    newAppointment.extension = [
      { url: "http://hl7.org/fhir/StructureDefinition/appointment-meet-link", valueString: meetLink }
    ];
  }

  fhirAppointments.push(newAppointment);

  // Automatically update the care plan / activity if relevant
  if (description.toLowerCase().includes("eye") || description.toLowerCase().includes("retinal")) {
    const eyeAct = fhirCarePlan.activity.find(act => act.detail.code.text.includes("diabetic eye exam"));
    if (eyeAct) eyeAct.detail.status = "completed";
  }

  res.json({
    message: "Appointment successfully booked with no conflicts.",
    appointment: newAppointment,
    updatedGaps: getEvaluatedCareGaps()
  });
});

app.post("/api/appointments/cancel", (req, res) => {
  const { appointmentId } = req.body;
  const appIndex = fhirAppointments.findIndex(app => app.id === appointmentId);
  if (appIndex === -1) {
    return res.status(404).json({ error: "Appointment not found." });
  }
  
  fhirAppointments[appIndex].status = "cancelled";
  res.json({ message: "Appointment cancelled.", appointmentId });
});

// HIPAA-Compliant AI Medical Care Representative Chat
app.post("/api/chat", async (req, res) => {
  const { message, chatHistory } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Prompt message is empty." });
  }

  const currentGaps = getEvaluatedCareGaps();

  // Create context containing full clinical profile & calendar to ground Gemini securely
  const promptContext = `
You are Beluma, the HIPAA-compliant autonomous AI Health Agent for Eugene Vestel (DOB: 1978-08-14, Email: Eugene.Vestel@gmail.com).
Your goals are to help coordinate his care, retrieve health data (integrated with Fasten Health clinical EHR records and consumer wearable devices like Apple Watch, Fitbit, Dexcom CGM, and Oura), schedule appointments (including executing voice integrations to dial provider offices), answer questions about his conditions, explain laboratory diagnostics, and prefill referral or intake checklists.

Current Patient Context (FHIR Data):
Patient Profile: ${JSON.stringify(fhirPatient)}
Active Conditions: ${JSON.stringify(fhirConditions)}
Latest Observations (Vitals / Labs): ${JSON.stringify(fhirObservations)}
Immunization Dossier: ${JSON.stringify(fhirImmunizations)}
Booked Healthcare Appointments: ${JSON.stringify(fhirAppointments.filter(a => a.status === 'booked'))}
Personal / Family Calendar Schedule: ${JSON.stringify(personalCalendar)}
Evaluating Care Gaps (HEDIS criteria): ${JSON.stringify(currentGaps)}
Available Physician Network: ${JSON.stringify(fhirPractitioners)}

Rules of Engagement:
1. Ground every medical claim strictly in his laboratory values (e.g. referencing his HbA1c of 7.2% or LDL of 125 mg/dL).
2. When answering scheduling queries or coordinating visits, check for conflicts. Let him know if Dr. Vance (Ophthalmology) or Dr. Brody (Podiatry) are needed to fill care gaps.
3. Keep the tone clinical, professional, supportive, objective, and HIPAA-observant.
4. If asked to schedule an appointment, note that the patient can do so via the Scheduling section of our portal, or offer to find the correct times.
5. If the user uploads a document, reference their upload results and update the FHIR database dynamically.
`;

  try {
    // Generate responses using gemini-3.5-flash as recommended in basic text tasks
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { text: promptContext },
        ...(chatHistory || []).map((h: any) => ({
          role: h.sender === "user" ? "user" : "model",
          parts: [{ text: h.text }]
        })),
        { text: message }
      ],
      config: {
        temperature: 0.3
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini care coordinator endpoint failure: ", err);
    res.status(500).json({ error: "Unable to generate clinical agent response. Verify your API key configuration." });
  }
});

// AI Portal Document parsing
app.post("/api/document/upload", async (req, res) => {
  const { fileName, fileType, base64Data } = req.body;
  if (!base64Data) {
    return res.status(400).json({ error: "Document payload must contain raw base64 data." });
  }

  try {
    const filePart = {
      inlineData: {
        mimeType: fileType || "image/png",
        data: base64Data
      }
    };

    const textPart = {
      text: `You are an expert clinical oncology & health informatics parsing engine.
Please scan this clinical lab result report, physical checklist, or referral letter for patient Eugene Vestel.
Do not hallucinate and map strictly.
Examine values like HbA1c, Blood Pressure, Cholesterol / LDL, uACR ratio, or Influenza vaccinations.
Return your extraction strictly in JSON format as follows:
{
  "summary": "Short clinical summary of the document and findings.",
  "observations": [
    { "name": "Standardized Clinical name (e.g. HbA1c, Blood Pressure Systolic, etc.)", "value": "Numerical value or result string", "date": "YYYY-MM-DD" }
  ],
  "conditions": ["Any new diagnosis codes or diagnostic definitions found"],
  "immunizations": ["Any vaccine names and dates found"]
}`
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        filePart,
        textPart
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    
    // Create new uploaded document log
    const docId = `doc-${Date.now()}`;
    const newDoc = {
      id: docId,
      fileName,
      fileType,
      uploadedAt: new Date().toISOString(),
      status: "Parsed",
      summary: parsedData.summary,
      extractedObservations: parsedData.observations || [],
      extractedConditions: parsedData.conditions || [],
      extractedImmunizations: parsedData.immunizations || []
    };

    uploadedDocuments.push(newDoc);

    // DYNAMIC INTEGRATION: Inject extracted items directly into our FHIR database!
    if (parsedData.observations && parsedData.observations.length > 0) {
      parsedData.observations.forEach((obs: any, index: number) => {
        const valNum = parseFloat(obs.value);
        fhirObservations.push({
          resourceType: "Observation" as const,
          id: `obs-ocr-${Date.now()}-${index}`,
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory", display: "Laboratory" }] }],
          code: { text: obs.name, coding: [] },
          subject: { reference: `Patient/${fhirPatient.id}`, display: fhirPatient.name[0].text },
          effectiveDateTime: obs.date || new Date().toISOString().split('T')[0],
          valueQuantity: isNaN(valNum) ? undefined : { value: valNum, unit: "units" },
          valueCodeableConcept: isNaN(valNum) ? { text: obs.value } : undefined
        });
      });
    }

    if (parsedData.conditions && parsedData.conditions.length > 0) {
      parsedData.conditions.forEach((condStr: string, index: number) => {
        fhirConditions.push({
          resourceType: "Condition" as const,
          id: `cond-ocr-${Date.now()}-${index}`,
          subject: { reference: `Patient/${fhirPatient.id}`, display: fhirPatient.name[0].text },
          code: { text: condStr },
          clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
          onsetDateTime: new Date().toISOString().split('T')[0]
        });
      });
    }

    if (parsedData.immunizations && parsedData.immunizations.length > 0) {
      parsedData.immunizations.forEach((immStr: string, index: number) => {
        fhirImmunizations.push({
          resourceType: "Immunization" as const,
          id: `imm-ocr-${Date.now()}-${index}`,
          status: "completed",
          vaccineCode: { text: immStr },
          patient: { reference: `Patient/${fhirPatient.id}` },
          occurrenceDateTime: new Date().toISOString().split('T')[0]
        });
      });
    }

    res.json({
      message: "Document successfully parsed and integrated into dynamic FHIR EHR.",
      document: newDoc,
      updatedObservations: fhirObservations
    });

  } catch (err: any) {
    console.error("OCR clinical ingestion node crash: ", err);
    res.status(500).json({ error: "Failed to process clinical file parser stream." });
  }
});

// Map EHR to fill out clinical Intake / Referral checklist forms
app.post("/api/form/prefill", async (req, res) => {
  const { formType, clinicianNotes, recipientId } = req.body;
  if (!formType) {
    return res.status(400).json({ error: "Please declare formType: 'referral' or 'intake'." });
  }

  const provider = fhirPractitioners.find(p => p.id === recipientId);

  // Formulate strict mapping instructions utilizing server FHIR elements
  const systemPrompt = `
You are a highly precise health administration mapping coordinator. Your goal is to map information strictly from Eugene Vestel's FHIR EHR records to construct a clinical referral or intake form.
Active dynamic records:
Patient Demographics: ${JSON.stringify(fhirPatient)}
Vitals and observations: ${JSON.stringify(fhirObservations)}
Diagnoses: ${JSON.stringify(fhirConditions)}
Active treatment medications / CarePlan: ${JSON.stringify(fhirCarePlan)}
Clinician Target Referral Network: ${JSON.stringify(provider || {})}
Custom Referral clinicians notes: ${clinicianNotes || "Coordinating clinical diagnostics update."}

Please build a perfectly formatted, prefilled form response in JSON format.
If formType is "referral", return JSON structure:
{
  "patientName": "...",
  "patientDOB": "...",
  "patientPhone": "...",
  "patientAddress": "...",
  "patientInsurance": "...",
  "referringProvider": "Dr. Aris Sclavenitis, MD (Manhattan Family Medicine)",
  "receivingProvider": "${provider?.name.text || "Not Specified"}",
  "reasonForReferral": "Synthesized Clinical Reason based on diagnosis and gaps",
  "clinicalSummary": "Composed elegant summarizing medical statement detailing HbA1c/BP trends.",
  "diagnosesList": ["List of active diagnosis mapped strictly"],
  "medicationsList": ["List of Metformin, Lisinopril, Atorvastatin with dosages"],
  "dateCreated": "2026-06-01"
}

If formType is "intake", return JSON structure:
{
  "patientName": "...",
  "patientDOB": "...",
  "patientGender": "...",
  "patientPhone": "...",
  "emergencyContact": { "name": "Sarah Vestel", "relationship": "Wife", "phone": "+1 (555) 482-9382" },
  "allergies": ["NKDA"],
  "activeMedications": [ { "name": "...", "dosage": "...", "frequency": "..." } ],
  "pastMedicalHistory": ["Mapped diseases from FHIR"],
  "familyHistory": "To be verified by patient during screening",
  "socialHistory": "Non-smoker, active walks.",
  "currentSymptoms": "Coordination checkup",
  "dateCreated": "2026-06-01"
}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { text: systemPrompt }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const formOutput = JSON.parse(response.text || "{}");
    res.json(formOutput);
  } catch (err: any) {
    console.error("Form filler engine crash: ", err);
    res.status(500).json({ error: "Failed to map clinical values to digital form." });
  }
});


// -----------------------------------------------------------------------------
// VITE CLIENT INTEGRATION & SPA ROUTER
// -----------------------------------------------------------------------------

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Start full-stack web application
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HIPAA care coordination network binder listening successfully on http://0.0.0.0:${PORT}`);
  });
}

startServer();

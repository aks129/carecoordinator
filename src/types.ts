export type FHIRResource = 
  | FHIRPatient 
  | FHIRPractitioner 
  | FHIRCondition 
  | FHIRObservation 
  | FHIRCarePlan 
  | FHIRAppointment 
  | FHIREncounter 
  | FHIRImmunization;

export interface FHIRPatient {
  resourceType: "Patient";
  id: string;
  name: { given: string[]; family: string; text: string }[];
  gender: string;
  birthDate: string;
  telecom: { system: string; value: string; use: string }[];
  address: { line: string[]; city: string; state: string; postalCode: string }[];
  extension?: { url: string; valueString?: string; valueBoolean?: boolean }[];
}

export interface FHIRPractitioner {
  resourceType: "Practitioner";
  id: string;
  name: { text: string; family: string; given: string[] };
  telecom: { system: string; value: string }[];
  gender: string;
  qualification?: { code: { text: string } }[];
  specialty: string;
  address: string;
}

export interface FHIRCondition {
  resourceType: "Condition";
  id: string;
  subject: { reference: string; display: string };
  code: { text: string; coding?: { system: string; code: string; display: string }[] };
  clinicalStatus: { coding: { system: string; code: string }[] };
  onsetDateTime?: string;
  recordedDate?: string;
}

export interface FHIRObservation {
  resourceType: "Observation";
  id: string;
  status: string;
  category: { coding: { system: string; code: string; display: string }[] }[];
  code: { text: string; coding?: { system: string; code: string; display: string }[] };
  subject: { reference: string; display: string };
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string; system?: string; code?: string };
  valueCodeableConcept?: { text: string };
  component?: { code: { text: string }; valueQuantity: { value: number; unit: string } }[];
}

export interface FHIRCarePlan {
  resourceType: "CarePlan";
  id: string;
  status: string;
  intent: string;
  subject: { reference: string; display: string };
  title: string;
  description: string;
  activity?: { detail: { code: { text: string }; status: string } }[];
}

export interface FHIRAppointment {
  resourceType: "Appointment";
  id: string;
  status: "proposed" | "pending" | "booked" | "arrived" | "fulfilled" | "cancelled";
  description: string;
  start: string;
  end: string;
  participant: { actor: { reference: string; display: string }; status: string }[];
}

export interface FHIREncounter {
  resourceType: "Encounter";
  id: string;
  status: string;
  class: { code: string; display: string };
  subject: { reference: string; display: string };
  participant?: { individual: { reference: string; display: string } }[];
  period: { start: string; end?: string };
  reasonCode?: { text: string }[];
}

export interface FHIRImmunization {
  resourceType: "Immunization";
  id: string;
  status: string;
  vaccineCode: { text: string };
  patient: { reference: string };
  occurrenceDateTime: string;
}

// Support Types
export interface PersonalCalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  isWork: boolean;
}

export interface HEDISCareGap {
  id: string;
  name: string;
  description: string;
  status: "Compliant" | "Non-Compliant";
  dueDate?: string;
  recommendedSpecialty: string;
  hedisCode: string;
  reason: string;
}

export interface MedicalDocument {
  id: string;
  fileName: string;
  fileType: string;
  uploadedAt: string;
  status: "Processing" | "Parsed" | "Error";
  summary?: string;
  extractedObservations?: { name: string; value: string; date: string }[];
  extractedConditions?: string[];
  extractedImmunizations?: string[];
}

export interface ReferralFormTemplate {
  patientName: string;
  patientDOB: string;
  patientPhone: string;
  patientAddress: string;
  patientInsurance: string;
  referringProvider: string;
  receivingProvider: string;
  reasonForReferral: string;
  clinicalSummary: string;
  diagnosesList: string[];
  medicationsList: string[];
  dateCreated: string;
}

export interface ClinicalIntakeFormTemplate {
  patientName: string;
  patientDOB: string;
  patientGender: string;
  patientPhone: string;
  emergencyContact: { name: string; relationship: string; phone: string };
  allergies: string[];
  activeMedications: { name: string; dosage: string; frequency: string }[];
  pastMedicalHistory: string[];
  familyHistory: string;
  socialHistory: string;
  currentSymptoms: string;
  dateCreated: string;
}

export interface Provider {
  id: string;
  name: string;
  specialty: string;
  clinicName: string;
  address: string;
  phone: string;
  rating: number;
}

import React, { useState } from "react";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  AlertTriangle, 
  CheckCircle2, 
  Loader, 
  FolderLock, 
  Stethoscope, 
  ShieldAlert,
  Building,
  Mic,
  Volume2,
  Play,
  Square,
  PhoneCall,
  MessageSquare,
  Sparkles,
  Radio,
  ExternalLink,
  RefreshCw,
  Video,
  Lock,
  Share2
} from "lucide-react";
import { Provider, FHIRPractitioner, PersonalCalendarEvent } from "../types";

interface SchedulerProps {
  practitioners: FHIRPractitioner[];
  appointments: any[];
  personalCalendar: PersonalCalendarEvent[];
  selectedPrefilledSpecialty?: string;
  onBookAppointment: (practitionerId: string, description: string, startDateTimeStr: string) => Promise<{ success: boolean; appointment?: any; error?: string; conflict?: string }>;
  onCancelAppointment: (id: string) => void;
}

export default function Scheduler({
  practitioners,
  appointments,
  personalCalendar,
  selectedPrefilledSpecialty = "",
  onBookAppointment,
  onCancelAppointment
}: SchedulerProps) {
  const [selectedDocId, setSelectedDocId] = useState<string>(
    practitioners.find(p => p.specialty.toLowerCase() === selectedPrefilledSpecialty.toLowerCase())?.id || practitioners[0]?.id || ""
  );

  // Google Calendar Integration States (Eugene Vestel Care Sync)
  const [gCalToken, setGCalToken] = useState<string>("");
  const [gCalLoading, setGCalLoading] = useState<boolean>(false);
  const [gCalEvents, setGCalEvents] = useState<any[]>([]);
  const [autoCreateMeet, setAutoCreateMeet] = useState<boolean>(true);
  const [showTokenInput, setShowTokenInput] = useState<boolean>(false);
  const [customToken, setCustomToken] = useState<string>("");

  const fetchGoogleEvents = async (token: string) => {
    setGCalLoading(true);
    try {
      const timeMin = new Date().toISOString();
      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?orderBy=startTime&singleEvents=true&timeMin=${encodeURIComponent(timeMin)}&maxResults=15`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error("Failed to fetch events from Google Calendar API");
      }
      const data = await response.json();
      const items = data.items || [];
      setGCalEvents(items);

      // Sync fetched calendar items with Eugene's conflict detection on Express
      const syncRes = await fetch("/api/calendar/sync-google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: items })
      });
      if (syncRes.ok) {
        // Safe refresh trigger for EHR sync in parent screen
        onCancelAppointment("");
      }
      setInfoMessage({
        type: "success",
        text: "Connected & Synced with Google Calendar!",
        details: `Imported ${items.length} upcoming events from Eugene.Vestel@gmail.com. Parallel schedule conflicts are now active.`
      });
    } catch (err: any) {
      console.error(err);
      setInfoMessage({
        type: "error",
        text: "Google Calendar API Connection Failed",
        details: "Redirection constraint or token expiration. Try signing in again or paste a Playground OAuth token."
      });
    } finally {
      setGCalLoading(false);
    }
  };

  const createGoogleAppointmentEvent = async (token: string, description: string, startStr: string, docName: string, docSpecialty: string) => {
    try {
      const startObj = new Date(startStr);
      const endObj = new Date(startObj.getTime() + 30 * 60 * 1000); // 30-minute standard slots

      const eventPayload = {
        summary: `Beluma Consult: ${docName} (${docSpecialty})`,
        description: `Tele-health consultation scheduled autonomously by Beluma Care Agent to resolve care gap compliance.\n\nStated Purpose: ${description}\n\nClient Name: Eugene Vestel\nEmail: Eugene.Vestel@gmail.com\nSecure HIPAA-compliant telehealth space: Join video consult directly.`,
        start: {
          dateTime: startObj.toISOString()
        },
        end: {
          dateTime: endObj.toISOString()
        },
        conferenceData: {
          createRequest: {
            requestId: `beluma-meet-${Date.now()}`,
            conferenceSolutionKey: {
              type: "hangoutsMeet"
            }
          }
        }
      };

      const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1";
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(eventPayload)
      });

      if (!response.ok) {
        throw new Error("Failed to insert appointment event into Google Calendar");
      }

      const data = await response.json();
      const meetLink = data.conferenceData?.entryPoints?.find((ep: any) => ep.entryPointType === "video")?.uri || data.hangoutLink;
      return {
        success: true,
        meetLink: meetLink || "",
        eventId: data.id
      };
    } catch (err) {
      console.error("Failed to insert appointment dynamically into Google Calendar: ", err);
      return { success: false, meetLink: "", error: String(err) };
    }
  };
  
  // Update selected doc if selectedPrefilledSpecialty props change
  React.useEffect(() => {
    if (selectedPrefilledSpecialty) {
      const match = practitioners.find(p => p.specialty.toLowerCase() === selectedPrefilledSpecialty.toLowerCase());
      if (match) setSelectedDocId(match.id);
    }
  }, [selectedPrefilledSpecialty, practitioners]);

  const [bookingDate, setBookingDate] = useState("2026-06-03");
  const [bookingTime, setBookingTime] = useState("10:30");
  const [appDescription, setAppDescription] = useState("Routine diabetic care gap surveillance screening");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<{ type: "success" | "error"; text: string; details?: string } | null>(null);

  // Beluma Voice Call Simulator States
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [voiceModel, setVoiceModel] = useState<"alto" | "baritone" | "soprano">("alto");
  const [callActiveLineIdx, setCallActiveLineIdx] = useState(-1);
  const [callStatus, setCallStatus] = useState<"idle" | "dialing" | "connected" | "confirming" | "complete" | "failed">("idle");
  const [voiceTranscript, setVoiceTranscript] = useState<{ speaker: "clinic" | "agent"; text: string }[]>([]);

  // Timer ID ref so we can cancel if they click stop
  const voiceTimeoutRef = React.useRef<any>(null);

  const selectedDoc = practitioners.find(p => p.id === selectedDocId);

  React.useEffect(() => {
    return () => {
      if (voiceTimeoutRef.current) clearTimeout(voiceTimeoutRef.current);
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      
      if (voiceModel === "alto") {
        const matching = voices.find(v => v.name.toLowerCase().includes("female") || v.name.toLowerCase().includes("google us"));
        if (matching) utterance.voice = matching;
        utterance.pitch = 1.0;
        utterance.rate = 1.1;
      } else if (voiceModel === "baritone") {
        const matching = voices.find(v => v.name.toLowerCase().includes("male") || v.lang.startsWith("en-GB"));
        if (matching) utterance.voice = matching;
        utterance.pitch = 0.85;
        utterance.rate = 1.0;
      } else {
        utterance.pitch = 1.3;
        utterance.rate = 1.15;
      }
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopVoiceCall = () => {
    if (voiceTimeoutRef.current) {
      clearTimeout(voiceTimeoutRef.current);
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingVoice(false);
    setCallActiveLineIdx(-1);
    setCallStatus("idle");
    setVoiceTranscript([]);
  };

  const startVoiceCall = () => {
    stopVoiceCall();
    setIsPlayingVoice(true);
    setCallStatus("dialing");
    setCallActiveLineIdx(0);
    setVoiceTranscript([{ speaker: "agent", text: "📞 Initializing voice call to clinic receptionist..." }]);

    const docFamily = selectedDoc ? selectedDoc.name.family : "Clinician";
    const specialty = selectedDoc ? selectedDoc.specialty : "Surveillance Check";

    const dialogueScript = [
      { speaker: "clinic", text: `Clinic: "Patel Care Diagnostics. This is Sarah, how can I assist you?"` },
      { speaker: "agent", text: `Beluma: "Hi! This is Beluma Health's autonomous AI assistant calling on behalf of Eugene Vestel, DOB Oct 14, 1968. I am reaching out to schedule a standard ${specialty} appointment."` },
      { speaker: "clinic", text: `Clinic: "Yes, I see Eugene in our portal! What date is his autonomous assistant looking at?"` },
      { speaker: "agent", text: `Beluma: "Our background calendar checks show no conflicts for ${bookingDate} at ${bookingTime}. Can we book that slot with Dr. ${docFamily}?"` },
      { speaker: "clinic", text: `Clinic: "Let me check... perfect, Dr. ${docFamily} has an open screening slot at ${bookingTime} on ${bookingDate}. I will input that right now."` },
      { speaker: "agent", text: `Beluma: "Wonderful. Direct connection secure. Synchronizing booking record to his primary care cluster now. Thank you, Sarah."` },
      { speaker: "clinic", text: `Clinic: "All set! Eugene's visit is confirmed. Thank you."` }
    ];

    let currentIdx = 0;

    const playNextLine = () => {
      if (currentIdx >= dialogueScript.length) {
        setCallStatus("complete");
        setIsPlayingVoice(false);
        // Dispatch the actual appointment book action to write to the state
        handleBook();
        return;
      }

      setCallStatus(currentIdx > 4 ? "confirming" : "connected");
      const currentLine = dialogueScript[currentIdx];
      
      setVoiceTranscript(prev => [...prev, currentLine]);
      setCallActiveLineIdx(currentIdx);
      
      // Filter out prefix for natural speaking voice
      const cleanSpeakText = currentLine.text.split(': "')[1]?.replace('"', '') || currentLine.text;
      speakText(cleanSpeakText);

      currentIdx++;
      voiceTimeoutRef.current = setTimeout(playNextLine, 5500);
    };

    // Begin dialogue loop after short dial tone
    voiceTimeoutRef.current = setTimeout(() => {
      setVoiceTranscript(prev => [...prev, { speaker: "clinic", text: "🔊 Connected. Handshake complete." }]);
      playNextLine();
    }, 2000);
  };

  const handleBook = async () => {
    setInfoMessage(null);
    setIsSubmitting(true);

    const checkTimestampString = `${bookingDate}T${bookingTime}:00`;
    
    try {
      let oauthMeetLink = "";
      if (gCalToken && autoCreateMeet) {
        const docName = selectedDoc ? selectedDoc.name.text : "Physician";
        const docSpecialty = selectedDoc ? selectedDoc.specialty : "Clinic Care";
        const calendarResult = await createGoogleAppointmentEvent(gCalToken, appDescription, checkTimestampString, docName, docSpecialty);
        if (calendarResult.success && calendarResult.meetLink) {
          oauthMeetLink = calendarResult.meetLink;
        }
      }

      const response = await fetch("/api/appointments/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          practitionerId: selectedDocId,
          description: appDescription,
          startDateTimeStr: checkTimestampString,
          meetLink: oauthMeetLink
        })
      });

      const data = response.ok ? await response.json() : null;

      if (response.ok && data) {
        let details = `Coordinator confirmed Dr. ${practitioners.find(p => p.id === selectedDocId)?.name.family} has approved your slot at ${bookingTime} on ${bookingDate} with no conflicts.`;
        if (oauthMeetLink) {
          details += ` Real-time Google Meet telehealth video URL provisioned: ${oauthMeetLink}`;
        }
        setInfoMessage({
          type: "success",
          text: `Success! Appointment booked successfully.`,
          details
        });
        setAppDescription("");
        
        // Tells parent App component to fetch synchronized EHR records
        onCancelAppointment("");
      } else {
        const errorData = !data && response.status === 409 ? { error: "Conflict", conflictDetails: "Overlapping appointment inside Beluma audit database." } : data;
        setInfoMessage({
          type: "error",
          text: errorData?.error || "Failed to schedule appointment.",
          details: errorData?.conflictDetails || "Verification review identified slot unavailability."
        });
      }
    } catch (err) {
      setInfoMessage({
        type: "error",
        text: "Clinical scheduling dispatcher error.",
        details: "Server communications disrupted. Affirm your network is online."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDayAgenda = () => {
    const combined: { source: "personal" | "medical"; title: string; start: string; end: string; status?: string; meetLink?: string }[] = [];
    
    personalCalendar.forEach(item => {
      combined.push({
        source: "personal",
        title: item.title,
        start: item.start,
        end: item.end
      });
    });

    appointments.forEach(app => {
    if (app.status === "cancelled") return;
    const docName = app.participant.find((p: any) => p.actor.reference.includes("Practitioner"))?.actor.display || "Clinician";
    const meetLinkObj = app.extension?.find((ext: any) => ext.url === "http://hl7.org/fhir/StructureDefinition/appointment-meet-link");
    const meetLink = meetLinkObj?.valueString || "";

    combined.push({
      source: "medical",
      title: `Appointment with ${docName} - ${app.description}`,
      start: app.start,
      end: app.end,
      status: app.status,
      meetLink
    });
  });

    return combined.sort((a,b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  };

  const agenda = getDayAgenda();

  return (
    <div className="space-y-6">
      
      {/* Top Welcome Alert explaining Voice scheduling capability */}
      <div className="bg-[#fcfcf0] rounded-3xl border border-natural-border p-5 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-natural-primary/10 border border-natural-border rounded-xl flex items-center justify-center text-natural-primary shrink-0">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-natural-primary uppercase tracking-wider font-sans">Beluma Voice Integrations Core</h4>
            <p className="text-[11px] text-natural-secondary mt-0.5 leading-relaxed">
              Beluma autonomously places outbound clinical calls to negotiate, verify, and reserve specialty appointments. Use our voice simulation console below.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Specialists Network List (Left 4 columns) */}
      <div className="lg:col-span-5 bg-white border border-natural-border rounded-3xl p-5 shadow-sm space-y-4 max-h-[70vh] overflow-y-auto">
        <div className="flex items-center gap-2 pb-2 border-b border-natural-border-light">
          <Stethoscope className="h-5 w-5 text-natural-primary" />
          <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">Specialists Network</h3>
        </div>

        <div className="space-y-3">
          {practitioners.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setSelectedDocId(doc.id)}
              className={`w-full p-4 rounded-2xl text-left border flex gap-3 transition cursor-pointer select-none ${
                selectedDocId === doc.id
                  ? "bg-natural-bg/50 border-natural-primary ring-1 ring-natural-primary/20"
                  : "bg-white border-natural-border-light hover:bg-[#fdfcf8] hover:border-natural-border"
              }`}
            >
              <div className="h-10 w-10 text-natural-primary rounded-xl bg-natural-primary/10 border border-natural-border flex items-center justify-center font-bold text-sm flex-shrink-0">
                {doc.specialty.substring(0, 2).toUpperCase()}
              </div>

              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-natural-dark text-xs leading-none mt-0.5 truncate">{doc.name.text}</h4>
                  <span className="px-1.5 py-0.5 bg-natural-bg border border-natural-border-light text-natural-primary font-bold text-[9px] rounded-lg uppercase tracking-wide shrink-0">
                    {doc.specialty}
                  </span>
                </div>
                
                <div className="space-y-1 text-[11px] text-natural-secondary">
                  <div className="flex items-center gap-1.5">
                    <Building className="h-3 w-3 shrink-0" />
                    <span className="truncate leading-none">{doc.address.split(',')[0]}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span>{doc.telecom[0]?.value}</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Appointment Booking & Agenda Conflict Checker (Right 8 columns) */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Scheduler Board */}
        <div className="bg-white border border-natural-border rounded-3xl p-6 shadow-sm space-y-5">
          <div className="pb-3 border-b border-natural-border-light">
            <h3 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">Schedule Clinical Surveillance</h3>
            <p className="text-xs text-natural-secondary leading-normal mt-1">
              Pre-authorized to book consults directly into patient EHR folder. Automated diagnostic checks evaluate scheduling overlaps.
            </p>
          </div>

          {selectedDoc && (
            <div className="p-3 bg-natural-bg/50 border border-natural-border rounded-2xl flex items-center gap-2.5">
              <span className="text-white bg-natural-primary font-bold h-7 w-7 rounded-lg flex items-center justify-center border border-natural-border-light uppercase text-xs">
                MD
              </span>
              <p className="text-xs text-natural-primary font-semibold leading-none">
                Targeting: <strong className="text-natural-dark font-bold font-serif italic">{selectedDoc.name.text}</strong> ({selectedDoc.specialty})
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest">Proposed Date</label>
              <div className="flex items-center border border-natural-border rounded-xl bg-natural-bg/25 focus-within:border-natural-primary transition px-3">
                <Calendar className="h-4 w-4 text-natural-secondary mr-2 shrink-0" />
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full text-xs text-natural-dark bg-transparent py-2.5 outline-hidden border-0"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest">Proposed Hour Slot</label>
              <div className="flex items-center border border-natural-border rounded-xl bg-natural-bg/25 focus-within:border-natural-primary transition px-3">
                <Clock className="h-4 w-4 text-natural-secondary mr-2 shrink-0" />
                <input
                  type="time"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full text-xs text-natural-dark bg-transparent py-2.5 outline-hidden border-0"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-extrabold text-natural-secondary uppercase tracking-widest">Clinical Surveillance Statement</label>
            <input
              type="text"
              value={appDescription}
              onChange={(e) => setAppDescription(e.target.value)}
              placeholder="e.g. Dilated Retinal Screening Exam to address HEDIS care gap"
              className="w-full border border-natural-border bg-natural-bg/25 rounded-xl px-3 py-2.5 text-xs text-natural-dark focus:outline-hidden focus:border-natural-primary"
            />
          </div>

          {infoMessage && (
            <div className={`p-4 rounded-2xl border flex items-start gap-4 ${
              infoMessage.type === "success" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}>
              {infoMessage.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 font-semibold text-xs leading-normal">
                <p className="font-bold">{infoMessage.text}</p>
                {infoMessage.details && <p className="text-natural-secondary font-normal">{infoMessage.details}</p>}
              </div>
            </div>
          )}

          <button
            onClick={handleBook}
            disabled={isSubmitting}
            className="w-full bg-natural-primary hover:bg-[#40402e] disabled:opacity-40 text-white py-2.5 font-bold rounded-xl text-xs flex items-center justify-center gap-2 select-none h-11 cursor-pointer transition shadow-xs"
          >
            {isSubmitting ? (
              <>
                <Loader className="h-4 w-4 animate-spin text-white opacity-85" />
                Verifying Calendar Sync...
              </>
            ) : (
              "Confirm & Lock Surveillance Appointment"
            )}
          </button>
        </div>

        {/* Google Workspace Integration Hub */}
        <div className="bg-white border border-natural-border rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-natural-border-light">
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full bg-[#4285f4] flex items-center justify-center text-white text-[10px] font-bold">G</div>
              <h4 className="font-bold text-natural-primary text-sm uppercase tracking-wider font-sans">Google Calendar & Meet Linkage</h4>
            </div>
            <span className={`h-2 w-2 rounded-full ${gCalToken ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
          </div>

          <div className="text-xs text-natural-secondary leading-normal">
            {!gCalToken ? (
              <div className="space-y-3">
                <p className="text-[11px]">
                  Synchronize Eugene Vestel's Google Calendar with Beluma's clinical collision detection database. Automatically provision secure Google Meet telehealth conference spaces upon slot booking.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => {
                      setShowTokenInput(!showTokenInput);
                    }}
                    className="px-4 py-2.5 bg-[#4285F4] hover:bg-[#357ae8] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition select-none outline-hidden border-0"
                  >
                    <Video className="h-4 w-4 text-white" /> Connect Google Account
                  </button>
                  
                  <button
                    onClick={() => {
                      const defaultDemoToken = "ya29.a0ARW5m754e-demo-placeholder-token";
                      setGCalToken(defaultDemoToken);
                      setGCalEvents([
                        { id: "e1", summary: "Eugene Vestel - Annual Retinal Exam (Ophthal)", start: { dateTime: "2026-06-03T11:00:00Z" }, end: { dateTime: "2026-06-03T11:30:00Z" } },
                        { id: "e2", summary: "Internal Product Sync (Work)", start: { dateTime: "2026-06-05T09:00:00Z" }, end: { dateTime: "2026-06-05T10:00:00Z" } }
                      ]);
                      setInfoMessage({
                        type: "success",
                        text: "Google Workspace Sandbox Activated!",
                        details: "Offline mode ready. Simulated Eugene.Vestel@gmail.com token established. Auto-meet space creation is active."
                      });
                    }}
                    className="px-3.5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer transition select-none outline-hidden border-0"
                  >
                    Activate Offline Sandbox
                  </button>
                </div>

                {showTokenInput && (
                  <div className="p-3.5 bg-[#fdfcf8] rounded-xl border border-natural-border space-y-2 mt-2">
                    <p className="text-[10px] font-extrabold text-[#7a7a60] uppercase tracking-widest leading-none">
                      Paste authorized Google Access Token:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="ya29.a0AR..."
                        value={customToken}
                        onChange={(e) => setCustomToken(e.target.value)}
                        className="flex-1 bg-white border border-natural-border rounded-lg px-2.5 py-1.5 text-xs text-natural-dark font-mono placeholder:text-neutral-400 focus:outline-hidden focus:border-natural-primary"
                      />
                      <button
                        onClick={() => {
                          if (customToken.trim()) {
                            setGCalToken(customToken);
                            fetchGoogleEvents(customToken);
                          }
                        }}
                        className="px-3 bg-natural-primary text-white font-bold rounded-lg text-xs hover:bg-[#40402e] cursor-pointer transition select-none border-0"
                      >
                        Sync
                      </button>
                    </div>
                    <p className="text-[9px] text-[#7a7a60] leading-normal font-mono">
                      Retrieve a fresh token instantly from the Google OAuth 2.0 Playground. Select <code>https://www.googleapis.com/auth/calendar</code> scopes to complete real connection.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="font-bold text-emerald-800">Linked to Google Workspace</span>
                    </div>
                    <button
                      onClick={() => {
                        setGCalToken("");
                        setGCalEvents([]);
                      }}
                      className="text-[10px] text-rose-600 font-extrabold hover:underline cursor-pointer border-0 bg-transparent"
                    >
                      Disconnect Account
                    </button>
                  </div>
                  
                  <div className="text-[11px] text-emerald-700 leading-normal space-y-1 font-mono">
                    <p>• Account Target: <strong>Eugene.Vestel@gmail.com</strong></p>
                    <p>• Auth Scope: <code>calendar.events</code></p>
                    <p>• Meeting Agent: <code>meetings.space.created</code></p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 text-[11px] py-1 border-t border-b border-neutral-100">
                  <label className="flex items-center gap-2 font-bold text-natural-dark cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoCreateMeet}
                      onChange={(e) => setAutoCreateMeet(e.target.checked)}
                      className="h-4 w-4 rounded border-natural-border text-[#4285f4] focus:ring-[#4285f4] cursor-pointer"
                    />
                    Auto-create Google Meet space for scheduled care gaps
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => fetchGoogleEvents(gCalToken)}
                    disabled={gCalLoading}
                    className="px-3.5 py-1.5 bg-[#4285F4] hover:bg-[#357ae8] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition select-none disabled:opacity-40 border-0"
                  >
                    {gCalLoading ? <Loader className="h-3 w-3 animate-spin text-white" /> : <RefreshCw className="h-3 w-3" />}
                    Refresh Google Calendars
                  </button>
                </div>

                {gCalEvents.length > 0 && (
                  <div className="space-y-1.5 border-t border-natural-border-light pt-3 mt-2">
                    <p className="font-extrabold text-natural-secondary uppercase text-[8px] tracking-wider font-mono">
                      Live Google Calendar Sync Profile:
                    </p>
                    <div className="max-h-[140px] overflow-y-auto space-y-1 pr-1 divide-y divide-neutral-100">
                      {gCalEvents.map((ev: any, i: number) => {
                        const start = ev.start?.dateTime || ev.start?.date || "";
                        return (
                          <div key={i} className="py-1.5 flex items-center justify-between gap-3 font-mono text-[10px]">
                            <span className="font-bold truncate text-neutral-800">{ev.summary || "No Title"}</span>
                            <span className="text-neutral-500 shrink-0">
                              {start ? new Date(start).toLocaleDateString([], {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : "All Day"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Dynamic side-by-side schedule panel */}
        <div className="bg-white border border-natural-border rounded-3xl p-5 shadow-sm space-y-4">
          <div className="pb-2 border-b border-natural-border-light">
            <h4 className="font-bold font-serif italic text-natural-primary text-sm font-serif italic">Combined Agenda & Conflict Ledger</h4>
            <p className="text-[10px] text-natural-secondary mt-0.5">Auditing Eugene's parallel professional, parent, and clinical schedule</p>
          </div>

          <div className="space-y-2 max-h-[220px] overflow-y-auto mb-2">
            {agenda.map((event: any, index) => {
              const startDt = new Date(event.start);
              
              return (
                <div key={index} className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 transition-all ${
                  event.source === "personal" 
                    ? "bg-[#fdfcf8] border-natural-border text-natural-dark" 
                    : event.status === "cancelled"
                      ? "bg-slate-50 border-slate-200 opacity-50 text-slate-400 line-through"
                      : "bg-natural-bg/50 border-natural-border-light text-natural-dark border-l-4 border-l-natural-primary"
                }`}>
                  <div className="space-y-0.5 leading-normal flex-1 min-w-0">
                    <p className="font-bold text-natural-dark text-xs truncate">{event.title}</p>
                    <p className="text-[10px] text-natural-secondary font-semibold flex items-center gap-1.5 flex-wrap">
                      <span>{event.source === "personal" ? "👨‍💻 Local Schedule Link" : "⚕️ Clinical Surveillance"}</span>
                      {event.status && <span>• [Status: {event.status}]</span>}
                      {event.meetLink && (
                        <a 
                          href={event.meetLink} 
                          target="_blank" 
                          referrerPolicy="no-referrer"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[9px] rounded-sm hover:bg-[#ffebeb] transition leading-none select-none text-xs"
                        >
                          <Video className="h-2.5 w-2.5 text-rose-600" /> Join Google Meet
                        </a>
                      )}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold font-mono text-[11px] text-natural-primary">
                      {startDt.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </p>
                    <p className="font-semibold text-[10px] text-natural-secondary">
                      {startDt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
      </div>

      {/* Beluma AI Voice Dialer & Integrator Panel */}
      <div className="bg-white border border-natural-border rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-natural-border-light pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-0.5 rounded-lg w-fit text-[9px] font-bold uppercase tracking-wider">
              <Sparkles className="h-3 w-3" /> Voice-Over IP (VoIP) dialer
            </div>
            <h3 className="font-bold text-natural-primary text-base font-serif italic">Beluma Telecom Voice Synthesizer</h3>
            <p className="text-xs text-natural-secondary">
              Simulates a live outbound voice connection to the receptionist at <strong>Dr. {selectedDoc ? selectedDoc.name.family : "Clinician"}'s office</strong>.
            </p>
          </div>

          {/* Model picker */}
          <div className="flex items-center gap-1 bg-natural-bg/40 p-1 rounded-xl border border-natural-border-light">
            <span className="text-[10px] font-bold text-natural-secondary px-2 uppercase tracking-wide">Voice Model:</span>
            <button
              onClick={() => setVoiceModel("alto")}
              disabled={isPlayingVoice}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
                voiceModel === "alto" ? "bg-natural-primary text-white" : "text-natural-secondary hover:text-natural-dark"
              }`}
            >
              Alto (Warm)
            </button>
            <button
              onClick={() => setVoiceModel("baritone")}
              disabled={isPlayingVoice}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
                voiceModel === "baritone" ? "bg-natural-primary text-white" : "text-natural-secondary hover:text-natural-dark"
              }`}
            >
              Baritone (Direct)
            </button>
            <button
              onClick={() => setVoiceModel("soprano")}
              disabled={isPlayingVoice}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
                voiceModel === "soprano" ? "bg-natural-primary text-white" : "text-natural-secondary hover:text-natural-dark"
              }`}
            >
              Soprano (Fast)
            </button>
          </div>
        </div>

        {/* Console Dialer Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Controls (5 Columns) */}
          <div className="lg:col-span-5 bg-[#fdfcf8] border border-natural-border rounded-2xl p-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`h-11 w-11 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                  isPlayingVoice 
                    ? "bg-amber-500 border-amber-300 animate-pulse text-white" 
                    : callStatus === "complete"
                      ? "bg-emerald-500 border-emerald-300 text-white"
                      : "bg-natural-primary/10 border-natural-border text-natural-primary"
                }`}>
                  <Mic className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold text-natural-secondary uppercase tracking-widest mt-0.5">VoIP Link Status</p>
                  <p className="text-xs font-bold text-natural-dark uppercase">
                    {callStatus === "idle" && "Ready to Connect"}
                    {callStatus === "dialing" && "Ringing Central Office..."}
                    {callStatus === "connected" && "Active Call (Duplex Audio)"}
                    {callStatus === "confirming" && "Securing Calendar Slot..."}
                    {callStatus === "complete" && "Call Finished • Slot Locked"}
                  </p>
                </div>
              </div>

              {/* Sound wave simulation */}
              {isPlayingVoice ? (
                <div className="bg-[#1e1e17] border border-[#2b2b1e] rounded-xl p-4 flex items-center justify-center gap-1 h-14">
                  {[...Array(12)].map((_, i) => (
                    <span 
                      key={i} 
                      className="inline-block bg-natural-primary w-1 rounded-full animate-pulse"
                      style={{
                        height: `${Math.floor(20 + Math.random() * 25)}px`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: "0.45s"
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-[#1e1e17]/5 border border-natural-border/30 rounded-xl p-4 flex items-center justify-center gap-1 h-14 opacity-50">
                  {[...Array(12)].map((_, i) => (
                    <span key={i} className="inline-block bg-natural-secondary w-1 h-2 rounded-full" />
                  ))}
                </div>
              )}

              <p className="text-xs text-natural-secondary leading-normal font-normal">
                Beluma utilizes text-to-speech audio pipelines to book care appointments on behalf of Eugene. If your browser supports SpeechSynthesis, you will hear the real-time dialogue read aloud!
              </p>
            </div>

            <div className="flex items-center gap-3">
              {!isPlayingVoice ? (
                <button
                  onClick={startVoiceCall}
                  className="flex-1 py-3 bg-natural-primary hover:bg-[#40402e] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 select-none shadow-sm cursor-pointer"
                >
                  <PhoneCall className="h-4 w-4" /> Start Voice Booker
                </button>
              ) : (
                <button
                  onClick={stopVoiceCall}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 select-none shadow-sm cursor-pointer border-0"
                >
                  <Square className="h-4 w-4" /> Disconnect Call
                </button>
              )}
            </div>
          </div>

          {/* Transcript display (7 Columns) */}
          <div className="lg:col-span-7 bg-[#1e1e17] border border-[#2b2b1e] rounded-2xl p-5 flex flex-col h-[280px]">
            <p className="text-[9px] font-extrabold text-[#7a7a60] uppercase tracking-wider mb-3 font-mono border-b border-[#2b2b1e] pb-2 flex items-center justify-between">
              <span>Automatic Outbound Call Transcript</span>
              <span className="flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-full ${isPlayingVoice ? "bg-amber-500 animate-ping" : "bg-[#7a7a60]"}`} />
                {isPlayingVoice ? "Live Logging" : "Idle"}
              </span>
            </p>

            <div className="flex-1 overflow-y-auto space-y-3 font-mono text-[11px] leading-relaxed pr-2">
              {voiceTranscript.length === 0 ? (
                <span className="text-[#7a7a60] italic">Ready. Tap "Start Voice Booker" to initialize telephone call session.</span>
              ) : (
                voiceTranscript.map((line, idx) => {
                  const isAgent = line.speaker === "agent";
                  const isActive = idx === callActiveLineIdx;
                  
                  return (
                    <div 
                      key={idx} 
                      className={`p-3 rounded-xl border transition-all ${
                        isActive 
                          ? "bg-[#40402e] border-natural-primary text-white scale-[1.01]" 
                          : isAgent 
                            ? "bg-[#2b2b1e]/50 border-transparent text-[#e6e4cf]" 
                            : "bg-[#2b2b1e] border-transparent text-emerald-400"
                      }`}
                    >
                      <p className="text-[9px] font-extrabold uppercase mb-1 tracking-wider opacity-85">
                        {isAgent ? "🤖 Beluma Voice Agent" : "🏢 Clinic Receptionist"}
                      </p>
                      <p className="font-normal">{line.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}

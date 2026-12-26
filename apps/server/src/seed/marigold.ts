import type { Expression } from "@overprint/contract"
import { day } from "./dates.ts"
import type { TenantSeed } from "./types.ts"

const status = { var: "status" }
const today: Expression = { op: "eq", args: [{ var: "date" }, { op: "today", args: [] }] }
const upcoming: Expression = { op: "and", args: [{ op: "in", args: [status, ["booked", "checkedIn"]] }, { op: "gte", args: [{ var: "date" }, { op: "today", args: [] }] }] }

type Row = [code: string, status: string, patient: string, practitioner: string, type: string, room: string, day: number, minutes: number, fee: number, notes?: string]

const appointments: Row[] = [
  ["A-310", "checkedIn", "pat_osei", "pra_lind", "consultation", "room1", 0, 20, 60],
  ["A-311", "booked", "pat_vega", "pra_lind", "followUp", "room1", 0, 15, 40],
  ["A-312", "booked", "pat_haas", "pra_okaf", "vaccination", "nurse", 0, 10, 25],
  ["A-313", "completed", "pat_ryan", "pra_okaf", "vaccination", "nurse", 0, 10, 25, "No reaction after fifteen minutes."],
  ["A-314", "booked", "pat_moro", "pra_sato", "scan", "imaging", 0, 45, 180],
  ["A-315", "booked", "pat_dahl", "pra_sato", "scan", "imaging", 1, 45, 180],
  ["A-316", "booked", "pat_osei", "pra_brun", "followUp", "room2", 1, 15, 40],
  ["A-317", "booked", "pat_khan", "pra_lind", "consultation", "room2", 2, 20, 60],
  ["A-318", "booked", "pat_vega", "pra_brun", "consultation", "room1", 3, 30, 75],
  ["A-319", "noShow", "pat_dahl", "pra_lind", "consultation", "room1", -1, 20, 60],
  ["A-320", "completed", "pat_haas", "pra_brun", "consultation", "room2", -2, 30, 75, "Knee pain eased. Continue exercises."],
  ["A-321", "completed", "pat_khan", "pra_sato", "scan", "imaging", -4, 45, 180, "Report sent to the referring doctor."],
  ["A-322", "completed", "pat_moro", "pra_lind", "followUp", "room1", -6, 15, 40, "Blood pressure back to normal."],
  ["A-323", "booked", "pat_ryan", "pra_okaf", "vaccination", "nurse", 6, 10, 25],
]

export const marigold: TenantSeed = {
  menu: ["appointment", "patient", "practitioner"],
  tenant: {
    id: "marigold", name: "Marigold Clinics", industry: "Healthcare", initials: "MC", locale: "en-GB",
    roles: [
      { id: "manager", label: "Practice manager", description: "Runs the clinic and can change the data model", customise: true, objects: { "*": "full" } },
      { id: "clinician", label: "Clinician", description: "Reads and writes clinical notes", customise: false, objects: { "*": "read", appointment: "write", patient: "write" } },
      { id: "reception", label: "Receptionist", description: "Books people in. Never sees clinical notes", customise: false, objects: { "*": "read", appointment: "write", patient: "write" } },
    ],
  },
  bundles: [
    {
      object: {
        apiName: "practitioner", label: "Practitioner", labelPlural: "Practitioners", icon: "stethoscope", nameField: "name",
        description: "Doctors, nurses and therapists",
        fields: [
          { apiName: "name", label: "Name", type: "text", required: true, maxLength: 60 },
          { apiName: "speciality", label: "Speciality", type: "select", required: true, options: [{ value: "general", label: "General practice" }, { value: "physio", label: "Physiotherapy" }, { value: "imaging", label: "Imaging" }, { value: "nursing", label: "Nursing" }] },
          { apiName: "email", label: "Work email", type: "email", required: true, unique: true },
          { apiName: "weeklySlots", label: "Weekly slots", type: "number", min: 0, required: true },
          { apiName: "bookedSlots", label: "Booked this week", type: "number", min: 0 },
          { apiName: "acceptingPatients", label: "Accepting patients", type: "boolean" },
        ],
      },
      layout: { sections: [
        { id: "person", title: "Person", items: [{ field: "name" }, { field: "speciality" }, { field: "email", span: 2 }] },
        { id: "week", title: "Working week", items: [{ field: "weeklySlots" }, { field: "bookedSlots" }, { field: "acceptingPatients" }] },
      ] },
      views: [{ id: "all", label: "Everyone", columns: ["name", "speciality", "weeklySlots", "bookedSlots", "acceptingPatients"], sort: { field: "name", direction: "asc" } }],
    },
    {
      object: {
        apiName: "patient", label: "Patient", labelPlural: "Patients", icon: "user", nameField: "fullName",
        description: "People registered at one of our clinics",
        fields: [
          { apiName: "fullName", label: "Full name", type: "text", required: true, maxLength: 80 },
          { apiName: "dateOfBirth", label: "Date of birth", type: "date", required: true },
          { apiName: "email", label: "Email", type: "email" },
          { apiName: "phone", label: "Phone", type: "text", maxLength: 24 },
          { apiName: "practitioner", label: "Usual practitioner", type: "reference", to: "practitioner" },
          { apiName: "payer", label: "Who pays", type: "select", required: true, options: [{ value: "self", label: "Pays themselves" }, { value: "insurer", label: "Insurer" }, { value: "employer", label: "Employer plan" }] },
          { apiName: "policyNumber", label: "Policy number", type: "text", maxLength: 30 },
          { apiName: "allergies", label: "Allergies", type: "longText", access: { read: ["manager", "clinician"], write: ["clinician"] } },
          { apiName: "remindersOk", label: "Can receive reminders", type: "boolean" },
        ],
        validationRules: [
          { id: "born-in-past", field: "dateOfBirth", message: "Date of birth can't be in the future", invalidWhen: { op: "gt", args: [{ var: "dateOfBirth" }, { op: "today", args: [] }] } },
          { id: "reminders-need-contact", field: "remindersOk", message: "Add an email or phone number first", invalidWhen: { op: "and", args: [{ var: "remindersOk" }, { op: "isBlank", args: [{ var: "email" }] }, { op: "isBlank", args: [{ var: "phone" }] }] } },
        ],
      },
      layout: { sections: [
        { id: "person", title: "Person", items: [{ field: "fullName", span: 2 }, { field: "dateOfBirth" }, { field: "practitioner" }] },
        { id: "contact", title: "Contact", items: [{ field: "email" }, { field: "phone" }, { field: "remindersOk", span: 2 }] },
        { id: "payment", title: "Payment", items: [{ field: "payer" }, { field: "policyNumber", visibleWhen: { op: "neq", args: [{ var: "payer" }, "self"] }, requiredWhen: { op: "neq", args: [{ var: "payer" }, "self"] } }] },
        { id: "clinical", title: "Clinical", items: [{ field: "allergies", span: 2 }] },
      ] },
      views: [{ id: "all", label: "All patients", columns: ["fullName", "dateOfBirth", "practitioner", "payer", "phone"], sort: { field: "fullName", direction: "asc" } }],
    },
    {
      object: {
        apiName: "appointment", label: "Appointment", labelPlural: "Appointments", icon: "calendar", nameField: "code",
        description: "A booked visit with a practitioner",
        fields: [
          { apiName: "code", label: "Code", type: "text", required: true, unique: true, maxLength: 12 },
          { apiName: "status", label: "Status", type: "select", required: true, options: [{ value: "booked", label: "Booked", tone: "neutral" }, { value: "checkedIn", label: "Checked in", tone: "info" }, { value: "completed", label: "Completed", tone: "good" }, { value: "noShow", label: "Didn't attend", tone: "bad" }] },
          { apiName: "patient", label: "Patient", type: "reference", to: "patient", required: true },
          { apiName: "practitioner", label: "Practitioner", type: "reference", to: "practitioner", required: true },
          { apiName: "type", label: "Visit type", type: "select", required: true, options: [{ value: "consultation", label: "Consultation" }, { value: "followUp", label: "Follow-up" }, { value: "vaccination", label: "Vaccination" }, { value: "scan", label: "Scan" }] },
          { apiName: "room", label: "Room", type: "select", helpText: "Scans need the imaging suite", options: [{ value: "room1", label: "Room 1" }, { value: "room2", label: "Room 2" }, { value: "nurse", label: "Nurse station" }, { value: "imaging", label: "Imaging suite" }],
            dependsOn: { field: "type", allow: { consultation: ["room1", "room2"], followUp: ["room1", "room2"], vaccination: ["nurse"], scan: ["imaging"] } } },
          { apiName: "date", label: "Date", type: "date", required: true },
          { apiName: "minutes", label: "Length", type: "number", unit: "min", min: 5, max: 180, required: true },
          { apiName: "fasting", label: "Must arrive fasting", type: "boolean" },
          { apiName: "fee", label: "Fee", type: "currency", currency: "GBP", min: 0 },
          { apiName: "clinicalNotes", label: "Clinical notes", type: "longText", maxLength: 2000, access: { read: ["manager", "clinician"], write: ["clinician"] } },
        ],
        validationRules: [{ id: "scan-length", field: "minutes", message: "Scans need at least 30 minutes", invalidWhen: { op: "and", args: [{ op: "eq", args: [{ var: "type" }, "scan"] }, { op: "lt", args: [{ var: "minutes" }, 30] }] } }],
      },
      layout: { sections: [
        { id: "visit", title: "Visit", items: [{ field: "code" }, { field: "status" }, { field: "patient" }, { field: "practitioner" }] },
        { id: "booking", title: "Booking", items: [{ field: "type" }, { field: "room" }, { field: "date" }, { field: "minutes" }, { field: "fasting", span: 2, visibleWhen: { op: "eq", args: [{ var: "type" }, "scan"] } }, { field: "fee" }] },
        { id: "clinical", title: "Clinical", items: [{ field: "clinicalNotes", span: 2 }] },
      ] },
      views: [
        { id: "today", label: "Today", columns: ["code", "status", "patient", "practitioner", "type", "room", "minutes"], filter: today, sort: { field: "code", direction: "asc" } },
        { id: "upcoming", label: "Upcoming", columns: ["code", "date", "patient", "practitioner", "type", "room"], filter: upcoming, sort: { field: "date", direction: "asc" } },
        { id: "board", label: "Board", type: "board", groupBy: "status", columns: ["code", "patient", "type"], sort: { field: "date", direction: "asc" } },
        { id: "all", label: "All appointments", columns: ["code", "status", "date", "patient", "practitioner", "type", "fee"], sort: { field: "date", direction: "desc" } },
      ],
    },
  ],
  records: {
    practitioner: [
      { id: "pra_lind", name: "Dr Maja Lindqvist", speciality: "general", email: "maja@marigold.example", weeklySlots: 60, bookedSlots: 57, acceptingPatients: false },
      { id: "pra_okaf", name: "Chidi Okafor", speciality: "nursing", email: "chidi@marigold.example", weeklySlots: 80, bookedSlots: 44, acceptingPatients: true },
      { id: "pra_sato", name: "Dr Ren Sato", speciality: "imaging", email: "ren@marigold.example", weeklySlots: 30, bookedSlots: 24, acceptingPatients: true },
      { id: "pra_brun", name: "Elise Brun", speciality: "physio", email: "elise@marigold.example", weeklySlots: 45, bookedSlots: 21, acceptingPatients: true },
    ],
    patient: [
      { id: "pat_osei", fullName: "Abena Osei", dateOfBirth: "1984-07-19", email: "abena@mail.example", phone: "020 7946 0101", practitioner: "pra_lind", payer: "insurer", policyNumber: "NH-44812", allergies: "Penicillin", remindersOk: true },
      { id: "pat_vega", fullName: "Tomás Vega", dateOfBirth: "1991-02-03", email: "tomas@mail.example", phone: null, practitioner: "pra_lind", payer: "self", policyNumber: null, allergies: null, remindersOk: true },
      { id: "pat_haas", fullName: "Greta Haas", dateOfBirth: "1957-11-28", email: null, phone: "020 7946 0144", practitioner: "pra_brun", payer: "insurer", policyNumber: "BX-90017", allergies: "Latex", remindersOk: true },
      { id: "pat_ryan", fullName: "Niamh Ryan", dateOfBirth: "2001-05-09", email: "niamh@mail.example", phone: "020 7946 0163", practitioner: "pra_okaf", payer: "self", policyNumber: null, allergies: null, remindersOk: false },
      { id: "pat_moro", fullName: "Luca Moro", dateOfBirth: "1969-09-14", email: "luca@mail.example", phone: null, practitioner: "pra_lind", payer: "employer", policyNumber: "EMP-2207", allergies: null, remindersOk: true },
      { id: "pat_dahl", fullName: "Ingrid Dahl", dateOfBirth: "1976-12-01", email: null, phone: "020 7946 0187", practitioner: "pra_sato", payer: "insurer", policyNumber: "NH-51190", allergies: "Iodine contrast", remindersOk: false },
      { id: "pat_khan", fullName: "Imran Khan-Reid", dateOfBirth: "1988-03-22", email: "imran@mail.example", phone: "020 7946 0129", practitioner: "pra_lind", payer: "employer", policyNumber: "EMP-3391", allergies: null, remindersOk: true },
    ],
    appointment: appointments.map(([code, state, patient, practitioner, type, room, offset, minutes, fee, clinicalNotes]) => ({
      id: `app_${code.slice(2)}`, code, status: state, patient, practitioner, type, room, date: day(offset), minutes, fee, fasting: type === "scan", clinicalNotes: clinicalNotes ?? null,
    })),
  },
  screens: [
    {
      id: "home", title: "Today at the clinic", subtitle: "Who is coming in, and who is ready for them",
      sections: [
        { id: "numbers", source: { kind: "counts", items: [
          { id: "today", label: "Visits today", object: "appointment", filter: today, view: "today" },
          { id: "waiting", label: "In the waiting room", object: "appointment", filter: { op: "eq", args: [status, "checkedIn"] }, tone: "info", view: "today" },
          { id: "missed", label: "Didn't attend", object: "appointment", filter: { op: "eq", args: [status, "noShow"] }, tone: "bad", view: "all" },
        ] } },
        { id: "today", source: { kind: "recordList", title: "Today's list", object: "appointment", view: "today", columns: ["status", "patient", "practitioner", "room"], limit: 6, emptyText: "No visits booked for today." } },
        { id: "upcoming", source: { kind: "recordList", title: "Coming up", object: "appointment", view: "upcoming", columns: ["date", "patient", "type"], limit: 4, emptyText: "Nothing booked yet." } },
        { id: "load", roles: ["manager", "reception"], source: { kind: "capacity", title: "Practitioner load this week", object: "practitioner", used: "bookedSlots", total: "weeklySlots", unit: "slots" } },
        { id: "shortcuts", source: { kind: "shortcuts", title: "Start something", items: [
          { id: "book", label: "Book a visit", description: "Any practitioner, any room", icon: "calendar", action: { type: "openForm", object: "appointment" } },
          { id: "register", label: "Register a patient", description: "Takes about two minutes", icon: "user", action: { type: "openForm", object: "patient" } },
        ] } },
        { id: "statuses", roles: ["manager"], source: { kind: "breakdown", title: "Appointments by status", object: "appointment", groupBy: "status", unit: "appointments" } },
        { id: "activity", source: { kind: "activity", title: "Recent changes", emptyText: "Edits made since the server started appear here." } },
      ],
      layouts: {
        wide: { main: ["numbers", "today", "upcoming"], side: ["shortcuts", "load", "statuses", "activity"] },
        compact: { main: ["shortcuts", "today", "numbers", "load", "upcoming", "statuses", "activity"], side: [] },
      },
    },
  ],
}

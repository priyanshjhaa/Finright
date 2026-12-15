import type { Actor, FixStep, Reason } from "./schema";

// Small helpers so each step states its verification level explicitly and readably.
const official = (text: string, actor: Actor, sourceIds: string[], note?: string): FixStep => ({
  text, actor, verification: "official", sourceIds, ...(note ? { note } : {}),
});
const secondary = (text: string, actor: Actor, sourceIds: string[], note?: string): FixStep => ({
  text, actor, verification: "secondary", sourceIds, ...(note ? { note } : {}),
});
const expert = (text: string, actor: Actor, sourceIds: string[] = [], note?: string): FixStep => ({
  text, actor, verification: "needs_expert_verification", sourceIds, ...(note ? { note } : {}),
});

const VERIFIED_ON = "2026-12-15";
/** Shared "something doesn't match / is wrong" terms for proximity pairs (English, Hindi, Hinglish). */
const WRONG = [
  "mismatch", "not match", "not matching", "not matched", "differs", "incorrect", "wrong",
  "galat", "match nahi", "मेल नहीं", "गलत", "अलग", "अंतर", "सही नहीं",
];

const EST = (text: string) => ({ text, isEstimate: true as const });

export const reasons: Reason[] = [
  // 1 ─────────────────────────────────────────────────────────────────────────
  {
    id: "NAME_MISMATCH",
    displayName: "Name mismatch",
    summary:
      "Member's name differs between EPFO records and Aadhaar, PAN, bank account, or across member IDs.",
    status: "current",
    matchers: {
      strongPhrases: [
        "name mismatch",
        "name does not match",
        "name not matching",
        "member name differs",
        "name differs",
        "mismatch in name",
      ],
      keywords: ["name", "spelling", "surname", "initials", "mismatch"],
      hindi: ["नाम मेल नहीं", "नाम में अंतर", "नाम गलत", "naam mismatch", "naam match nahi", "naam galat"],
      near: [{ subject: ["name", "naam", "नाम"], problem: WRONG, unless: ["father", "pita", "पिता", "pan", "पैन", "nominee"] }],
    },
    observedRemarks: [],
    whoActs: ["member", "employer", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Compare the name character-for-character on Aadhaar, the EPFO member profile, PAN and the bank account. Note which record is the odd one out.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      expert(
        "If Aadhaar itself has the wrong name, correct it with UIDAI first. EPFO validates profile details against Aadhaar, so fixing EPFO alone may fail.",
        "member",
      ),
      official(
        "If the UAN was issued on or after 1 Oct 2017 and is Aadhaar-verified, the member corrects the name online (Member Portal → Manage → Modify Basic Details) with Aadhaar OTP. No employer or EPFO approval and no documents are needed.",
        "member",
        ["S_NEWSONAIR_PROFILE_2025", "S_MEMBER_PORTAL"],
      ),
      official(
        "If the UAN was issued before 1 Oct 2017, the correction needs the employer's certification.",
        "employer",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      expert(
        "If the UAN is not linked to Aadhaar, submit a Joint Declaration through the employer, who forwards it to the EPFO field office for approval.",
        "epfo",
        [],
        "Reported by secondary sources (AscentHR) summarising the Jan 2025 circular; the circular text was not retrieved.",
      ),
      expert(
        "After the profile shows the corrected name, check that the bank account holder name also matches, then refile the claim.",
        "member",
      ),
    ],
    documentsNeeded: [
      { name: "Aadhaar (with correct name)", verification: "official" },
      { name: "PAN", when: "if PAN name is also involved", verification: "secondary" },
      {
        name: "Joint Declaration + supporting proof as specified by employer/EPFO",
        when: "UAN pre-Oct 2017 or not Aadhaar-linked",
        verification: "needs_expert_verification",
      },
    ],
    typicalResolution: EST("Same day (self-approval) to 2–4 weeks (employer / EPFO route)"),
    caveats: [
      "Self-correction eligibility depends on UAN issue date and Aadhaar verification. Check this first.",
    ],
    sourceIds: ["S_NEWSONAIR_PROFILE_2025", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 2 ─────────────────────────────────────────────────────────────────────────
  {
    id: "DOB_MISMATCH",
    displayName: "Date of birth mismatch",
    summary: "Date of birth in EPFO records differs from Aadhaar or across member IDs.",
    status: "current",
    matchers: {
      strongPhrases: [
        "date of birth mismatch",
        "dob mismatch",
        "date of birth does not match",
        "dob does not match",
        "date of birth differs",
        "dob differs",
        "mismatch in date of birth",
      ],
      keywords: ["dob", "date of birth", "birth date", "age", "जन्म तिथि", "janam tithi"],
      hindi: ["जन्म तिथि मेल नहीं", "जन्मतिथि मेल नहीं", "जन्म तिथि गलत", "janam tithi galat", "dob galat", "dob match nahi"],
      near: [{ subject: ["dob", "date of birth", "birth date", "janm tithi", "janam tithi", "जन्म तिथि", "जन्मतिथि"], problem: WRONG }],
    },
    observedRemarks: [],
    whoActs: ["member", "employer", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Compare DOB on Aadhaar, the EPFO member profile and every member ID linked to the UAN.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      official(
        "If the UAN was issued on or after 1 Oct 2017 and is Aadhaar-verified, the member corrects DOB online with Aadhaar OTP. No employer or EPFO approval is needed.",
        "member",
        ["S_NEWSONAIR_PROFILE_2025", "S_MEMBER_PORTAL"],
      ),
      official(
        "If the UAN was issued before 1 Oct 2017, the employer must certify the correction.",
        "employer",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      expert(
        "Large DOB changes may be limited and need specific proof (e.g. birth certificate, school certificate). Confirm the current tolerance and accepted documents before advising.",
        "epfo",
        [],
        "Older Joint Declaration SOPs had DOB-change limits; not confirmed for the Jan 2025 process.",
      ),
      expert(
        "DOB affects pension (EPS) eligibility, so flag cases where the correction changes the member's age band.",
        "member",
      ),
    ],
    documentsNeeded: [
      { name: "Aadhaar (with correct DOB)", verification: "official" },
      {
        name: "DOB proof (birth certificate / school leaving certificate / passport)",
        when: "employer / Joint Declaration route",
        verification: "needs_expert_verification",
      },
    ],
    typicalResolution: EST("Same day (self-approval) to 2–4 weeks (employer / EPFO route)"),
    caveats: [],
    sourceIds: ["S_NEWSONAIR_PROFILE_2025", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 3 ─────────────────────────────────────────────────────────────────────────
  {
    id: "AADHAAR_NOT_SEEDED",
    displayName: "Aadhaar not seeded / not verified",
    summary:
      "No verified Aadhaar is linked to the UAN, or Aadhaar demographic details don't match UIDAI data.",
    status: "current",
    matchers: {
      strongPhrases: [
        "aadhaar is not available against uan",
        "kindly seed aadhaar",
        "aadhaar not seeded",
        "aadhaar not linked",
        "aadhaar not verified",
        "aadhaar number, name, dob or gender mismatch",
        "aadhaar mismatch",
        "aadhaar seeding",
      ],
      keywords: ["aadhaar", "aadhar", "adhaar", "uidai", "seed", "seeding", "e-kyc", "ekyc"],
      hindi: ["आधार लिंक नहीं", "आधार नहीं जुड़ा", "aadhar link nahi", "aadhaar link nahi", "aadhar seed nahi"],
      near: [{ subject: ["aadhaar", "आधार"], problem: ["not linked", "not seeded", "not verified", "link nahi", "seed nahi", "लिंक नहीं", "नहीं जुड़ा", "जुड़ा नहीं"] }],
    },
    observedRemarks: [
      { text: "Aadhaar is not available against UAN, Kindly seed Aadhaar through employer", sourceId: "S_NIDHISETU_ERRORS" },
      { text: "AADHAAR number, Name, DOB or Gender mismatch with registered data", sourceId: "S_NIDHISETU_ERRORS" },
    ],
    whoActs: ["member", "employer"],
    primaryActor: "employer",
    fixSteps: [
      secondary(
        "Check Aadhaar status in the Member Portal KYC section. If the remark says 'seed Aadhaar through employer', the employer must seed it from the employer portal.",
        "member",
        ["S_NIDHISETU_ERRORS", "S_MEMBER_PORTAL"],
      ),
      secondary(
        "If the remark is a name / DOB / gender mismatch with Aadhaar, fix the profile first (see Name or DOB mismatch), then reseed.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      official(
        "For UAN activation and face authentication, use the UMANG app with Aadhaar Face Authentication (mandatory since 1 Aug 2025).",
        "member",
        ["S_KPMG_UAN_FAT_2025"],
      ),
      expert(
        "Check whether UMANG face authentication on an existing UAN also completes Aadhaar seeding, or only activation.",
        "member",
        ["S_KPMG_UAN_FAT_2025"],
      ),
    ],
    documentsNeeded: [{ name: "Aadhaar number (with mobile linked for OTP)", verification: "secondary" }],
    typicalResolution: EST("3–10 days once employer acts"),
    caveats: ["Depends on employer responsiveness when seeding must go via the employer."],
    sourceIds: ["S_NIDHISETU_ERRORS", "S_KPMG_UAN_FAT_2025"],
    lastVerified: VERIFIED_ON,
  },

  // 4 ─────────────────────────────────────────────────────────────────────────
  {
    id: "BANK_DETAILS_MISMATCH",
    displayName: "Bank details mismatch / invalid IFSC",
    summary:
      "Bank account number, IFSC or holder name failed verification, the IFSC is outdated (bank merger), or the account is closed / joint / third-party.",
    status: "current",
    matchers: {
      strongPhrases: [
        "invalid bank account number",
        "bank account details",
        "not as per kyc bank details",
        "invalid ifsc",
        "ifsc code invalid",
        "ifsc not valid",
        "bank account not verified",
        "bank details mismatch",
        "bank account mismatch",
        "account number mismatch",
      ],
      keywords: ["bank", "ifsc", "account", "a/c", "neft", "branch", "merged", "closed", "joint account", "बैंक"],
      hindi: ["बैंक खाता गलत", "बैंक विवरण गलत", "bank khata galat", "ifsc galat", "account number galat", "bank details galat"],
      near: [{ subject: ["bank", "ifsc", "account number", "बैंक", "खाता संख्या"], problem: [...WRONG, "invalid", "not valid", "अमान्य"] }],
    },
    observedRemarks: [
      {
        text: "Invalid Bank Account Number. Kindly update your bank account details through self mode or employer",
        sourceId: "S_NIDHISETU_ERRORS",
      },
    ],
    whoActs: ["member", "bank"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Confirm the account is active, held solely in the member's own name, and that the IFSC is current. Old IFSCs of merged banks are disabled.",
        "member",
        ["S_NIDHISETU_IFSC"],
      ),
      secondary(
        "If the bank merged or the branch changed, get the new IFSC from the bank's official IFSC finder or the branch.",
        "bank",
        ["S_NIDHISETU_IFSC"],
      ),
      official(
        "Update bank details in Member Portal → Manage → KYC, authenticated with Aadhaar OTP. Since 3 Apr 2025 no employer approval is needed; verification is done by the bank/NPCI.",
        "member",
        ["S_EPFO_BANK_SEEDING_2025", "S_BS_NO_CHEQUE_2025", "S_MEMBER_PORTAL"],
        "Some 2026 guides still say 'pending employer approval with DSC'. That's outdated per the April 2025 order.",
      ),
      secondary(
        "Wait until bank KYC shows 'Verified' before refiling. Claims filed while verification is pending get rejected again.",
        "member",
        ["S_NIDHISETU_IFSC"],
      ),
      expert(
        "If the claim shows 'Settled' but the money didn't arrive (returned by bank), do not file a fresh claim. Fix bank KYC and ask EPFO to re-credit via grievance.",
        "member",
        ["S_EPFIGMS"],
      ),
    ],
    documentsNeeded: [
      { name: "Bank passbook / statement (for the member's own cross-check)", verification: "secondary" },
    ],
    typicalResolution: EST("3–7 days for bank/NPCI verification, then refile"),
    caveats: [],
    sourceIds: ["S_EPFO_BANK_SEEDING_2025", "S_NIDHISETU_IFSC", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 5 ─────────────────────────────────────────────────────────────────────────
  {
    id: "KYC_INCOMPLETE",
    displayName: "KYC incomplete / pending approval",
    summary: "One or more KYC items (Aadhaar, PAN, bank) are not verified or are pending approval.",
    status: "current",
    matchers: {
      strongPhrases: [
        "kyc pending for approval",
        "kyc pending",
        "kyc not approved",
        "kyc not verified",
        "kyc incomplete",
        "kyc not updated",
        "kyc details not",
      ],
      keywords: ["kyc", "pending", "approval", "verification", "dsc", "केवाईसी"],
      hindi: ["केवाईसी लंबित", "केवाईसी अधूरा", "kyc pending hai", "kyc nahi hua", "kyc adhura"],
    },
    observedRemarks: [{ text: "KYC Pending for Approval", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member", "employer"],
    primaryActor: "employer",
    fixSteps: [
      secondary(
        "Check each KYC item (Aadhaar, PAN, bank) in Member Portal → Manage → KYC and note which one is not 'Verified'.",
        "member",
        ["S_NIDHISETU_ERRORS", "S_MEMBER_PORTAL"],
      ),
      official(
        "For bank KYC: since 3 Apr 2025, requests pending with employers are auto-approved after bank/NPCI verification.",
        "member",
        ["S_EPFO_BANK_SEEDING_2025"],
      ),
      expert(
        "For PAN or other KYC pending employer approval, ask the employer to approve with their DSC. Confirm which KYC types still need employer approval after 2025.",
        "employer",
      ),
      secondary(
        "Refile only after every KYC item shows verified.",
        "member",
        ["S_NIDHISETU_IFSC"],
      ),
    ],
    documentsNeeded: [{ name: "Aadhaar, PAN and bank details as seeded", verification: "secondary" }],
    typicalResolution: EST("2–10 days depending on employer"),
    caveats: ["If the employer has closed or is unresponsive, escalate. Consult an expert on the field-office route."],
    sourceIds: ["S_NIDHISETU_ERRORS", "S_EPFO_BANK_SEEDING_2025"],
    lastVerified: VERIFIED_ON,
  },

  // 6 ─────────────────────────────────────────────────────────────────────────
  {
    id: "DATE_OF_EXIT_MISSING",
    displayName: "Date of exit missing / incorrect",
    summary:
      "The previous employer has not marked the date of exit (DOE), or the DOE recorded is wrong.",
    status: "current",
    matchers: {
      strongPhrases: [
        "date of exit not updated",
        "date of exit not available",
        "date of exit not marked",
        "doe not updated",
        "doe not available",
        "date of leaving not",
        "date of exit mismatch",
        "date of exit can only be updated",
        "date of exit updation is not possible",
      ],
      keywords: ["date of exit", "doe", "exit date", "date of leaving", "dol", "last working", "निकास तिथि"],
      hindi: ["निकास तिथि अपडेट नहीं", "exit date update nahi", "exit date nahi", "doe nahi"],
      near: [{ subject: ["date of exit", "exit date", "doe", "exit", "छोड़ने की तारीख", "छोड़ने की तिथि", "निकास तिथि"], problem: ["not available", "missing", "not updated", "not marked", "not entered", "nahi", "नहीं"] }],
    },
    observedRemarks: [
      {
        text: "Date of exit can only be updated after 2 months of last contribution made by the employer",
        sourceId: "S_NIDHISETU_ERRORS",
      },
      {
        text: "No contribution was received date of exit updation is not possible please contact your employer",
        sourceId: "S_NIDHISETU_ERRORS",
      },
    ],
    whoActs: ["member", "employer", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Check View → Service History. 'Not available' against a member ID means the exit was never marked.",
        "member",
        ["S_DOE_GUIDE", "S_MEMBER_PORTAL"],
      ),
      secondary(
        "If 2 months have passed since the employer's last contribution, the member can mark exit themselves (Manage → Mark Exit) with Aadhaar OTP. Before 2 months, only the employer can.",
        "member",
        ["S_DOE_GUIDE", "S_NIDHISETU_ERRORS"],
      ),
      secondary(
        "The exit date must fall in the month of the last contribution. A self-marked exit cannot be edited afterwards, so double-check before submitting.",
        "member",
        ["S_DOE_GUIDE"],
      ),
      secondary(
        "If the portal says no contribution was received, the member must contact the employer.",
        "employer",
        ["S_NIDHISETU_ERRORS"],
      ),
      official(
        "If a wrong DOE is already recorded, it can be corrected via the profile-correction process (date of leaving is a correctable field since Jan 2025).",
        "member",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      expert(
        "If none of the above works (e.g. employer closed), raise a grievance on EPFiGMS.",
        "epfo",
        ["S_EPFIGMS"],
      ),
    ],
    documentsNeeded: [
      { name: "None for self-marking (Aadhaar OTP)", verification: "secondary" },
      { name: "Relieving letter / last payslip", when: "employer or grievance route", verification: "needs_expert_verification" },
    ],
    typicalResolution: EST("Same day (self-marking) to 2–3 weeks (employer / grievance)"),
    caveats: ["Cross-check with Finright's own DOE guide (S_FINRIGHT_DOE)."],
    sourceIds: ["S_DOE_GUIDE", "S_NIDHISETU_ERRORS", "S_NEWSONAIR_PROFILE_2025", "S_FINRIGHT_DOE"],
    lastVerified: VERIFIED_ON,
  },

  // 7 ─────────────────────────────────────────────────────────────────────────
  {
    id: "SERVICE_OVERLAP_MULTIPLE_IDS",
    displayName: "Service overlap / multiple member IDs",
    summary:
      "Two member IDs show employment for the same period, previous member IDs aren't merged, or one bank account is linked to several member IDs.",
    status: "current",
    matchers: {
      strongPhrases: [
        "service overlap",
        "overlapping service",
        "overlap in service",
        "multiple memberid",
        "multiple member id",
        "multiple member ids",
        "details of previous account are different",
      ],
      keywords: ["overlap", "member id", "previous member id", "previous account", "transfer", "form 13", "merge", "multiple uan", "सेवा अवधि", "purana member id"],
      hindi: ["सेवा अवधि ओवरलैप", "service overlap hai", "do member id"],
    },
    observedRemarks: [
      {
        text: "WARNING-520160 MULTIPLE MEMBERID FOR SAME BANK ACCOUNT, KINDLY VERIFY IN DETAIL BEFORE PROCESSING.",
        sourceId: "S_NIDHISETU_ERRORS",
      },
      {
        text: "Details of previous account are different than present account. Hence claim request cannot be processed.",
        sourceId: "S_NIDHISETU_ERRORS",
      },
    ],
    whoActs: ["member", "employer", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Open Service History and the passbook for every member ID. Compare DOJ/DOE with the months contributions were actually credited.",
        "member",
        ["S_NIDHISETU_OVERLAP"],
      ),
      official(
        "Correct a wrong DOJ or DOE through profile correction (both are correctable fields since Jan 2025).",
        "member",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      secondary(
        "If several IDs need fixing, correct the oldest member ID first and wait for approval before the next.",
        "member",
        ["S_NIDHISETU_OVERLAP"],
      ),
      secondary(
        "Transfer older member IDs into the current one (Form 13) before filing a final withdrawal.",
        "member",
        ["S_OVERLAP_CIRCULAR_2025"],
      ),
      secondary(
        "If a transfer claim was rejected only because of overlap, cite EPFO's 20 May 2025 circular (overlap alone isn't grounds for rejection) in a grievance.",
        "epfo",
        ["S_OVERLAP_CIRCULAR_2025", "S_EPFIGMS"],
        "Circular number/date as reported by a secondary source; verify against the original.",
      ),
      expert(
        "If an unknown member ID is attached to the UAN, decide whether it should be delinked. Delinking is not possible once a claim or transfer exists on it.",
        "employer",
        ["S_NIDHISETU_ERRORS"],
      ),
    ],
    documentsNeeded: [
      { name: "Passbooks / service history for all member IDs", verification: "secondary" },
      { name: "Appointment / relieving letters", when: "to evidence correct dates", verification: "needs_expert_verification" },
    ],
    typicalResolution: EST("2–6 weeks (sequential corrections + transfer)"),
    caveats: ["Often co-occurs with DATE_OF_EXIT_MISSING."],
    sourceIds: ["S_NIDHISETU_OVERLAP", "S_OVERLAP_CIRCULAR_2025", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 8 ─────────────────────────────────────────────────────────────────────────
  {
    id: "UAN_NOT_ACTIVATED",
    displayName: "UAN not activated",
    summary: "The member's UAN was never activated, so they can't log in or file online.",
    status: "current",
    matchers: {
      strongPhrases: [
        "uan not activated",
        "uan is not activated",
        "uan password not available",
        "activate your uan",
        "uan not active",
        "uan inactive",
      ],
      keywords: ["uan", "activate", "activation", "umang", "face authentication", "login", "password", "यूएएन"],
      hindi: ["यूएएन सक्रिय नहीं", "uan activate nahi", "uan chalu nahi", "uan active nahi"],
      near: [{ subject: ["uan", "यूएएन"], problem: ["not activated", "not active", "activate nahi", "सक्रिय नहीं"] }],
    },
    observedRemarks: [{ text: "Error! UAN password not available.", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member"],
    primaryActor: "member",
    fixSteps: [
      official(
        "Activate the UAN in the UMANG app using Aadhaar Face Authentication (FAT). Since 1 Aug 2025 this is the mandated route for UAN allotment and activation.",
        "member",
        ["S_KPMG_UAN_FAT_2025", "S_UAN_FAT_GUIDE"],
      ),
      secondary(
        "Install both UMANG and the Aadhaar Face RD app; keep the Aadhaar-linked mobile handy.",
        "member",
        ["S_UAN_FAT_GUIDE"],
      ),
      expert(
        "Confirm that the old website-based OTP activation is fully closed. Some guides say so, but this wasn't verified in the circular text.",
        "member",
      ),
    ],
    documentsNeeded: [{ name: "Aadhaar + Aadhaar-linked mobile", verification: "secondary" }],
    typicalResolution: EST("Same day"),
    caveats: [],
    sourceIds: ["S_KPMG_UAN_FAT_2025", "S_UAN_FAT_GUIDE", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 9 ─────────────────────────────────────────────────────────────────────────
  {
    id: "CHEQUE_OR_SIGNATURE_UNCLEAR",
    displayName: "Cheque leaf / passbook / signature unclear",
    summary:
      "Uploaded cheque or passbook image unreadable, unattested, missing the name, or the signature doesn't match. Largely removed for online claims since April 2025.",
    status: "legacy",
    matchers: {
      strongPhrases: [
        "member name not printed on cancelled cheque",
        "cancelled cheque not as per kyc",
        "cheque not clear",
        "cheque image not clear",
        "cheque leaf not clear",
        "photocopy of bank passbook not attested",
        "passbook not attested",
        "signature mismatch",
        "signature not clear",
        "signature not matching",
        "unclear cheque",
        "blurred cheque",
      ],
      keywords: ["cheque", "check leaf", "passbook", "signature", "attested", "blurred", "unreadable", "image", "चेक", "हस्ताक्षर"],
      hindi: ["चेक साफ नहीं", "हस्ताक्षर मेल नहीं", "cheque saaf nahi", "signature match nahi", "sign galat"],
      near: [{ subject: ["cheque", "signature", "passbook", "चेक", "हस्ताक्षर"], problem: ["not clear", "unclear", "blurred", "blurry", "illegible", "not legible", "not visible", "clear nahi", "saaf nahi", "साफ नहीं", "धुंधला"] }],
    },
    observedRemarks: [
      { text: "MEMBER NAME NOT PRINTED ON CANCELLED CHEQUE", sourceId: "S_NIDHISETU_ERRORS" },
      { text: "UAN CLAIM - CANCELLED CHEQUE NOT AS PER KYC BANK DETAILS", sourceId: "S_NIDHISETU_ERRORS" },
      { text: "PHOTOCOPY OF BANK PASSBOOK NOT ATTESTED BY THE AUTHORIZED SIGNATORY", sourceId: "S_NIDHISETU_ERRORS" },
    ],
    whoActs: ["member", "bank"],
    primaryActor: "member",
    fixSteps: [
      official(
        "Check whether the UAN-seeded bank account is validated by the bank/NPCI. If it is, cheque/passbook upload is not required for online claims (since 3 Apr 2025). Simply refile online.",
        "member",
        ["S_EPFO_BANK_SEEDING_2025", "S_BS_NO_CHEQUE_2025"],
      ),
      secondary(
        "If the portal still asks for an upload, use a sharp, uncropped scan showing the printed name, account number and IFSC.",
        "member",
        ["S_NIDHISETU_IFSC"],
      ),
      expert(
        "If the cheque has no printed name, get a personalised cheque book or a bank-attested passbook page from the branch.",
        "bank",
        ["S_NIDHISETU_ERRORS"],
      ),
      expert(
        "For signature mismatch on physical/offline claims, confirm the current procedure (e.g. bank-attested signature) with a Finright expert.",
        "member",
      ),
    ],
    documentsNeeded: [
      {
        name: "Cancelled cheque with printed name / bank-attested passbook",
        when: "only if the portal still requires an upload",
        verification: "secondary",
      },
    ],
    typicalResolution: EST("1–5 days"),
    caveats: [
      "If the rejection date is after April 2025 and bank KYC is verified, this remark is unusual. Check whether the bank account is actually validated.",
    ],
    sourceIds: ["S_EPFO_BANK_SEEDING_2025", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // 10 ────────────────────────────────────────────────────────────────────────
  {
    id: "FORM_15G_15H_ISSUE",
    displayName: "Form 15G / 15H or PAN (TDS) issue",
    summary:
      "TDS declaration missing, wrong form, or PAN missing/invalid on a withdrawal where TDS applies (service < 5 years and amount > ₹50,000).",
    status: "current",
    matchers: {
      strongPhrases: [
        "form 15g",
        "form 15h",
        "15g not",
        "15h not",
        "15g/15h",
        "tds declaration",
        "pan not available",
        "pan not seeded",
        "pan not verified",
      ],
      keywords: ["15g", "15h", "tds", "pan", "tax", "income tax", "192a", "फॉर्म 15जी", "टीडीएस", "tds kata"],
      hindi: ["फॉर्म 15जी नहीं", "pan nahi", "15g nahi", "15g upload nahi"],
    },
    observedRemarks: [],
    whoActs: ["member"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "First check whether TDS applies at all: only if total service (including transferred previous service) is under 5 years AND the withdrawal exceeds ₹50,000.",
        "member",
        ["S_BS_TDS_50K", "S_PAYTM_15G"],
      ),
      secondary(
        "Make sure a verified PAN is on the UAN profile. Form 15G/15H is not accepted without PAN.",
        "member",
        ["S_TAXBUDDY_PAN_TDS"],
      ),
      secondary(
        "Use Form 15G if under 60 with income below the taxable limit, Form 15H if 60 or older with nil tax payable. Fill completely, sign, and upload with the claim.",
        "member",
        ["S_PAYTM_15G"],
      ),
      expert(
        "TDS rate without PAN: recent guides say 20%, older ones say maximum marginal rate. Confirm the current rate before quoting it to a member.",
        "member",
        ["S_TAXBUDDY_PAN_TDS"],
      ),
      expert(
        "Exact rejection conditions for 15G/15H (unsigned, wrong year, wrong form) aren't documented in any source we found. Experts to confirm.",
        "member",
      ),
    ],
    documentsNeeded: [
      { name: "PAN (verified on UAN)", verification: "secondary" },
      { name: "Form 15G or 15H (signed)", when: "service < 5 yrs and amount > ₹50,000", verification: "secondary" },
    ],
    typicalResolution: EST("1–3 days to refile"),
    caveats: ["Excess TDS can be claimed back via ITR. Mention as an alternative to delaying the claim."],
    sourceIds: ["S_BS_TDS_50K", "S_TAXBUDDY_PAN_TDS", "S_PAYTM_15G"],
    lastVerified: VERIFIED_ON,
  },

  // 11 ────────────────────────────────────────────────────────────────────────
  {
    id: "CLAIM_ALREADY_SETTLED",
    displayName: "Claim already settled / duplicate claim",
    summary:
      "A claim of the same type was already settled on this member ID, or another claim is still pending.",
    status: "current",
    matchers: {
      strongPhrases: [
        "claim already settled",
        "already settled",
        "duplicate claim",
        "claim already pending",
        "another claim pending",
        "claim is already under process",
        "previous claim pending",
      ],
      keywords: ["settled", "duplicate", "pending claim", "already", "previous claim"],
      hindi: ["पहले से निपटान", "already settle ho chuka", "claim pehle se", "duplicate claim hai", "pehle hi settle", "पहले ही निपटा"],
    },
    observedRemarks: [{ text: "CLAIM ALREADY SETTLED", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Check claim status and passbook for an earlier settled or pending claim on the same member ID.",
        "member",
        ["S_ALREADY_SETTLED_GUIDE", "S_NIDHISETU_ERRORS"],
      ),
      secondary(
        "If another claim is still pending, wait for it. Don't file in parallel.",
        "member",
        ["S_ALREADY_SETTLED_GUIDE"],
      ),
      expert(
        "If the earlier claim shows 'Settled' but money was returned by the bank, don't refile. Fix bank KYC and request re-credit via grievance.",
        "epfo",
        ["S_EPFIGMS"],
      ),
      secondary(
        "If a balance remains after an earlier settlement (e.g. later credits), refile with a passbook copy and a short application showing the remaining amount.",
        "member",
        ["S_LLA_REJECTIONS"],
        "Source is from 2020; confirm current practice.",
      ),
      expert(
        "Make sure the claim is filed against the correct (current) member ID; an old, already-settled ID will be rejected.",
        "member",
      ),
      expert(
        "If rejected again, raise an EPFiGMS grievance quoting each rejection and date.",
        "epfo",
        ["S_EPFIGMS"],
      ),
    ],
    documentsNeeded: [
      { name: "Passbook copy showing remaining balance", when: "balance remains after settlement", verification: "secondary" },
    ],
    typicalResolution: EST("1–4 weeks"),
    caveats: ["A reported newer circular says residual balances should be paid, not rejected. Number and date unconfirmed."],
    sourceIds: ["S_ALREADY_SETTLED_GUIDE", "S_NIDHISETU_ERRORS", "S_LLA_REJECTIONS"],
    lastVerified: VERIFIED_ON,
  },

  // 12 ────────────────────────────────────────────────────────────────────────
  {
    id: "NOT_ELIGIBLE",
    displayName: "Not eligible (service / unemployment period / limit)",
    summary:
      "Service on the member ID, or time since leaving the job, is shorter than the claim type requires, or the amount exceeds the allowed limit.",
    status: "rules_in_flux",
    matchers: {
      strongPhrases: [
        "not eligible-insufficient service",
        "not eligible",
        "insufficient service",
        "exceeds limit",
        "not unemployed",
        "unemployment period",
        "eligibility not met",
        "ineligible",
      ],
      keywords: ["eligible", "eligibility", "service", "unemployed", "months", "limit", "minimum"],
      hindi: ["पात्र नहीं", "eligible nahi", "service kam", "abhi eligible nahi"],
    },
    observedRemarks: [{ text: "NOT ELIGIBLE-INSUFFICIENT SERVICE", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member", "epfo"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Identify the claim type (final settlement, partial withdrawal, pension) and the service visible on this member ID. Unmerged previous IDs often cause 'insufficient service', so transfer them first.",
        "member",
        ["S_NIDHISETU_ERRORS", "S_OVERLAP_CIRCULAR_2025"],
      ),
      official(
        "Partial withdrawal (rules from 13 Oct 2025 CBT): 12 months minimum service for all categories; a minimum balance of 25% of contributions must remain.",
        "member",
        ["S_PIB_CBT238", "S_PIB_REFORMS_FOLLOWUP"],
      ),
      official(
        "Premature final settlement: the 13 Oct 2025 CBT raised the unemployment wait from 2 to 12 months (final pension withdrawal: 36 months).",
        "member",
        ["S_PIB_CBT238"],
      ),
      expert(
        "On 19 Nov 2026 the CBT approved going back to a 2-month wait and a 10% minimum balance, but as of mid-Dec 2026 this awaits gazette notification. Check the current status before advising a member to refile.",
        "epfo",
        ["S_PIB_CBT240", "S_UPSTOX_CBT240_STATUS", "S_CALCGURU_CBT240"],
      ),
      expert(
        "If not yet eligible for final settlement, consider whether a partial withdrawal fits the member's need.",
        "member",
      ),
    ],
    documentsNeeded: [{ name: "Service history / passbook for all member IDs", verification: "secondary" }],
    typicalResolution: EST("Depends on eligibility date; transfer-first cases 2–6 weeks"),
    caveats: [
      "Withdrawal rules changed in Oct 2025 and again (pending notification) in Nov 2026. Re-verify this entry whenever EPFO notifies scheme amendments.",
    ],
    sourceIds: ["S_PIB_CBT238", "S_PIB_CBT240", "S_UPSTOX_CBT240_STATUS", "S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },

  // ── Extra reasons found during research ─────────────────────────────────────
  {
    id: "FATHER_NAME_MISMATCH",
    displayName: "Father's name mismatch",
    summary: "Father's name differs between member IDs or between the claim and the profile.",
    status: "current",
    matchers: {
      strongPhrases: ["fathers name differs", "father's name differs", "father name mismatch", "father's name mismatch", "father name differs"],
      keywords: ["father", "father's", "fathers", "parent", "पिता का नाम", "pita ka naam"],
      hindi: ["पिता का नाम अलग", "पिता का नाम गलत", "pita ka naam galat", "father ka naam galat"],
      near: [{ subject: ["father", "pita", "पिता"], problem: WRONG }],
    },
    observedRemarks: [{ text: "FATHERs NAME DIFFERS", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member", "employer"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Compare father's name across all member IDs and the UAN profile.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      official(
        "Correct it via profile correction. Father's/mother's name is a self-correctable field for Aadhaar-verified UANs issued on or after 1 Oct 2017; older UANs need employer certification.",
        "member",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      expert("After correction, refile the claim or transfer that was rejected.", "member"),
    ],
    documentsNeeded: [{ name: "None for self-correction (Aadhaar OTP)", verification: "official" }],
    typicalResolution: EST("Same day to 2–4 weeks"),
    caveats: [],
    sourceIds: ["S_NIDHISETU_ERRORS", "S_NEWSONAIR_PROFILE_2025"],
    lastVerified: VERIFIED_ON,
  },
  {
    id: "PAN_NAME_MISMATCH",
    displayName: "PAN name mismatch",
    summary: "Name against the UAN doesn't match the name in Income Tax Department (PAN) records.",
    status: "current",
    matchers: {
      strongPhrases: [
        "name against uan does not match with the name in income tax department",
        "does not match with the name in income tax",
        "pan name mismatch",
        "pan mismatch",
      ],
      keywords: ["income tax", "pan", "itd", "पैन"],
      hindi: ["पैन नाम मेल नहीं", "pan naam galat", "pan name match nahi"],
      near: [{ subject: ["pan", "पैन"], problem: WRONG }],
    },
    observedRemarks: [
      { text: "Name against UAN does not match with the NAME in Income Tax Department", sourceId: "S_NIDHISETU_ERRORS" },
    ],
    whoActs: ["member"],
    primaryActor: "member",
    fixSteps: [
      secondary(
        "Find which record is wrong: the EPFO profile name or the PAN name.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      official(
        "If the EPFO name is wrong, correct it via profile correction (see Name mismatch).",
        "member",
        ["S_NEWSONAIR_PROFILE_2025"],
      ),
      expert(
        "If the PAN name is wrong, correct it with the PAN service providers (Protean / UTIITSL), then re-add PAN in EPFO KYC.",
        "member",
      ),
    ],
    documentsNeeded: [{ name: "PAN card", verification: "secondary" }],
    typicalResolution: EST("1–3 weeks (PAN correction is the slow part)"),
    caveats: ["Only blocks claims where PAN is needed, e.g. TDS cases."],
    sourceIds: ["S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },
  {
    id: "EXEMPTED_ESTABLISHMENT",
    displayName: "Exempted establishment (PF Trust)",
    summary: "The employer runs its own PF trust; the claim must go to the trust, not EPFO.",
    status: "current",
    matchers: {
      strongPhrases: ["exempted establishment", "pertain to exempted establishment", "pf trust", "exempted trust"],
      keywords: ["exempted", "trust", "ट्रस्ट"],
      hindi: ["pf trust hai"],
    },
    observedRemarks: [
      {
        text: "Passbook not available to this Member-id as this pertain to exempted establishment (i.e. Trust)",
        sourceId: "S_NIDHISETU_ERRORS",
      },
    ],
    whoActs: ["member", "employer"],
    primaryActor: "employer",
    fixSteps: [
      secondary(
        "Confirm the employer is an exempted establishment. Its PF is held by the company's PF trust.",
        "member",
        ["S_NIDHISETU_ERRORS"],
      ),
      expert(
        "File the withdrawal or transfer through the employer's PF trust as per the trust's own process.",
        "employer",
      ),
    ],
    documentsNeeded: [{ name: "As required by the PF trust", verification: "needs_expert_verification" }],
    typicalResolution: EST("Varies by trust"),
    caveats: [],
    sourceIds: ["S_NIDHISETU_ERRORS"],
    lastVerified: VERIFIED_ON,
  },
  {
    id: "UNSPECIFIED_REMARK",
    displayName: "No specific reason given",
    summary:
      "EPFO's remark is a placeholder (e.g. just 'OK') or too vague to tell the cause. Always needs expert review.",
    status: "current",
    matchers: {
      strongPhrases: ["discrepancies found", "rejected ok", "remarks: ok", "reason: ok", "other reasons", "as per rules"],
      keywords: ["discrepancy", "discrepancies", "other"],
      hindi: [],
    },
    observedRemarks: [{ text: "OK", sourceId: "S_NIDHISETU_ERRORS" }],
    whoActs: ["member", "epfo"],
    primaryActor: "epfo",
    fixSteps: [
      expert(
        "Run a full check: KYC status, profile vs Aadhaar, service history and DOE for every member ID, bank verification.",
        "member",
      ),
      expert(
        "Raise a grievance on EPFiGMS asking the field office to state the specific reason for rejection.",
        "epfo",
        ["S_EPFIGMS"],
      ),
    ],
    documentsNeeded: [],
    typicalResolution: EST("2–4 weeks (grievance response)"),
    caveats: ["The classifier always routes this to 'Needs expert review'."],
    sourceIds: ["S_NIDHISETU_ERRORS", "S_EPFIGMS"],
    lastVerified: VERIFIED_ON,
  },
];

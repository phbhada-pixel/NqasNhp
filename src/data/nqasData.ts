import {
  POINT_TOOLKIT_META,
  RECORD_TOOLKIT_META,
  formatMarathiAssessmentMethod,
} from './nqasToolkitMarathiData';

export interface EvidenceFile {
  id: string;
  driveFileId?: string;
  pointId: string;
  name: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  dataUrl: string; // Base64 Data URL for PDF merging & direct Drive sync
  uploadedAt: string;
  storageLocation: 'local-indexeddb' | 'github-repo' | 'cloud-drive';
  remoteUrl?: string;
}

export interface NqasReferencePoint {
  id: string; // Unique ID e.g. "ME_A4.1_1"
  recordNo: string; // e.g. "ME A4.1"
  areaCode: string; // e.g. "A"
  areaOfConcern: string; // e.g. "Area of Concern - A Service Provision"
  measurableElement: string;
  marathiMeasurableElement: string;
  srNo: number;
  description: string;
  marathiCheckpoint: string;
  assessmentMethod: string;
  marathiAssessmentMethod: string;
  meansOfVerification: string;
  marathiMeansOfVerification: string;
  rrNo: string; // e.g. "RR-001" or "—" if blank in original PDF
  pageNo: number; // Original PDF page number (1 to 60)
}

export interface NqasMisalRecord {
  recordNo: string; // e.g. "ME A4.1"
  areaCode: string; // A, B, C, D, E, F, G, H
  subject: string; // e.g. "Area of Concern - A Service Provision"
  measurableElement: string;
  marathiMeasurableElement: string;
  officeName: string; // "प्राथमिक आरोग्य केंद्र भादा"
  branchName: string; // "राष्ट्रीय आरोग्य कार्यक्रम"
  year: string; // "2026"
  department: string;
  fileNo: string;
  startDate: string; // "01/04/2026"
  endDate: string;
  pageNumbers: number[];
  points: NqasReferencePoint[];
}

export const AREAS_OF_CONCERN: { code: string; title: string; marathiTitle: string }[] = [
  { code: 'A', title: 'Area of Concern - A Service Provision', marathiTitle: 'सेवा तरतूद (Service Provision)' },
  { code: 'B', title: "Area of Concern B - Patients' Right", marathiTitle: 'रुग्णांचे हक्क (Patients\' Right)' },
  { code: 'C', title: 'Area of Concern - C Inputs', marathiTitle: 'संसाधने व मनुष्यबळ (Inputs)' },
  { code: 'D', title: 'Area of Concern - D Support Services', marathiTitle: 'सहाय्यक सेवा (Support Services)' },
  { code: 'E', title: 'Area of Concern - E Clinical Services & National Health Programmes', marathiTitle: 'क्लिनिकल सेवा व राष्ट्रीय आरोग्य कार्यक्रम' },
  { code: 'F', title: 'Area of Concern - F Infection Control', marathiTitle: 'संसर्ग नियंत्रण (Infection Control)' },
  { code: 'G', title: 'Area of Concern - G Quality Management', marathiTitle: 'गुणवत्ता व्यवस्थापन (Quality Management)' },
  { code: 'H', title: 'Area of Concern - H Outcomes', marathiTitle: 'निष्पत्ती व निर्देशांक (Outcomes)' },
];

interface RawRecordSeed {
  recordNo: string;
  areaCode: string;
  subject: string;
  pages: number[];
  items: [number, string, string, number][]; // [srNo, description, rrNo, pageNo]
}

const RAW_RECORDS: RawRecordSeed[] = [
  {
    recordNo: 'ME A4.1',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [1],
    items: [
      [1, 'Case detection & Early diagnosis of malaria case', 'RR-001', 1],
      [2, 'Chemoprophylaxis of Malarial Cases', 'RR-002', 1],
      [3, 'Management of malarial cases', 'RR-003', 1],
      [4, 'Referral of malaria cases', 'RR-004', 1],
      [5, 'Preventive Activites for Malaria control', 'RR-005', 1],
      [6, 'Diagnosis & treatment for local prevalent vector born Disease', 'RR-006', 1],
    ],
  },
  {
    recordNo: 'ME A4.2',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [2],
    items: [
      [1, 'Availability of case detection & Early diagnosis of TB', 'RR-007', 2],
      [2, 'Availability / Linkage to microscopic centre', 'RR-008', 2],
      [3, 'Availability of functional DOT Centre', 'RR-009', 2],
      [4, 'Treatment of tuberculosis', 'RR-010', 2],
      [5, 'Management of Common complication & side effects of treatment', 'RR-011', 2],
      [6, 'Linkage for chest X ray & culture sensitivity of Mycobacterium bacilli for diagnosis of TB', 'RR-012', 2],
    ],
  },
  {
    recordNo: 'ME A4.3',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [3],
    items: [
      [1, 'Early detection of leprosy & its complications', 'RR-013', 3],
      [2, 'Early referral of disabled cases', 'RR-014', 3],
      [3, 'Diagnosis & treatment', 'RR-015', 3],
      [4, 'Referral Services for complicated laprosy cases', 'RR-016', 3],
    ],
  },
  {
    recordNo: 'ME A4.4',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [4],
    items: [
      [1, 'Early detection of HIV', 'RR-017', 4],
      [2, 'Availability/ Referral linkage with ICTC for confirmation of HIV status', 'RR-018', 4],
      [3, 'Condom Promotion & distribution among high risk groups', 'RR-019', 4],
      [4, 'Counselling & guide patient with HIV/AIDS for receiving ART', 'RR-020', 4],
      [5, 'Support to patients receiving ART for their adherence', 'RR-021', 4],
      [6, 'Linkage with Microscopic centre for HIV TB coordination', 'RR-022', 4],
    ],
  },
  {
    recordNo: 'ME A4.5',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [5],
    items: [
      [1, 'Screening and correction of refractive errors', 'RR-023', 5],
      [2, 'Medical treatment for prevention &control of common Eye diseases', 'RR-024', 5],
      [3, 'Availability of diagnosis & Referral services for cataract cases', 'RR-025', 5],
      [4, 'Survey for prevalence of various eye diseases & Health Education for prevention of various eye diseases', 'RR-026', 5],
    ],
  },
  {
    recordNo: 'ME A4.6',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [6],
    items: [
      [1, 'Early identification & treatment of common mental disorders in OPD', 'RR-027', 6],
      [2, 'Referral of difficult cases to DH/ Psychiatric', 'RR-028', 6],
      [3, 'Follow up of the cases having treatment at higher central', 'RR-029', 6],
    ],
  },
  {
    recordNo: 'ME A4.7',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [7],
    items: [
      [1, 'Geriatric clinic on fixed day for Conducting a routine health assessment & treatment', 'RR-030', 7],
      [2, 'Sensitization on promotional, preventive and rehabilitative aspects of geriatrics', 'RR-031', 7],
    ],
  },
  {
    recordNo: 'ME A4.8',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [8],
    items: [
      [1, 'Health Promotion Services to modify individual, group and community behaviour', 'RR-032', 8],
      [2, 'Early detection, management and referral of Diabetes Mellitus, Hypertension and other Cardiovascular diseases and Stroke', 'RR-033', 8],
    ],
  },
  {
    recordNo: 'ME A4.9',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [9],
    items: [
      [1, 'Weekly reporting of epidemic prone diseases', 'RR-034', 9],
    ],
  },
  {
    recordNo: 'ME A4.10',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [10],
    items: [
      [1, 'Early identification of cases of hearing impairment', 'RR-035', 10],
      [2, 'Ear Screening Camps', 'RR-036', 10],
      [3, 'Primary ear care for common problems', 'RR-037', 10],
      [4, 'Rehabilitation services', 'RR-038', 10],
    ],
  },
  {
    recordNo: 'ME A4.11',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [11],
    items: [
      [1, 'Screening of general health of school going children', 'RR-039', 11],
      [2, 'Early detection, diagnosis, treatment and referal for health problems', 'RR-040', 11],
      [3, 'Micronutrient (vit A & IFA) Management', 'RR-041', 11],
      [4, 'Deworming as per National guidelines', 'RR-042', 11],
      [5, 'Health Promotion & health education', 'RR-043', 11],
    ],
  },
  {
    recordNo: 'ME A4.12',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [12],
    items: [
      [1, 'Functional Immunization Clinic', 'RR-044', 12],
      [2, 'Immunization of Pregnant Women', 'RR-045', 12],
      [3, 'Immunization of Newborn (Zero Dose)', 'RR-046', 12],
      [4, 'Immunization of Infants', 'RR-047', 12],
      [5, 'Immunization of Children', 'RR-048', 12],
      [6, 'Vit A', 'RR-049', 12],
      [7, 'Management & logistic support for immunization program', 'RR-050', 12],
    ],
  },
  {
    recordNo: 'ME A4.13',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [13],
    items: [
      [1, 'Promotion & monitoring for consumption of iodized salt', 'RR-051', 13],
    ],
  },
  {
    recordNo: 'ME A4.14',
    areaCode: 'A',
    subject: 'Area of Concern - A Service Provision',
    pages: [14],
    items: [
      [1, 'Promotion of quitting of tobacco in the community.', 'RR-052', 14],
      [2, 'Counselling service on tobacco cessation to all smokers/tobacco users.', 'RR-053', 14],
    ],
  },
  {
    recordNo: 'ME B1.2',
    areaCode: 'B',
    subject: "Area of Concern B - Patients' Right",
    pages: [15],
    items: [
      [1, 'Availability of Information for services under all National Health Program', 'ME-B1.2-01', 15],
    ],
  },
  {
    recordNo: 'ME B1.4',
    areaCode: 'B',
    subject: "Area of Concern B - Patients' Right",
    pages: [16],
    items: [
      [1, 'Availability & display of IEC material for RNTCP', 'ME-B1.4-01', 16],
      [2, 'Availability & display of IEC material for NVBDCP', 'ME-B1.4-02', 16],
      [3, 'Availability & display of IEC material under National blindness control program is available', 'ME-B1.4-03', 16],
      [4, 'Availability of IEC kit for mental health program', 'ME-B1.4-04', 16],
      [5, 'Availability of IEC material for National Deafness Control Program', 'ME-B1.4-05', 16],
      [6, 'Provision of basic information on modes of transmission and prevention of HIV/AIDS for promoting behavioural change and reducing vulnerability.', 'ME-B1.4-06', 16],
    ],
  },
  {
    recordNo: 'ME C3.3',
    areaCode: 'C',
    subject: 'Area of Concern - C Inputs',
    pages: [17],
    items: [
      [1, 'Availability of Multiple Health worker/ MPW as per guideline', 'RR-054', 17],
    ],
  },
  {
    recordNo: 'ME C3.5',
    areaCode: 'C',
    subject: 'Area of Concern - C Inputs',
    pages: [18, 19],
    items: [
      [1, 'Training of Medical officer for RNTCP', 'RR-055', 18],
      [2, 'Training on Lab technician for RNTCP', 'RR-056', 18],
      [3, 'Training for Pharmacist RNTCP', 'RR-057', 18],
      [4, 'Training for MPW module under RNTCP', 'RR-058', 18],
      [5, 'Training of Aganwadi workers/ ANM/Community volunteer under RNTCP', 'RR-059', 18],
      [6, 'Re-training is conducted as per retraining schedules of RNTCP', 'RR-060', 18],
      [7, 'Induction training for newly appointed LT working for NVBDCP', 'RR-061', 18],
      [8, 'Reorientation training for LT working for NVBDCP', 'RR-062', 18],
      [9, 'Refresher Training of Ophthalmic Assistants on refraction and other procedures under National Blindness Control Program', 'RR-063', 18],
      [10, 'Training of Medical officer under National Blindness Control Program', 'RR-064', 18],
      [11, 'Training of MO for mental health program', 'RR-065', 18],
      [12, 'Training of Health Worker for Mental health Program', 'RR-066', 19],
      [13, 'Training of Medical Officer for National Deafness Control Program', 'RR-067', 19],
      [14, 'Training of nurse/ ANM/ AWW supervisors at PHC on National Deafness Control Program', 'RR-068', 19],
      [15, 'Training of MO on National Program for Health care of elderly', 'RR-069', 19],
      [16, 'Training of Paramedics staff for National Program for Health care of elderly', 'RR-070', 19],
      [17, 'Training of MO on immunization', 'RR-071', 19],
      [18, 'Training of Health workers on immunization', 'RR-072', 19],
      [19, 'Training of Cold chain handlers on immunization', 'RR-073', 19],
      [20, 'Training on NACP', 'RR-074', 19],
      [21, 'Training on leprosy', 'RR-075', 19],
      [22, 'Training on IDSP', 'RR-076', 19],
      [23, 'Training on School health Program', 'RR-077', 19],
      [24, 'Training on Tabacco control', 'RR-078', 19],
    ],
  },
  {
    recordNo: 'ME C4.1',
    areaCode: 'C',
    subject: 'Area of Concern - C Inputs',
    pages: [20],
    items: [
      [1, 'Availability of Anti tuberculor drugs under RNTCP', 'RR-079', 20],
      [2, 'Availability of drugs under NVBDCP', 'RR-080', 20],
      [3, 'Availability of Drugs for National Leprosy Eradication Program', 'RR-081', 20],
      [4, 'Availability of Drugs for Mental Health Program', 'RR-082', 20],
    ],
  },
  {
    recordNo: 'ME D8.1',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [21],
    items: [
      [1, 'Reporting is done on Form 01 (MF 2)', 'RR-083', 21],
      [2, 'Reporting is done on Form 02 (MF 4)', 'RR-084', 21],
      [3, 'Reporting is done on Form 03 (MF 5)', 'RR-085', 21],
      [4, 'Reporting is done on Form 08 (MF 16)', 'RR-086', 21],
    ],
  },
  {
    recordNo: 'ME D8.2',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [22],
    items: [
      [1, 'Availability of Quarterly reports on New and retreatment cases of TB', 'RR-087', 22],
      [2, 'Availability of Quarterly report on sputum conversion of New and retreatment cases registered 4-6 month earlier', 'RR-088', 22],
      [3, 'Availability of Quarterly report on result of treatment of TB patient registered 13-15 month earlier.', 'RR-089', 22],
      [4, 'Availability of Monthly report on Program Management, Logistics and Microscopy by Peripheral Health Institutions', 'RR-090', 22],
      [5, 'Monthly report on programme management, logistics and microscopy filled at all healthcare facilities & sent to CMO/DTO/ concerned TU within defined period', 'RR-091', 22],
    ],
  },
  {
    recordNo: 'ME D8.3',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [23],
    items: [
      [1, 'Reporting is done on MLF -04 under NLEP', 'RR-092', 23],
    ],
  },
  {
    recordNo: 'ME D8.4',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [24],
    items: [
      [1, 'Monthly ICTC report', 'RR-093', 24],
      [2, 'Monthly HIV-TB report', 'RR-094', 24],
      [3, 'Details of referral to & from various facilities', 'RR-095', 24],
    ],
  },
  {
    recordNo: 'ME D8.7',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [25],
    items: [
      [1, 'Reporting is done on form 2 for NPHCE', 'RR-096', 25],
    ],
  },
  {
    recordNo: 'ME D8.9',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [26],
    items: [
      [1, 'Check form S is filled for information required', 'RR-097', 26],
      [2, 'Reporting format (Form S) are sent to PHC as per guidelines', 'RR-098', 26],
      [3, 'Check form P is filled for information required', 'RR-099', 26],
      [4, 'Reporting format (Form P) are sent to DSU as per guidelines', 'RR-100', 26],
      [5, 'Check form L is filled for information required', 'RR-101', 26],
      [6, 'Reporting format (Form L) are sent to District Surveillance Unit (DSU) as per guidelines', 'RR-102', 26],
      [7, 'Check form W is filled for information required as per format', 'RR-103', 26],
      [8, 'Reporting format (Form W) are sent to District surveillance unit (DSU) as per guidelines', 'RR-104', 26],
      [9, 'PHC ensures the submission of data from Sub centre & other rural reporting points', 'RR-105', 26],
      [10, 'PHC ensure submission of data to DSU', 'RR-106', 26],
      [11, 'MO is aware of what to do with form S submitted by sub centre', 'RR-107', 26],
    ],
  },
  {
    recordNo: 'ME D8.10',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [27],
    items: [
      [1, 'Reporting format on PHC', 'RR-108', 27],
    ],
  },
  {
    recordNo: 'ME D8.12',
    areaCode: 'D',
    subject: 'Area of Concern - D Support Services',
    pages: [28],
    items: [
      [1, 'Staff Know AEFI cases to be reported immediately to MO/ District Immunization Officer', 'ME-D8.12-01', 28],
      [2, 'Formats for First Information Report & Preliminery Investigation Report are available at the faclity', 'RR-109', 28],
      [3, 'Staff is awrae of Cycle time for reporting FIR/PIR', 'ME-D8.12-03', 28],
      [4, 'Routine Monthly reporting is done to District Immunization Officer', 'RR-110', 28],
    ],
  },
  {
    recordNo: 'ME E5.4',
    areaCode: 'E',
    subject: 'Area of Concern - E Clinical Services',
    pages: [29],
    items: [
      [1, 'Availability of Form / Format for testing and Diagnosis of TB under RNTCP', 'RR-111', 29],
      [2, 'Availability of formats for National Leprosy Eradication Program', 'RR-112', 29],
    ],
  },
  {
    recordNo: 'ME E5.5',
    areaCode: 'E',
    subject: 'Area of Concern - E Clinical Services',
    pages: [30],
    items: [
      [1, 'Availability of Records for RNTCP', 'RR-113', 30],
      [2, 'Blind register is maintained at facility', 'RR-114', 30],
      [3, 'Availability of records for National Leprosy Eradication Program', 'RR-115', 30],
      [4, 'Availability of Records for School Health Program', 'RR-116', 30],
    ],
  },
  {
    recordNo: 'ME E 8.4',
    areaCode: 'E',
    subject: 'Area of Concern - E Clinical Services',
    pages: [31],
    items: [
      [1, 'Medical Practioner fills standardized laboratory form for sputum examination', 'RR-117', 31],
      [2, 'Laboratory staff follow guideline for collecting sputum for smear microscopy', 'RR-118', 31],
      [3, 'Laboratory staff/ health worker provide guidance to patient for sputum collection', 'ME-E8.4-03', 31],
      [4, 'Laboratory staff is aware of methodology for smear preparation & staining slides', 'RR-119', 31],
      [5, 'Staff is aware of how to examine and interpetate sputum smear', 'RR-120', 31],
      [6, 'Instruction to Ziel Neelsen Staining procedure & interpretation chart are displayed at working station', 'ME-E8.4-06', 31],
    ],
  },
  {
    recordNo: 'ME E 8.5',
    areaCode: 'E',
    subject: 'Area of Concern - E Clinical Services',
    pages: [32],
    items: [
      [1, 'Availability of Standard operating procedure for equipments required for malarial diagnosis', 'RR-121', 32],
      [2, 'Availability of Standard operating procedure for processes required for malarial diagnosis', 'RR-122', 32],
    ],
  },
  {
    recordNo: 'ME E15.1',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [33, 34],
    items: [
      [1, 'Health worker/Health professionals are skilled to identify cases of suspected malaria', 'RR-123', 33],
      [2, 'Microscopic result is available within defined period', 'RR-124', 33],
      [3, 'Treatment for confirmed P. Vivax Malaria is done as per protocols', 'RR-125', 33],
      [4, 'Staff is aware of cases contraindicated for administration of Primaquine', 'RR-126', 33],
      [5, 'Patient on malaria treatment (specially on Primaquine) are provided with information about when to report back', 'RR-127', 33],
      [6, 'Treatment for Confirmed P. falciparum is done as per protocols', 'RR-128', 33],
      [7, 'Treatment of uncomplicated P. falciparum Malaria in pregnancy is done as per protocols', 'RR-129', 33],
      [8, 'Treatment of mixed infection is done as per protocols', 'RR-130', 33],
      [9, 'Algorithm for treatment & diagnosis of malaria is available with treating physician', 'RR-131', 33],
      [10, 'Identification of drug resistance /failure cases especially falciparum is done as per protocols', 'RR-132', 33],
      [11, 'Treatment of falciparum failure cases is done as per protocols', 'RR-133', 34],
      [12, 'Staff is trained to identify severe cases of malaria especially severe manifestation of P falciparum', 'RR-134', 34],
      [13, 'Different coloured blister packs of ACT+SP is available for different age group especially for field staff', 'RR-135', 34],
    ],
  },
  {
    recordNo: 'ME E15.2',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [35, 36],
    items: [
      [1, 'Category wise treatment regimen is given to patient', 'ME-E15.2-01', 35],
      [2, 'Patient wise box are colour coded as per category', 'RR-136', 35],
      [3, 'Prior to start of treatment patient identity card & and treatment card is prepared', 'RR-137', 35],
      [4, 'Medical officer also discuss about near by DOT centre with the patient', 'RR-138', 35],
      [5, 'Duplicate treatment card is issued to DOT provider/community DOT provider if DOT provider is situtated outside the healthcare centre', 'RR-139', 35],
      [6, 'Medical officer issue Patient wise box (PWB) for entire duration for treatment to Peripheral Health worker/DOT provider', 'RR-140', 35],
      [7, 'Original treatment card is updated at regular intervals by PHW', 'RR-141', 35],
      [8, 'All the doses of intensive phase is taken as per guideline', 'RR-142', 35],
      [9, 'In continuous phase doses is taken as per guideline', 'RR-143', 35],
      [10, 'What action taken by DOT provider if they fail to retrieve such patient', 'RR-144', 35],
      [11, 'What action is taken if patient misses DOT on 2 occasion in Intensive phase', 'RR-145', 36],
      [12, 'Side effects of anti TB treatment is identified by DOT provider and reported to MO', 'RR-146', 36],
      [13, 'Treatment of the patient during pregnancy and post natal period is done as per guidelines', 'RR-147', 36],
      [14, 'Treatment of patient taking oral contraceptive pills is done as per guidelines', 'RR-148', 36],
      [15, 'DOT directory is maintained & updated at healthcare facility level', 'RR-149', 36],
      [16, 'Follow up of smear examination for New smear positive patient is done as per guidelines', 'RR-150', 36],
      [17, 'Follow up smear examination for re-treatment patients as per guidelines', 'RR-151', 36],
      [18, 'Follow up smear examination for smear negative patients as per guidelines', 'RR-152', 36],
      [19, 'Determination of treatment outcome for each patient as per guidelines', 'RR-153', 36],
      [20, 'Management of paediatric tuberculosis as per guidelines', 'RR-154', 36],
      [21, 'Management of Extra pulmonary tuberculosis as per guidelines', 'RR-155', 36],
      [22, 'Management of patient with HIV infection and TB', 'RR-156', 36],
    ],
  },
  {
    recordNo: 'ME E15.3',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [37],
    items: [
      [1, 'History taking as per guidelines', 'RR-157', 37],
      [2, 'Examination of skin as per guidelines', 'RR-158', 37],
      [3, 'Physical Examination as per guidelines', 'RR-159', 37],
      [4, 'Examination of eye as per guidelines', 'RR-160', 37],
      [5, 'Management of disability grade I as per guidelines', 'RR-161', 37],
      [6, 'Standard adult treatment regimen for MB leprosy is followed', 'RR-162', 37],
      [7, 'Standard adult treatment regimen for PB leprosy is followed', 'RR-163', 37],
      [8, 'Standard children (10-14yrs) treatment regimen for MB leprosy is followed', 'RR-164', 37],
      [9, 'Staff is aware of adverse reactions to MDT and their management', 'RR-165', 37],
      [10, 'Staff is aware of leprosy reaction and their treatment', 'RR-166', 37],
      [11, 'Referral out of Patient as per guideline', 'RR-167', 37],
      [12, 'Referral in of the patient as per guidelines', 'RR-168', 37],
    ],
  },
  {
    recordNo: 'ME E15.4',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [39],
    items: [
      [1, 'Check the method to declare client HIV Positive', 'RR-169', 39],
      [2, 'Criteria to diagnosis the cases of HIV in window period', 'RR-170', 39],
      [3, 'Criteria to diagnosis the case of HIV in emergency case', 'RR-171', 39],
      [4, 'Criteria followed for HIV testing of blood samples received at ICTC', 'RR-172', 39],
      [5, 'Process to estimate baseline CD4 count of HIV positive pregnant women', 'RR-173', 39],
      [6, 'Method to transport the blood sample to ART centre', 'RR-174', 39],
      [7, 'Criteria to diagnosis HIV in new born', 'RR-175', 39],
    ],
  },
  {
    recordNo: 'ME E15.5',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [40],
    items: [
      [1, 'Availability of protocols for visual acuity measurement for children', 'ME-E15.5-01', 40],
      [2, 'Availability of protocols for visual acuity measurement for aged/ adult aged 45yrs', 'ME-E15.5-02', 40],
    ],
  },
  {
    recordNo: 'ME E15.6',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [41],
    items: [
      [1, 'Elementary diagnosis of Mental disorders as per guidelines', 'RR-176', 41],
      [2, 'Treatment of functional psychosis as per guidelines', 'RR-177', 41],
      [3, 'Treatment of uncomplicated cases of psychiatric cases associated with physical diseases as per guidelines', 'RR-178', 41],
      [4, 'Management of uncomplicated psychosocial problems as per guidelines', 'RR-179', 41],
      [5, 'Epidemiological surveillance of mental disorders as per guideline', 'RR-180', 41],
    ],
  },
  {
    recordNo: 'ME E15.7',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [42],
    items: [
      [1, 'Health assessment for elderly person based on simple clinical examination relating to vision, joints, hearing, chest, BP and simple investigations including blood sugar, etc. is done', 'RR-181', 42],
      [2, 'A simple questionnaire will be filled up during the first visit of each Elderly as per guideline and record updated and maintained', 'RR-182', 42],
    ],
  },
  {
    recordNo: 'ME E15.9',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [43],
    items: [
      [1, 'PHC has defined schedule for testing of drinking water sources', 'RR-183', 43],
      [2, 'Health worker is competant to conduct test for drinking water sources at village level', 'RR-184', 43],
      [3, 'Presumptive surveillance register is available at PHC', 'RR-185', 43],
      [4, 'MO/ treating Physician is using Presumptive surveillance register for recording of cases during routine OPD activities.', 'RR-186', 43],
      [5, 'Presumptive surveillance register contain information as per requirement', 'RR-187', 43],
      [6, 'Hospital has system in place to count and fill weekly total of cases before starting the new week', 'RR-188', 43],
      [7, 'There is some designated person to supervise the job and confirm information before submitting', 'RR-189', 43],
      [8, 'Laboratory technician of PHC is aware of IDSP target diseases required to be reported on weekly basis', 'RR-190', 43],
      [9, 'Staff is aware of what to do in case they recognize early signals of outbreak', 'ME-E15.9-09', 43],
    ],
  },
  {
    recordNo: 'ME E15.10',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [44],
    items: [
      [1, 'Diagnosis & treatment of chronic supportive otitis media (CSOM) (Safe type) as per standard treatment guideline', 'RR-191', 44],
      [2, 'Diagnosis & treatment of chronic supportive otitis media (CSOM) (unsafe type) as per standard treatment guideline', 'RR-192', 44],
    ],
  },
  {
    recordNo: 'ME E15.11',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [45],
    items: [
      [1, 'Action plan for school health is available at PHC level', 'RR-193', 45],
      [2, 'School medical team is formed at PHC level', 'RR-194', 45],
      [3, 'Medical Examination of the student is done as per guidelines', 'RR-195', 45],
      [4, 'Eye care services are provided as per guideline', 'RR-196', 45],
      [5, 'Dental care services are provided as per guidelines', 'RR-197', 45],
      [6, 'De worming as per guidleines', 'RR-198', 45],
      [7, 'Anaemia Management', 'RR-199', 45],
      [8, 'School environment survey is done by PHC staff as per guideline', 'RR-200', 45],
    ],
  },
  {
    recordNo: 'ME E15.12',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [46],
    items: [
      [1, 'Staff is aware of when not to give pentavalent vaccines', 'ME-E15.12-01', 46],
      [2, 'Staff is aware of how to cover if some of the dosages missed', 'ME-E15.12-02', 46],
      [3, 'Staff is aware of what to do if a child completely missed the vaccination up to 9 months of age', 'ME-E15.12-03', 46],
      [4, 'Check for Sub centre Micro plan for Immunization is available at PHC', 'RR-201', 46],
      [5, 'Check for Micro plan are adequately prepared', 'RR-202', 46],
      [6, 'Staff is aware of how to calculate the no. of Beneficiaries (pregnant women & Infants for every vaccination)', 'RR-203', 46],
      [7, 'Staff is aware of how to calculate the quantity of vaccines and syringes based on estimated beneficiaries', 'RR-204', 46],
      [8, 'Check for PHC has prepared map with route of alternate vaccine Delivery and sessions site', 'RR-205', 46],
      [9, 'Check for supervision plan has been prepared for immunization activities', 'RR-206', 46],
      [10, 'Daily plan for Alternative Vaccine Delivery is prepared', 'RR-207', 46],
    ],
  },
  {
    recordNo: 'ME E15.14',
    areaCode: 'E',
    subject: 'National Health Programmes',
    pages: [47],
    items: [
      [1, 'Linkages with tobacco cessation facility', 'RR-208', 47],
      [2, 'Doctor/ Staff are skilled for tobacco cessation counselling', 'ME-E15.14-02', 47],
      [3, 'Facility has been declared tobacco free zone', 'ME-E15.14-03', 47],
      [4, 'Check for any specific community level activity is done for generating awareness', 'ME-E15.14-04', 47],
    ],
  },
  {
    recordNo: 'ME F6.3',
    areaCode: 'F',
    subject: 'Area of Concern - F Infection Control',
    pages: [48],
    items: [
      [1, 'Disposal of sputum container with specimen & wooden stick as per guideline', 'ME-F6.3-01', 48],
      [2, 'Staff is aware of contact time for immersion of sputum cups in disinfectant solution', 'ME-F6.3-02', 48],
      [3, 'Disposal of slides are done as per guideline', 'ME-F6.3-03', 48],
      [4, 'Staff is aware of contact time for immersion of slides in disinfectant solution', 'ME-F6.3-04', 48],
    ],
  },
  {
    recordNo: 'ME G2.1',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [49],
    items: [
      [1, 'Client feed back is done for services provide', 'RR-209', 49],
    ],
  },
  {
    recordNo: 'ME G3.1',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [50],
    items: [
      [1, 'Internal Assessment of National Health Program is done at periodic Interval', 'RR-210', 50],
    ],
  },
  {
    recordNo: 'ME G3.2',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [51, 52],
    items: [
      [1, 'Quality Assurance of designated microscopy centre is done at regular intervals', 'RR-211', 51],
      [2, 'Inspection of microscope, supplies and laboratory is done as per checklists', 'RR-212', 51],
      [3, '5 Positive and 5 Negative slides are re examined by systematic random method by STLS', 'RR-213', 51],
      [4, 'Feedback on smear, stains, reading and reporting is given', 'RR-214', 51],
      [5, 'Sample slides are systematically selected for rechecking (RBRC) along with result during QA visit by STLS', 'RR-215', 51],
      [6, 'Feedback on RBRC slides is given to MC under information to CMO/CS', 'RR-216', 51],
      [7, 'DMC is supervised by DTO/MO-TB as per their tour programme', 'RR-217', 51],
      [8, 'Feedback is given for Observations & recommendations for corrective action by DTO/MO-TB', 'RR-218', 51],
      [9, 'Laboratory has system in place to cross check all positive slides & 10% or 5% of the negative blood smear slides (to check 3% of CML & 1.5 % Regional Medical Laboratory)', 'RR-219', 51],
      [10, 'There is system in place for coding of all the examined slides by zonal malaria officer', 'RR-220', 52],
      [11, 'Laboratory has system to collect all coded negative slides examined during last month & dispatch it to concerned cross checking laboratory', 'RR-221', 52],
      [12, 'Laboratory has system to send all positive slides to Regional office of health & family welfare/ state laboratories for cross checking', 'RR-222', 52],
      [13, 'Laboratory has system to keep the report sent after cross checking of slides', 'RR-223', 52],
      [14, 'Laboratory has system to participate in EQAS program organized by NRL/ designated laboratoroy', 'RR-224', 52],
      [15, 'There is system in place for Performance Evaluation of laboratory technician', 'RR-225', 52],
      [16, 'Supervision for efficiency of laboratory is done', 'RR-226', 52],
    ],
  },
  {
    recordNo: 'ME G4.1',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [53],
    items: [
      [1, 'Current version of SOP are available with process owner', 'RR-227', 53],
    ],
  },
  {
    recordNo: 'ME G4.2',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [54],
    items: [
      [1, 'SOP covers all key processes of National Health Programs adequately', 'RR-228', 54],
      [2, 'PHC has process & procedure for National Vector Borne Disease Control Programme', 'RR-229', 54],
      [3, 'PHC has Process & procedure for Revised National TB Control Programme', 'RR-230', 54],
      [4, 'PHC has Process & procedure for National Leprosy Eradication Programme', 'RR-231', 54],
      [5, 'PHC has process & procedure for National AIDS Control Programme', 'RR-232', 54],
      [6, 'PHC has process & procedure for National Programme for control of Blindness', 'RR-233', 54],
      [7, 'PHC has process & procedure for Mental Health Programme', 'RR-234', 54],
      [8, 'PHC has process & procedure for Integrated disease surveillance Programme', 'RR-235', 54],
      [9, 'PHC has process & procedure for School Health Programme', 'RR-236', 54],
      [10, 'PHC has process & procedure for Universal Immunization Programme Programme', 'RR-237', 54],
    ],
  },
  {
    recordNo: 'ME G4.3',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [55],
    items: [
      [1, 'Check Staff is a aware of relevant part of SOPs', 'ME-G4.3-01', 55],
    ],
  },
  {
    recordNo: 'ME G4.4',
    areaCode: 'G',
    subject: 'Area of Concern - G Quality Management',
    pages: [56],
    items: [
      [1, 'Work instruction/clincal protocols are displayed', 'ME-G4.4-01', 56],
    ],
  },
  {
    recordNo: 'ME H1.1',
    areaCode: 'H',
    subject: 'Area of Concern - H Outcomes',
    pages: [57],
    items: [
      [1, 'No. of AFB examined per 1000 population', 'RR-238', 57],
      [2, 'No. of blood smear examined per 1000 population for Malaria', 'RR-239', 57],
      [3, 'No. of water sample tested per month', 'RR-240', 57],
      [4, 'No. of school visited under School health program', 'RR-241', 57],
      [5, 'No. of HIV test done per 1000 population', 'RR-242', 57],
      [6, 'Percentage of women HIV positive out of total registered', 'RR-243', 57],
    ],
  },
  {
    recordNo: 'ME H2.1',
    areaCode: 'H',
    subject: 'Area of Concern - H Outcomes',
    pages: [58],
    items: [
      [1, 'Percentage of DOTS cases completed successfully', 'RR-244', 58],
      [2, 'Failure rate including Death & defaults under RNTCP', 'RR-245', 58],
      [3, 'No. of children referred to higher centre under School Health Program', 'RR-246', 58],
      [4, 'No. of refrection error detected', 'RR-247', 58],
      [5, 'No. of Diabetic & hypetensive cases are detected', 'RR-248', 58],
    ],
  },
  {
    recordNo: 'ME H3.1',
    areaCode: 'H',
    subject: 'Area of Concern - H Outcomes',
    pages: [59],
    items: [
      [1, 'Percentage of suspected TB cases are referred to HIV', 'RR-249', 59],
      [2, 'Monthly blood examination rate (MBER)', 'RR-250', 59],
      [3, 'Multidrug treatment completion rate under NLCP', 'RR-251', 59],
      [4, 'No. of babies followed up after delivery at 6 week, 6 month, 12 month & 18 months under NACP', 'RR-252', 59],
    ],
  },
];

export const NQAS_RECORDS_2026: NqasMisalRecord[] = RAW_RECORDS.map((rec, idx) => {
  const sanitizedRec = rec.recordNo.replace(/\s+/g, '_');
  const recMeta = RECORD_TOOLKIT_META[rec.recordNo] || {
    measurableElement: rec.subject,
    marathiMeasurableElement: rec.subject,
  };

  const points: NqasReferencePoint[] = rec.items.map(([srNo, description, rrNo, pageNo]) => {
    const id = `${sanitizedRec}_${srNo}`;
    const ptMeta = POINT_TOOLKIT_META[id] || {
      marathiCheckpoint: description,
      assessmentMethod: 'RR/SI',
      meansOfVerification: description,
      marathiMeansOfVerification: `${description} — संबंधित रजिस्टर व रेकॉर्ड तपासणी`,
    };

    return {
      id,
      recordNo: rec.recordNo,
      areaCode: rec.areaCode,
      areaOfConcern: rec.subject,
      measurableElement: recMeta.measurableElement,
      marathiMeasurableElement: recMeta.marathiMeasurableElement,
      srNo,
      description,
      marathiCheckpoint: ptMeta.marathiCheckpoint,
      assessmentMethod: ptMeta.assessmentMethod,
      marathiAssessmentMethod: formatMarathiAssessmentMethod(ptMeta.assessmentMethod),
      meansOfVerification: ptMeta.meansOfVerification,
      marathiMeansOfVerification: ptMeta.marathiMeansOfVerification,
      rrNo,
      pageNo,
    };
  });

  return {
    recordNo: rec.recordNo,
    areaCode: rec.areaCode,
    subject: rec.subject,
    measurableElement: recMeta.measurableElement,
    marathiMeasurableElement: recMeta.marathiMeasurableElement,
    officeName: 'प्राथमिक आरोग्य केंद्र भादा',
    branchName: 'राष्ट्रीय आरोग्य कार्यक्रम',
    year: '2026',
    department: 'आरोग्य विभाग (PHC Bhada)',
    fileNo: `NQAS-2026/${String(idx + 1).padStart(2, '0')}`,
    startDate: '01/04/2026',
    endDate: '31/03/2027',
    pageNumbers: rec.pages,
    points,
  };
});

export const ALL_NQAS_POINTS: NqasReferencePoint[] = NQAS_RECORDS_2026.flatMap((r) => r.points);

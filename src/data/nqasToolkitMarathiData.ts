export interface ToolkitRecordMarathiMeta {
  measurableElement: string;
  marathiMeasurableElement: string;
}

export interface ToolkitPointMarathiMeta {
  marathiCheckpoint: string;
  assessmentMethod: string;
  meansOfVerification: string;
  marathiMeansOfVerification: string;
}

export function formatMarathiAssessmentMethod(method: string): string {
  const m = method.trim().toUpperCase();
  switch (m) {
    case 'RR/SI':
      return 'रेकॉर्ड तपासणी व कर्मचारी मुलाखत (RR/SI)';
    case 'SI/RR':
      return 'कर्मचारी मुलाखत व रेकॉर्ड तपासणी (SI/RR)';
    case 'RR':
      return 'रेकॉर्ड तपासणी (RR - Record Review)';
    case 'SI':
      return 'कर्मचारी मुलाखत (SI - Staff Interview)';
    case 'OB':
      return 'प्रत्यक्ष निरीक्षण (OB - Observation)';
    case 'OB/RR':
    case 'RR/OB':
      return 'प्रत्यक्ष निरीक्षण व रेकॉर्ड तपासणी (OB/RR)';
    case 'OB/RR/SI':
    case 'SI/RR/OB':
    case 'SI/OB/RR':
      return 'प्रत्यक्ष निरीक्षण, रेकॉर्ड तपासणी व कर्मचारी मुलाखत (OB/RR/SI)';
    case 'SI/RR/PI':
      return 'कर्मचारी मुलाखत, रेकॉर्ड तपासणी व रुग्ण मुलाखत (SI/RR/PI)';
    case 'SI/PI':
      return 'कर्मचारी व रुग्ण मुलाखत (SI/PI)';
    case 'SI/OB':
      return 'कर्मचारी मुलाखत व प्रत्यक्ष निरीक्षण (SI/OB)';
    case 'SI/BB':
      return 'कर्मचारी मुलाखत व औषध पेटी/रेकॉर्ड पडताळणी (SI/RR)';
    default:
      return `तपासणी पद्धत (${method})`;
  }
}

export const RECORD_TOOLKIT_META: Record<string, ToolkitRecordMarathiMeta> = {
  'ME A4.1': {
    measurableElement:
      'The facility provides services under National Vector Borne Disease Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रमांतर्गत (NVBDCP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.2': {
    measurableElement:
      'The facility provides services under Revised National TB Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सुधारित राष्ट्रीय क्षयरोग नियंत्रण कार्यक्रमांतर्गत (RNTCP/NTEP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.3': {
    measurableElement:
      'The facility provides services under National Leprosy Eradication Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमांतर्गत (NLEP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.4': {
    measurableElement:
      'The facility provides services under National AIDS Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय एड्स नियंत्रण कार्यक्रमांतर्गत (NACP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.5': {
    measurableElement:
      'The facility provides services under National Programme for control of Blindness as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमांतर्गत (NPCB) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.6': {
    measurableElement:
      'The facility provides services under Mental Health Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय मानसिक आरोग्य कार्यक्रमांतर्गत (NMHP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.7': {
    measurableElement:
      'The facility provides services under National Programme for the health care of the elderly as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमांतर्गत (NPHCE) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.8': {
    measurableElement:
      'The facility provides services under National Programme for Prevention and control of Cancer, Diabetes, Cardiovascular diseases & Stroke (NPCDCS) as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात कर्करोग, मधुमेह, हृदयविकार व पक्षाघात प्रतिबंध व नियंत्रण कार्यक्रमांतर्गत (NPCDCS) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.9': {
    measurableElement:
      'The facility Provides services under Integrated Disease Surveillance Programme as per Guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात एकात्मिक रोग सर्वेक्षण कार्यक्रमांतर्गत (IDSP) मार्गदर्शक सूचनांनुसार सेवा दिल्या जातात',
  },
  'ME A4.10': {
    measurableElement:
      'The facility provide services under National health Programme for prevention and control of deafness',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कर्णबधिरता प्रतिबंध व नियंत्रण कार्यक्रमांतर्गत (NPPCD) सेवा दिल्या जातात',
  },
  'ME A4.11': {
    measurableElement:
      'The facility provides services under School Health Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात शालेय आरोग्य कार्यक्रमांतर्गत (School Health Programme / RBSK) सेवा दिल्या जातात',
  },
  'ME A4.12': {
    measurableElement:
      'The facility provides services under Universal Immunization Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सार्वत्रिक लसीकरण कार्यक्रमांतर्गत (UIP) सेवा दिल्या जातात',
  },
  'ME A4.13': {
    measurableElement:
      'The facility provides services under National Iodine deficiency Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय आयोडीन कमतरता विकार नियंत्रण कार्यक्रमांतर्गत (NIDDCP) सेवा दिल्या जातात',
  },
  'ME A4.14': {
    measurableElement:
      'The facility provides services under National tobacco Control Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय तंबाखू नियंत्रण कार्यक्रमांतर्गत (NTCP) सेवा दिल्या जातात',
  },
  'ME B1.2': {
    measurableElement:
      'The facility displays the services and entitlements available in its departments',
    marathiMeasurableElement:
      'आरोग्य केंद्रातील विविध विभागांमध्ये उपलब्ध सेवा व हक्कांची माहिती प्रदर्शित केलेली आहे',
  },
  'ME B1.4': {
    measurableElement:
      'Patients & visitors are sensitised and educated through appropriate IEC / BCC approaches',
    marathiMeasurableElement:
      'रुग्ण आणि अभ्यागतांना योग्य माहिती, शिक्षण व संवाद (IEC / BCC) साहित्याद्वारे आरोग्य शिक्षित केले जाते',
  },
  'ME C3.3': {
    measurableElement:
      'The facility has adequate Health workers as per requirement',
    marathiMeasurableElement:
      'आरोग्य केंद्रात आवश्यकतेनुसार पुरेसे बहुउद्देशीय आरोग्य कर्मचारी (MPW / Health Workers) उपलब्ध आहेत',
  },
  'ME C3.5': {
    measurableElement:
      'The Staff has been imparted necessary trainings/skill set to enable them to meet their roles & responsibilities',
    marathiMeasurableElement:
      'कर्मचाऱ्यांना त्यांच्या जबाबदाऱ्या पार पाडण्यासाठी आवश्यक राष्ट्रीय आरोग्य कार्यक्रमांचे प्रशिक्षण देण्यात आले आहे',
  },
  'ME C4.1': {
    measurableElement:
      'The departments have availability of adequate drugs at point of use',
    marathiMeasurableElement:
      'विभागांमध्ये प्रत्यक्ष वापराच्या ठिकाणी आवश्यक औषधांचा पुरेसा साठा उपलब्ध आहे',
  },
  'ME D8.1': {
    measurableElement:
      'The facility provides monitoring & reporting services under National Vector Borne Disease Control Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रमांतर्गत (NVBDCP) देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME D8.2': {
    measurableElement:
      'The facility provides services monitoring & reporting services under Revised National TB Control Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सुधारित राष्ट्रीय क्षयरोग नियंत्रण कार्यक्रमांतर्गत (RNTCP) देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME D8.3': {
    measurableElement:
      'The facility provides monitoring & reporting services under National Leprosy Eradication Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमांतर्गत (NLEP) मार्गदर्शक सूचनांनुसार देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME D8.4': {
    measurableElement:
      'The facility provides services under National AIDS Control Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय एड्स नियंत्रण कार्यक्रमांतर्गत (NACP) मासिक अहवाल व संदर्भ सेवा दिली जाते',
  },
  'ME D8.7': {
    measurableElement:
      'The facility provides monitoring & reporting services under National Programme for the health care of the elderly as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमांतर्गत (NPHCE) देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME D8.9': {
    measurableElement:
      'The facility provide monitoring & reporting service for Integrated disease surveillance Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात एकात्मिक रोग सर्वेक्षण कार्यक्रमांतर्गत (IDSP) फॉर्म S, P, L व W द्वारे देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME D8.10': {
    measurableElement:
      'The facility provide services under National Programme for prevention and control of deafness',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कर्णबधिरता प्रतिबंध व नियंत्रण कार्यक्रमांतर्गत अहवाल सेवा दिली जाते',
  },
  'ME D8.12': {
    measurableElement:
      'The facility provides monitoring & reporting services under Universal Immunization Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सार्वत्रिक लसीकरण कार्यक्रमांतर्गत (UIP / AEFI) देखरेख व अहवाल सेवा दिली जाते',
  },
  'ME E5.4': {
    measurableElement:
      'Adequate form and formats are available at point of use',
    marathiMeasurableElement:
      'प्रत्यक्ष कामाच्या ठिकाणी तपासणी व उपचारासाठी आवश्यक फॉर्म आणि नमुने (Formats) उपलब्ध आहेत',
  },
  'ME E5.5': {
    measurableElement:
      'Register/records are maintained as per guidelines',
    marathiMeasurableElement:
      'मार्गदर्शक सूचनांनुसार सर्व नोंदवह्या (Registers) आणि रेकॉर्ड्स अद्ययावत ठेवलेले आहेत',
  },
  'ME E 8.4': {
    measurableElement:
      'There are established procedures for Laboratory Diagnosis of Tuberculosis as per prevelant Guidelines',
    marathiMeasurableElement:
      'प्रचलित मार्गदर्शक सूचनांनुसार क्षयरोगाच्या (TB) प्रयोगशाळा निदानासाठी प्रमाणित कार्यपद्धती निश्चित आहे',
  },
  'ME E 8.5': {
    measurableElement:
      'There are established procedures for Laboratory Diagnosis of Malaria as per prevelant Guidelines',
    marathiMeasurableElement:
      'प्रचलित मार्गदर्शक सूचनांनुसार हिवतापाच्या (Malaria) प्रयोगशाळा निदानासाठी प्रमाणित कार्यपद्धती (SOP) निश्चित आहे',
  },
  'ME E15.1': {
    measurableElement:
      'The facility provides services under National Vector Borne Disease Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रमांतर्गत (NVBDCP) क्लिनिकल प्रोटोकॉलनुसार निदान व उपचार केले जातात',
  },
  'ME E15.2': {
    measurableElement:
      'The facility provides services under Revised National TB Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सुधारित राष्ट्रीय क्षयरोग नियंत्रण कार्यक्रमांतर्गत (RNTCP) प्रोटोकॉलनुसार DOTS उपचार व पाठपुरावा केला जातो',
  },
  'ME E15.3': {
    measurableElement:
      'The facility provides services under National Leprosy Eradication Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमांतर्गत (NLEP) प्रोटोकॉलनुसार तपासणी, MDT उपचार व अपंगत्व व्यवस्थापन केले जाते',
  },
  'ME E15.4': {
    measurableElement:
      'The facility provides services under National AIDS Control Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय एड्स नियंत्रण कार्यक्रमांतर्गत (NACP) एचआयव्ही निदान, समुपदेशन व रक्त नमुना वाहतुकीचे नियम पाळले जातात',
  },
  'ME E15.5': {
    measurableElement:
      'The facility provides services under National Programme for control of Blindness as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमांतर्गत (NPCB) दृष्टी तपासणीचे प्रोटोकॉल उपलब्ध आहेत',
  },
  'ME E15.6': {
    measurableElement:
      'The facility provides services under Mental Health Programme as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात मानसिक आरोग्य कार्यक्रमांतर्गत प्राथमिक निदान, उपचार व सर्वेक्षण केले जाते',
  },
  'ME E15.7': {
    measurableElement:
      'The facility provides services under National Programme for the health care of the elderly as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमांतर्गत आरोग्य तपासणी व प्रश्नावली नोंद ठेवली जाते',
  },
  'ME E15.9': {
    measurableElement:
      'The facility provide service for Integrated disease surveillance Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात एकात्मिक रोग सर्वेक्षण कार्यक्रमांतर्गत (IDSP) पाणी तपासणी, Presumptive रजिस्टर व साथरोग नियंत्रण केले जाते',
  },
  'ME E15.10': {
    measurableElement:
      'The facility provide services under National Programme for prevention and control of deafness',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय कर्णबधिरता नियंत्रण कार्यक्रमांतर्गत CSOM (Safe व Unsafe) कानविकाराचे निदान व उपचार केले जातात',
  },
  'ME E15.11': {
    measurableElement:
      'The facility provides services under School Health Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात शालेय आरोग्य कार्यक्रमांतर्गत कृती आराखडा, विद्यार्थी तपासणी व शालेय परिसर सर्वेक्षण केले जाते',
  },
  'ME E15.12': {
    measurableElement:
      'The facility provides services under Universal Immunization Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात सार्वत्रिक लसीकरण कार्यक्रमांतर्गत मायक्रोप्लॅन, लस हिशोब व AVD नियोजन केले जाते',
  },
  'ME E15.14': {
    measurableElement:
      'The facility provides services under National tobacco Control Programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय तंबाखू नियंत्रण कार्यक्रमांतर्गत समुपदेशन, तंबाखूमुक्त परिसर व जनजागृती केली जाते',
  },
  'ME F6.3': {
    measurableElement:
      'The facility ensures transportation and disposal of waste as per guidelines',
    marathiMeasurableElement:
      'आरोग्य केंद्रात मार्गदर्शक सूचनांनुसार बेडका डबी (Sputum cup) व स्लाईड्स निर्जंतुकीकरण करून विल्हेवाट लावली जाते',
  },
  'ME G2.1': {
    measurableElement:
      'Patient satisfaction surveys are conducted at periodic intervals',
    marathiMeasurableElement:
      'ठराविक कालावधीने रुग्ण समाधान सर्वेक्षण व सेवांबाबत अभिप्राय (Client Feedback) घेतला जातो',
  },
  'ME G3.1': {
    measurableElement:
      'The facility has established internal quality assurance programme',
    marathiMeasurableElement:
      'आरोग्य केंद्रात राष्ट्रीय आरोग्य कार्यक्रमांचे ठराविक कालावधीत अंतर्गत मूल्यमापन (Internal Assessment) केले जाते',
  },
  'ME G3.2': {
    measurableElement:
      'The facility has established external assurance programmes',
    marathiMeasurableElement:
      'आरोग्य केंद्राच्या प्रयोगशाळेत बाह्य गुणवत्ता नियंत्रण (EQAS / RBRC / स्लाईड क्रॉस-चेकिंग) प्रणाली कार्यान्वित आहे',
  },
  'ME G4.1': {
    measurableElement:
      'Departmental standard operating procedures are available',
    marathiMeasurableElement:
      'संबंधित विभागप्रमुख व कर्मचाऱ्यांकडे अद्ययावत प्रमाणित कार्यपद्धती (Current SOPs) उपलब्ध आहेत',
  },
  'ME G4.2': {
    measurableElement:
      'Standard Operating Procedures adequately describes process and procedures',
    marathiMeasurableElement:
      'प्रमाणित कार्यपद्धतीमध्ये (SOPs) सर्व राष्ट्रीय आरोग्य कार्यक्रमांच्या मुख्य प्रक्रियांचे सविस्तर वर्णन केलेले आहे',
  },
  'ME G4.3': {
    measurableElement:
      'Staff is trained and aware of the procedures written in SOPs',
    marathiMeasurableElement:
      'कर्मचाऱ्यांना SOP मधील त्यांच्या कामाशी संबंधित कार्यपद्धतींची पूर्ण माहिती व प्रशिक्षण आहे',
  },
  'ME G4.4': {
    measurableElement:
      'Work instructions are displayed at Point of use',
    marathiMeasurableElement:
      'कामाच्या ठिकाणी (Point of Use) कामाच्या सूचना व क्लिनिकल प्रोटोकॉल प्रदर्शित केलेले आहेत',
  },
  'ME H1.1': {
    measurableElement:
      'Facility measures productivity Indicators on monthly basis',
    marathiMeasurableElement:
      'आरोग्य केंद्रात दरमहा उत्पादकता निर्देशांक (Productivity Indicators) मोजले जातात',
  },
  'ME H2.1': {
    measurableElement:
      'Facility measures efficiency Indicators on monthly basis',
    marathiMeasurableElement:
      'आरोग्य केंद्रात दरमहा कार्यक्षमता निर्देशांक (Efficiency Indicators) मोजले जातात',
  },
  'ME H3.1': {
    measurableElement:
      'Facility measures Clinical Care & Safety Indicators on monthly basis',
    marathiMeasurableElement:
      'आरोग्य केंद्रात दरमहा क्लिनिकल केअर व रुग्ण सुरक्षा निर्देशांक (Clinical Care & Safety Indicators) मोजले जातात',
  },
};

export const POINT_TOOLKIT_META: Record<string, ToolkitPointMarathiMeta> = {
  // ME A4.1 (NVBDCP)
  'ME_A4.1_1': {
    marathiCheckpoint: 'हिवताप (Malaria) रुग्णांचा शोध व लवकर निदान सुविधा',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Microscopy',
    marathiMeansOfVerification:
      'सूक्ष्मदर्शक तपासणी (Microscopy) व RDT रक्त नमुना तपासणी रजिस्टर (MF-2) आणि लॅब कर्मचाऱ्यांची मुलाखत',
  },
  'ME_A4.1_2': {
    marathiCheckpoint: 'हिवताप रुग्णांना प्रतिबंधात्मक औषधोपचार (Chemoprophylaxis)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Chemoprophylaxis records & staff interview',
    marathiMeansOfVerification:
      'हिवताप प्रतिबंधात्मक औषधोपचार (Chemoprophylaxis) नोंदवही, ओपीडी केस पेपर व वैद्यकीय अधिकारी/कर्मचारी मुलाखत',
  },
  'ME_A4.1_3': {
    marathiCheckpoint: 'हिवताप रुग्णांचे उपचार व व्यवस्थापन (Management of malarial cases)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Malaria treatment register & clinical protocol verification',
    marathiMeansOfVerification:
      'हिवताप उपचार रजिस्टर (Chloroquine / Primaquine / ACT डोस नोंदी) व कर्मचाऱ्यांची मुलाखत',
  },
  'ME_A4.1_4': {
    marathiCheckpoint: 'गंभीर हिवताप रुग्णांची संदर्भ सेवा (Referral of malaria cases)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Cerebral Malaria, Septecemia, Bacterial Pneumonia etc',
    marathiMeansOfVerification:
      'सेरेब्रल मलेरिया (मेंदूचा हिवताप), सेप्टिसेमिया, बॅक्टेरियल न्यूमोनिया इ. गंभीर रुग्णांना पुढील रुग्णालयात पाठवल्याची रेफरल रजिस्टरमधील नोंद',
  },
  'ME_A4.1_5': {
    marathiCheckpoint: 'हिवताप नियंत्रणासाठी प्रतिबंधात्मक उपक्रम (Preventive Activities)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Distribution of treated mosquito net, indoor residual spray & larval control Method',
    marathiMeansOfVerification:
      'औषधयुक्त मच्छरदाणी वाटप, घरातील कीटकनाशक फवारणी (IRS) व डास अळी नियंत्रण (गप्पी मासे/टेमिफॉस/कोरडा दिवस) नोंदी',
  },
  'ME_A4.1_6': {
    marathiCheckpoint: 'स्थानिक कीटकजन्य आजारांचे निदान व उपचार (Vector Borne Diseases)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Lymphatic Filariasis, Dengue, Japanese Encephalitis, Chikungunya, Kala Azar (Leishmaniasis)',
    marathiMeansOfVerification:
      'हत्तीरोग (Filariasis), डेंग्यू, जपानी मेंदूज्वर (JE), चिकनगुनिया व काला आजार यांचे निदान व उपचार रजिस्टर',
  },

  // ME A4.2 (RNTCP / TB)
  'ME_A4.2_1': {
    marathiCheckpoint: 'क्षयरोग (TB) संशयित रुग्ण शोध व लवकर निदान उपलब्धता',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'OPD TB suspect register & sputum referral record',
    marathiMeansOfVerification:
      'ओपीडी मधील संशयित क्षयरोग (TB Suspect) रुग्ण नोंदवही व बेडका (Sputum) तपासणीसाठी पाठवलेल्या रुग्णांचे रेकॉर्ड',
  },
  'ME_A4.2_2': {
    marathiCheckpoint: 'सूक्ष्मदर्शक केंद्राची (DMC / Microscopic Centre) उपलब्धता किंवा संलग्नता',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'DMC laboratory register / linkage record',
    marathiMeansOfVerification:
      'डेझिग्नेटेड मायक्रोस्कोपी सेंटर (DMC) लॅब रजिस्टर किंवा नजीकच्या DMC सोबत जोडणी (Linkage) केल्याचे दस्तऐवज',
  },
  'ME_A4.2_3': {
    marathiCheckpoint: 'कार्यान्वित डॉट्स केंद्राची (Functional DOT Centre) उपलब्धता',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'DOT centre register & DOT provider list',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्रातील कार्यान्वित DOT सेंटरचे रेकॉर्ड, DOT प्रोव्हायडर यादी व उपचार कार्ड',
  },
  'ME_A4.2_4': {
    marathiCheckpoint: 'क्षयरोगावरील औषधोपचार (Treatment of tuberculosis)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'TB Treatment Cards & PWB stock register',
    marathiMeansOfVerification:
      'क्षयरोग उपचार कार्ड (TB Treatment Card), रुग्णनिहाय औषध पेटी (PWB) रजिस्टर व कर्मचारी मुलाखत',
  },
  'ME_A4.2_5': {
    marathiCheckpoint: 'क्षयरोग उपचारादरम्यान होणारे सामान्य गुंतागुंत व दुष्परिणामांचे व्यवस्थापन',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Adverse drug reaction record & OPD register',
    marathiMeansOfVerification:
      'क्षयरोग औषधांचे दुष्परिणाम (Side effects) आढळल्यास केलेल्या उपचारांची नोंद व वैद्यकीय अधिकारी मुलाखत',
  },
  'ME_A4.2_6': {
    marathiCheckpoint: 'क्षयरोग निदानासाठी छातीचा एक्स-रे (Chest X-Ray) व कल्चर सेन्सिटिव्हिटी तपासणीची जोडणी',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Referral linkage record for Chest X-ray & Culture/CBNAAT',
    marathiMeansOfVerification:
      'छातीचा एक्स-रे (Chest X-Ray) आणि कल्चर सेन्सिटिव्हिटी / CBNAAT तपासणीसाठी वरिष्ठ केंद्राशी असलेल्या संलग्नतेचे (Linkage) रेकॉर्ड',
  },

  // ME A4.3 (NLEP)
  'ME_A4.3_1': {
    marathiCheckpoint: 'कुष्ठरोग व त्याच्या गुंतागुंतीचे लवकर निदान (Early detection of leprosy)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Community empowerment & mobilization of self referral, capacity building',
    marathiMeansOfVerification:
      'लोकसहभाग व जनजागृतीद्वारे स्वयं-संदर्भ (Self-referral) वाढवणे, आशा/आरोग्य कर्मचाऱ्यांचे क्षमता बांधणी व कुष्ठरोग संशयित रजिस्टर',
  },
  'ME_A4.3_2': {
    marathiCheckpoint: 'अपंगत्व असलेल्या कुष्ठरुग्णांची लवकर संदर्भ सेवा (Early referral of disabled cases)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Identification of cases having disability their early referral & follow up at village level',
    marathiMeansOfVerification:
      'कुष्ठरोगामुळे अपंगत्व आलेल्या रुग्णांची ओळख पटवून त्यांना लवकर संदर्भित (Refer) केल्याची व गावपातळीवर पाठपुरावा केल्याची नोंद',
  },
  'ME_A4.3_3': {
    marathiCheckpoint: 'कुष्ठरोगाचे प्रमाणित निदान व MDT उपचार (Diagnosis & treatment)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'All reported and referred cases examined following standard procedure, diagnosed based on cardinal signs and treated with MDT & Management of Nerve impairment',
    marathiMeansOfVerification:
      'सर्व संशयित व संदर्भित रुग्णांची प्रमुख लक्षणांच्या (Cardinal signs) आधारे तपासणी, MDT औषधोपचार व मज्जातंतू दोषांचे (Nerve impairment) व्यवस्थापन रेकॉर्ड',
  },
  'ME_A4.3_4': {
    marathiCheckpoint: 'गुंतागुंतीच्या कुष्ठरोग रुग्णांसाठी संदर्भ सेवा (Referral Services for complicated leprosy)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Difficult to diagnosis cases, lepra reaction difficult to manage, Complicated ulcer, Eye problem, cases of reconstructive surgeries, person needs customized footwear.',
    marathiMeansOfVerification:
      'निदानास कठीण केसेस, तीव्र लेप्रा रिॲक्शन, गुंतागुंतीच्या जखमा (Ulcer), डोळ्यांचे त्रास, पुनर्रचनात्मक शस्त्रक्रिया (RCS) व MCR पादत्राणे आवश्यक रुग्णांचे रेफरल रेकॉर्ड',
  },

  // ME A4.4 (NACP / HIV)
  'ME_A4.4_1': {
    marathiCheckpoint: 'एचआयव्हीचे (HIV) लवकर निदान व स्क्रीनिंग',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Screening of Antenatal mothers, high risk behaviour cases and cases referred by field worker',
    marathiMeansOfVerification:
      'सर्व गरोदर माता (ANC), अतिजोखमीचे लोक (HRG) व क्षेत्रीय कर्मचाऱ्यांनी संदर्भित केलेल्या रुग्णांची HIV तपासणी नोंदवही',
  },
  'ME_A4.4_2': {
    marathiCheckpoint: 'एचआयव्ही निदान निश्चितीसाठी ICTC केंद्राची उपलब्धता किंवा संदर्भ जोडणी',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'ICTC referral register & confirmation linkage records',
    marathiMeansOfVerification:
      'HIV स्थिती निश्चित करण्यासाठी ICTC केंद्राची उपलब्धता किंवा ICTC रेफरल रजिस्टरमधील नोंदी',
  },
  'ME_A4.4_3': {
    marathiCheckpoint: 'अतिजोखमीच्या गटांमध्ये निरोध (Condom) वापराचा प्रचार व वाटप',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Condom distribution register & condom box availability',
    marathiMeansOfVerification:
      'अतिजोखमीच्या गटांमध्ये निरोध (Condom) प्रचार व वाटप केल्याचे स्टॉक/वाटप रजिस्टर',
  },
  'ME_A4.4_4': {
    marathiCheckpoint: 'एचआयव्ही/एड्स रुग्णांना ART उपचार घेण्यासाठी समुपदेशन व मार्गदर्शन',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Counseling register & ART referral slips',
    marathiMeansOfVerification:
      'HIV पॉझिटिव्ह रुग्णांना ART केंद्रात उपचारासाठी समुपदेशन व संदर्भित केल्याचे रजिस्टर',
  },
  'ME_A4.4_5': {
    marathiCheckpoint: 'ART उपचार घेणाऱ्या रुग्णांना औषधे नियमित घेण्यासाठी (Adherence) पाठबळ',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'ART follow-up & adherence tracking record',
    marathiMeansOfVerification:
      'ART घेणाऱ्या रुग्णांचा नियमितपणा (Adherence) टिकवण्यासाठी केलेल्या पाठपुराव्याची नोंदवही',
  },
  'ME_A4.4_6': {
    marathiCheckpoint: 'एचआयव्ही-टीबी समन्वयासाठी (HIV-TB Coordination) सूक्ष्मदर्शक केंद्राशी जोडणी',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'HIV-TB cross-referral register',
    marathiMeansOfVerification:
      'HIV-TB समन्वयांतर्गत ICTC व DMC (Microscopic Centre) मधील दुहेरी संदर्भ (Cross-referral) रजिस्टर',
  },

  // ME A4.5 (NPCB - Blindness)
  'ME_A4.5_1': {
    marathiCheckpoint: 'दृष्टीदोषांची (Refractive errors) तपासणी व सुधारणा',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Availability of refraction services at PHC /outreach (Schools)',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्रात व बाह्य सत्रात (शाळांमध्ये) नेत्र सहाय्यकामार्फत (PMOA) दृष्टीदोष तपासणी (Refraction) रजिस्टर',
  },
  'ME_A4.5_2': {
    marathiCheckpoint: 'सामान्य डोळ्यांच्या आजारांवर प्रतिबंध व नियंत्रण करण्यासाठी वैद्यकीय उपचार',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Conjunctivitis, Night blindness, Stye etc',
    marathiMeansOfVerification:
      'डोळे येणे (Conjunctivitis), रातांधळेपणा (Night blindness), रांजणवाडी (Stye) इत्यादी सामान्य नेत्रविकारांवरील ओपीडी उपचार नोंदी',
  },
  'ME_A4.5_3': {
    marathiCheckpoint: 'मोतीबिंदू (Cataract) रुग्णांचे निदान व शस्त्रक्रियेसाठी संदर्भ सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Cataract screening & referral register',
    marathiMeansOfVerification:
      'मोतीबिंदू (Cataract) रुग्णांची तपासणी व पुढील रुग्णालयात शस्त्रक्रियेसाठी पाठवल्याचे रेफरल रजिस्टर',
  },
  'ME_A4.5_4': {
    marathiCheckpoint: 'विविध डोळ्यांच्या आजारांचे सर्वेक्षण व प्रतिबंधासाठी आरोग्य शिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Nutrition education (prevent vit A deficiency), Water & sanitation education (Trachoma Control) Maternal & child health education (Reduce retinopathy of prematurity), Health education (Prevention of eye trauma, hypertension & diabetic retinopathy)',
    marathiMeansOfVerification:
      'जीवनसत्त्व-अ कमतरता टाळण्यासाठी पोषण शिक्षण, स्वच्छ पाणी (ट्रॅकोमा नियंत्रण), माता-बाल आरोग्य शिक्षण व मधुमेह/रक्तदाब नेत्रपटल विकार (Retinopathy) आणि डोळ्यांच्या इजा टाळण्याबाबत आरोग्य शिक्षण नोंदी',
  },

  // ME A4.6 (Mental Health)
  'ME_A4.6_1': {
    marathiCheckpoint: 'ओपीडीमध्ये सामान्य मानसिक आजारांचे लवकर निदान व उपचार',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Evaluation of direct/ Referred cases from ANM/ community workers & their appropriate cases. Anxiety Neurosis, Mild depression',
    marathiMeansOfVerification:
      'थेट आलेल्या किंवा ANM/आशा कर्मचाऱ्यांनी संदर्भित केलेल्या चिंता (Anxiety Neurosis) व सौम्य नैराश्य (Mild Depression) रुग्णांची ओपीडी तपासणी व उपचार नोंद',
  },
  'ME_A4.6_2': {
    marathiCheckpoint: 'गंभीर मानसिक रुग्णांची जिल्हा रुग्णालय / मनोविकार तज्ज्ञांकडे संदर्भ सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Meniac cases, schizophernia',
    marathiMeansOfVerification:
      'उन्माद (Mania), स्किझोफ्रेनिया (Schizophrenia) यांसारख्या गंभीर मानसिक रुग्णांना जिल्हा रुग्णालयात (DH/Psychiatrist) रेफर केल्याची नोंद',
  },
  'ME_A4.6_3': {
    marathiCheckpoint: 'वरिष्ठ रुग्णालयात उपचार सुरू असलेल्या मानसिक रुग्णांचा पाठपुरावा (Follow up)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Mental health follow-up register',
    marathiMeansOfVerification:
      'वरिष्ठ केंद्रातून उपचार घेऊन आलेल्या मानसिक रुग्णांचा PHC स्तरावर नियमित पाठपुरावा व औषध वितरणाची नोंदवही',
  },

  // ME A4.7 (NPHCE - Elderly)
  'ME_A4.7_1': {
    marathiCheckpoint: 'ज्येष्ठ नागरिकांच्या नियमित आरोग्य तपासणी व उपचारासाठी निश्चित दिवशी जेरियाट्रिक क्लिनिक',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Every week, Display fixed day & time',
    marathiMeansOfVerification:
      'दर आठवड्याला निश्चित दिवशी ज्येष्ठ नागरिक क्लिनिक भरवणे, क्लिनिकचा वार व वेळ फलकावर प्रदर्शित करणे व ज्येष्ठ नागरिक ओपीडी रजिस्टर',
  },
  'ME_A4.7_2': {
    marathiCheckpoint: 'वृद्धापकाळातील आरोग्य संवर्धन, प्रतिबंधात्मक व पुनर्वसनात्मक बाबींवर जनजागृती',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Elderly health sensitization & counseling record',
    marathiMeansOfVerification:
      'ज्येष्ठ नागरिक व त्यांच्या कुटुंबीयांना आरोग्यदायी जीवनशैली, प्रतिबंधात्मक काळजी व पुनर्वसनाबाबत केलेल्या समुपदेशनाच्या नोंदी',
  },

  // ME A4.8 (NPCDCS - NCD)
  'ME_A4.8_1': {
    marathiCheckpoint: 'वैयक्तिक, गट व समुदायाच्या वर्तनात बदल करण्यासाठी आरोग्य संवर्धन सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Promotion of Healthy Dietary Habits. Increase physical activity. Avoidance of tobacco and alcohol. Stress Management.',
    marathiMeansOfVerification:
      'सकस आहार सवयी, नियमित शारीरिक व्यायाम, तंबाखू व मद्यपान टाळणे आणि ताणतणाव व्यवस्थापन याबाबत आरोग्य शिक्षण व समुपदेशन सत्र नोंदी',
  },
  'ME_A4.8_2': {
    marathiCheckpoint: 'मधुमेह, उच्च रक्तदाब, हृदयविकार व पक्षाघाताचे लवकर निदान, उपचार व संदर्भ सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'history, measuring blood pressure, checking for blood, urine sugar',
    marathiMeansOfVerification:
      'रुग्णाचा इतिहास घेणे, रक्तदाब (BP) मोजणे, रक्तातील व लघवीतील साखर (Blood/Urine Sugar) तपासणे आणि NCD क्लिनिक व रेफरल रजिस्टर',
  },

  // ME A4.9 (IDSP)
  'ME_A4.9_1': {
    marathiCheckpoint: 'साथीच्या आजारांचे साप्ताहिक रिपोर्टिंग (Weekly reporting of epidemic prone diseases)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'S, P & L forms and SOS reporting of any cluster of cases',
    marathiMeansOfVerification:
      'IDSP अंतर्गत साप्ताहिक S, P आणि L फॉर्मच्या प्रति आणि एकाच भागात जास्त रुग्ण (Cluster) आढळल्यास तात्काळ (SOS) कळवल्याचे रेकॉर्ड',
  },

  // ME A4.10 (NPPCD - Deafness)
  'ME_A4.10_1': {
    marathiCheckpoint: 'ऐकण्याच्या समस्येचे (Hearing impairment) लवकर निदान',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'At PHC and outreach',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्रात (OPD) आणि बाह्य सत्रात (अंगणवाडी/शाळा/शिबिरे) कर्णबधिरता संशयित रुग्णांची लवकर ओळख व नोंदवही',
  },
  'ME_A4.10_2': {
    marathiCheckpoint: 'कान तपासणी शिबिरांचे आयोजन (Ear Screening Camps)',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Organized as per state schedule (1 screening camp is orgnaized at PHC/CHC/DH on rotation basis per month)',
    marathiMeansOfVerification:
      'राज्य वेळापत्रकानुसार रोटेशन पद्धतीने दरमहा PHC/CHC/DH स्तरावर आयोजित केलेल्या कान तपासणी शिबिरांचे (Ear Screening Camp) अहवाल',
  },
  'ME_A4.10_3': {
    marathiCheckpoint: 'सामान्य कानाच्या तक्रारींवर प्राथमिक कान उपचार सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Early treatment of Upper respiratory infection, Impacted Wax, Otitis Media, foreign body removal',
    marathiMeansOfVerification:
      'श्वसनमार्ग संसर्ग (URI), कानात मळ साचणे (Impacted Wax), कानाचा संसर्ग (Otitis Media) व कानातील बाह्य वस्तू काढणे यावरील प्राथमिक उपचारांची ओपीडी नोंद',
  },
  'ME_A4.10_4': {
    marathiCheckpoint: 'कर्णबधिर रुग्णांसाठी पुनर्वसन सेवा (Rehabilitation services)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Hearing Aid services',
    marathiMeansOfVerification:
      'श्रवणयंत्र (Hearing Aid) उपलब्ध करून देण्यासाठी संदर्भित केलेल्या व लाभ मिळालेल्या रुग्णांचे रजिस्टर',
  },

  // ME A4.11 (School Health)
  'ME_A4.11_1': {
    marathiCheckpoint: 'शाळेत जाणाऱ्या मुलांची सर्वसाधारण आरोग्य तपासणी',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'School health screening register & visit reports',
    marathiMeansOfVerification:
      'शालेय आरोग्य पथकाद्वारे शाळांमधील विद्यार्थ्यांची सर्वसाधारण आरोग्य तपासणी केल्याचे शालेय आरोग्य रजिस्टर',
  },
  'ME_A4.11_2': {
    marathiCheckpoint: 'शालेय मुलांच्या आरोग्य समस्यांचे लवकर निदान, उपचार व संदर्भ सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Assessment of Anaemia/Nutritional status, visual acuity, hearing problems, dental check up, common skin conditions, Heart defects, physical disabilities, learning disorders, behaviour problems',
    marathiMeansOfVerification:
      'रक्तक्षय (Anaemia)/पोषण स्थिती, दृष्टी तपासणी, श्रवण दोष, दंत तपासणी, त्वचाविकार, जन्मजात हृदयविकार, शारीरिक अपंगत्व, अध्ययन व वर्तन समस्यांची तपासणी व रेफरल रजिस्टर',
  },
  'ME_A4.11_3': {
    marathiCheckpoint: 'सूक्ष्म पोषकद्रव्ये (जीवनसत्त्व-अ आणि लोह-फॉलिक ॲसिड IFA) व्यवस्थापन',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'On fixed day, Weekly supervised distribution of Iron-Folate tablets coupled with education about the issue and vit A in needy cases',
    marathiMeansOfVerification:
      'ठराविक दिवशी आठवड्यातून एकदा देखरेखीखाली WIFS (लोह-फॉलिक ॲसिड) गोळ्यांचे वाटप, पोषण शिक्षण व गरजू मुलांना जीवनसत्त्व-अ दिल्याचे रेकॉर्ड',
  },
  'ME_A4.11_4': {
    marathiCheckpoint: 'राष्ट्रीय मार्गदर्शक सूचनांनुसार जंतनाशक मोहीम (Deworming)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'National Deworming Day (Albendazole) coverage register',
    marathiMeansOfVerification:
      'राष्ट्रीय जंतनाशक दिनानिमित्त (NDD) शालेय मुलांना अल्बेंडाझोल (Albendazole) गोळी दिल्याचे अहवाल व रजिस्टर',
  },
  'ME_A4.11_5': {
    marathiCheckpoint: 'शालेय स्तरावर आरोग्य संवर्धन व आरोग्य शिक्षण उपक्रम',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Regular practice of Yoga, Physical education, health education & counselling services, personal hygiene, HIV/AIDS, supply of IEC package to schools, Health clubs, Health cabinets & First Aid room/corners or clinics',
    marathiMeansOfVerification:
      'योगासने, शारीरिक शिक्षण, वैयक्तिक स्वच्छता व HIV/AIDS बाबत आरोग्य शिक्षण, शाळांना IEC साहित्य पुरवठा, हेल्थ क्लब व प्रथमोपचार पेटी (First Aid) नोंदी',
  },

  // ME A4.12 (UIP - Immunization)
  'ME_A4.12_1': {
    marathiCheckpoint: 'कार्यान्वित लसीकरण क्लिनिक (Functional Immunization Clinic)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Fix day immunization',
    marathiMeansOfVerification:
      'निश्चित दिवशी (Fixed Day) भरणारे लसीकरण सत्र, लसीकरण वेळापत्रक फलक व सत्र अहवाल',
  },
  'ME_A4.12_2': {
    marathiCheckpoint: 'गरोदर मातांचे लसीकरण (Immunization of Pregnant Women)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'TT1 & 2, TT Booster',
    marathiMeansOfVerification:
      'गरोदर मातांना TT-1 / TD-1, TT-2 / TD-2 व TT/TD बूस्टर डोस दिल्याची माता लसीकरण व RCH रजिस्टरमधील नोंद',
  },
  'ME_A4.12_3': {
    marathiCheckpoint: 'नवजात अर्भकांचे लसीकरण (Zero Dose)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Zero Dose -OPV, HBV & BCG',
    marathiMeansOfVerification:
      'जन्मानंतर लगेच नवजात बाळाला झिरो डोस (OPV-0, Hepatitis-B Birth dose व BCG) दिल्याचे प्रसूती व लसीकरण रजिस्टर',
  },
  'ME_A4.12_4': {
    marathiCheckpoint: '१ वर्षाआतील बालकांचे लसीकरण (Immunization of Infants)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'OPV 123, DPT 123, /Pentavalent Hepatitis 123, Measles 1& 2',
    marathiMeansOfVerification:
      'OPV 1,2,3, पेंटाव्हॅलेंट (DPT/Hep-B) 1,2,3 आणि गोवर/MR डोस दिल्याची बाल लसीकरण रजिस्टरमधील नोंद',
  },
  'ME_A4.12_5': {
    marathiCheckpoint: 'मुलांचे बूस्टर लसीकरण (Immunization of Children)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'DPT Booster, OPV Booster, JE , DT booster, TT',
    marathiMeansOfVerification:
      'DPT बूस्टर, OPV बूस्टर, JE, DT बूस्टर व TT लसीकरण केल्याची लसीकरण रजिस्टरमधील नोंद',
  },
  'ME_A4.12_6': {
    marathiCheckpoint: 'जीवनसत्त्व-अ (Vitamin A) डोसचे वाटप',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      '1st dose at 9 month with measles, 2nd to 9th dose 16 month with DPT/OPV booseter, then 1 dose every 6th month up to age of 5 yrs',
    marathiMeansOfVerification:
      '९ व्या महिन्यात गोवर लसीसोबत पहिला डोस, १६ व्या महिन्यात DPT/OPV बूस्टरसोबत दुसरा डोस व पुढे ५ वर्षे वयापर्यंत दर ६ महिन्यांनी ९ डोस दिल्याचे रजिस्टर',
  },
  'ME_A4.12_7': {
    marathiCheckpoint: 'लसीकरण कार्यक्रमाचे व्यवस्थापन व लॉजिस्टिक सपोर्ट',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Microplanning, supervision & storage of vaccines & transportation',
    marathiMeansOfVerification:
      'लसीकरण मायक्रोप्लॅन, पर्यवेक्षण नोंदी, कोल्ड चेन (ILR/DF तापमान लॉगबुक) लस साठवणूक व AVD लस वाहतूक रजिस्टर',
  },

  // ME A4.13 (Iodine Deficiency)
  'ME_A4.13_1': {
    marathiCheckpoint: 'आयोडीनयुक्त मिठाच्या वापराचा प्रचार व देखरेख',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Salt testing kit register & IEC activity log',
    marathiMeansOfVerification:
      'सॉल्ट टेस्टिंग किटद्वारे (STK) घरगुती मिठातील आयोडीनची तपासणी केल्याची नोंदवही व जनजागृती अहवाल',
  },

  // ME A4.14 (Tobacco Control)
  'ME_A4.14_1': {
    marathiCheckpoint: 'समुदायामध्ये तंबाखू सोडण्यासाठी प्रचार व जनजागृती',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Health education and IEC activities regarding harmful effects of tobacco use and passive smoke.',
    marathiMeansOfVerification:
      'तंबाखू सेवन व अप्रत्यक्ष धुम्रपानाच्या (Passive Smoke) दुष्परिणामांबाबत आरोग्य शिक्षण व IEC उपक्रमांचे रेकॉर्ड',
  },
  'ME_A4.14_2': {
    marathiCheckpoint: 'सर्व धुम्रपान व तंबाखू सेवन करणाऱ्यांना तंबाखू मुक्तीसाठी समुपदेशन सेवा',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Tobacco cessation counseling register',
    marathiMeansOfVerification:
      'तंबाखू सेवन करणाऱ्या रुग्णांना तंबाखू मुक्तीसाठी (Tobacco Cessation) केलेल्या समुपदेशनाची नोंदवही',
  },

  // ME B1.2 (Signage & Services Information)
  'ME_B1.2_1': {
    marathiCheckpoint: 'सर्व राष्ट्रीय आरोग्य कार्यक्रमांतर्गत उपलब्ध सेवांची माहिती प्रदर्शित करणे',
    assessmentMethod: 'OB',
    meansOfVerification: 'Pictorial & Local language',
    marathiMeansOfVerification:
      'सर्व राष्ट्रीय आरोग्य कार्यक्रमांच्या सेवांची माहिती मराठीत (स्थानिक भाषेत) व सचित्र फलकांद्वारे (Pictorial) प्रदर्शित केल्याचे प्रत्यक्ष निरीक्षण / फोटो',
  },

  // ME B1.4 (IEC Display)
  'ME_B1.4_1': {
    marathiCheckpoint: 'क्षयरोग नियंत्रण कार्यक्रमाचे (RNTCP) IEC साहित्य उपलब्ध व प्रदर्शित असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      "Availability of information about facts of TB, do's & donot's, sure cure of TB, adverse effects of having incomplete treatment.",
    marathiMeansOfVerification:
      'क्षयरोगाविषयी माहिती, काय करावे व काय करू नये, क्षयरोग पूर्ण बरा होतो व अर्धवट उपचाराचे दुष्परिणाम दर्शवणारे मराठी पोस्टर्स/फलक फोटो',
  },
  'ME_B1.4_2': {
    marathiCheckpoint: 'कीटकजन्य रोग नियंत्रण कार्यक्रमाचे (NVBDCP) IEC साहित्य उपलब्ध व प्रदर्शित असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'Posters for Treated Mosquito nets, Signs of maleria fever, preventing Stagnant Water, Preventing Maleria in pregnancy',
    marathiMeansOfVerification:
      'औषधयुक्त मच्छरदाणी, हिवतापाची लक्षणे, पाणी साचू न देणे व गरोदरपणात हिवतापापासून संरक्षण यावरील पोस्टर्स/फलकांचे प्रत्यक्ष निरीक्षण व फोटो',
  },
  'ME_B1.4_3': {
    marathiCheckpoint: 'राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमांतर्गत (NPCB) IEC साहित्य उपलब्ध व प्रदर्शित असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'Diabetic retinopathy, cataract, glucoma, refractive error, trochoma, prevention from corneal blindness. Also IEC material for eye donation',
    marathiMeansOfVerification:
      'डायबेटिक रेटिनोपॅथी, मोतीबिंदू, काचबिंदू (Glaucoma), दृष्टीदोष, ट्रॅकोमा, कॉर्नियल अंधत्व प्रतिबंध व नेत्रदानाविषयी IEC पोस्टर्सचे फोटो',
  },
  'ME_B1.4_4': {
    marathiCheckpoint: 'मानसिक आरोग्य कार्यक्रमासाठी IEC किट उपलब्ध असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'Poster with 10 feature of mental disorder & flip chart for use of health educator',
    marathiMeansOfVerification:
      'मानसिक आजारांची १० प्रमुख लक्षणे दर्शवणारे पोस्टर आणि आरोग्य शिक्षकांसाठी फ्लिप चार्ट (Flip Chart) उपलब्ध असल्याचा फोटो',
  },
  'ME_B1.4_5': {
    marathiCheckpoint: 'राष्ट्रीय कर्णबधिरता नियंत्रण कार्यक्रमासाठी IEC साहित्य उपलब्ध असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'For prevention & early detection of hearing impairment & deafness',
    marathiMeansOfVerification:
      'कर्णबधिरता व ऐकण्याच्या दोषांचे लवकर निदान आणि प्रतिबंध यावरील IEC पोस्टर्स/फलकांचे निरीक्षण व फोटो',
  },
  'ME_B1.4_6': {
    marathiCheckpoint: 'एचआयव्ही/एड्सचा प्रसार व प्रतिबंधाविषयी मूलभूत माहिती देणारे IEC साहित्य',
    assessmentMethod: 'OB',
    meansOfVerification:
      'IEC activities to enhance awareness & preventive measures about STI , HIV/AIDS & PPCT',
    marathiMeansOfVerification:
      'गुप्तरोग (STI), HIV/AIDS आणि माता-ते-बालक संसर्ग प्रतिबंध (PPTCT) जनजागृती फलक व IEC साहित्याचे फोटो',
  },

  // ME C3.3 (MPW Staffing)
  'ME_C3.3_1': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार बहुउद्देशीय आरोग्य कर्मचाऱ्यांची (MPW) उपलब्धता',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Staffing roster & appointment records of MPW',
    marathiMeansOfVerification:
      'मार्गदर्शक सूचनांनुसार नियुक्त बहुउद्देशीय आरोग्य कर्मचाऱ्यांचे (MPW) हजेरीपट व पदभरती रेकॉर्ड',
  },

  // ME C3.5 (Staff Trainings - 24 items)
  'ME_C3.5_1': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमासाठी (RNTCP) वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Module 1-4, TB-HIV module',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकाऱ्यांचे RNTCP मॉड्यूल १ ते ४ आणि TB-HIV मॉड्यूल प्रशिक्षण प्रमाणपत्र व प्रशिक्षण रजिस्टर',
  },
  'ME_C3.5_2': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमासाठी (RNTCP) प्रयोगशाळा तंत्रज्ञांचे (Lab Technician) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'LT module & EQA module',
    marathiMeansOfVerification:
      'प्रयोगशाळा तंत्रज्ञांचे (LT) RNTCP LT मॉड्यूल व बाह्य गुणवत्ता मूल्यांकन (EQA) मॉड्यूल प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_3': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमासाठी (RNTCP) औषधनिर्मात्यांचे (Pharmacist) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'DOTS',
    marathiMeansOfVerification:
      'औषधनिर्मात्यांचे (Pharmacist) DOTS व क्षयरोग औषध साठा व्यवस्थापनाचे प्रशिक्षण प्रमाणपत्र/रेकॉर्ड',
  },
  'ME_C3.5_4': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमांतर्गत बहुउद्देशीय आरोग्य कर्मचाऱ्यांचे (MPW) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Senior treatment supervisor module, TB Health visitor module & MPW /Health assistant module training as applicable',
    marathiMeansOfVerification:
      'STS मॉड्यूल, TB हेल्थ व्हिजिटर मॉड्यूल आणि MPW / आरोग्य सहाय्यक मॉड्यूल प्रशिक्षण प्रमाणपत्र व रेकॉर्ड',
  },
  'ME_C3.5_5': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमांतर्गत अंगणवाडी सेविका / ANM / स्वयंसेवकांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'DOT provider module on TB, DOT provider module on TB-HIV',
    marathiMeansOfVerification:
      'अंगणवाडी सेविका, ANM व आशा/स्वयंसेवकांचे TB व TB-HIV वरील DOT Provider मॉड्यूल प्रशिक्षण रेकॉर्ड',
  },
  'ME_C3.5_6': {
    marathiCheckpoint: 'RNTCP च्या वेळापत्रकानुसार कर्मचाऱ्यांचे पुनर्प्रशिक्षण (Re-training)',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Retraining schedule & attendance records',
    marathiMeansOfVerification:
      'RNTCP वेळापत्रकानुसार कर्मचाऱ्यांचे घेतलेले उजळणी प्रशिक्षण (Re-training) रेकॉर्ड',
  },
  'ME_C3.5_7': {
    marathiCheckpoint: 'NVBDCP अंतर्गत नव्याने नियुक्त प्रयोगशाळा तंत्रज्ञांचे प्रारंभिक (Induction) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Induction training certificate/record for LT under NVBDCP',
    marathiMeansOfVerification:
      'NVBDCP अंतर्गत नव्याने नियुक्त लॅब टेक्निशियनचे हिवताप सूक्ष्मदर्शक तपासणी प्रारंभिक प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_8': {
    marathiCheckpoint: 'NVBDCP अंतर्गत कार्यरत प्रयोगशाळा तंत्रज्ञांचे उजळणी (Reorientation) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Reorientation training record for LT under NVBDCP',
    marathiMeansOfVerification:
      'NVBDCP अंतर्गत कार्यरत लॅब टेक्निशियनचे उजळणी (Reorientation) प्रशिक्षण प्रमाणपत्र/नोंद',
  },
  'ME_C3.5_9': {
    marathiCheckpoint: 'राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमांतर्गत नेत्र सहाय्यकांचे (Ophthalmic Assistant) उजळणी प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Refresher training record of PMOA on refraction & eye procedures',
    marathiMeansOfVerification:
      'नेत्र सहाय्यकांचे (PMOA) दृष्टीदोष तपासणी (Refraction) व इतर नेत्र प्रक्रियांवरील रिफ्रेशर प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_10': {
    marathiCheckpoint: 'राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमांतर्गत वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Orientation & refresher training of Medical Officers of PHCs in community ophthalmology & Prevention of Blindness',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकाऱ्यांचे समुदाय नेत्ररोग व अंधत्व प्रतिबंधावरील ओरिएंटेशन व रिफ्रेशर प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_11': {
    marathiCheckpoint: 'मानसिक आरोग्य कार्यक्रमासाठी वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      '6 days training each year for doctors at district level under DMHP for early identification, diagnosis and management of common mental disorders',
    marathiMeansOfVerification:
      'जिल्हा मानसिक आरोग्य कार्यक्रमांतर्गत (DMHP) सामान्य मानसिक आजारांचे लवकर निदान व उपचारासाठी डॉक्टरांचे जिल्हास्तरावरील ६ दिवसीय प्रशिक्षण रेकॉर्ड',
  },
  'ME_C3.5_12': {
    marathiCheckpoint: 'मानसिक आरोग्य कार्यक्रमासाठी आरोग्य कर्मचाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      '2 days training each year for health workers of PHC (All paramedical staff, ANM/ Nursing staff, Health educator )',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्रातील सर्व पॅरामेडिकल स्टाफ, ANM, नर्सिंग स्टाफ व आरोग्य शिक्षकांचे २ दिवसीय मानसिक आरोग्य प्रशिक्षण रेकॉर्ड',
  },
  'ME_C3.5_13': {
    marathiCheckpoint: 'राष्ट्रीय कर्णबधिरता नियंत्रण कार्यक्रमासाठी वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Sensitization about program, Creating of awareness regarding preventable diseases of ear, reorientation in early diagnosis & treatment of common ear diseases,',
    marathiMeansOfVerification:
      'कर्णबधिरता नियंत्रण कार्यक्रम, टाळता येण्याजोगे कानाचे आजार आणि सामान्य कानविकारांचे लवकर निदान व उपचाराबाबत वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण रेकॉर्ड',
  },
  'ME_C3.5_14': {
    marathiCheckpoint: 'राष्ट्रीय कर्णबधिरता नियंत्रण कार्यक्रमावर PHC मधील नर्स / ANM / अंगणवाडी पर्यवेक्षिकांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Sensitization about program& awareness regarding ear & hearing care, enable them to identify deafness at early stage & motivate them for awareness generation at community level',
    marathiMeansOfVerification:
      'कानाची व श्रवणाची काळजी, लवकर बहिरेपणा ओळखणे आणि समुदाय स्तरावर जनजागृती करण्यासाठी नर्स, ANM व पर्यवेक्षिकांचे प्रशिक्षण रेकॉर्ड',
  },
  'ME_C3.5_15': {
    marathiCheckpoint: 'राष्ट्रीय ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमावर (NPHCE) वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'At least 1 MO is trained',
    marathiMeansOfVerification:
      'किमान १ वैद्यकीय अधिकारी NPHCE (ज्येष्ठ नागरिक आरोग्य सेवा) कार्यक्रमात प्रशिक्षित असल्याचा पुरावा/प्रमाणपत्र',
  },
  'ME_C3.5_16': {
    marathiCheckpoint: 'राष्ट्रीय ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमासाठी पॅरामेडिकल कर्मचाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'At least 2 nurses are trained',
    marathiMeansOfVerification:
      'किमान २ परिचारिका (Nurses / Paramedics) ज्येष्ठ नागरिक आरोग्य सेवा कार्यक्रमात प्रशिक्षित असल्याचा पुरावा',
  },
  'ME_C3.5_17': {
    marathiCheckpoint: 'लसीकरण कार्यक्रमावर (Immunization) वैद्यकीय अधिकाऱ्यांचे प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: '3 day training at district level',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकाऱ्यांचे जिल्हास्तरावरील ३ दिवसीय लसीकरण (Immunization) प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_18': {
    marathiCheckpoint: 'लसीकरण कार्यक्रमावर आरोग्य कर्मचाऱ्यांचे (ANM / LHV) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: '2 day training for ANM, LHV',
    marathiMeansOfVerification:
      'ANM आणि LHV यांचे २ दिवसीय लसीकरण प्रशिक्षण प्रमाणपत्र व प्रशिक्षण नोंदवही',
  },
  'ME_C3.5_19': {
    marathiCheckpoint: 'लसीकरणासाठी कोल्ड चेन हँडलरचे (Cold Chain Handler) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      '2 day training at district level to designated cold chain handler (ANM, Clerk or Pharmacist',
    marathiMeansOfVerification:
      'नियुक्त कोल्ड चेन हँडलरचे (ANM / लिपिक / फार्मासिस्ट) जिल्हास्तरावरील २ दिवसीय कोल्ड चेन हाताळणी प्रशिक्षण प्रमाणपत्र',
  },
  'ME_C3.5_20': {
    marathiCheckpoint: 'राष्ट्रीय एड्स नियंत्रण कार्यक्रमावरील (NACP) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'NACP training certificate & training register',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकारी व कर्मचाऱ्यांचे राष्ट्रीय एड्स नियंत्रण कार्यक्रम (NACP) प्रशिक्षण प्रमाणपत्र/रेकॉर्ड',
  },
  'ME_C3.5_21': {
    marathiCheckpoint: 'कुष्ठरोग निर्मूलन कार्यक्रमावरील (Leprosy) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'NLEP training certificate & training register',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकारी व कर्मचाऱ्यांचे राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रम (NLEP) प्रशिक्षण प्रमाणपत्र/रेकॉर्ड',
  },
  'ME_C3.5_22': {
    marathiCheckpoint: 'एकात्मिक रोग सर्वेक्षण कार्यक्रमावरील (IDSP) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'IDSP training certificate & training register',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकारी, लॅब टेक्निशियन व कर्मचाऱ्यांचे IDSP सर्वेक्षण प्रशिक्षण प्रमाणपत्र/रेकॉर्ड',
  },
  'ME_C3.5_23': {
    marathiCheckpoint: 'शालेय आरोग्य कार्यक्रमावरील (School Health Program) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'School health training certificate & training register',
    marathiMeansOfVerification:
      'शालेय आरोग्य कार्यक्रमावरील (School Health) प्रशिक्षण प्रमाणपत्र व उपस्थिती रेकॉर्ड',
  },
  'ME_C3.5_24': {
    marathiCheckpoint: 'तंबाखू नियंत्रण कार्यक्रमावरील (Tobacco Control) प्रशिक्षण',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'NTCP training certificate & training register',
    marathiMeansOfVerification:
      'राष्ट्रीय तंबाखू नियंत्रण कार्यक्रमावरील (NTCP / समुपदेशन) प्रशिक्षण प्रमाणपत्र व रेकॉर्ड',
  },

  // ME C4.1 (Drugs Availability)
  'ME_C4.1_1': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमांतर्गत (RNTCP) क्षयरोगविरोधी औषधांची उपलब्धता',
    assessmentMethod: 'OB/RR/SI',
    meansOfVerification:
      'Category I & Category II. Check the availability of Stock & their Storage as per guideline',
    marathiMeansOfVerification:
      'कॅटेगरी १ आणि कॅटेगरी २ (FDC/PWB) क्षयरोग औषधांचा पुरेसा साठा व मार्गदर्शक सूचनांनुसार त्यांची साठवणूक (Stock Register व प्रत्यक्ष निरीक्षण)',
  },
  'ME_C4.1_2': {
    marathiCheckpoint: 'कीटकजन्य रोग नियंत्रण कार्यक्रमांतर्गत (NVBDCP) औषधांची उपलब्धता',
    assessmentMethod: 'OB/RR/SI',
    meansOfVerification:
      'Artesunate, Chloroquine phosphate, Primaquine, Pyrimethamine, Quinine sulphate, Sulfadoxine + Pyrimethamine',
    marathiMeansOfVerification:
      'आर्टेसुनेट, क्लोरोक्वीन फॉस्फेट, प्रायमाक्वीन, पायरीमेथामाईन, क्विनाईन सल्फेट व ACT (Sulfadoxine + Pyrimethamine) गोळ्यांचा साठा व स्टॉक रजिस्टर',
  },
  'ME_C4.1_3': {
    marathiCheckpoint: 'राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमासाठी (NLEP) औषधांची उपलब्धता',
    assessmentMethod: 'OB/RR/SI',
    meansOfVerification: 'Availability of MDT, Availability of Prednisolone',
    marathiMeansOfVerification:
      'कुष्ठरोगावरील MDT ब्लिस्टर पॅक (MB/PB Adult व Child) आणि लेप्रा रिॲक्शनसाठी प्रेडनिसोलोन (Prednisolone) गोळ्यांची उपलब्धता व स्टॉक रजिस्टर',
  },
  'ME_C4.1_4': {
    marathiCheckpoint: 'मानसिक आरोग्य कार्यक्रमासाठी आवश्यक औषधांची उपलब्धता',
    assessmentMethod: 'OB/RR/SI',
    meansOfVerification:
      'Tab. Chlorpromazine 100mg, Tab. Rasiperidone 2mg, Inj. Promethazine 50mg, Tab. Imipramine 75mg, Inj. Fluphenazine 25mg, Tab. Trihexphenidyl 2mg, Tab. Diazapam 5mg, Tab. Phenobarbitone 30mg & 60 mg',
    marathiMeansOfVerification:
      'Tab. Chlorpromazine 100mg, Tab. Risperidone 2mg, Inj. Promethazine 50mg, Tab. Imipramine 75mg, Inj. Fluphenazine 25mg, Tab. Trihexyphenidyl 2mg, Tab. Diazepam 5mg, Tab. Phenobarbitone 30mg व 60mg साठा व रजिस्टर',
  },

  // ME D8.1 (NVBDCP Reporting)
  'ME_D8.1_1': {
    marathiCheckpoint: 'फॉर्म ०१ (MF-2) वर हिवताप रक्त नमुना अहवाल भरणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'For reporting of blood smear by surveillance worker/MPW/Passive agency etc.e.g., patient’s name, age, sex and village, etc. A code number is given to each patient in terms of blood smear number. This will help in identification of each fever case screened, for tracing out to provide radical treatment and also for follow up',
    marathiMeansOfVerification:
      'MPW/सर्वेक्षण कर्मचाऱ्यांकडून रक्त नमुना नोंदणीसाठी MF-2 (Form 01) रजिस्टर: रुग्णाचे नाव, वय, लिंग, गाव व ब्लड स्मीअर कोड क्रमांक (ज्यामुळे तापाचा रुग्ण शोधून समूळ उपचार व पाठपुरावा करता येतो)',
  },
  'ME_D8.1_2': {
    marathiCheckpoint: 'फॉर्म ०२ (MF-4) वर मासिक हिवताप अहवाल तयार करणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Monthly reporting of malaria program of PHC , it provides details of the worker wise blood smears received and their results.',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्राचा मासिक हिवताप अहवाल (Form 02 / MF-4): कर्मचारीनिहाय जमा झालेले रक्त नमुने व त्यांच्या तपासणीच्या निकालांचा तपशील',
  },
  'ME_D8.1_3': {
    marathiCheckpoint: 'फॉर्म ०३ (MF-5) वर मासिक साथरोगविषयक हिवताप अहवाल तयार करणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Monthly epidemiological report of malaria program of PHC, it provides species wise details of the positive cases and radical treatment provided',
    marathiMeansOfVerification:
      'मासिक साथरोगविषयक हिवताप अहवाल (Form 03 / MF-5): परजीवी प्रकारानुसार (Pv/Pf) पॉझिटिव्ह रुग्णांची संख्या आणि दिलेल्या समूळ उपचारांचा (Radical Treatment) तपशील',
  },
  'ME_D8.1_4': {
    marathiCheckpoint: 'फॉर्म ०८ (MF-16) वर औषध वाटप केंद्रे व फिव्हर ट्रीटमेंट डेपोचा अहवाल',
    assessmentMethod: 'RR',
    meansOfVerification:
      'for reporting drug distribution centre, fever treatment depots & malaria clinics',
    marathiMeansOfVerification:
      'औषध वाटप केंद्रे (DDC), ताप उपचार केंद्रे (FTD) आणि मलेरिया क्लिनिकच्या कामकाजाचा Form 08 (MF-16) अहवाल',
  },

  // ME D8.2 (RNTCP Reporting)
  'ME_D8.2_1': {
    marathiCheckpoint: 'क्षयरोगाच्या नवीन व पुनर्रउपचार रुग्णांवरील त्रैमासिक अहवालाची उपलब्धता',
    assessmentMethod: 'RR',
    meansOfVerification: 'Quarterly report on New and retreatment TB cases',
    marathiMeansOfVerification:
      'क्षयरोगाच्या नवीन (New) आणि पुनर्रउपचार (Retreatment) रुग्णांचा त्रैमासिक अहवाल (Quarterly Report फाइल)',
  },
  'ME_D8.2_2': {
    marathiCheckpoint: '४-६ महिन्यांपूर्वी नोंदणी झालेल्या क्षयरुग्णांच्या बेडका रूपांतरणाचा (Sputum Conversion) त्रैमासिक अहवाल',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Quarterly report on sputum conversion of New and retreatment cases registered 4-6 month earlier',
    marathiMeansOfVerification:
      '४ ते ६ महिन्यांपूर्वी नोंदणीकृत नवीन व पुनर्रउपचार रुग्णांच्या बेडका निगेटिव्ह रूपांतरणाचा (Sputum Conversion) त्रैमासिक अहवाल',
  },
  'ME_D8.2_3': {
    marathiCheckpoint: '१३-१५ महिन्यांपूर्वी नोंदणी झालेल्या क्षयरुग्णांच्या उपचार निष्पत्तीचा (Treatment Result) त्रैमासिक अहवाल',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Quarterly report on result of treatment of TB patient registered 13-15 month earlier',
    marathiMeansOfVerification:
      '१३ ते १५ महिन्यांपूर्वी नोंदणीकृत क्षयरुग्णांच्या उपचार निकालाचा (Treatment Outcome) त्रैमासिक अहवाल',
  },
  'ME_D8.2_4': {
    marathiCheckpoint: 'पेरिफेरल आरोग्य संस्थेचा कार्यक्रम व्यवस्थापन, लॉजिस्टिक्स व सूक्ष्मदर्शक तपासणीचा मासिक अहवाल',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Monthly PHI report on Program Management, Logistics and Microscopy',
    marathiMeansOfVerification:
      'PHI चा कार्यक्रम व्यवस्थापन, औषध साठा (Logistics) आणि सूक्ष्मदर्शक (Microscopy) कामकाजाचा मासिक अहवाल',
  },
  'ME_D8.2_5': {
    marathiCheckpoint: 'मासिक PHI अहवाल विहित मुदतीत CMO / DTO / संबंधित TU कडे पाठवणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Before 5th of next month',
    marathiMeansOfVerification:
      'दरमहा पुढील महिन्याच्या ५ तारखेपूर्वी कार्यक्रम व्यवस्थापन, लॉजिस्टिक्स व मायक्रोस्कोपीचा मासिक अहवाल DTO / TU कडे पाठवल्याची पोचपावती/रेकॉर्ड',
  },

  // ME D8.3 (NLEP Reporting)
  'ME_D8.3_1': {
    marathiCheckpoint: 'NLEP अंतर्गत MLF-04 फॉर्मवर मासिक अहवाल सादर करणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Monthly progress report from PHC to District regarding different DPMR activities',
    marathiMeansOfVerification:
      'अपंगत्व प्रतिबंध व वैद्यकीय पुनर्वसन (DPMR) उपक्रमांबाबत प्राथमिक आरोग्य केंद्राकडून जिल्ह्याला पाठवला जाणारा MLF-04 मासिक प्रगती अहवाल',
  },

  // ME D8.4 (NACP Reporting)
  'ME_D8.4_1': {
    marathiCheckpoint: 'मासिक ICTC अहवाल (Monthly ICTC report)',
    assessmentMethod: 'RR',
    meansOfVerification:
      'No. of clients counselled, tested, HIV status, NVP administration, gender & age wise',
    marathiMeansOfVerification:
      'समुपदेशन व तपासणी केलेले रुग्ण, HIV स्थिती, नेव्हिरापिन (NVP) डोस, लिंग व वयोगटानुसार तपशील असलेला मासिक ICTC अहवाल',
  },
  'ME_D8.4_2': {
    marathiCheckpoint: 'मासिक एचआयव्ही-टीबी अहवाल (Monthly HIV-TB report)',
    assessmentMethod: 'RR',
    meansOfVerification:
      'HIV-TB collaborative activities including line listing of cases referred from ICTC to RNTCP',
    marathiMeansOfVerification:
      'ICTC कडून RNTCP कडे संदर्भित केलेल्या रुग्णांच्या यादीसह (Line listing) HIV-TB समन्वय उपक्रमांचा मासिक अहवाल',
  },
  'ME_D8.4_3': {
    marathiCheckpoint: 'विविध आरोग्य संस्थांकडे पाठवलेल्या व आलेल्या संदर्भ रुग्णांचा (Referral) तपशील',
    assessmentMethod: 'RR',
    meansOfVerification: 'Inward & outward HIV referral register',
    marathiMeansOfVerification:
      'इतर केंद्रांकडून आलेल्या (Referral In) व इतर केंद्रांकडे पाठवलेल्या (Referral Out) रुग्णांचे सविस्तर रेफरल रजिस्टर',
  },

  // ME D8.7 (NPHCE Reporting)
  'ME_D8.7_1': {
    marathiCheckpoint: 'ज्येष्ठ नागरिक कार्यक्रमासाठी (NPHCE) फॉर्म २ वर अहवाल तयार करणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Forms contains information on availability of equipments, supporting devices, no. of staff trained, services provided, no. of cases referred etc',
    marathiMeansOfVerification:
      'NPHCE फॉर्म २ अहवाल: उपकरणे व सहाय्यक साधनांची उपलब्धता, प्रशिक्षित कर्मचारी संख्या, दिलेल्या सेवा व संदर्भित ज्येष्ठ नागरिकांची संख्या दर्शवणारा अहवाल',
  },

  // ME D8.9 (IDSP Reporting - 11 items)
  'ME_D8.9_1': {
    marathiCheckpoint: 'सिंड्रोमिक सर्वेक्षणासाठी फॉर्म S मध्ये आवश्यक सर्व माहिती भरलेली असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form for syndromic surveillance reporting. Check -Form S contain information about State, district, block, year, Name of reporting unit, name of reporting person, name of supervisor ,reporting week, Cases: Male or female <5 yrs or >5yrs, Deaths : Male or female <5 yrs or >5yrs, total of each along with date & signature',
    marathiMeansOfVerification:
      'लक्षणांवर आधारित सर्वेक्षणासाठी फॉर्म S: राज्य, जिल्हा, तालुका, वर्ष, केंद्राचे नाव, कर्मचाऱ्याचे व पर्यवेक्षकाचे नाव, रिपोर्टिंग आठवडा, ५ वर्षांखालील व वरील स्त्री/पुरुष रुग्ण व मृत्यू संख्या, एकूण बेरीज, दिनांक व स्वाक्षरी',
  },
  'ME_D8.9_2': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार फॉर्म S प्राथमिक आरोग्य केंद्राकडे पाठवला जाणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form S is filled in triplicate, Health worker place carbon papers between each page of form S. First & second page (Yellow & green) sent to MO PHC while third (Blue) copy is kept by Health worker',
    marathiMeansOfVerification:
      'फॉर्म S कार्बन पेपर ठेवून तीन प्रतींत (Triplicate) भरला जातो; पहिली व दुसरी प्रत (पिवळी व हिरवी) PHC च्या वैद्यकीय अधिकाऱ्यांकडे पाठवली जाते व तिसरी (निळी) प्रत आरोग्य कर्मचाऱ्याकडे ठेवली जाते',
  },
  'ME_D8.9_3': {
    marathiCheckpoint: 'प्रिझम्प्टिव्ह सर्वेक्षणासाठी फॉर्म P मध्ये आवश्यक माहिती भरलेली असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form for presumptive surveillance reporting. Form P contain information Name of reporting unit, state, district, Block,Name of officer incharge along with signature, IDSP reporting week, No.of cases under each disease and syndrome',
    marathiMeansOfVerification:
      'संभाव्य निदानावर आधारित सर्वेक्षणासाठी फॉर्म P: रिपोर्टिंग युनिटचे नाव, राज्य, जिल्हा, तालुका, प्रभारी वैद्यकीय अधिकाऱ्याचे नाव व स्वाक्षरी, IDSP रिपोर्टिंग आठवडा व प्रत्येक आजारानुसार रुग्णांची संख्या',
  },
  'ME_D8.9_4': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार फॉर्म P जिल्हा सर्वेक्षण युनिटकडे (DSU) पाठवला जाणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form P will be filled in duplicate (two copies), Surveillance officer may place carbon paper in between 2 sheets, One copy (blue ) is retained by MO and other (Yellow) will be sent to DSU',
    marathiMeansOfVerification:
      'फॉर्म P कार्बन पेपर वापरून दोन प्रतींत (Duplicate) भरला जातो; एक प्रत (निळी) वैद्यकीय अधिकाऱ्यांकडे ठेवली जाते व दुसरी प्रत (पिवळी) जिल्हा सर्वेक्षण युनिटकडे (DSU) पाठवली जाते',
  },
  'ME_D8.9_5': {
    marathiCheckpoint: 'प्रयोगशाळा सर्वेक्षणासाठी फॉर्म L मध्ये आवश्यक माहिती भरलेली असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form for Laboratory surveillance reporting. Form L contain information for Name of Lab, state, district, block, Name & signature of officer incharge along with information about no, of samples tested and no. of sample found positive. Format also include line listing of positive cases except malaria cases along with age &sex breakage',
    marathiMeansOfVerification:
      'प्रयोगशाळा सर्वेक्षणासाठी फॉर्म L: लॅबचे नाव, राज्य, जिल्हा, तालुका, प्रभारी अधिकाऱ्याचे नाव व स्वाक्षरी, तपासलेले एकूण नमुने, पॉझिटिव्ह नमुने आणि हिवताप वगळता इतर पॉझिटिव्ह रुग्णांची वय व लिंगानुसार यादी (Line listing)',
  },
  'ME_D8.9_6': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार फॉर्म L जिल्हा सर्वेक्षण युनिटकडे (DSU) पाठवला जाणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form L will be filled in duplicate (Blue & Yellow), PHC retain blue copy while Yellow will be sent to DSU',
    marathiMeansOfVerification:
      'फॉर्म L दोन प्रतींत (निळी व पिवळी) भरला जातो; निळी प्रत PHC मध्ये ठेवून पिवळी प्रत जिल्हा सर्वेक्षण युनिटकडे (DSU) पाठवली जाते',
  },
  'ME_D8.9_7': {
    marathiCheckpoint: 'पाण्याच्या गुणवत्तेच्या देखरेखीसाठी फॉर्म W विहित नमुन्यात भरलेला असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form for Water Quality monitoring. Form W contain information on source of water sample, no. of sample tested from that source and their results',
    marathiMeansOfVerification:
      'पाणी गुणवत्ता तपासणीसाठी फॉर्म W: पाणी नमुन्याचा स्रोत, त्या स्रोतातून तपासलेल्या नमुन्यांची संख्या व तपासणीचे निकाल यांची पूर्ण नोंद',
  },
  'ME_D8.9_8': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार फॉर्म W जिल्हा सर्वेक्षण युनिटकडे (DSU) पाठवला जाणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Form W is filled in duplicate (in colour Yellow & Blue) and blue is retained by facility while yellow is sent to DSU',
    marathiMeansOfVerification:
      'फॉर्म W दोन प्रतींत (पिवळी व निळी) भरला जातो; निळी प्रत PHC मध्ये ठेवून पिवळी प्रत DSU कडे पाठवली जाते',
  },
  'ME_D8.9_9': {
    marathiCheckpoint: 'उपकेंद्रे व इतर ग्रामीण रिपोर्टिंग केंद्रांकडून वेळेवर माहिती जमा होण्याची PHC कडून खात्री',
    assessmentMethod: 'RR',
    meansOfVerification: 'By Monday of every week',
    marathiMeansOfVerification:
      'दर आठवड्याच्या सोमवारी सर्व उपकेंद्रे व ग्रामीण केंद्रांकडून आठवडी अहवाल PHC मध्ये जमा झाल्याचे रेकॉर्ड',
  },
  'ME_D8.9_10': {
    marathiCheckpoint: 'PHC कडून जिल्हा सर्वेक्षण युनिटला (DSU) वेळेवर डेटा सादर करण्याची खात्री',
    assessmentMethod: 'RR',
    meansOfVerification: 'By Tuesday of every week',
    marathiMeansOfVerification:
      'दर आठवड्याच्या मंगळवारी PHC कडून एकत्रित साप्ताहिक डेटा जिल्हा सर्वेक्षण युनिटला (DSU) पाठवल्याचे रेकॉर्ड',
  },
  'ME_D8.9_11': {
    marathiCheckpoint: 'उपकेंद्राकडून आलेल्या फॉर्म S वर काय कार्यवाही करावी याची वैद्यकीय अधिकाऱ्यांना माहिती असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Form S (Yellow coloured) copy is submitted to DSU by PHC, Simultaneously MO I/C for disease surveillance of PHC will analyse the information available in form S w.r.t occurance of any target disease above expected frequency',
    marathiMeansOfVerification:
      'फॉर्म S ची पिवळी प्रत DSU ला पाठवणे आणि त्याच वेळी PHC वैद्यकीय अधिकाऱ्यांनी फॉर्म S मधील माहितीचे विश्लेषण करून कोणत्याही आजाराचे रुग्ण अपेक्षित संख्येपेक्षा जास्त वाढत नाहीत ना याची तपासणी करणे',
  },

  // ME D8.10 (Deafness Reporting)
  'ME_D8.10_1': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्रा स्तरावरील कर्णबधिरता कार्यक्रमाचा अहवाल नमुना',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Contain detail of PHC, village, no. of doctors at PHC are trained , number of cases identified between 0-5, 6-15, 16-50, >50 yrs (separately male & female), no. of cases treated, no. of cases referred, to whom and reason of referral.',
    marathiMeansOfVerification:
      'PHC अहवाल नमुना: PHC व गावाचे नाव, प्रशिक्षित डॉक्टर संख्या, ०-५, ६-१५, १६-५० व ५० पेक्षा जास्त वयोगटातील (स्त्री/पुरुष स्वतंत्र) आढळलेले रुग्ण, उपचार केलेले रुग्ण आणि कोणाकडे व कोणत्या कारणाने रेफर केले याचा तपशील',
  },

  // ME D8.12 (UIP / AEFI Reporting)
  'ME_D8.12_1': {
    marathiCheckpoint: 'लसीकरणानंतर गंभीर विपरीत परिणाम (AEFI) झाल्यास तात्काळ MO / DIO यांना कळवण्याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification:
      'Death , Anaphylaxis, Toxic Shock Syndrome, Hospitalization , Disablity etc.',
    marathiMeansOfVerification:
      'लसीकरणानंतर मृत्यू, तीव्र ॲलर्जी (Anaphylaxis), टॉक्सिक शॉक सिंड्रोम, रुग्णालयात दाखल करावे लागणे किंवा अपंगत्व यांसारख्या गंभीर AEFI बाबत तात्काळ वैद्यकीय अधिकारी व जिल्हा लसीकरण अधिकाऱ्यांना (DIO) कळवण्याची कर्मचाऱ्यांना माहिती असणे',
  },
  'ME_D8.12_2': {
    marathiCheckpoint: 'प्राथमिक माहिती अहवाल (FIR) व प्राथमिक चौकशी अहवालाचे (PIR) कोरे नमुने केंद्रात उपलब्ध असणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Blank & filled AEFI FIR and PIR reporting formats',
    marathiMeansOfVerification:
      'AEFI साठी First Information Report (FIR) आणि Preliminary Investigation Report (PIR) चे विहित नमुने उपलब्ध असल्याची फाईल',
  },
  'ME_D8.12_3': {
    marathiCheckpoint: 'FIR आणि PIR अहवाल पाठवण्याच्या विहित कालमर्यादेची (Cycle Time) कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification: '24 hrs for FIR, 7 Days for PIR',
    marathiMeansOfVerification:
      'FIR २४ तासांच्या आत आणि PIR ७ दिवसांच्या आत पाठवण्याच्या कालमर्यादेची कर्मचाऱ्यांना माहिती असणे (कर्मचारी मुलाखत व SOP)',
  },
  'ME_D8.12_4': {
    marathiCheckpoint: 'जिल्हा लसीकरण अधिकाऱ्यांकडे (DIO) नियमित मासिक लसीकरण अहवाल पाठवणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Check for the records',
    marathiMeansOfVerification:
      'जिल्हा लसीकरण अधिकाऱ्यांकडे (DIO) दरमहा पाठवलेल्या नियमित लसीकरण अहवालांच्या प्रती व रेकॉर्ड तपासणी',
  },

  // ME E5.4 (Forms & Formats at Point of Use)
  'ME_E5.4_1': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमांतर्गत (RNTCP) चाचणी व निदानासाठी आवश्यक फॉर्म व नमुन्यांची उपलब्धता',
    assessmentMethod: 'RR/OB',
    meansOfVerification:
      'Mycobacteriology culture/sensitivity test form, Laboratory form for sputum examination, tuberculosis treatment Card, referral treatment form, transfer form',
    marathiMeansOfVerification:
      'मायकोबॅक्टेरियोलॉजी कल्चर/सेन्सिटिव्हिटी फॉर्म, बेडका तपासणीचा लॅब फॉर्म, क्षयरोग उपचार कार्ड (TB Treatment Card), रेफरल ट्रीटमेंट फॉर्म व ट्रान्सफर फॉर्म कामाच्या ठिकाणी उपलब्ध असणे',
  },
  'ME_E5.4_2': {
    marathiCheckpoint: 'राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमासाठी (NLEP) आवश्यक फॉर्म व नमुन्यांची उपलब्धता',
    assessmentMethod: 'RR/OB',
    meansOfVerification:
      'Assessment of disability & Nerve function/Disability assessment form (P1/S1/T1), Sensory assessment, Predisolone Card (P4/S4/T4), Referral Slip for ASHA/HW/PHC/CHC (P5/S5)',
    marathiMeansOfVerification:
      'अपंगत्व व मज्जातंतू कार्य तपासणी फॉर्म (P1/S1/T1), संवेदना तपासणी (Sensory assessment), प्रेडनिसोलोन कार्ड (P4/S4/T4) आणि आशा/आरोग्य कर्मचारी/PHC/CHC रेफरल स्लिप (P5/S5) उपलब्ध असणे',
  },

  // ME E5.5 (Registers & Records)
  'ME_E5.5_1': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमासाठी (RNTCP) आवश्यक रजिस्टर्स व रेकॉर्ड्सची उपलब्धता',
    assessmentMethod: 'RR',
    meansOfVerification:
      'TB laboratory monthly abstract, Referral/Treatment Register, TB Register',
    marathiMeansOfVerification:
      'टीबी प्रयोगशाळा मासिक गोषवारा (TB Lab Monthly Abstract), रेफरल/उपचार रजिस्टर आणि टीबी रजिस्टर अद्ययावत असणे',
  },
  'ME_E5.5_2': {
    marathiCheckpoint: 'आरोग्य केंद्रात अंध व्यक्तींची नोंदवही (Blind Register) ठेवलेली असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Blind register have information on name of district, block /PHC, village, name of patient along with address and age, visual acuity (Left & right), Main cause of blindness, & outcome)',
    marathiMeansOfVerification:
      'ब्लाईंड रजिस्टर (Blind Register): जिल्हा, तालुका/PHC, गाव, रुग्णाचे नाव, पत्ता व वय, दोन्ही डोळ्यांची दृष्टी क्षमता (Visual Acuity Left & Right), अंधत्वाचे मुख्य कारण व उपचाराचा निकाल याची नोंद असणे',
  },
  'ME_E5.5_3': {
    marathiCheckpoint: 'राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमासाठी (NLEP) रेकॉर्ड्सची उपलब्धता',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Disability register (P1/S1), Record of lepra reactions/Neuritis cases (form P3/S3/T3)',
    marathiMeansOfVerification:
      'कुष्ठरोग अपंगत्व रजिस्टर (P1/S1) आणि लेप्रा रिॲक्शन / न्यूरायटिस रुग्णांचे रेकॉर्ड (Form P3/S3/T3) अद्ययावत असणे',
  },
  'ME_E5.5_4': {
    marathiCheckpoint: 'शालेय आरोग्य कार्यक्रमासाठी (School Health Program) रेकॉर्ड्सची उपलब्धता',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Health appraisal register (Appraisal register contain information on date of visit1, visit2 &visit 3, class,name & type of school, name of student,age, height, weight, clincal diagnosis, treatment, referred to, follow up and immunization status), Referral register, Drug stock register',
    marathiMeansOfVerification:
      'आरोग्य मूल्यमापन रजिस्टर (Health Appraisal Register: भेट १, २ व ३ चा दिनांक, इयत्ता, शाळेचे नाव व प्रकार, विद्यार्थ्याचे नाव, वय, उंची, वजन, निदान, उपचार, संदर्भ, पाठपुरावा व लसीकरण स्थिती), रेफरल रजिस्टर आणि औषध साठा रजिस्टर',
  },

  // ME E 8.4 (TB Laboratory Diagnosis)
  'ME_E_8.4_1': {
    marathiCheckpoint: 'वैद्यकीय अधिकाऱ्यांनी बेडका तपासणीसाठी प्रमाणित प्रयोगशाळा फॉर्म भरून देणे',
    assessmentMethod: 'OB/RR',
    meansOfVerification: 'Standardized laboratory sputum examination request forms filled by MO',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकाऱ्यांनी पूर्ण भरून दिलेले बेडका (Sputum) तपासणीचे प्रमाणित प्रयोगशाळा मागणी फॉर्म',
  },
  'ME_E_8.4_2': {
    marathiCheckpoint: 'प्रयोगशाळा कर्मचाऱ्यांनी स्मीअर मायक्रोस्कोपीसाठी बेडका नमुना संकलनाच्या मार्गदर्शक सूचना पाळणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Two sample will be collected: Early morning-Spot',
    marathiMeansOfVerification:
      'दोन बेडका नमुने घेण्याच्या नियमाचे पालन: एक पहाटेचा (Early Morning) आणि एक जागेवर (Spot) नमुना संकलन नोंद व मुलाखत',
  },
  'ME_E_8.4_3': {
    marathiCheckpoint: 'प्रयोगशाळा कर्मचारी / आरोग्य कर्मचाऱ्यांनी रुग्णाला बेडका नमुना कसा द्यावा याचे मार्गदर्शन करणे',
    assessmentMethod: 'SI/PI',
    meansOfVerification: 'Provide guidence about steps how to collect the sputum',
    marathiMeansOfVerification:
      'खोलवर खोकून योग्य प्रकारे बेडका नमुना डबीत कसा घ्यावा याच्या पायऱ्यांबाबत रुग्णाला प्रत्यक्ष मार्गदर्शन करणे (कर्मचारी व रुग्ण मुलाखत)',
  },
  'ME_E_8.4_4': {
    marathiCheckpoint: 'स्मीअर तयार करणे आणि स्लाईड स्टेनिंग करण्याच्या पद्धतीची प्रयोगशाळा कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Ziel Neelsen /(1% Carbol fuchsion, 25% Sulphuric Acid, 0.1% Methylene blue). If Laboratory is not designated DMC, give full compliance',
    marathiMeansOfVerification:
      'झील-निल्सन (Ziehl-Neelsen) स्टेनिंग पद्धत (1% Carbol Fuchsine, 25% Sulphuric Acid, 0.1% Methylene Blue) बाबत माहिती व रेकॉर्ड (लॅब DMC नसल्यास पूर्ण गुण)',
  },
  'ME_E_8.4_5': {
    marathiCheckpoint: 'बेडका स्लाईड कशी तपासावी व निकालाचा अर्थ (Grading/Interpretation) कसा लावावा याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'If Laboratory is not designated DMC, give full compliance',
    marathiMeansOfVerification:
      'AFB स्लाईड तपासणी व ग्रेडिंग (3+, 2+, 1+, Scanty, Negative) तक्त्यानुसार निष्कर्ष काढण्याची माहिती (लॅब DMC नसल्यास पूर्ण गुण)',
  },
  'ME_E_8.4_6': {
    marathiCheckpoint: 'प्रयोगशाळेतील कामाच्या ठिकाणी झील-निल्सन स्टेनिंग कार्यपद्धती व ग्रेडिंग चार्ट प्रदर्शित केलेला असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'If Laboratory is not designated DMC, give full compliance',
    marathiMeansOfVerification:
      'लॅबमधील वर्कस्टेशनवर Ziehl-Neelsen स्टेनिंग कृती व AFB ग्रेडिंग चार्ट लावलेला असल्याचा फोटो/निरीक्षण (DMC नसल्यास पूर्ण गुण)',
  },

  // ME E 8.5 (Malaria Laboratory Diagnosis)
  'ME_E_8.5_1': {
    marathiCheckpoint: 'हिवताप निदानासाठी लागणाऱ्या उपकरणांसाठी प्रमाणित कार्यपद्धती (SOP) उपलब्ध असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'SOP for microscope & malaria diagnostic equipment',
    marathiMeansOfVerification:
      'हिवताप निदानासाठी वापरल्या जाणाऱ्या सूक्ष्मदर्शक (Microscope) व इतर उपकरणांची देखभाल व वापराची SOP उपलब्ध असणे',
  },
  'ME_E_8.5_2': {
    marathiCheckpoint: 'हिवताप निदानाच्या तपासणी प्रक्रियांसाठी (Thick/Thin smear & RDT) प्रमाणित कार्यपद्धती (SOP) उपलब्ध असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'SOP for malaria blood smear staining, reading & RDT testing',
    marathiMeansOfVerification:
      'हिवताप रक्त नमुना स्लाईड (Thick व Thin Smear), JSB स्टेनिंग व RDT तपासणी प्रक्रियेची SOP लॅबमध्ये उपलब्ध असणे',
  },

  // ME E15.1 (NVBDCP Clinical Protocols - 13 items)
  'ME_E15.1_1': {
    marathiCheckpoint: 'संशयित हिवताप (Malaria) रुग्ण ओळखण्याचे कौशल्य आरोग्य कर्मचाऱ्यांकडे असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Fever is cardinal symptom. It may be intermittent with or without priodicity or continuous, Fever in many cases accompanied with rigours & chills. Headache, myalgia, arthralgia, anorexia, nausea & vomiting.',
    marathiMeansOfVerification:
      'ताप हे प्रमुख लक्षण असून थंडी वाजून हुडहुडी भरणे, डोकेदुखी, अंगदुखी, सांधेदुखी, भूक मंदावणे, मळमळ व उलटी यांवरून संशयित हिवताप रुग्ण ओळखण्याबाबत कर्मचाऱ्यांची मुलाखत व केस रेकॉर्ड',
  },
  'ME_E15.1_2': {
    marathiCheckpoint: 'हिवताप रक्त नमुन्याचा सूक्ष्मदर्शक तपासणी निकाल विहित वेळेत उपलब्ध होणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Within 24 hrs. If in Pf predominant area result is not available with in 24 hrs. check the provision of RDT',
    marathiMeansOfVerification:
      '२४ तासांच्या आत रक्त नमुना मायक्रोस्कोपी निकाल मिळणे; तसेच Pf बहुल भागात २४ तासांत निकाल शक्य नसल्यास RDT किटची तरतूद व लॅब रजिस्टर',
  },
  'ME_E15.1_3': {
    marathiCheckpoint: 'निश्चित झालेल्या पी. व्हायव्हॅक्स (P. Vivax) हिवतापावर प्रोटोकॉलनुसार उपचार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'P.vivax cases should be treated with chloroquine for three days and Primaquine for 14 days.',
    marathiMeansOfVerification:
      'P. vivax पॉझिटिव्ह रुग्णांना ३ दिवस क्लोरोक्वीन (Chloroquine) आणि १४ दिवस प्रायमाक्वीन (Primaquine) दिल्याचे उपचार रजिस्टर व मुलाखत',
  },
  'ME_E15.1_4': {
    marathiCheckpoint: 'कोणत्या रुग्णांना प्रायमाक्वीन (Primaquine) देऊ नये याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Primaquine is used to prevent relapse but is contraindicated in pregnant women, infants and individuals with G6PD deficiency.',
    marathiMeansOfVerification:
      'प्रायमाक्वीन गरोदर माता, १ वर्षाखालील बालके (Infants) आणि G6PD कमतरता असलेल्या रुग्णांना देऊ नये याची कर्मचाऱ्यांना पूर्ण माहिती असणे',
  },
  'ME_E15.1_5': {
    marathiCheckpoint: 'हिवताप उपचार (विशेषतः प्रायमाक्वीन) सुरू असलेल्या रुग्णांना पुन्हा कधी संपर्क साधावा याची माहिती देणे',
    assessmentMethod: 'SI/RR/PI',
    meansOfVerification:
      'Patients should be instructed to report back in case of haematuria or high colored urine / cyanosis or blue coloration of lips and Primaquine should be stopped',
    marathiMeansOfVerification:
      'लघवीतून रक्त जाणे किंवा गडद रंगाची लघवी होणे, ओठ निळे पडणे (Cyanosis) अशी लक्षणे दिसल्यास तात्काळ प्रायमाक्वीन थांबवून डॉक्टरांशी संपर्क साधण्याच्या सूचना रुग्णाला देणे',
  },
  'ME_E15.1_6': {
    marathiCheckpoint: 'निश्चित झालेल्या पी. फाल्सिपारम (P. falciparum) हिवतापावर प्रोटोकॉलनुसार उपचार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'P. falciparum cases are treated with ACT (Artesunate 3days+Sulphadoxine-Pyrimethamine 1 day) This is accompanied by single dose of Pramaquine preferably day 2). However, there is resistance to partner drug SP in NE, it is recommended to use ARTEMETHER( 20 mg) - LUMEFANTRINE (120 mg (ACT-AL) as per age specific dose schedule for the treatment of pf cases in NE (contraindicated in 1st trimester of pregnancy & for children weighting <5 years)',
    marathiMeansOfVerification:
      'P. falciparum रुग्णांना ACT (३ दिवस Artesunate + पहिल्या दिवशी Sulphadoxine-Pyrimethamine) आणि दुसऱ्या दिवशी Primaquine चा सिंगल डोस दिल्याचे उपचार रेकॉर्ड',
  },
  'ME_E15.1_7': {
    marathiCheckpoint: 'गरोदरपणातील बिन-गुंतागुंतीच्या पी. फाल्सिपारम हिवतापावर प्रोटोकॉलनुसार उपचार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Pregnant women with uncomplicated Falciparum should be treated 1st trimester: Quinine, 2nd &3rd trimester: ACT',
    marathiMeansOfVerification:
      'गरोदर मातांना फाल्सिपारम हिवताप झाल्यास पहिल्या तिमाहीत (1st Trimester) क्विनाईन (Quinine) आणि दुसऱ्या व तिसऱ्या तिमाहीत ACT देण्याचा प्रोटोकॉल व रेकॉर्ड',
  },
  'ME_E15.1_8': {
    marathiCheckpoint: 'मिश्र संसर्गावर (Mixed infection: Pv + Pf) प्रोटोकॉलनुसार उपचार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Mixed infections with P. falciparum should be treated as falciparum malaria. However, antirelapse treatment with primaquine can be given for 14 days, if indicated.',
    marathiMeansOfVerification:
      'मिश्र हिवताप संसर्गावर (Mixed infection) फाल्सिपारमप्रमाणे पूर्ण ACT उपचार व पुनरावृत्ती टाळण्यासाठी १४ दिवस प्रायमाक्वीन देण्याबाबत प्रोटोकॉल व रेकॉर्ड',
  },
  'ME_E15.1_9': {
    marathiCheckpoint: 'उपचार करणाऱ्या डॉक्टरांकडे हिवताप निदान व उपचाराचा अल्गोरिदम (Algorithm/Chart) उपलब्ध असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Check for availability of Alogrithm',
    marathiMeansOfVerification:
      'वैद्यकीय अधिकाऱ्यांच्या ओपीडी टेबलवर/भिंतीवर राष्ट्रीय हिवताप निदान व उपचार अल्गोरिदम चार्ट उपलब्ध असल्याची तपासणी',
  },
  'ME_E15.1_10': {
    marathiCheckpoint: 'औषध प्रतिरोधक / उपचार अयशस्वी (Drug resistance / failure) फाल्सिपारम रुग्णांची प्रोटोकॉलनुसार ओळख',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Protocol & case records for drug resistance/treatment failure malaria',
    marathiMeansOfVerification:
      'पूर्ण उपचार देऊनही ताप न उतरणाऱ्या किंवा पुन्हा उलटणाऱ्या (Drug resistance / failure) फाल्सिपारम रुग्णांची ओळख पटवण्याचा प्रोटोकॉल व रेकॉर्ड',
  },
  'ME_E15.1_11': {
    marathiCheckpoint: 'उपचार अयशस्वी ठरलेल्या फाल्सिपारम रुग्णांवर प्रोटोकॉलनुसार उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Falciparum malaria should be given alternative ACT or quinine with Doxycycline. Doxycycline is contraindicated in pregnancy, lactation and in children up to 8 years.',
    marathiMeansOfVerification:
      'फाल्सिपारम उपचार अयशस्वी झाल्यास पर्यायी ACT किंवा Quinine सोबत Doxycycline देणे (गरोदर माता, स्तनदा माता व ८ वर्षांखालील मुलांना Doxycycline देऊ नये)',
  },
  'ME_E15.1_12': {
    marathiCheckpoint: 'गंभीर हिवताप (विशेषतः P. falciparum ची गंभीर लक्षणे) ओळखण्यासाठी कर्मचारी प्रशिक्षित असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Severe malaria have one or more of following features: impaired consciousness/coma, Repeated generalized convulsions, Renal failure (Serum Creatinine >3 mg/dl), Jaundice (Serum Bilirubin >3 mg/dl), Severe anaemia (Hb <5 g/dl), Pulmonary oedema, Hypoglycaemia (Plasma Glucose <40 mg/dl), Circulatory collapse/shock, DIC, Hyperpyrexia, Hyperparasitaemia (>5% parasitized RBCs ), Haemoglobinuria etc.',
    marathiMeansOfVerification:
      'बेशुद्धी/कोमा, वारंवार फिट्स येणे, मूत्रपिंड निकामी होणे (Creatinine >3), कावीळ (Bilirubin >3), तीव्र रक्तक्षय (Hb <5), फुफ्फुसात पाणी भरणे, रक्तातील साखर कमी होणे (<40), शॉक, अतिताप व काळी लघवी (Haemoglobinuria) ही गंभीर लक्षणे ओळखण्याचे ज्ञान',
  },
  'ME_E15.1_13': {
    marathiCheckpoint: 'विविध वयोगटांसाठी वेगवेगळ्या रंगांचे ACT+SP ब्लिस्टर पॅक (विशेषतः क्षेत्रीय कर्मचाऱ्यांकडे) उपलब्ध असणे',
    assessmentMethod: 'SI/RR/OB',
    meansOfVerification:
      'e.g: Pink for 0-1 year, yellow for 1-5 yrs, green for 5-8 yrs, Red for 9-14 yrs & white for 1 5& above.',
    marathiMeansOfVerification:
      'वयोगटानुसार विविध रंगांचे ACT+SP ब्लिस्टर पॅक उपलब्ध असणे: गुलाबी (०-१ वर्ष), पिवळा (१-४ वर्षे), हिरवा (५-८ वर्षे), लाल (९-१४ वर्षे) आणि पांढरा (१५ वर्षे व पुढील प्रौढ)',
  },

  // ME E15.2 (RNTCP Clinical Protocols - 22 items)
  'ME_E15.2_1': {
    marathiCheckpoint: 'क्षयरुग्णाला वर्गवारीनुसार (Category-wise) योग्य उपचार पद्धती दिली जाणे',
    assessmentMethod: 'SI/BB',
    meansOfVerification:
      'Category I- New sputum smear-positive, Seriously ill new sputum smear-negative, Seriously ill new extra-pulmonary- 2H3R3Z3E3+ 4H3R3, Category II- Sputum smear-positive Relapse, Sputum smear-positive Failure, Sputum smear-positive Treatment After Default, Others- 2H3R3Z3E3S3 + 1H3R3Z3E3 + 5H3R3E3',
    marathiMeansOfVerification:
      'नवीन क्षयरुग्णांसाठी Category-I (2H3R3Z3E3 + 4H3R3 / FDC) आणि पुनर्रउपचार/डिफॉल्ट/रिलॅप्स रुग्णांसाठी Category-II (2H3R3Z3E3S3 + 1H3R3Z3E3 + 5H3R3E3) उपचार पद्धतीचे पालन',
  },
  'ME_E15.2_2': {
    marathiCheckpoint: 'रुग्णनिहाय औषध पेट्या (Patient Wise Boxes) वर्गवारीनुसार रंग-संकेतित (Colour Coded) असणे',
    assessmentMethod: 'OB/RR',
    meansOfVerification: 'Red - Category I, Blue - Category -II',
    marathiMeansOfVerification:
      'रुग्णनिहाय औषध पेट्या (PWB) रंगानुसार असणे: लाल बॉक्स — Category I आणि निळा बॉक्स — Category II (प्रत्यक्ष निरीक्षण व स्टॉक रजिस्टर)',
  },
  'ME_E15.2_3': {
    marathiCheckpoint: 'उपचार सुरू करण्यापूर्वी रुग्णाचे ओळखपत्र (Identity Card) व उपचार कार्ड (Treatment Card) तयार करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Address of the patient is verified by Peripheral Health worker before start of the treatment Within 1 week of diagnosis',
    marathiMeansOfVerification:
      'निदान झाल्यानंतर १ आठवड्याच्या आत आरोग्य कर्मचाऱ्यामार्फत रुग्णाचा पत्ता पडताळून उपचार सुरू करण्यापूर्वी TB Identity Card व Treatment Card तयार करणे',
  },
  'ME_E15.2_4': {
    marathiCheckpoint: 'वैद्यकीय अधिकाऱ्यांनी रुग्णाशी चर्चा करून घराच्या जवळचे सोयीस्कर DOT केंद्र निश्चित करणे',
    assessmentMethod: 'SI/RR/PI',
    meansOfVerification:
      'Easily accessible and acceptable by patient, Place identified for DOT (DOT centre) & name and designation of DOT provider is written in patient treatment card',
    marathiMeansOfVerification:
      'रुग्णाला सहज पोहोचता येईल असे व मान्य असलेले DOT केंद्र निवडणे आणि उपचार कार्डावर DOT केंद्राचे ठिकाण, DOT प्रोव्हायडरचे नाव व पद नमूद करणे',
  },
  'ME_E15.2_5': {
    marathiCheckpoint: 'DOT प्रोव्हायडर आरोग्य केंद्राबाहेरील असल्यास त्याला डुप्लिकेट उपचार कार्ड दिले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'original card is maintained at healthcare centre where treatment has started',
    marathiMeansOfVerification:
      'मूळ उपचार कार्ड (Original Treatment Card) आरोग्य केंद्रात ठेवून बाहेरील/समुदाय DOT प्रोव्हायडरला डुप्लिकेट उपचार कार्ड दिल्याची नोंद',
  },
  'ME_E15.2_6': {
    marathiCheckpoint: 'वैद्यकीय अधिकाऱ्यांनी संपूर्ण उपचार कालावधीसाठी रुग्णनिहाय औषध पेटी (PWB) आरोग्य कर्मचारी / DOT प्रोव्हायडरकडे सुपूर्द करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Check for the stock to be maintained',
    marathiMeansOfVerification:
      'संपूर्ण उपचार कालावधीसाठी रुग्णाच्या नावाची PWB औषध पेटी DOT प्रोव्हायडरकडे सुपूर्द केल्याची व साठा अद्ययावत असल्याची नोंद',
  },
  'ME_E15.2_7': {
    marathiCheckpoint: 'पेरिफेरल आरोग्य कर्मचाऱ्याकडून (PHW) ठराविक अंतराने मूळ उपचार कार्ड अद्ययावत केले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Fortnightly Basis',
    marathiMeansOfVerification:
      'दर पंधरवड्याला (Fortnightly Basis) आरोग्य कर्मचाऱ्याकडून आरोग्य केंद्रातील मूळ उपचार कार्ड (Original Treatment Card) अद्ययावत केले जाणे',
  },
  'ME_E15.2_8': {
    marathiCheckpoint: 'इंटेन्सिव्ह फेजमधील (Intensive Phase) सर्व डोस मार्गदर्शक सूचनांनुसार घेतले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Under supervision of DOT provider/Community DOT provider if any dose is missed patient must be contacted within 1 day and dose is administrated on following day',
    marathiMeansOfVerification:
      'DOT प्रोव्हायडरच्या प्रत्यक्ष देखरेखीखाली डोस देणे; कोणताही डोस चुकल्यास १ दिवसाच्या आत रुग्णाशी संपर्क साधून दुसऱ्या दिवशी डोस पूर्ण करून घेणे',
  },
  'ME_E15.2_9': {
    marathiCheckpoint: 'कंटिन्युएशन फेजमधील (Continuation Phase) डोस मार्गदर्शक सूचनांनुसार घेतले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'First dose in taken under supervision of DOT provider/Community DOT provider and for subsequent doses for week is self administrated. Empty blisters are contacted within next scheduled visit',
    marathiMeansOfVerification:
      'आठवड्याचा पहिला डोस DOT प्रोव्हायडरच्या समोर घेणे आणि उर्वरित आठवड्याचे डोस रुग्णाने घरी घेऊन पुढील भेटीत रिकामे ब्लिस्टर पॅक जमा करणे',
  },
  'ME_E15.2_10': {
    marathiCheckpoint: 'डोस चुकलेला रुग्ण परत उपचारावर आणण्यात DOT प्रोव्हायडरला अपयश आल्यास केली जाणारी कार्यवाही',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Reported to next level supervisor (PHW/MO-PHI/STS/ MO-TB)',
    marathiMeansOfVerification:
      'रुग्ण परत उपचारावर न आल्यास तात्काळ पुढील पर्यवेक्षकांना (PHW / वैद्यकीय अधिकारी / STS / MO-TB) कळवणे व गृहभेट नोंद',
  },
  'ME_E15.2_11': {
    marathiCheckpoint: 'इंटेन्सिव्ह फेजमध्ये रुग्णाने २ वेळा DOT डोस चुकवल्यास केली जाणारी कार्यवाही',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Arrange visit of MO- PHI to patient home for counselling of the patient.',
    marathiMeansOfVerification:
      'इंटेन्सिव्ह फेजमध्ये रुग्णाने २ वेळा डोस चुकवल्यास PHC वैद्यकीय अधिकाऱ्यांची रुग्णाच्या घरी भेट आयोजित करून समुपदेशन करणे',
  },
  'ME_E15.2_12': {
    marathiCheckpoint: 'DOT प्रोव्हायडरकडून क्षयरोग औषधांचे दुष्परिणाम ओळखले जाणे व वैद्यकीय अधिकाऱ्यांना कळवले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Side effect reporting log & treatment card remarks',
    marathiMeansOfVerification:
      'क्षयरोग औषधांचे दुष्परिणाम (उदा. कावीळ, उलटी, खाज, सांधेदुखी) DOT प्रोव्हायडरने ओळखून वैद्यकीय अधिकाऱ्यांकडे संदर्भित केल्याच्या नोंदी',
  },
  'ME_E15.2_13': {
    marathiCheckpoint: 'गरोदरपणात व प्रसूतीपश्चात काळात क्षयरुग्ण महिलेचे मार्गदर्शक सूचनांनुसार उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Protocol for TB in pregnancy (avoid Streptomycin) & case records',
    marathiMeansOfVerification:
      'गरोदर व प्रसूतीपश्चात मातांवर सुरक्षित क्षयरोग उपचार (Streptomycin टाळून) व नवजात बाळाच्या प्रतिबंधात्मक काळजीबाबत प्रोटोकॉल व रेकॉर्ड',
  },
  'ME_E15.2_14': {
    marathiCheckpoint: 'गर्भनिरोधक गोळ्या (OC Pills) घेणाऱ्या क्षयरुग्ण महिलेचे मार्गदर्शक सूचनांनुसार उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Rifampicin interaction counseling & alternative contraception advice',
    marathiMeansOfVerification:
      'रिफाम्पिसिन (Rifampicin) मुळे गर्भनिरोधक गोळ्यांचा परिणाम कमी होत असल्याने पर्यायी कुटुंब नियोजन साधने वापरण्याबाबत समुपदेशन व नोंद',
  },
  'ME_E15.2_15': {
    marathiCheckpoint: 'आरोग्य केंद्र स्तरावर DOT निर्देशिका (DOT Directory) ठेवलेली व अद्ययावत असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'For identify suitable DOT provider & DOT centre',
    marathiMeansOfVerification:
      'योग्य DOT प्रोव्हायडर व DOT केंद्र निवडण्यासाठी गावनिहाय अद्ययावत DOT Directory (निर्देशिका) उपलब्ध असणे',
  },
  'ME_E15.2_16': {
    marathiCheckpoint: 'नवीन स्मीअर पॉझिटिव्ह (New Smear Positive) रुग्णांची फॉलो-अप बेडका तपासणी मार्गदर्शक सूचनांनुसार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'First follow up sputum examination is done at the end of 2 months of intensive phase. Follow up sputum examination is done at the end of 2 month of continution phase and finally at the end of treatment.',
    marathiMeansOfVerification:
      'पहिली फॉलो-अप बेडका तपासणी इंटेन्सिव्ह फेजच्या २ महिन्यांच्या शेवटी, दुसरी कंटिन्युएशन फेजच्या २ महिन्यांनंतर आणि तिसरी उपचार पूर्ण होताना केल्याची नोंद',
  },
  'ME_E15.2_17': {
    marathiCheckpoint: 'पुनर्रउपचार (Re-treatment) रुग्णांची फॉलो-अप बेडका तपासणी मार्गदर्शक सूचनांनुसार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'First follow up sputum examination is done at the end of 3 months of intensive phase. Follow up sputum examination is done at the end of 2 month of continution phase and finally at the end of treatment.',
    marathiMeansOfVerification:
      'पुनर्रउपचार रुग्णांची पहिली फॉलो-अप बेडका तपासणी इंटेन्सिव्ह फेजच्या ३ महिन्यांच्या शेवटी, पुढे कंटिन्युएशन फेजच्या २ महिन्यांनंतर व उपचार समाप्तीला केल्याची नोंद',
  },
  'ME_E15.2_18': {
    marathiCheckpoint: 'स्मीअर निगेटिव्ह (Smear Negative) रुग्णांची फॉलो-अप बेडका तपासणी मार्गदर्शक सूचनांनुसार होणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Two smears are examined during the follow-up visit at the end of 2 months of the intensive phase and again at the end of treatment',
    marathiMeansOfVerification:
      'स्मीअर निगेटिव्ह रुग्णांची इंटेन्सिव्ह फेजच्या २ महिन्यांच्या शेवटी आणि उपचार पूर्ण होताना प्रत्येकी दोन स्मीअर तपासणी केल्याची नोंद',
  },
  'ME_E15.2_19': {
    marathiCheckpoint: 'प्रत्येक क्षयरुग्णाच्या उपचाराची अंतिम निष्पत्ती (Treatment Outcome) मार्गदर्शक सूचनांनुसार निश्चित करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Cured, treatment completed, Died, defaulted, & transferred out.',
    marathiMeansOfVerification:
      'उपचार कार्ड व TB रजिस्टरमध्ये रुग्णाचा अंतिम निकाल (Cured / रोगमुक्त, Treatment Completed / उपचार पूर्ण, Died / मृत्यू, Defaulted, Transferred Out) अचूक नोंदवणे',
  },
  'ME_E15.2_20': {
    marathiCheckpoint: 'बालकांमधील क्षयरोगाचे (Paediatric Tuberculosis) मार्गदर्शक सूचनांनुसार व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Weight-band wise Paediatric TB FDC protocol & treatment records',
    marathiMeansOfVerification:
      'लहान मुलांच्या वजनाच्या गटानुसार (Weight bands) बाल क्षयरोग निदान व औषधोपचार प्रोटोकॉल आणि उपचार कार्ड',
  },
  'ME_E15.2_21': {
    marathiCheckpoint: 'फुफ्फुसाव्यतिरिक्त इतर अवयवांच्या क्षयरोगाचे (Extra-Pulmonary TB) मार्गदर्शक सूचनांनुसार व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Diagnostic algorithm for TB lymphadenitis',
    marathiMeansOfVerification:
      'टीबी लिम्फॅडेनायटिस (गाठींचा क्षयरोग) व इतर Extra-Pulmonary TB साठी निदान अल्गोरिदम व उपचार नोंदी',
  },
  'ME_E15.2_22': {
    marathiCheckpoint: 'एचआयव्ही आणि क्षयरोग (HIV-TB Co-infection) असलेल्या रुग्णांचे एकत्रित व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'CPT prophylaxis, ART linkage & HIV-TB register',
    marathiMeansOfVerification:
      'HIV बाधित क्षयरुग्णांना ART केंद्राशी जोडणे, Cotrimoxazole (CPT) देणे व HIV-TB समन्वय उपचार नोंदी',
  },

  // ME E15.3 (NLEP Clinical Protocols - 12 items)
  'ME_E15.3_1': {
    marathiCheckpoint: 'कुष्ठरोग रुग्णाचा वैद्यकीय इतिहास (History taking) मार्गदर्शक सूचनांनुसार घेणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Includes duration of lesion, duration of disability if any, family history/ contact history & previous treatment',
    marathiMeansOfVerification:
      'चट्ट्याचा कालावधी, अपंगत्व असल्यास त्याचा कालावधी, कौटुंबिक/संपर्क इतिहास आणि पूर्वी घेतलेल्या उपचारांची रुग्ण कार्डावर नोंद',
  },
  'ME_E15.3_2': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार त्वचेची तपासणी (Examination of skin) करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Include information No. of patches, colour of patch, morphology of patch, nodule, infiltration, test for loss of sensation in patch',
    marathiMeansOfVerification:
      'चट्ट्यांची संख्या, चट्ट्याचा रंग व स्वरूप, गाठी (Nodule), त्वचा जाड होणे (Infiltration) आणि चट्ट्यावरील बधिरपणाची (Loss of sensation) चाचणी नोंद',
  },
  'ME_E15.3_3': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार रुग्णाची शारीरिक तपासणी (Physical Examination) करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Dryness of hands & feet, swelling & redness of patches and joints, Wasting of muscle, visible deformity in hand, feet, eye, Redness on palm or sole, callous, Blister, ulcer, High stepping gait or any change in gait, Appearance of new lesions or expansion of existing lesion, Absence of blink in the eyes, Redness and watering in the eyes',
    marathiMeansOfVerification:
      'हात-पायाची कोरडेपणा, चट्टे व सांध्यांवर सूज/लालसरपणा, स्नायू बारीक होणे, हात/पाय/डोळ्यातील व्यंग, तळहात/तळपायावर घट्टे/फोड/जखम, चालण्यात बदल (Foot drop), नवीन चट्टे आणि डोळ्यांची पापणी न लवणे/पाणी येणे याची तपासणी',
  },
  'ME_E15.3_4': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार डोळ्यांची तपासणी (Examination of eye) करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      "Look for any redness of the eye, Note “watering from the eye” from history and observation, Observe for blink – Present or Absent, Look for lid gap or inability to close one or both eyes (Lagophthalmos) and check for normal strength of eye closure, Check the visual acuity of each eye separately, using a Snellen’s chart or by counting fingers at 6 meters",
    marathiMeansOfVerification:
      'डोळ्यांचा लालसरपणा, डोळ्यातून पाणी येणे, पापणी लवणे (Blink), डोळे पूर्ण बंद न होणे (Lagophthalmos), डोळे बंद करण्याची ताकद आणि स्नेलन चार्ट किंवा ६ मीटरवरून बोटे मोजून दोन्ही डोळ्यांची स्वतंत्र दृष्टी तपासणी',
  },
  'ME_E15.3_5': {
    marathiCheckpoint: 'ग्रेड-१ अपंगत्वाचे (Disability Grade I) मार्गदर्शक सूचनांनुसार व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'If the duration of disability grade 1 i.e. anaesthesia along the course of trunk nerve is recent (< 6 months), a course of Prednisolone is to be started to treat neuritis.',
    marathiMeansOfVerification:
      'ग्रेड-१ अपंगत्व (मुख्य मज्जातंतूच्या मार्गात बधिरपणा) ६ महिन्यांपेक्षा कमी कालावधीचे असल्यास न्यूरायटिस उपचारासाठी प्रेडनिसोलोन (Prednisolone) चा कोर्स सुरू करणे',
  },
  'ME_E15.3_6': {
    marathiCheckpoint: 'प्रौढांमधील मल्टीबॅसिलरी (MB) कुष्ठरोगासाठी प्रमाणित उपचार पद्धतीचे पालन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Rifampicin: 600mg once in month, Clofazimine: 300mg once in month & 50mg every day, Dapsone: 100 mg (for 12 month)',
    marathiMeansOfVerification:
      'प्रौढ MB कुष्ठरोग उपचार (१२ महिने): महिन्यातून एकदा Rifampicin 600mg व Clofazimine 300mg आणि दररोज Clofazimine 50mg व Dapsone 100mg दिल्याचे रेकॉर्ड',
  },
  'ME_E15.3_7': {
    marathiCheckpoint: 'प्रौढांमधील पॉसीबॅसिलरी (PB) कुष्ठरोगासाठी प्रमाणित उपचार पद्धतीचे पालन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Rifampicin: 600 mg once in month, Dapsone; 100 mg daily (for 6 month)',
    marathiMeansOfVerification:
      'प्रौढ PB कुष्ठरोग उपचार (६ महिने): महिन्यातून एकदा Rifampicin 600mg आणि दररोज Dapsone 100mg (सोबत Clofazimine) दिल्याचे रेकॉर्ड',
  },
  'ME_E15.3_8': {
    marathiCheckpoint: 'लहान मुलांमधील (१०-१४ वर्षे) कुष्ठरोगासाठी प्रमाणित उपचार पद्धतीचे पालन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'MB: Rifampicin:450mg once in month, Clofazimine: 150mg once in month, 50 mg alternate day/daily, Dapsone: 50 mg daily (12month). PB: Rifampicin: 450 mg once in month, Dapsone; 50 mg daily (for 6 month)',
    marathiMeansOfVerification:
      '१०-१४ वर्षे बालकांसाठी MB उपचार (१२ महिने): महिन्यातून एकदा Rifampicin 450mg व Clofazimine 150mg आणि Dapsone 50mg दररोज; PB उपचार (६ महिने): महिन्यातून एकदा Rifampicin 450mg व दररोज Dapsone 50mg',
  },
  'ME_E15.3_9': {
    marathiCheckpoint: 'MDT औषधांचे दुष्परिणाम व त्यांच्या व्यवस्थापनाची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Like Red urine, anaemia, brown discoloration of skin, gastro intestinal upset. Management reassurance, given iron and folic acid, counselling & give drug with food',
    marathiMeansOfVerification:
      'लाल लघवी होणे, रक्तक्षय (Anaemia), त्वचा तपकिरी होणे व पोटाचे विकार हे दुष्परिणाम ओळखून रुग्णाला धीर देणे, लोह-फॉलिक ॲसिड गोळ्या देणे व जेवणासोबत औषध घेण्याचे समुपदेशन करणे',
  },
  'ME_E15.3_10': {
    marathiCheckpoint: 'कुष्ठरोग रिॲक्शन (Leprosy Reaction) व त्याच्या उपचारांची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      '2 types of reaction: Type 1- Reversal reaction, Type 2- Erthyma Nodosum leprosum (ENL)',
    marathiMeansOfVerification:
      'लेप्रा रिॲक्शनचे २ प्रकार: टाईप-१ (Reversal Reaction) आणि टाईप-२ (Erythema Nodosum Leprosum - ENL) ओळखणे व प्रेडनिसोलोन उपचारांचे ज्ञान असणे',
  },
  'ME_E15.3_11': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार गुंतागुंतीच्या कुष्ठरोग रुग्णांना पुढील केंद्रात संदर्भित (Referral Out) करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Referral of cases where lepra reaction is difficult to manage, complicated ulcer, eye problem, reconstruction surgery cases, persons needing gradeII foot wear, follow up of RCS',
    marathiMeansOfVerification:
      'नियंत्रणात न येणारी लेप्रा रिॲक्शन, गुंतागुंतीची जखम, डोळ्यांचे विकार, पुनर्रचनात्मक शस्त्रक्रिया (RCS), ग्रेड-२ MCR पादत्राणे व RCS फॉलो-अपसाठी रेफरल स्लिप व रजिस्टर',
  },
  'ME_E15.3_12': {
    marathiCheckpoint: 'वरिष्ठ केंद्रातून किंवा क्षेत्रीय कर्मचाऱ्यांकडून संदर्भित (Referral In) रुग्णांचे मार्गदर्शक सूचनांनुसार व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Referral of the cases having reaction, disability, neuritis and ulcer.',
    marathiMeansOfVerification:
      'रिॲक्शन, अपंगत्व, न्यूरायटिस आणि जखम (Ulcer) असलेल्या संदर्भित रुग्णांची नोंद व उपचार व्यवस्थापन रजिस्टर',
  },

  // ME E15.4 (NACP Clinical Protocols - 7 items)
  'ME_E15.4_1': {
    marathiCheckpoint: 'रुग्ण एचआयव्ही पॉझिटिव्ह (HIV Positive) घोषित करण्याची प्रमाणित पद्धत तपासणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'A client is declared to be HIV-positive when the same blood sample is tested three times using kits with different antigens/principles and the result of all three tests is positive.',
    marathiMeansOfVerification:
      'एकाच रक्त नमुन्याची वेगवेगळ्या अँटिजेन/तत्त्वांवर आधारित ३ स्वतंत्र किट्सद्वारे चाचणी करून तिन्ही चाचण्या पॉझिटिव्ह आल्यावरच रुग्ण HIV पॉझिटिव्ह घोषित करण्याची कार्यपद्धती',
  },
  'ME_E15.4_2': {
    marathiCheckpoint: 'विंडो पिरियडमधील (Window Period) संशयित एचआयव्ही रुग्णांच्या निदानाचे निकष',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Such cases require testing after 12 weeks',
    marathiMeansOfVerification:
      'विंडो पिरियडमधील संशयित रुग्णांना १२ आठवड्यांनंतर (३ महिन्यांनी) पुन्हा HIV चाचणी करण्यासाठी बोलावण्याचे निकष व समुपदेशन नोंद',
  },
  'ME_E15.4_3': {
    marathiCheckpoint: 'आपत्कालीन परिस्थितीत (उदा. प्रसूती कक्ष) एचआयव्ही निदानाचे निकष',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'For women with an unknown HIV status and in labour, the labour room nurses or medical officer will provide basic information on HIV/AIDS and about HIV testing. Thereafter, a single HIV test will be performed. A repeat sample will be collected and tested on the next working day and sent the ICTC.',
    marathiMeansOfVerification:
      'HIV तपासणी न झालेल्या व प्रसूती कळा सुरू असलेल्या मातेला लेबर रूम नर्स/डॉक्टरांनी माहिती देऊन तात्काळ सिंगल रॅपिड HIV टेस्ट करणे व पुढील कामकाजाच्या दिवशी दुसरा नमुना ICTC कडे पाठवणे',
  },
  'ME_E15.4_4': {
    marathiCheckpoint: 'ICTC मध्ये प्राप्त होणाऱ्या रक्त नमुन्यांच्या एचआयव्ही चाचणीसाठी पाळले जाणारे निकष',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Blood sample may be sent from the hospital ward or other department, in such cases the ICTC ensure that the patient has been counselled by the doctor and the blood sample is received with a requisition slip. Post-test counselling will be provided by the ICTC counsellor in the ward.',
    marathiMeansOfVerification:
      'वॉर्ड किंवा इतर विभागातून रक्त नमुना आल्यास डॉक्टरांनी पूर्व-समुपदेशन केल्याची व मागणी स्लिप (Requisition slip) असल्याची खात्री करणे आणि चाचणीनंतर ICTC समुपदेशकाने पोस्ट-टेस्ट समुपदेशन करणे',
  },
  'ME_E15.4_5': {
    marathiCheckpoint: 'एचआयव्ही पॉझिटिव्ह गरोदर मातांची बेसलाईन CD4 संख्या मोजण्याची प्रक्रिया',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Whole blood samples of all pregnant women who are diagnosed to be HIV-positive in an ICTC will be sent to the nearest ART centre with CD4 testing facility for estimation of the baseline CD4 count.',
    marathiMeansOfVerification:
      'ICTC मध्ये HIV पॉझिटिव्ह आढळलेल्या सर्व गरोदर मातांचे संपूर्ण रक्त नमुने (Whole blood sample) बेसलाईन CD4 तपासणीसाठी नजीकच्या ART केंद्राकडे पाठवण्याची नोंद',
  },
  'ME_E15.4_6': {
    marathiCheckpoint: 'ART केंद्राकडे रक्त नमुना सुरक्षितपणे पाठवण्याची पद्धत',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Whole blood sample of the HIV-positive pregnant woman will be drawn on a fixed day in the week in consultation with the nearest ART centre and collected in EDTA vacuum tube and sent to the nearest ART centre in a cold box through a messenger. It has to be ensured that the sample reaches the nearest ART centre within 24 hours of drawing of the sample.',
    marathiMeansOfVerification:
      'ART केंद्राशी समन्वय साधून ठराविक दिवशी EDTA व्हॅक्यूम ट्यूबमध्ये रक्त नमुना घेऊन कोल्ड बॉक्समधून दूतामार्फत २४ तासांच्या आत नजीकच्या ART केंद्रात पोहोचवण्याची कार्यपद्धती व नोंद',
  },
  'ME_E15.4_7': {
    marathiCheckpoint: 'नवजात बाळामध्ये (Newborn) एचआयव्ही निदानाचे निकष',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'For diagnosis HIV in new born test should be done when infant is of 6 weeks old and second one at six month of age',
    marathiMeansOfVerification:
      'HIV बाधित मातेच्या नवजात बाळाची पहिली HIV (EID/DBS) चाचणी बाळ ६ आठवड्यांचे झाल्यावर आणि दुसरी चाचणी ६ महिन्यांचे झाल्यावर करण्याचे निकष व फॉलो-अप रजिस्टर',
  },

  // ME E15.5 (NPCB Visual Acuity Protocols)
  'ME_E15.5_1': {
    marathiCheckpoint: 'लहान मुलांची दृष्टी क्षमता (Visual Acuity) मोजण्यासाठी प्रोटोकॉल उपलब्ध असणे',
    assessmentMethod: 'SI/OB',
    meansOfVerification: 'Check flow chart/ Instruction available with POA',
    marathiMeansOfVerification:
      'नेत्र सहाय्यकाकडे (PMOA/POA) लहान मुलांची दृष्टी तपासणी करण्याचा फ्लो-चार्ट व कार्यपद्धती सूचना उपलब्ध असणे',
  },
  'ME_E15.5_2': {
    marathiCheckpoint: '४५ वर्षांवरील प्रौढ व वृद्ध व्यक्तींची दृष्टी क्षमता मोजण्यासाठी प्रोटोकॉल उपलब्ध असणे',
    assessmentMethod: 'SI/OB',
    meansOfVerification: 'Check flow chart/ Instruction available with POA',
    marathiMeansOfVerification:
      'नेत्र सहाय्यकाकडे (PMOA/POA) प्रौढ व ज्येष्ठ नागरिकांची दृष्टी व मोतीबिंदू/जवळची नजर तपासणी करण्याचा फ्लो-चार्ट व सूचना उपलब्ध असणे',
  },

  // ME E15.6 (Mental Health Clinical Protocols - 5 items)
  'ME_E15.6_1': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार मानसिक आजारांचे प्राथमिक निदान (Elementary diagnosis)',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Standard diagnostic protocol & OPD psychiatric case records',
    marathiMeansOfVerification:
      'ओपीडीमध्ये मानसिक आजारांच्या प्राथमिक निदानासाठी मानक प्रोटोकॉल व मानसिक आरोग्य ओपीडी रजिस्टर',
  },
  'ME_E15.6_2': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार फंक्शनल सायकोसिस (Functional Psychosis) वर उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Clinical treatment protocol & prescription records for psychosis',
    marathiMeansOfVerification:
      'फंक्शनल सायकोसिस रुग्णांवरील औषधोपचार प्रोटोकॉल व ओपीडी उपचार नोंदी',
  },
  'ME_E15.6_3': {
    marathiCheckpoint: 'शारीरिक आजारांशी संबंधित बिन-गुंतागुंतीच्या मानसिक आजारांवर मार्गदर्शक सूचनांनुसार उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Treatment records & MO interview on psychosomatic cases',
    marathiMeansOfVerification:
      'शारीरिक आजारांसोबत आढळणाऱ्या सौम्य मानसिक समस्यांवरील उपचार नोंदी व वैद्यकीय अधिकारी मुलाखत',
  },
  'ME_E15.6_4': {
    marathiCheckpoint: 'बिन-गुंतागुंतीच्या मनो-सामाजिक समस्यांचे (Psychosocial problems) मार्गदर्शक सूचनांनुसार व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Counseling register & psychosocial support logs',
    marathiMeansOfVerification:
      'मनो-सामाजिक समस्या असलेल्या रुग्णांना समुपदेशन व औषधोपचार दिल्याचे रजिस्टर',
  },
  'ME_E15.6_5': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार मानसिक आजारांचे साथरोगविषयक सर्वेक्षण (Epidemiological surveillance)',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Mental health surveillance & monthly DMHP report',
    marathiMeansOfVerification:
      'कार्यक्षेत्रातील मानसिक आजारांच्या रुग्णांचे सर्वेक्षण व मासिक DMHP अहवाल नोंदी',
  },

  // ME E15.7 (NPHCE Elderly Clinical Protocols - 2 items)
  'ME_E15.7_1': {
    marathiCheckpoint: 'ज्येष्ठ नागरिकांची दृष्टी, सांधे, श्रवण, छाती, रक्तदाब व रक्तातील साखर यांसह प्राथमिक आरोग्य तपासणी करणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Geriatric clinic register with BP, sugar, vision, hearing & joint checkup',
    marathiMeansOfVerification:
      'जेरियाट्रिक क्लिनिक रजिस्टरमध्ये ज्येष्ठ नागरिकांची दृष्टी, सांधे, ऐकण्याची क्षमता, छाती, रक्तदाब (BP) आणि रक्तातील साखर (Blood Sugar) तपासणीची नोंद',
  },
  'ME_E15.7_2': {
    marathiCheckpoint: 'प्रत्येक ज्येष्ठ नागरिकाच्या पहिल्या भेटीत मार्गदर्शक सूचनांनुसार साधी प्रश्नावली भरून रेकॉर्ड अद्ययावत ठेवणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Filled elderly health assessment questionnaires & NPHCE cards',
    marathiMeansOfVerification:
      'ज्येष्ठ नागरिकाच्या पहिल्या भेटीत भरलेली आरोग्य मूल्यांकन प्रश्नावली (Elderly Assessment Questionnaire) व ज्येष्ठ नागरिक आरोग्य कार्ड फाईल',
  },

  // ME E15.9 (IDSP Surveillance & Water Testing - 9 items)
  'ME_E15.9_1': {
    marathiCheckpoint: 'पिण्याच्या पाण्याच्या स्रोतांच्या तपासणीसाठी PHC चे निश्चित वेळापत्रक असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Frequency of testing is decided by MO on basis of incidence of water borne diseases. During out break test must be done at least once in a day',
    marathiMeansOfVerification:
      'जलजन्य आजारांच्या प्रमाणानुसार वैद्यकीय अधिकाऱ्यांनी ठरवलेले पाणी तपासणीचे वेळापत्रक (साथीच्या काळात दिवसातून किमान एकदा पाणी तपासणी आवश्यक)',
  },
  'ME_E15.9_2': {
    marathiCheckpoint: 'गावपातळीवर पिण्याच्या पाण्याच्या स्रोतांची चाचणी करण्यास आरोग्य कर्मचारी सक्षम असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Test Ortho Toludine test (using chloroscope). Accepted value on consumer side is 0.2 -0.8 ppm',
    marathiMeansOfVerification:
      'क्लोरोस्कोपचा (Chloroscope) वापर करून ऑर्थो-टोल्युडीन (OT) चाचणी करण्याची कर्मचाऱ्याला माहिती असणे व ग्राहकाच्या टोकावर मुक्त क्लोरीनचे प्रमाण ०.२ ते ०.८ ppm असणे',
  },
  'ME_E15.9_3': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्रात प्रिझम्प्टिव्ह सर्व्हेलन्स रजिस्टर (Presumptive Surveillance Register) उपलब्ध असणे',
    assessmentMethod: 'RR/OB',
    meansOfVerification: 'Physical availability of IDSP Presumptive Surveillance Register',
    marathiMeansOfVerification:
      'ओपीडीमध्ये IDSP चे प्रिझम्प्टिव्ह सर्व्हेलन्स रजिस्टर (Presumptive Surveillance Register) प्रत्यक्ष उपलब्ध असणे',
  },
  'ME_E15.9_4': {
    marathiCheckpoint: 'नियमित ओपीडी दरम्यान रुग्णांची नोंद करण्यासाठी वैद्यकीय अधिकाऱ्यांनी प्रिझम्प्टिव्ह सर्व्हेलन्स रजिस्टरचा वापर करणे',
    assessmentMethod: 'RR/OB',
    meansOfVerification: 'Daily OPD entries in Presumptive Surveillance Register by MO',
    marathiMeansOfVerification:
      'नियमित ओपीडी कामकाजादरम्यान वैद्यकीय अधिकाऱ्यांकडून प्रिझम्प्टिव्ह सर्व्हेलन्स रजिस्टरमध्ये दैनंदिन रुग्णांची नोंद केली जाणे',
  },
  'ME_E15.9_5': {
    marathiCheckpoint: 'प्रिझम्प्टिव्ह सर्व्हेलन्स रजिस्टरमध्ये आवश्यकतेनुसार सर्व माहिती नोंदवलेली असणे',
    assessmentMethod: 'RR/OB',
    meansOfVerification:
      'Recording of date & personal details (Name, age& Sex) of case as well as write probable diagnosis of disease based on clinical examination or record of presenting symptoms',
    marathiMeansOfVerification:
      'रजिस्टरमध्ये दिनांक, रुग्णाचे नाव, वय, लिंग आणि क्लिनिकल तपासणी/लक्षणांवर आधारित संभाव्य निदान (Probable diagnosis) पूर्ण लिहिलेले असणे',
  },
  'ME_E15.9_6': {
    marathiCheckpoint: 'नवीन आठवडा सुरू होण्यापूर्वी मागील आठवड्यातील रुग्णांची एकूण संख्या मोजून भरण्याची पद्धत असणे',
    assessmentMethod: 'RR/OB',
    meansOfVerification:
      'Check total is available on Top left hand corner of the every page of register',
    marathiMeansOfVerification:
      'नवीन आठवडा सुरू होण्यापूर्वी रजिस्टरच्या प्रत्येक पानाच्या वरच्या डाव्या कोपऱ्यात आठवडी एकूण रुग्णसंख्या (Weekly Total) मोजून लिहिलेली असणे',
  },
  'ME_E15.9_7': {
    marathiCheckpoint: 'अहवाल सादर करण्यापूर्वी माहितीची खात्री व पर्यवेक्षण करण्यासाठी नियुक्त व्यक्ती असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'MO confirm the information before submission',
    marathiMeansOfVerification:
      'अहवाल पुढे पाठवण्यापूर्वी वैद्यकीय अधिकाऱ्यांनी (MO) माहितीची पडताळणी करून स्वाक्षरी केलेली असणे',
  },
  'ME_E15.9_8': {
    marathiCheckpoint: 'दर आठवड्याला अहवाल द्याव्या लागणाऱ्या IDSP मधील लक्षित आजारांची प्रयोगशाळा तंत्रज्ञाला माहिती असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Laboratory assistant/technician at PHC are required to report for Malaria, Tuberculosis & Typhoid',
    marathiMeansOfVerification:
      'PHC प्रयोगशाळा तंत्रज्ञाकडून दर आठवड्याला हिवताप (Malaria), क्षयरोग (Tuberculosis) आणि विषमज्वर (Typhoid) या आजारांचा साप्ताहिक अहवाल दिला जाणे',
  },
  'ME_E15.9_9': {
    marathiCheckpoint: 'साथरोगाच्या उद्रेकाचे प्राथमिक संकेत (Early signals of outbreak) आढळल्यास काय करावे याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification:
      'During analysis of data if staff encounter unusual increase in no.of cases in a particular category, they have to notify on telephone same to DSU, A written report /mail can follow subsequently.',
    marathiMeansOfVerification:
      'माहितीच्या विश्लेषणात एखाद्या आजाराचे रुग्ण असामान्यरीत्या वाढल्याचे आढळल्यास तात्काळ दूरध्वनीवरून जिल्हा सर्वेक्षण युनिटला (DSU) कळवणे व त्यानंतर लेखी अहवाल/ईमेल पाठवणे',
  },

  // ME E15.10 (Deafness CSOM Protocols)
  'ME_E15.10_1': {
    marathiCheckpoint: 'क्रॉनिक स्युपरेटिव्ह ओटायटिस मीडिया — सुरक्षित प्रकार (CSOM Safe Type) चे मानक मार्गदर्शक सूचनांनुसार निदान व उपचार',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Standard Treatment Guideline for CSOM (Safe type) & OPD records',
    marathiMeansOfVerification:
      'कानातून पू येण्याच्या सुरक्षित प्रकाराचे (CSOM Safe Type - Tubotympanic) मानक उपचार मार्गदर्शक सूचनांनुसार निदान, कान कोरडा ठेवणे व प्रतिजैविक उपचार नोंदी',
  },
  'ME_E15.10_2': {
    marathiCheckpoint: 'क्रॉनिक स्युपरेटिव्ह ओटायटिस मीडिया — असुरक्षित प्रकार (CSOM Unsafe Type) चे निदान, प्राथमिक उपचार व संदर्भ सेवा',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Standard Treatment Guideline for CSOM (Unsafe type) & ENT referral records',
    marathiMeansOfVerification:
      'कानाच्या गंभीर/असुरक्षित आजाराचे (CSOM Unsafe Type - Atticoantral / Cholesteatoma) निदान करून ENT सर्जनकडे तात्काळ संदर्भित (Refer) करण्याचा प्रोटोकॉल व नोंद',
  },

  // ME E15.11 (School Health Clinical Protocols - 8 items)
  'ME_E15.11_1': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्र स्तरावर शालेय आरोग्याचा कृती आराखडा (Action Plan) उपलब्ध असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'There is fixed as school health day, Each school should be visited 3 times/ year',
    marathiMeansOfVerification:
      'निश्चित शालेय आरोग्य दिन व प्रत्येक शाळेला वर्षातून ३ वेळा भेट देण्याचे नियोजन असलेला शालेय आरोग्य कृती आराखडा (Action Plan)',
  },
  'ME_E15.11_2': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्र स्तरावर शालेय वैद्यकीय पथक (School Medical Team) स्थापन केलेले असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Office order forming School Medical Team at PHC',
    marathiMeansOfVerification:
      'PHC स्तरावर शालेय वैद्यकीय तपासणी पथक (School Medical Team) गठीत केल्याचा कार्यालयीन आदेश व पथक यादी',
  },
  'ME_E15.11_3': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार विद्यार्थ्यांची वैद्यकीय तपासणी केली जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Medical examination include general health checkup, Physical measurement & personal hygiene, Eye examination, Ear discharge& hearing problem, Common dental defects, congenital heart defects, disability screening, learning disoders, behaviour disoders, stress and anxiety etc',
    marathiMeansOfVerification:
      'सर्वसाधारण आरोग्य तपासणी, उंची-वजन व वैयक्तिक स्वच्छता, डोळे तपासणी, कान वाहणे व ऐकण्याचे दोष, दातांचे विकार, जन्मजात हृदयविकार, अपंगत्व, अध्ययन व वर्तन समस्या आणि ताण-चिंता यांची तपासणी नोंद',
  },
  'ME_E15.11_4': {
    marathiCheckpoint: 'शालेय विद्यार्थ्यांना मार्गदर्शक सूचनांनुसार नेत्र सेवा पुरवली जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Screening by teacher, PMOA assesssment & conformation, order of spectacles & supply of spectacles',
    marathiMeansOfVerification:
      'शिक्षकांकडून प्राथमिक दृष्टी स्क्रीनिंग, नेत्र सहाय्यकाकडून (PMOA) तपासणी व नंबर निश्चिती आणि मोफत चष्म्यांची मागणी व वाटप रजिस्टर',
  },
  'ME_E15.11_5': {
    marathiCheckpoint: 'शालेय विद्यार्थ्यांना मार्गदर्शक सूचनांनुसार दंत आरोग्य सेवा पुरवली जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'screening by teacher, sent to dental camp at block level, filling, extraction and referral during camp',
    marathiMeansOfVerification:
      'शिक्षक/पथकाद्वारे दात तपासणी, तालुकास्तरीय दंत शिबिरात पाठवणे, दातात सिमेंट भरणे (Filling), दात काढणे व पुढील संदर्भाच्या नोंदी',
  },
  'ME_E15.11_6': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार शालेय विद्यार्थ्यांना जंतनाशक गोळी देणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Biannually administration of Albendazole',
    marathiMeansOfVerification:
      'वर्षातून दोन वेळा (दर ६ महिन्यांनी) विद्यार्थ्यांना अल्बेंडाझोल (Albendazole) जंतनाशक गोळी दिल्याचे रजिस्टर',
  },
  'ME_E15.11_7': {
    marathiCheckpoint: 'शालेय विद्यार्थ्यांमध्ये रक्तक्षय (Anaemia) व्यवस्थापन',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Weekly IFA tablet given to adolescent girls, distribution through class teachers',
    marathiMeansOfVerification:
      'किशोरवयीन मुली व विद्यार्थ्यांना वर्गशिक्षकांमार्फत दर आठवड्याला IFA (लोह-फॉलिक ॲसिड) गोळी वाटप केल्याचे रजिस्टर',
  },
  'ME_E15.11_8': {
    marathiCheckpoint: 'PHC कर्मचाऱ्यांकडून मार्गदर्शक सूचनांनुसार शालेय परिसर स्वच्छता सर्वेक्षण केले जाणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Survey includes safe water & clean sanitation, hygienic class room & environment, Quality of food provided',
    marathiMeansOfVerification:
      'शाळेतील सुरक्षित पिण्याचे पाणी, स्वच्छ स्वच्छतागृहे, वर्गखोल्या व परिसराची स्वच्छता आणि शालेय पोषण आहाराची गुणवत्ता याबाबतचे सर्वेक्षण अहवाल',
  },

  // ME E15.12 (UIP Immunization Planning & Protocols - 10 items)
  'ME_E15.12_1': {
    marathiCheckpoint: 'पेंटाव्हॅलेंट (Pentavalent) लस कोणत्या परिस्थितीत देऊ नये याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification:
      'If child had severe allergic reactions in previous dose of immunization and if Child has severe acute illness',
    marathiMeansOfVerification:
      'मागील डोसच्या वेळी बाळाला तीव्र ॲलर्जीची प्रतिक्रिया (Severe allergic reaction) आली असल्यास किंवा बाळाला गंभीर तीव्र आजार असल्यास पेंटाव्हॅलेंट लस देऊ नये याची कर्मचाऱ्यांना माहिती असणे',
  },
  'ME_E15.12_2': {
    marathiCheckpoint: 'लसीकरणाचे काही डोस चुकल्यास ते कसे पूर्ण करावेत याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification:
      'DPT can be given till 2 year, OPV till 5 year. Do not start the schedule if some dosages are missed , instead administer the dosage needed to complete the series',
    marathiMeansOfVerification:
      'DPT २ वर्षांपर्यंत व OPV ५ वर्षांपर्यंत देता येते; काही डोस चुकल्यास लसीकरण पुन्हा पहिल्यापासून सुरू न करता उर्वरित पुढचा डोस देऊन मालिका पूर्ण करावी याची माहिती असणे',
  },
  'ME_E15.12_3': {
    marathiCheckpoint: '९ महिन्यांच्या वयापर्यंत बाळाचे लसीकरण पूर्णपणे सुटले असल्यास काय करावे याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification: 'Delayed immunization catch-up schedule knowledge (BCG/Penta/OPV/Measles/Vit-A)',
    marathiMeansOfVerification:
      '९ महिन्यांपर्यंत एकही लस न घेतलेल्या बाळाला उशिरा लसीकरण वेळापत्रकानुसार (Catch-up Schedule) BCG, पेंटाव्हॅलेंट, OPV, गोवर/MR व व्हिटॅमिन-अ देण्याबाबत कर्मचाऱ्यांना अचूक माहिती असणे',
  },
  'ME_E15.12_4': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्रात सर्व उपकेंद्रांचे लसीकरण मायक्रोप्लॅन (Sub-centre Microplan) उपलब्ध असणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Sub-centre wise immunization microplans available at PHC',
    marathiMeansOfVerification:
      'प्राथमिक आरोग्य केंद्रात सर्व उपकेंद्रांचे अद्ययावत लसीकरण मायक्रोप्लॅन (Microplan) एकत्रित उपलब्ध असणे',
  },
  'ME_E15.12_5': {
    marathiCheckpoint: 'लसीकरण मायक्रोप्लॅन सर्व घटकांसह परिपूर्ण तयार केलेला असणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Completeness check of immunization microplan formats',
    marathiMeansOfVerification:
      'मायक्रोप्लॅनमध्ये गाव/वाडी यादी, लाभार्थी संख्या, सत्र ठिकाण, ANM/ASHA नाव, लस मागणी व AVD मार्ग यांची परिपूर्ण माहिती असणे',
  },
  'ME_E15.12_6': {
    marathiCheckpoint: 'प्रत्येक लसीकरणासाठी लाभार्थ्यांची संख्या (गरोदर माता व बालके) कशी काढावी याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Beneficiary estimation formula & microplan calculation sheet',
    marathiMeansOfVerification:
      'लोकसंख्या व जन्मदराच्या आधारे गरोदर माता व १ वर्षाखालील बालकांची अपेक्षित लाभार्थी संख्या काढण्याचे सूत्र कर्मचाऱ्यांना माहीत असणे',
  },
  'ME_E15.12_7': {
    marathiCheckpoint: 'अंदाजित लाभार्थ्यांवरून लस आणि सिरिंजचे प्रमाण (Quantity) कसे काढावे याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'No. of Beneficiaries X Wastage/Dosages per multidoages vial',
    marathiMeansOfVerification:
      'लाभार्थी संख्या × वेस्टेज मल्टिप्लायर (Wastage Multiplier Factor) ÷ एका कुपीतील डोस या सूत्रानुसार लसीच्या कुप्या व AD सिरिंजची संख्या काढता येणे',
  },
  'ME_E15.12_8': {
    marathiCheckpoint: 'PHC ने पर्यायी लस वितरण (AVD) मार्ग आणि लसीकरण सत्र ठिकाणे दर्शवणारा नकाशा तयार केलेला असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Check for whether map dipcating route for supplying vaccines to different sites /immunization session has been prepared',
    marathiMeansOfVerification:
      'विविध लसीकरण सत्रांना लस पुरवठा करण्याचा मार्ग (AVD Route) आणि सत्र ठिकाणे दर्शवणारा नकाशा तयार करून कोल्ड चेन रूममध्ये लावलेला असणे',
  },
  'ME_E15.12_9': {
    marathiCheckpoint: 'लसीकरण उपक्रमांच्या पर्यवेक्षणासाठी (Supervision Plan) नियोजन आराखडा तयार केलेला असणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly immunization supervision plan & tour diary',
    marathiMeansOfVerification:
      'लसीकरण सत्रांच्या तपासणीसाठी वैद्यकीय अधिकारी व पर्यवेक्षकांचा मासिक पर्यवेक्षण आराखडा (Supervision Plan) तयार असणे',
  },
  'ME_E15.12_10': {
    marathiCheckpoint: 'पर्यायी लस वितरणाचा (Alternative Vaccine Delivery - AVD) दैनंदिन आराखडा तयार असणे',
    assessmentMethod: 'RR',
    meansOfVerification:
      'Check for Session site, distance from ILR point and Travel time, time of delivering and collecting vaccines is filled correctly',
    marathiMeansOfVerification:
      'AVD दैनंदिन आराखडा व रजिस्टरमध्ये सत्राचे ठिकाण, ILR पासूनचे अंतर, प्रवासाचा वेळ आणि लस पोहोचवण्याची व परत आणण्याची वेळ अचूक भरलेली असणे',
  },

  // ME E15.14 (Tobacco Control Clinical & Community - 4 items)
  'ME_E15.14_1': {
    marathiCheckpoint: 'तंबाखू मुक्ती केंद्राशी (Tobacco Cessation Facility) संदर्भ जोडणी असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification:
      'Check for doctor aware of nearest tobacco cessation facility Check how many patients are referred to cessation centre',
    marathiMeansOfVerification:
      'डॉक्टरांना नजीकच्या तंबाखू मुक्ती केंद्राची माहिती असणे आणि किती रुग्ण तंबाखू मुक्ती केंद्राकडे संदर्भित केले याचे रेफरल रजिस्टर',
  },
  'ME_E15.14_2': {
    marathiCheckpoint: 'डॉक्टर आणि कर्मचारी तंबाखू मुक्ती समुपदेशनामध्ये (5 As आणि 5 Rs) प्रशिक्षित व कुशल असणे',
    assessmentMethod: 'SI',
    meansOfVerification: 'Ask about 5 As and 5 Rs Full form for R s & A s',
    marathiMeansOfVerification:
      'तंबाखू मुक्ती समुपदेशनातील 5 As (Ask, Advise, Assess, Assist, Arrange) आणि 5 Rs (Relevance, Risks, Rewards, Roadblocks, Repetition) बाबत डॉक्टर व कर्मचाऱ्यांना माहिती असणे',
  },
  'ME_E15.14_3': {
    marathiCheckpoint: 'आरोग्य केंद्र परिसर "तंबाखूमुक्त क्षेत्र" (Tobacco Free Zone) घोषित केलेला असणे',
    assessmentMethod: 'OB',
    meansOfVerification:
      'Restriction on use of tobacco product by staff or visitors',
    marathiMeansOfVerification:
      'आरोग्य केंद्रात कर्मचारी व अभ्यागतांना तंबाखूजन्य पदार्थ वापरण्यास सक्त मनाई करणारे "तंबाखूमुक्त परिसर" फलक लावलेले असणे व परिसर स्वच्छ असणे',
  },
  'ME_E15.14_4': {
    marathiCheckpoint: 'तंबाखूच्या दुष्परिणामांबाबत जनजागृती करण्यासाठी समुदाय स्तरावर विशेष उपक्रम राबवणे',
    assessmentMethod: 'SI/PI',
    meansOfVerification: 'Community tobacco awareness camp / rally / school activity records',
    marathiMeansOfVerification:
      'गाव व शाळा स्तरावर तंबाखूमुक्ती जनजागृती सत्रे, शपथ व रॅली घेतल्याचे अहवाल व फोटो',
  },

  // ME F6.3 (Biomedical Waste - Sputum & Slides Disposal)
  'ME_F6.3_1': {
    marathiCheckpoint: 'मार्गदर्शक सूचनांनुसार बेडका नमुना डबी (Sputum Container) व लाकडी काडीची विल्हेवाट लावणे',
    assessmentMethod: 'SI/OB',
    meansOfVerification:
      'Remove the lid from sputum cup, put sputum cup, left over specimen, wooden stick in foot operated plastic bucket/bin with 5% phenol/phenolic compound diluted to 5%',
    marathiMeansOfVerification:
      'बेडका डबीचे झाकण उघडून डबी, उरलेला नमुना व लाकडी काडी ५% फिनॉल (5% Phenol) किंवा ५% हायपोक्लोराईट द्रावण असलेल्या पायदानाच्या (Foot-operated) बादलीत टाकणे',
  },
  'ME_F6.3_2': {
    marathiCheckpoint: 'बेडका डब्या निर्जंतुक द्रावणात किती वेळ बुडवून ठेवाव्यात (Contact Time) याची कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification: '12 hours',
    marathiMeansOfVerification:
      'बेडका डब्या निर्जंतुक द्रावणात किमान १२ तास (12 Hours Contact Time) बुडवून ठेवण्याची कर्मचाऱ्यांना माहिती असणे',
  },
  'ME_F6.3_3': {
    marathiCheckpoint: 'तपासलेल्या काचेच्या स्लाईड्सची मार्गदर्शक सूचनांनुसार विल्हेवाट लावली जाणे',
    assessmentMethod: 'SI',
    meansOfVerification: 'Put slides in puncture proof container',
    marathiMeansOfVerification:
      'वापरलेल्या काचेच्या स्लाईड्स निर्जंतुकीकरणानंतर पंक्चर प्रूफ कंटेनरमध्ये (Puncture Proof Container) टाकून विल्हेवाट लावणे',
  },
  'ME_F6.3_4': {
    marathiCheckpoint: 'काचेच्या स्लाईड्स निर्जंतुक द्रावणात बुडवून ठेवण्याच्या कालावधीची (Contact Time) कर्मचाऱ्यांना माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification:
      'With use of 5% phenol/phenolic compound (40%) diluted to 5% contact time for slides are 30 min',
    marathiMeansOfVerification:
      '५% फिनॉल / फिनॉलिक द्रावणामध्ये स्लाईड्स बुडवून ठेवण्याचा संपर्क कालावधी ३० मिनिटे (30 Minutes Contact Time) असल्याची कर्मचाऱ्यांना माहिती असणे',
  },

  // ME G2.1 (Client Feedback)
  'ME_G2.1_1': {
    marathiCheckpoint: 'दिलेल्या आरोग्य सेवांबाबत लाभार्थ्यांचा अभिप्राय (Client Feedback) घेतला जाणे',
    assessmentMethod: 'RR',
    meansOfVerification: 'School health Program , VHND',
    marathiMeansOfVerification:
      'शालेय आरोग्य कार्यक्रम (School Health Program), ग्राम आरोग्य पोषण दिन (VHND) व ओपीडी सेवांबाबत भरलेले रुग्ण समाधान/अभिप्राय फॉर्म',
  },

  // ME G3.1 (Internal Assessment)
  'ME_G3.1_1': {
    marathiCheckpoint: 'ठराविक कालावधीने राष्ट्रीय आरोग्य कार्यक्रमांचे अंतर्गत मूल्यमापन (Internal Assessment) केले जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Periodic internal NQAS NHP assessment checklists & gap analysis reports',
    marathiMeansOfVerification:
      'राष्ट्रीय आरोग्य कार्यक्रमांचे ठराविक अंतराने अंतर्गत NQAS चेकलिस्टद्वारे केलेले मूल्यमापन व त्रुटी निवारण अहवाल',
  },

  // ME G3.2 (External QA - Lab & DMC - 16 items)
  'ME_G3.2_1': {
    marathiCheckpoint: 'नियुक्त सूक्ष्मदर्शक केंद्राचे (DMC) नियमित अंतराने गुणवत्ता आश्वासन (Quality Assurance) केले जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Onsite evaluation at least once in a month/ decided as per performance of DMC',
    marathiMeansOfVerification:
      'महिन्यातून किमान एकदा किंवा DMC च्या कामगिरीनुसार प्रत्यक्ष भेट देऊन (Onsite Evaluation) गुणवत्ता तपासणी केल्याचा अहवाल',
  },
  'ME_G3.2_2': {
    marathiCheckpoint: 'चेकलिस्टनुसार सूक्ष्मदर्शक (Microscope), साहित्य व प्रयोगशाळेची तपासणी केली जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'STLS / laboratory inspection checklist records',
    marathiMeansOfVerification:
      'चेकलिस्टनुसार मायक्रोस्कोप, रिएजंट्स व प्रयोगशाळेची तपासणी केल्याची भेट नोंदवही',
  },
  'ME_G3.2_3': {
    marathiCheckpoint: 'STLS कडून सिस्टेमॅटिक रँडम पद्धतीने ५ पॉझिटिव्ह व ५ निगेटिव्ह स्लाईड्सची पुनर्तपासणी होणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'STLS supervisory visit register showing 5 positive & 5 negative slides review',
    marathiMeansOfVerification:
      'वरिष्ठ क्षयरोग प्रयोगशाळा पर्यवेक्षकाकडून (STLS) भेटीदरम्यान ५ पॉझिटिव्ह आणि ५ निगेटिव्ह स्लाईड्सची पुनर्तपासणी केल्याचे रेकॉर्ड',
  },
  'ME_G3.2_4': {
    marathiCheckpoint: 'स्मीअर तयार करणे, स्टेनिंग, स्लाईड वाचन आणि अहवालाबाबत अभिप्राय (Feedback) दिला जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'STLS feedback report on smear quality, staining, reading & reporting',
    marathiMeansOfVerification:
      'स्मीअरची गुणवत्ता, स्टेनिंग, स्लाईड वाचन व रिपोर्टिंगबाबत STLS ने दिलेला लेखी अभिप्राय (Feedback Register)',
  },
  'ME_G3.2_5': {
    marathiCheckpoint: 'STLS च्या QA भेटीदरम्यान पुनर्तपासणीसाठी (RBRC) निकालासह नमुना स्लाईड्सची पद्धतशीर निवड केली जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Onsite evaluation at least once in a month/ decided as per performance of DMC',
    marathiMeansOfVerification:
      'दरमहा STLS च्या QA भेटीत Random Blinded Rechecking (RBRC) साठी पद्धतशीरपणे स्लाईड्स निवडल्याची नोंद',
  },
  'ME_G3.2_6': {
    marathiCheckpoint: 'CMO / CS यांना माहिती देऊन मायक्रोस्कोपी सेंटरला RBRC स्लाईड्सचा अभिप्राय दिला जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'RBRC feedback letters/reports received at DMC',
    marathiMeansOfVerification:
      'RBRC पुनर्तपासणीचा मासिक अभिप्राय अहवाल प्रयोगशाळेत प्राप्त होणे व त्याची फाईल ठेवणे',
  },
  'ME_G3.2_7': {
    marathiCheckpoint: 'DTO / MO-TB यांच्या दौरा कार्यक्रमानुसार DMC चे पर्यवेक्षण होणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'DTO / MO-TB supervisory visit notes in DMC register',
    marathiMeansOfVerification:
      'जिल्हा क्षयरोग अधिकारी (DTO) किंवा MO-TB यांनी त्यांच्या दौऱ्यानुसार DMC ला दिलेल्या भेटीची पर्यवेक्षण नोंद',
  },
  'ME_G3.2_8': {
    marathiCheckpoint: 'DTO / MO-TB कडून निरीक्षणे व सुधारात्मक कार्यवाहीसाठी शिफारसींचा अभिप्राय दिला जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Action taken report on DTO/MO-TB recommendations',
    marathiMeansOfVerification:
      'DTO / MO-TB यांनी नोंदवलेल्या निरीक्षणांवर व सुधारात्मक सूचनांवर केलेल्या कार्यवाहीचा (Action Taken) अहवाल',
  },
  'ME_G3.2_9': {
    marathiCheckpoint: 'हिवतापाच्या सर्व पॉझिटिव्ह स्लाईड्स आणि ५% ते १०% निगेटिव्ह स्लाईड्सच्या क्रॉस-चेकिंगची व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification:
      'Cross-check all positive slides & 10% or 5% of negative blood smear slides (3% CML & 1.5% Regional Lab)',
    marathiMeansOfVerification:
      'हिवतापाच्या सर्व पॉझिटिव्ह स्लाईड्स आणि ५% ते १०% निगेटिव्ह ब्लड स्मीअर स्लाईड्स वरिष्ठ प्रयोगशाळेत क्रॉस-चेकिंगसाठी पाठवण्याचे रजिस्टर',
  },
  'ME_G3.2_10': {
    marathiCheckpoint: 'झोनल मलेरिया अधिकाऱ्यांकडून तपासलेल्या सर्व स्लाईड्सच्या कोडिंगची (Coding) व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Slide coding register by Zonal Malaria Officer / supervisor',
    marathiMeansOfVerification:
      'झोनल मलेरिया अधिकारी / पर्यवेक्षकांकडून तपासलेल्या स्लाईड्सना सांकेतिक क्रमांक (Coding) देण्याची कार्यपद्धती व नोंद',
  },
  'ME_G3.2_11': {
    marathiCheckpoint: 'मागील महिन्यात तपासलेल्या सर्व कोडेड निगेटिव्ह स्लाईड्स गोळा करून संबंधित क्रॉस-चेकिंग प्रयोगशाळेत पाठवण्याची व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Monthly slide dispatch register for negative coded slides',
    marathiMeansOfVerification:
      'मागील महिन्यातील कोडेड निगेटिव्ह स्लाईड्स गोळा करून क्रॉस-चेकिंग प्रयोगशाळेकडे पाठवल्याचे डिस्पॅच रजिस्टर',
  },
  'ME_G3.2_12': {
    marathiCheckpoint: 'सर्व पॉझिटिव्ह हिवताप स्लाईड्स क्रॉस-चेकिंगसाठी विभागीय/राज्य प्रयोगशाळेकडे पाठवण्याची व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Dispatch records of positive malaria slides to Regional/State Lab',
    marathiMeansOfVerification:
      'सर्व पॉझिटिव्ह हिवताप स्लाईड्स क्रॉस-चेकिंगसाठी विभागीय आरोग्य कार्यालय / राज्य प्रयोगशाळेकडे पाठवल्याची नोंद',
  },
  'ME_G3.2_13': {
    marathiCheckpoint: 'स्लाईड्सच्या क्रॉस-चेकिंगनंतर प्राप्त झालेले अहवाल जतन करून ठेवण्याची प्रयोगशाळेत व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'File of received slide cross-checking feedback reports',
    marathiMeansOfVerification:
      'वरिष्ठ प्रयोगशाळेकडून स्लाईड क्रॉस-चेकिंगनंतर आलेले अहवाल क्रमवारीने फाईलमध्ये जतन केलेले असणे',
  },
  'ME_G3.2_14': {
    marathiCheckpoint: 'NRL किंवा नियुक्त प्रयोगशाळेने आयोजित केलेल्या बाह्य गुणवत्ता मूल्यांकन कार्यक्रमात (EQAS) सहभागी होण्याची व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'EQAS participation certificates & proficiency panel reports',
    marathiMeansOfVerification:
      'NRL / नियुक्त संदर्भ प्रयोगशाळेच्या बाह्य गुणवत्ता मूल्यांकन कार्यक्रमात (EQAS) सहभागी झाल्याचे प्रमाणपत्र व अहवाल',
  },
  'ME_G3.2_15': {
    marathiCheckpoint: 'प्रयोगशाळा तंत्रज्ञाच्या कामगिरीचे मूल्यांकन (Performance Evaluation) करण्याची व्यवस्था असणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'Periodic performance appraisal & concordance score of Lab Technician',
    marathiMeansOfVerification:
      'स्लाईड तपासणी अचूकता व कामाच्या आधारे प्रयोगशाळा तंत्रज्ञाच्या कामगिरीचे मूल्यांकन (Performance Evaluation) रेकॉर्ड',
  },
  'ME_G3.2_16': {
    marathiCheckpoint: 'प्रयोगशाळेच्या कार्यक्षमतेसाठी नियमित पर्यवेक्षण केले जाणे',
    assessmentMethod: 'RR/SI',
    meansOfVerification: 'MO / Supervisor lab efficiency audit & supervision logbook',
    marathiMeansOfVerification:
      'प्रयोगशाळेच्या कार्यक्षमतेसाठी वैद्यकीय अधिकारी व जिल्हा पर्यवेक्षकांनी केलेल्या नियमित पर्यवेक्षणाचे लॉगबुक',
  },

  // ME G4.1 (Current SOPs)
  'ME_G4.1_1': {
    marathiCheckpoint: 'संबंधित प्रक्रिया मालकाकडे (Process Owner) प्रमाणित कार्यपद्धतीची (SOP) अद्ययावत आवृत्ती उपलब्ध असणे',
    assessmentMethod: 'SI/RR/OB',
    meansOfVerification: 'Controlled current version of NHP SOP manual available at departments',
    marathiMeansOfVerification:
      'ओपीडी, प्रयोगशाळा, फार्मसी व लसीकरण कक्षामध्ये संबंधित कर्मचाऱ्यांकडे राष्ट्रीय आरोग्य कार्यक्रमांच्या अद्ययावत SOP प्रत उपलब्ध असणे',
  },

  // ME G4.2 (SOP Coverage for all National Health Programmes - 10 items)
  'ME_G4.2_1': {
    marathiCheckpoint: 'SOP मध्ये सर्व राष्ट्रीय आरोग्य कार्यक्रमांच्या मुख्य प्रक्रियांचा पुरेसा समावेश असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Master SOP index covering all National Health Programmes',
    marathiMeansOfVerification:
      'मुख्य SOP पुस्तिकेमध्ये सर्व राष्ट्रीय आरोग्य कार्यक्रमांच्या महत्त्वाच्या कार्यपद्धती समाविष्ट असणे',
  },
  'ME_G4.2_2': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रमाची (NVBDCP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for NVBDCP (Malaria, Dengue, Filariasis)',
    marathiMeansOfVerification:
      'हिवताप, डेंग्यू व इतर कीटकजन्य आजारांचे निदान, उपचार व प्रतिबंधासाठी लिखित NVBDCP SOP उपलब्ध असणे',
  },
  'ME_G4.2_3': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे सुधारित राष्ट्रीय क्षयरोग नियंत्रण कार्यक्रमाची (RNTCP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for RNTCP / NTEP',
    marathiMeansOfVerification:
      'क्षयरोग निदान, बेडका तपासणी, DOTS उपचार व फॉलो-अपसाठी लिखित RNTCP/NTEP SOP उपलब्ध असणे',
  },
  'ME_G4.2_4': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे राष्ट्रीय कुष्ठरोग निर्मूलन कार्यक्रमाची (NLEP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for NLEP (Leprosy diagnosis, MDT & DPMR)',
    marathiMeansOfVerification:
      'कुष्ठरोग तपासणी, MDT उपचार, रिॲक्शन व अपंगत्व व्यवस्थापनासाठी लिखित NLEP SOP उपलब्ध असणे',
  },
  'ME_G4.2_5': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे राष्ट्रीय एड्स नियंत्रण कार्यक्रमाची (NACP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for NACP (HIV testing, counseling & PPTCT)',
    marathiMeansOfVerification:
      'एचआयव्ही समुपदेशन, तपासणी, PPTCT व ART संदर्भासाठी लिखित NACP SOP उपलब्ध असणे',
  },
  'ME_G4.2_6': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे राष्ट्रीय अंधत्व नियंत्रण कार्यक्रमाची (NPCB) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for NPCB (Refraction, Cataract screening & referral)',
    marathiMeansOfVerification:
      'दृष्टीदोष तपासणी, मोतीबिंदू निदान व नेत्र सेवेसाठी लिखित NPCB SOP उपलब्ध असणे',
  },
  'ME_G4.2_7': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे मानसिक आरोग्य कार्यक्रमाची (Mental Health Programme) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for Mental Health Programme',
    marathiMeansOfVerification:
      'मानसिक आजारांचे प्राथमिक निदान, समुपदेशन, उपचार व संदर्भासाठी लिखित Mental Health SOP उपलब्ध असणे',
  },
  'ME_G4.2_8': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे एकात्मिक रोग सर्वेक्षण कार्यक्रमाची (IDSP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for IDSP (Form S, P, L, W & outbreak response)',
    marathiMeansOfVerification:
      'फॉर्म S, P, L, W भरणे, पाणी तपासणी व साथरोग उद्रेक नियंत्रणासाठी लिखित IDSP SOP उपलब्ध असणे',
  },
  'ME_G4.2_9': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे शालेय आरोग्य कार्यक्रमाची (School Health Programme) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for School Health Programme',
    marathiMeansOfVerification:
      'शालेय आरोग्य तपासणी, WIFS, जंतनाशक मोहीम व संदर्भासाठी लिखित School Health SOP उपलब्ध असणे',
  },
  'ME_G4.2_10': {
    marathiCheckpoint: 'प्राथमिक आरोग्य केंद्राकडे सार्वत्रिक लसीकरण कार्यक्रमाची (UIP) प्रक्रिया व कार्यपद्धती (SOP) असणे',
    assessmentMethod: 'SI/RR',
    meansOfVerification: 'Documented SOP for Universal Immunization Programme (Cold chain, microplan, AEFI)',
    marathiMeansOfVerification:
      'लसीकरण सत्र नियोजन, कोल्ड चेन व्यवस्थापन, सुरक्षित इंजेक्शन व AEFI व्यवस्थापनासाठी लिखित UIP SOP उपलब्ध असणे',
  },

  // ME G4.3 (Staff Awareness of SOPs)
  'ME_G4.3_1': {
    marathiCheckpoint: 'कर्मचाऱ्यांना SOP मधील त्यांच्या कामाशी संबंधित भागाची पूर्ण माहिती असणे',
    assessmentMethod: 'SI',
    meansOfVerification: 'Staff interview verifying knowledge of departmental SOP procedures',
    marathiMeansOfVerification:
      'कर्मचाऱ्यांची मुलाखत घेऊन त्यांना त्यांच्या विभागाच्या SOP मधील कार्यपद्धतींची माहिती असल्याची खात्री करणे',
  },

  // ME G4.4 (Display of Work Instructions)
  'ME_G4.4_1': {
    marathiCheckpoint: 'कामाच्या ठिकाणी कार्य-सूचना (Work Instructions) व क्लिनिकल प्रोटोकॉल प्रदर्शित केलेले असणे',
    assessmentMethod: 'OB',
    meansOfVerification: 'Displayed clinical protocols & work instructions at OPD, Lab & Cold Chain',
    marathiMeansOfVerification:
      'ओपीडी, प्रयोगशाळा, ड्रेसिंग रूम व कोल्ड चेन कक्षात कामाच्या सूचना (Work Instructions) व क्लिनिकल प्रोटोकॉल चार्ट लावल्याचे फोटो',
  },

  // ME H1.1 (Productivity Indicators - 6 items)
  'ME_H1.1_1': {
    marathiCheckpoint: 'प्रति १००० लोकसंख्येमागे तपासलेल्या AFB (क्षयरोग बेडका) नमुन्यांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly KPI register: No. of AFB examined per 1000 population',
    marathiMeansOfVerification:
      'दरमहा प्रति १००० लोकसंख्येमागे तपासलेल्या AFB बेडका स्लाईड्सचा मासिक उत्पादकता निर्देशांक तक्ता',
  },
  'ME_H1.1_2': {
    marathiCheckpoint: 'हिवतापासाठी प्रति १००० लोकसंख्येमागे तपासलेल्या रक्त नमुन्यांची (Blood Smear) संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly KPI register: Blood smears examined per 1000 population',
    marathiMeansOfVerification:
      'हिवतापासाठी प्रति १००० लोकसंख्येमागे तपासलेल्या रक्त नमुन्यांचा (Blood Smear) मासिक निर्देशांक अहवाल',
  },
  'ME_H1.1_3': {
    marathiCheckpoint: 'दरमहा तपासलेल्या पिण्याच्या पाण्याच्या नमुन्यांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly water quality testing report (Form W summary)',
    marathiMeansOfVerification:
      'दरमहा तपासलेल्या पिण्याच्या पाण्याच्या नमुन्यांची (OT Test व बॅक्टेरियोलॉजिकल तपासणी) मासिक आकडेवारी',
  },
  'ME_H1.1_4': {
    marathiCheckpoint: 'शालेय आरोग्य कार्यक्रमांतर्गत भेट दिलेल्या शाळांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly School Health visit summary report',
    marathiMeansOfVerification:
      'शालेय आरोग्य कार्यक्रमांतर्गत दरमहा भेट दिलेल्या व तपासणी केलेल्या शाळांची मासिक आकडेवारी',
  },
  'ME_H1.1_5': {
    marathiCheckpoint: 'प्रति १००० लोकसंख्येमागे केलेल्या एचआयव्ही (HIV) चाचण्यांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly ICTC/HIV testing indicator per 1000 population',
    marathiMeansOfVerification:
      'प्रति १००० लोकसंख्येमागे करण्यात आलेल्या HIV चाचण्यांचा मासिक उत्पादकता निर्देशांक अहवाल',
  },
  'ME_H1.1_6': {
    marathiCheckpoint: 'एकूण नोंदणीकृत मातांपैकी एचआयव्ही पॉझिटिव्ह आढळलेल्या महिलांची टक्केवारी',
    assessmentMethod: 'RR',
    meansOfVerification: 'ANC HIV screening register & monthly positivity indicator',
    marathiMeansOfVerification:
      'एकूण नोंदणीकृत गरोदर/तपासलेल्या महिलांपैकी HIV पॉझिटिव्ह आढळलेल्या महिलांची मासिक टक्केवारी नोंद',
  },

  // ME H2.1 (Efficiency Indicators - 5 items)
  'ME_H2.1_1': {
    marathiCheckpoint: 'यशस्वीरीत्या उपचार पूर्ण केलेल्या DOTS (क्षयरोग) रुग्णांची टक्केवारी',
    assessmentMethod: 'RR',
    meansOfVerification: 'TB treatment success/completion rate register',
    marathiMeansOfVerification:
      'DOTS उपचार यशस्वीपणे पूर्ण केलेल्या (Cured + Treatment Completed) क्षयरुग्णांची टक्केवारी दर्शवणारा अहवाल',
  },
  'ME_H2.1_2': {
    marathiCheckpoint: 'क्षयरोग कार्यक्रमांतर्गत (RNTCP) मृत्यू व उपचार अर्धवट सोडलेल्यांसह (Default) अयशस्वी उपचारांचा दर',
    assessmentMethod: 'RR',
    meansOfVerification: 'RNTCP failure, death & default rate monitoring sheet',
    marathiMeansOfVerification:
      'RNTCP अंतर्गत उपचार अयशस्वी (Failure), मृत्यू (Death) आणि उपचार अर्धवट सोडलेल्या (Default) रुग्णांचा दर दर्शवणारा तक्ता',
  },
  'ME_H2.1_3': {
    marathiCheckpoint: 'शालेय आरोग्य कार्यक्रमांतर्गत पुढील उपचारासाठी वरिष्ठ रुग्णालयात संदर्भित केलेल्या मुलांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'School health referral summary register',
    marathiMeansOfVerification:
      'शालेय आरोग्य तपासणीतून पुढील उपचारासाठी वरिष्ठ केंद्रात (DEIC/CHC/DH) रेफर केलेल्या विद्यार्थ्यांची मासिक संख्या',
  },
  'ME_H2.1_4': {
    marathiCheckpoint: 'तपासणीत आढळून आलेल्या दृष्टीदोष (Refractive Error) रुग्णांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly PMOA refraction & refractive error detection report',
    marathiMeansOfVerification:
      'दरमहा नेत्र तपासणीमध्ये आढळून आलेल्या दृष्टीदोष (Refractive Error) रुग्णांची संख्या दर्शवणारा अहवाल',
  },
  'ME_H2.1_5': {
    marathiCheckpoint: 'तपासणीत आढळून आलेल्या मधुमेह (Diabetic) आणि उच्च रक्तदाब (Hypertensive) रुग्णांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly NPCDCS / NCD screening & detection summary',
    marathiMeansOfVerification:
      'NCD तपासणीमध्ये दरमहा नव्याने आढळून आलेल्या मधुमेह व उच्च रक्तदाब रुग्णांची संख्या दर्शवणारा अहवाल',
  },

  // ME H3.1 (Clinical Care & Safety Indicators - 4 items)
  'ME_H3.1_1': {
    marathiCheckpoint: 'एचआयव्ही चाचणीसाठी संदर्भित केलेल्या संशयित क्षयरोग (TB) रुग्णांची टक्केवारी',
    assessmentMethod: 'RR',
    meansOfVerification: 'HIV-TB cross-referral percentage indicator report',
    marathiMeansOfVerification:
      'संशयित/नोंदणीकृत क्षयरोग रुग्णांपैकी HIV तपासणीसाठी संदर्भित केलेल्या रुग्णांची मासिक टक्केवारी',
  },
  'ME_H3.1_2': {
    marathiCheckpoint: 'मासिक रक्त नमुना तपासणी दर (Monthly Blood Examination Rate - MBER)',
    assessmentMethod: 'RR',
    meansOfVerification: 'Monthly Blood Examination Rate (MBER) calculation sheet under NVBDCP',
    marathiMeansOfVerification:
      'हिवताप कार्यक्रमांतर्गत लोकसंख्येच्या प्रमाणात मासिक रक्त नमुना तपासणी दर (MBER) मोजल्याचा तक्ता',
  },
  'ME_H3.1_3': {
    marathiCheckpoint: 'राष्ट्रीय कुष्ठरोग कार्यक्रमांतर्गत बहुऔषधोपचार (MDT) पूर्ण करण्याचा दर',
    assessmentMethod: 'RR',
    meansOfVerification: 'MDT treatment completion rate report under NLEP',
    marathiMeansOfVerification:
      'कुष्ठरोग निर्मूलन कार्यक्रमांतर्गत MDT उपचार पूर्ण केलेल्या (RFT) रुग्णांचा दर दर्शवणारा अहवाल',
  },
  'ME_H3.1_4': {
    marathiCheckpoint: 'NACP अंतर्गत प्रसूतीनंतर ६ आठवडे, ६ महिने, १२ महिने आणि १८ महिन्यांनी पाठपुरावा केलेल्या बाळांची संख्या',
    assessmentMethod: 'RR',
    meansOfVerification:
      'PPTCT / EID follow-up register of HIV-exposed babies at 6 weeks, 6m, 12m & 18m',
    marathiMeansOfVerification:
      'NACP (PPTCT) अंतर्गत प्रसूतीनंतर ६ आठवडे, ६ महिने, १२ महिने व १८ व्या महिन्यात पाठपुरावा व तपासणी केलेल्या बाळांची संख्या दर्शवणारे रजिस्टर',
  },
};

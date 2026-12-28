/** The documents and official pages the guide rests on, each written once. */
import type { GuideSource } from './types';

const source = (name: string, url: string): GuideSource => ({ name, url });
const GIFT = 'https://api.giftgujarat.in/public';

export const BOOKLET = source(
  'Doing business at GIFT IFSC (GIFT City, June 2022)',
  `${GIFT}/tool-guiedes-for-setting/DoingBusinessatIFSC.pdf`,
);
export const SEZ_ACT = source(
  'Special Economic Zones Act, 2005',
  'https://www.thc.nic.in/Central%20Governmental%20Acts/Special%20Economic%20Zones%20Act,%202005.pdf',
);
export const RERA_ACT = source(
  'Real Estate (Regulation and Development) Act, 2016',
  'https://up-rera.in/pdf/reraact.pdf',
);
export const IFSCA_ABOUT = source(
  'International Financial Services Centres Authority: about',
  'https://ifsca.gov.in/Pages/Contents/About_Us',
);
export const IFSCA_OVERVIEW = source(
  'IFSCA overview brochure',
  'https://www.ifsca.gov.in/Document/Developments/IFSCA_Overview.pdf',
);
export const SWIT_CIRCULAR = source(
  'IFSCA circular on the Single Window IT System (30 September 2024)',
  'https://ifsca.gov.in/Document/Legal/swit-circular-pdf30092024080524.pdf',
);
export const SWIT_NOTICE = source(
  'IFSCA public notice on unit approvals (4 October 2024)',
  'https://ifsca.gov.in/Document/Developments/Final_Public_Notice_to_use_SWIT_Portal.pdf',
);
export const LRS_CIRCULAR = source(
  'IFSCA directions on residents’ accounts at IFSC banks (13 December 2024)',
  'https://ifsca.gov.in/Document/Legal/revised-circular-lrs_pdf13122024033414.pdf',
);
export const UNIT_IFSC = source(
  'GIFT City guidelines for setting up an IFSC unit',
  `${GIFT}/downloads/gift_sez/unit-approval-process/IFSC_units.pdf`,
);
export const UNIT_OTHER = source(
  'GIFT City guidelines for setting up a non-IFSC unit in the SEZ',
  `${GIFT}/downloads/gift_sez/unit-approval-process/non_IFSC_unit.pdf`,
);
export const BUILDING_APPROVALS = source(
  'GIFTCL: building construction approvals',
  `${GIFT}/downloads/GDCR/BuildingApproval.pdf`,
);
export const INTERIORS = source(
  'GIFTCL building interior guidelines (December 2023)',
  `${GIFT}/downloads/GDCR/Guidelines_Interior_Dec2023.pdf`,
);
export const LAND_POLICY = source(
  'GIFT City land pricing and allotment policy (September 2024)',
  `${GIFT}/downloads/Others/Final_Policy_clean_version__for_upload_26092024.pdf`,
);
export const HOME_HANDBOOK = source(
  'GIFT City residential building handbook',
  'https://giftgujarat.aflip.in/ResidentialBuildingPreOperationEBook',
);
export const OFFICE_HANDBOOK = source(
  'GIFT City commercial building handbook',
  'https://giftgujarat.aflip.in/CommercialBuildingsPre-operationFamiliarizationEbook',
);
export const BUILDING_LIST = source(
  'GIFT City building list',
  'https://giftgujarat.in/occupancy-details',
);
export const GIFT_IFSC_PAGE = source(
  'GIFT City: setting up in the IFSC',
  'https://giftgujarat.in/business/ifsc?tab=setting-up-at-GIFT-city',
);
export const GIFT_SEZ_PAGE = source('GIFT City: the SEZ', 'https://giftgujarat.in/gift-sez');
export const RBI_PROPERTY = source(
  'RBI FAQ: purchase of immovable property (updated 6 April 2023)',
  'https://rbi.org.in/Scripts/FAQView.aspx?Id=117',
);
export const SPICE_RELEASE = source(
  'Ministry of Corporate Affairs release on SPICe+ (24 February 2020)',
  'https://pib.gov.in/PressReleasePage.aspx?PRID=1604176',
);
export const COMPANIES_ACT = source(
  'Companies Act, 2013, section 10A (India Code)',
  'https://indiacode.gov.in/server/api/core/bitstreams/95902c38-5947-4457-a431-5062e234cab0/content',
);
export const FILLIP_KIT = source(
  'Ministry of Corporate Affairs: instruction kit for form FiLLiP',
  'https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_Form%20FiLLiP.pdf',
);
export const MMRDA_BKC = source(
  'MMRDA: Bandra Kurla Complex',
  'https://mmrda.maharashtra.gov.in/en/planning/badra-kurla-complex/overview',
);
export const MMRDA_LAND = source(
  'MMRDA: land in Bandra Kurla Complex',
  'https://mmrda.maharashtra.gov.in/sites/default/files/2021-09/land%20in%20bandra.pdf',
);
export const DLF_CYBERCITY = source(
  'DLF: DLF Cyber City, Gurugram (the developer’s own page)',
  'https://www.dlf.in/offices/gurugram/dlfcybercity',
);

/** Official front doors, for the "official websites" lists. */
export const OFFICIAL = {
  ifsca: source('IFSCA', 'https://ifsca.gov.in'),
  swit: source('IFSCA Single Window IT System', 'https://swit.ifsca.gov.in'),
  giftCity: source('GIFT City (GIFTCL)', 'https://giftgujarat.in'),
  developers: source(
    'GIFT City: rules and guides for developers and occupants',
    'https://giftgujarat.in/developers-services',
  ),
  sez: GIFT_SEZ_PAGE,
  sezOnline: source('SEZ Online', 'https://www.sezonline-ndml.com'),
  gujrera: source('GujRERA', 'https://gujrera.gujarat.gov.in'),
  mca: source('Ministry of Corporate Affairs', 'https://www.mca.gov.in'),
  rbi: source('Reserve Bank of India', 'https://www.rbi.org.in'),
  sebi: source('SEBI', 'https://www.sebi.gov.in'),
  irdai: source('IRDAI', 'https://irdai.gov.in'),
  registration: source('Gujarat property registration (GARVI)', 'https://garvi.gujarat.gov.in'),
  gst: source('GST portal', 'https://www.gst.gov.in'),
  incomeTax: source('Income Tax Department', 'https://www.incometax.gov.in'),
};

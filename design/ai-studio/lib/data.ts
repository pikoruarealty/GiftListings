export type PropertyCategory = 'residential' | 'commercial';
export type TransactionType = 'buy' | 'rent' | 'lease';
export type ZoneType = 'SEZ' | 'DTA' | 'Unconfirmed';
export type AreaUnit = 'sqft' | 'sqm';
export type PossessionStatus = 'Ready to move' | 'Under construction' | 'New launch';

export const IMAGES = {
  resTower1:
    'https://lh3.googleusercontent.com/aida/ALJJyrDn09N0jBqPr1WWnTLwGOrVs3741K7_be8xvYuUAHXyn_AKB6uSgBlzKlNSfU9n-OhnvRavy9svwbjH5WXGzETpRYK-qz4HjpSF9Hf5L0DZU5NSfQS_wQuntV2lQQMOKTTBwYy-270iLZvdw3hDu4-VmOVmK8qMJtkNgF3CHK3n9DOA2iLeYRfhhEWnHqx6kNljknuUem2rOSGb-AzgOQACPi5fOPct27FkdlqlMPUFq1E',
  resTower2:
    'https://lh3.googleusercontent.com/aida/ALJJyrB8ehFM8h1wrWf8x-l6t0O40v1plebM28jITH9YRS344sRISG4geYYTO3JmQnrr8HFrfcASglJ6trwlyaswT_-klUzQoE2ystOFZtIct58pJQrN5ISLV1YXGp56ViwG9d5VwgVx2-98yQAEOv40poljK_lLow-CrUDWO24xkxcNAb4HdxWM-XHtUETfTyJRRmRt7ku5-UxYVfb0eSvvY3mV-6oxsRCqBtJHt_TYoCQl-XD5',
  resTower3:
    'https://lh3.googleusercontent.com/aida/ALJJyrBPGsnREAZ7RJHhgoNP1Y1Zg7r_fPk16YW6dZg2n2nFNsRcs2w1Zt3-Dlxh9hs-vJj8RvxJ2-U_guOGiHCHHKeCw2uhDA0z9f92AHCQa1Drop8g3zw6Rfxn4zOjGGrDt6UPKOmBloNIhBqdbqu3gl8D_MN-tszj3UR3hc1RvGs-iZt8a9q2S5dlnwXQ6Ev6p0RH6gJIjsWBZ9m9gA8XO3Ht3ofBc9TC-PXzoB3WczaXBos',
  commTower1:
    'https://lh3.googleusercontent.com/aida/ALJJyrC6rJoutjK_09AQV3rONQXPO8YBCyYebYH3qsbuCYcvAKB5ne_bVkYpcceGY_VsyhCJ2Tn_BTKax0x89LfHOMdbIzx82DZXkAG3qPkNzb9lOm8EWmQjm07Ix3HUo8qJ0VFb4AC6B69jqa7hNWiI_4-RvhRPgDn52jyRaE5e5WT68e86Sv_tTM14z16yF4E00NKbMOFktijFbfzUEPollRc4PgeTECOmFDjDOYnK_GC_C6UgVw',
  commTower2:
    'https://lh3.googleusercontent.com/aida/ALJJyrDPpOdOAL0afUY1uD3gxI-u4Jv3sJN4Z734njDBdXfh_F2PiSx9jJbhAvbZzf4OtfXNxw9JC2hGlmFzt0kfkkEDDBWFlDRK3q2zF6LKfP01P97wHHWKPUmXYXYYVKMfPEl6h2Vx4E22kuyAv6I1_deRpCNZle-OP1uqhN9BK7GrLjb5IoKl2jL9jTmfwmCPQeNvQY1Ne3YY9B_6SHg9gzHZoECa3cjqCXk-5wIAZNCvJPx49Q',
  commTower3:
    'https://lh3.googleusercontent.com/aida/ALJJyrDQgfT2KnvSrlCOx5MzTVNJdNDfEBRURnTZ95dXOMWquQ9dj4yTXe2c1qjPicl7ygNxORLg5aM_RPLlxH6KFsLOyiXAmNrYSGUvNfDCi7SRLWLnE-jOPUfMBTaR98P2SEqveujGIiEUfegdWhqeYVRr2KqKWSiCfHdLbE_4bzuWfVtqzyyRxwEPIp8e4VBwgH0YQDIViiG0viDV3S526NXy1QVGOe59i6Hd1iyOuugP54Nmww',
  resInterior1:
    'https://lh3.googleusercontent.com/aida/ALJJyrCHcMXpY_IHITb9U0WMQweXq1xvJWFtrodlpfaffruXVbhOHNnHfhYm6YsKacJVCRC2SH9xXfXed_hvZcVL_rz_WLzolnvPvf7saplzFNTq3bHFmshReaFLX4rV5WvggDtvBJ9Y3kEtlfh5q97I-K31UKSs-Sso6iR1jWpDuhP3VhbzxdxDuWm7JAAyy6IRylQfUnYb3WYuRC7TYYHBGjV6wYNKi5MLWJBcPsBP0nNt4Mi9NpeX',
  resAmenity1:
    'https://lh3.googleusercontent.com/aida/ALJJyrB6Th6cc1iELuQMBBlbRNit69zBmNpZG8YMot3QiLiJzaExacr119UsH7oHlTqdZr_BFt2WezngYFdt4q6n_MZjRh35HVzOgtAb8NZrfGmrQTxU8XSoKpRmv7zjeQGE9KKHmsYxBn5zJWbcRc8VegskQ24rDYxx4WdklM-oNY5a12ZkR61YBvEkyFlz1n5OaIdiyKeAOOd8ih5rDQrHt0wgMrD4JPCp8dA2AwChKUnmkYIqk4M',
  sitePlan1:
    'https://lh3.googleusercontent.com/aida/ALJJyrDkPGhlU45O2qCJWCW4Hdc87JtJZlLw_pSVDrpXckRGN2M2ErwHk9tqzrYSNPTVarX7E8gOlwJYLR6RTiVY3M0KHXeYw4nzfyvkPqrFqPKQeJhx_sp9RNHRVP42ormn--RH5Y2LcsbuGoso-7FH4lu7sXw3pufO34OZRCWLddkCSI6QM1jdTpDqxZ_H1eXgXQMuFatEnQN9wmFBT5eSLhOwjw7vN1uDq0MlVG0fheY6aQFj',
  resPlan1:
    'https://lh3.googleusercontent.com/aida/ALJJyrC8YuPwgT5tGD12vXjpHyJYwqubkZGds1qHe8EFDJAe9ebkTP1QKTTX_tumVO3G5TVq3HiDb8qgqD-NQ1SXn6PupV-pCKKm08FD5IZc_3Mvb41r-cJRTmsf9KbKBPOD5v5XGnD0NXtxUsxhneltbGeqc301j4QSQW4mdn4l-b7kU5sTrGYp-OBbaDdjNr5ginKNWPf9az3IBEwSAcgRN-DBM1EP3mhv4e1Ym2lgYROBTtw',
} as const;

export interface ProjectUnit {
  id: string;
  label: string;
  shortLabel: string;
  tag: string;
  sqftMin: number;
  sqftMax: number;
  areaBasis: 'Super built-up' | 'Carpet area';
  priceDisplay: string;
  rateSqft: number;
  floorNote?: string;
}

export interface FloorPlanItem {
  id: string;
  group: string;
  title: string;
  possession: string;
  sqft: number;
  priceDisplay: string;
  image: string;
}

export interface TowerDetail {
  name: string;
  status: string;
  completion: string;
  phaseNote: string;
  progress: number;
  rera: string;
  milestone: string;
}

export interface SpecItem {
  title: string;
  summary: string;
  detail: string;
}

export interface LandmarkItem {
  name: string;
  category: string;
  distance: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  monogram: string;
  developerId: string;
  developerName: string;
  developerMonogram: string;
  category: PropertyCategory;
  transactions: TransactionType[];
  propertyType: 'Apartment' | 'Penthouse' | 'Office' | 'Retail';
  bhkOptions: string[];
  block: string;
  zoneLabel: string;
  zoneType?: ZoneType;
  zoneNote?: string;
  status: PossessionStatus;
  badge?: 'New launch' | 'Featured' | 'Ready to move';
  reraRegistered: boolean;
  reraId: string;
  permitId: string;
  priceDisplay: string;
  priceShort: string;
  priceMinLakhs: number;
  priceMaxLakhs: number;
  priceOnRequest?: boolean;
  rateSqft: number;
  rateDisplay: string;
  sqftMin: number;
  sqftMax: number;
  sizeDisplay: string;
  possessionDate: string;
  launchDate: string;
  updatedAgo: string;
  enquiryNotice?: string;
  photoCount: number;
  noPhotos?: boolean;
  heroImage: string;
  gallery: string[];
  configSummary: string;
  summaryLine: string;
  unitsTotal: string;
  projectArea: string;
  towersCount: string;
  floorsCount: string;
  densityText: string;
  emiHeadline: string;
  emiSubline: string;
  advisorName: string;
  advisorMonogram: string;
  advisorPhoneMasked: string;
  highlights: string[];
  units: ProjectUnit[];
  floorPlans: FloorPlanItem[];
  towers: TowerDetail[];
  amenities: string[];
  specs: SpecItem[];
  landmarks: LandmarkItem[];
  faqs: FaqItem[];
  mapPos: { top: string; left: string };
}

export interface Developer {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  monogram: string;
  established: number;
  projectCount: number;
  tagline: string;
}

export interface BlockInfo {
  id: string;
  name: string;
  zoneLabel: string;
  zoneType?: 'SEZ' | 'DTA';
  category: PropertyCategory;
  projectCount: number;
  avgRateSqft: number;
  avgRateDisplay: string;
  image: string;
  disabled?: boolean;
  disabledLabel?: string;
}

export const DEVELOPERS: Developer[] = [
  {
    id: 'sobha',
    slug: 'sobha-limited',
    name: 'Sobha Limited',
    shortName: 'Sobha Limited',
    monogram: 'SL',
    established: 1995,
    projectCount: 4,
    tagline: 'Residential towers in Blocks 41 and 45',
  },
  {
    id: 'savvy',
    slug: 'savvy-infrastructures',
    name: 'Savvy Infrastructures',
    shortName: 'Savvy Infra',
    monogram: 'SI',
    established: 1996,
    projectCount: 6,
    tagline: 'Grade-A commercial offices in Zone 1 SEZ',
  },
  {
    id: 'shilp',
    slug: 'shilp-group',
    name: 'Shilp Group',
    shortName: 'Shilp Group',
    monogram: 'SG',
    established: 2004,
    projectCount: 3,
    tagline: 'Mixed-use residential and commercial suites',
  },
  {
    id: 'brigade',
    slug: 'brigade-group',
    name: 'Brigade Group',
    shortName: 'Brigade Group',
    monogram: 'BG',
    established: 1986,
    projectCount: 2,
    tagline: 'International Financial Centre towers in DTA',
  },
  {
    id: 'bakeri',
    slug: 'bakeri-group',
    name: 'Bakeri Group',
    shortName: 'Bakeri Group',
    monogram: 'BK',
    established: 1959,
    projectCount: 2,
    tagline: 'High-rise residences and penthouses in Zone 5',
  },
  {
    id: 'nila',
    slug: 'nila-infrastructures',
    name: 'Nila Infrastructures',
    shortName: 'Nila Infra',
    monogram: 'NI',
    established: 1990,
    projectCount: 2,
    tagline: 'Smart urban housing in Block 45, Zone 4',
  },
];

export const RESIDENTIAL_BLOCKS: BlockInfo[] = [
  {
    id: 'res-38',
    name: 'Block 38',
    zoneLabel: 'Zone 3',
    category: 'residential',
    projectCount: 6,
    avgRateSqft: 8200,
    avgRateDisplay: '₹8,200 /sq ft',
    image: IMAGES.resTower3,
  },
  {
    id: 'res-41',
    name: 'Block 41',
    zoneLabel: 'Zone 4',
    category: 'residential',
    projectCount: 18,
    avgRateSqft: 8850,
    avgRateDisplay: '₹8,850 /sq ft',
    image: IMAGES.resTower1,
  },
  {
    id: 'res-45',
    name: 'Block 45',
    zoneLabel: 'Zone 4',
    category: 'residential',
    projectCount: 9,
    avgRateSqft: 8400,
    avgRateDisplay: '₹8,400 /sq ft',
    image: IMAGES.resTower2,
  },
  {
    id: 'res-53',
    name: 'Block 53',
    zoneLabel: 'Zone 5',
    category: 'residential',
    projectCount: 11,
    avgRateSqft: 9100,
    avgRateDisplay: '₹9,100 /sq ft',
    image: IMAGES.resTower2,
  },
  {
    id: 'res-14',
    name: 'Block 14',
    zoneLabel: 'Zone 1',
    category: 'residential',
    projectCount: 0,
    avgRateSqft: 0,
    avgRateDisplay: '—',
    image: IMAGES.commTower1,
    disabled: true,
    disabledLabel: '0 res.',
  },
  {
    id: 'res-56',
    name: 'Block 56',
    zoneLabel: 'Zone 5',
    category: 'residential',
    projectCount: 4,
    avgRateSqft: 8650,
    avgRateDisplay: '₹8,650 /sq ft',
    image: IMAGES.resTower3,
  },
];

export const COMMERCIAL_BLOCKS: BlockInfo[] = [
  {
    id: 'com-14',
    name: 'Block 14',
    zoneLabel: 'Zone 1',
    zoneType: 'SEZ',
    category: 'commercial',
    projectCount: 14,
    avgRateSqft: 9500,
    avgRateDisplay: '₹9,500 /sq ft',
    image: IMAGES.commTower1,
  },
  {
    id: 'com-12',
    name: 'Block 12',
    zoneLabel: 'Zone 1',
    zoneType: 'SEZ',
    category: 'commercial',
    projectCount: 7,
    avgRateSqft: 9100,
    avgRateDisplay: '₹9,100 /sq ft',
    image: IMAGES.commTower3,
  },
  {
    id: 'com-53',
    name: 'Block 53',
    zoneLabel: 'Zone 5',
    zoneType: 'DTA',
    category: 'commercial',
    projectCount: 12,
    avgRateSqft: 10200,
    avgRateDisplay: '₹10,200 /sq ft',
    image: IMAGES.commTower2,
  },
  {
    id: 'com-24',
    name: 'Block 24',
    zoneLabel: 'Zone 2',
    zoneType: 'SEZ',
    category: 'commercial',
    projectCount: 5,
    avgRateSqft: 8900,
    avgRateDisplay: '₹8,900 /sq ft',
    image: IMAGES.commTower1,
  },
  {
    id: 'com-32',
    name: 'Block 32',
    zoneLabel: 'Zone 3',
    zoneType: 'DTA',
    category: 'commercial',
    projectCount: 8,
    avgRateSqft: 9750,
    avgRateDisplay: '₹9,750 /sq ft',
    image: IMAGES.commTower2,
  },
  {
    id: 'com-41',
    name: 'Block 41',
    zoneLabel: 'Zone 4',
    zoneType: 'DTA',
    category: 'commercial',
    projectCount: 4,
    avgRateSqft: 10400,
    avgRateDisplay: '₹10,400 /sq ft',
    image: IMAGES.resTower1,
  },
];

export const PROJECTS: Project[] = [
  {
    id: 'sobha-dream-heights',
    slug: 'sobha-dream-heights',
    name: 'Sobha Dream Heights',
    monogram: 'SD',
    developerId: 'sobha',
    developerName: 'Sobha Limited',
    developerMonogram: 'SL',
    category: 'residential',
    transactions: ['buy', 'rent'],
    propertyType: 'Apartment',
    bhkOptions: ['2 BHK', '3 BHK'],
    block: 'Block 41',
    zoneLabel: 'Zone 4',
    zoneType: 'DTA',
    status: 'New launch',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA14021/241025',
    permitId: 'GIFT/UD/25/418',
    priceDisplay: '₹1.12 Cr - ₹1.68 Cr',
    priceShort: '₹1.12 Cr',
    priceMinLakhs: 112,
    priceMaxLakhs: 168,
    rateSqft: 8850,
    rateDisplay: '₹8,850 /sq ft',
    sqftMin: 1265,
    sqftMax: 1890,
    sizeDisplay: '1,265 - 1,890 sq ft',
    possessionDate: 'Dec 2027',
    launchDate: 'Nov 2025',
    updatedAgo: 'Updated 2d ago',
    enquiryNotice: '12 people enquired since last week',
    photoCount: 13,
    heroImage: IMAGES.resTower1,
    gallery: [
      IMAGES.resTower1,
      IMAGES.resTower2,
      IMAGES.resTower3,
      IMAGES.resInterior1,
      IMAGES.resAmenity1,
      IMAGES.sitePlan1,
      IMAGES.resPlan1,
    ],
    configSummary: '2, 3 BHK',
    summaryLine: '2, 3 BHK Apartments in Block 41, Zone 4',
    unitsTotal: '420 units',
    projectArea: '2.4 Acres',
    towersCount: '2 Towers',
    floorsCount: '32 Floors',
    densityText: '175 units per acre across 2 towers',
    emiHeadline: 'EMI starts for 2 BHK at ₹28.91 K/month',
    emiSubline: '20 years tenure · 8.50% p.a. indicative rate',
    advisorName: 'Rohan Kulkarni',
    advisorMonogram: 'RK',
    advisorPhoneMasked: '+91 98••• ••410',
    highlights: [
      '2.4-acre corner plot in Block 41, Zone 4',
      '600 m walk from GIFT City Metro Station',
      'Double-glazed facade with district cooling connection',
      'Podium-level vehicle-free landscaped courtyard',
      'Dedicated EV charging bay for every apartment',
    ],
    units: [
      {
        id: 'sdh-2bhk',
        label: '2 BHK Apartment',
        shortLabel: '2 BHK',
        tag: 'New booking',
        sqftMin: 1180,
        sqftMax: 1340,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.12 Cr - ₹1.27 Cr',
        rateSqft: 9500,
      },
      {
        id: 'sdh-3bhk',
        label: '3 BHK Apartment',
        shortLabel: '3 BHK',
        tag: 'New booking',
        sqftMin: 1560,
        sqftMax: 1770,
        areaBasis: 'Carpet area',
        priceDisplay: '₹1.48 Cr - ₹1.68 Cr',
        rateSqft: 9500,
      },
      {
        id: 'sdh-retail',
        label: 'Ground Retail',
        shortLabel: 'Retail',
        tag: 'Buy / Lease',
        sqftMin: 920,
        sqftMax: 920,
        areaBasis: 'Carpet area',
        priceDisplay: '₹1.38 Cr',
        rateSqft: 15000,
        floorNote: 'Floor 0',
      },
    ],
    floorPlans: [
      {
        id: 'fp-2a',
        group: '2 BHK',
        title: '2 BHK · Type A',
        possession: 'Possession Dec 2027',
        sqft: 1180,
        priceDisplay: '₹1.12 Cr',
        image: IMAGES.resPlan1,
      },
      {
        id: 'fp-2b',
        group: '2 BHK',
        title: '2 BHK · Type B',
        possession: 'Possession Dec 2027',
        sqft: 1340,
        priceDisplay: '₹1.27 Cr',
        image: IMAGES.resPlan1,
      },
      {
        id: 'fp-3a',
        group: '3 BHK',
        title: '3 BHK · Corner',
        possession: 'Possession Jun 2028',
        sqft: 1680,
        priceDisplay: '₹1.59 Cr',
        image: IMAGES.resPlan1,
      },
      {
        id: 'fp-3s',
        group: '3 BHK + Study',
        title: '3 BHK + Study · Terrace',
        possession: 'Possession Jun 2028',
        sqft: 1890,
        priceDisplay: '₹1.68 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Tower A',
        status: 'New launch',
        completion: 'Dec 2027',
        phaseNote: 'Phase 1 · 32 floors',
        progress: 38,
        rera: 'PR/GJ/GIFT/RAA14021',
        milestone: 'Podium slab complete',
      },
      {
        name: 'Tower B',
        status: 'New launch',
        completion: 'Jun 2028',
        phaseNote: 'Phase 2 · 32 floors',
        progress: 15,
        rera: 'PR/GJ/GIFT/RAA14022',
        milestone: 'Foundation complete',
      },
    ],
    amenities: [
      'Lap pool',
      'Gymnasium',
      'Clubhouse',
      'EV charging',
      '24x7 security',
      'Podium deck',
      'Covered parking',
      'Power backup',
    ],
    specs: [
      {
        title: 'Flooring',
        summary: 'Vitrified tiles in living; engineered wood in master',
        detail:
          '800×800 mm vitrified tiles in living and dining; anti-skid ceramic tiles in balconies and utility areas.',
      },
      {
        title: 'Kitchen & bath',
        summary: 'Granite counter, concealed plumbing, CP fittings',
        detail:
          'Provision for piped gas, water purifier point, and exhaust fan in kitchen and all bathrooms.',
      },
    ],
    landmarks: [
      { name: 'GIFT City Metro Station', category: 'Transit', distance: '0.6 km' },
      { name: 'Grand Mercure Hotel', category: 'Hospitality', distance: '0.8 km' },
      { name: 'GIFT International School', category: 'Education', distance: '1.1 km' },
      { name: 'Apollo Clinic GIFT', category: 'Healthcare', distance: '1.4 km' },
    ],
    faqs: [
      {
        q: 'What configurations are available in Sobha Dream Heights?',
        a: '2 BHK and 3 BHK apartments ranging from 1,180 sq ft to 1,890 sq ft in Block 41, Zone 4.',
      },
      {
        q: 'What is the expected possession timeline?',
        a: 'Tower A is scheduled for December 2027 and Tower B for June 2028 as per RERA filings.',
      },
      {
        q: 'Are bank loans approved for this project?',
        a: 'APF approvals are in place with SBI, HDFC Bank, and ICICI Bank.',
      },
      {
        q: 'Is district cooling available in all apartments?',
        a: 'Yes, every apartment is pre-piped to GIFT City central district cooling infrastructure.',
      },
    ],
    mapPos: { top: '16%', left: '14%' },
  },
  {
    id: 'gift-one-tower',
    slug: 'gift-one-tower',
    name: 'Gift One Tower',
    monogram: 'GO',
    developerId: 'savvy',
    developerName: 'Savvy Infrastructures',
    developerMonogram: 'SI',
    category: 'commercial',
    transactions: ['buy', 'lease'],
    propertyType: 'Office',
    bhkOptions: ['Office'],
    block: 'Block 14',
    zoneLabel: 'Zone 1',
    zoneType: 'SEZ',
    status: 'Ready to move',
    badge: 'Featured',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/CAA08112',
    permitId: 'GIFT/UD/19/104',
    priceDisplay: '₹1.14 Cr - ₹8.07 Cr',
    priceShort: '₹9,500/sf',
    priceMinLakhs: 114,
    priceMaxLakhs: 807,
    rateSqft: 9500,
    rateDisplay: '₹9,500 /sq ft',
    sqftMin: 1200,
    sqftMax: 8500,
    sizeDisplay: '1,200 - 8,500 sq ft',
    possessionDate: 'Ready to move',
    launchDate: 'Mar 2018',
    updatedAgo: 'Updated 4d ago',
    enquiryNotice: '9 corporate enquiries this week',
    photoCount: 8,
    heroImage: IMAGES.commTower1,
    gallery: [
      IMAGES.commTower1,
      IMAGES.commTower2,
      IMAGES.commTower3,
      IMAGES.sitePlan1,
    ],
    configSummary: 'Offices',
    summaryLine: 'Commercial Offices in Block 14, Zone 1 · Buy / Lease',
    unitsTotal: '180 suites',
    projectArea: '1.8 Acres',
    towersCount: '1 Tower',
    floorsCount: '28 Floors',
    densityText: 'Flagship IFSC office tower with 12 high-speed lifts',
    emiHeadline: 'Lease starts from ₹72 /sq ft/month',
    emiSubline: 'Warm-shell and fitted-out floor plates available',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'Direct access to IFSC SEZ Gate 1 in Block 14',
      'LEED Gold certified glass curtain facade',
      'District cooling and automated waste collection',
      '28 floors with dual-power redundancy',
    ],
    units: [
      {
        id: 'go-suite',
        label: 'SEZ Office Suite',
        shortLabel: 'Office',
        tag: 'Buy / Lease',
        sqftMin: 1200,
        sqftMax: 2800,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.14 Cr - ₹2.66 Cr',
        rateSqft: 9500,
      },
      {
        id: 'go-plate',
        label: 'Half Floor Plate',
        shortLabel: 'Floor Plate',
        tag: 'Buy / Lease',
        sqftMin: 4500,
        sqftMax: 8500,
        areaBasis: 'Super built-up',
        priceDisplay: '₹4.27 Cr - ₹8.07 Cr',
        rateSqft: 9500,
      },
    ],
    floorPlans: [
      {
        id: 'go-fp-1',
        group: 'Office',
        title: 'Typical SEZ Suite',
        possession: 'Ready to move',
        sqft: 1850,
        priceDisplay: '₹1.76 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Gift One Tower',
        status: 'Ready to move',
        completion: 'Completed',
        phaseNote: '28 floors · IFSC SEZ',
        progress: 100,
        rera: 'PR/GJ/GIFT/CAA08112',
        milestone: 'BU permission received',
      },
    ],
    amenities: ['Covered parking', 'Power backup', '24x7 security', 'EV charging'],
    specs: [
      {
        title: 'MEP & cooling',
        summary: 'Centralised district cooling & 100% DG backup',
        detail:
          'Dedicated fiber backbone, twin power feeders, and energy-efficient chilled water HVAC.',
      },
    ],
    landmarks: [
      { name: 'IFSC Authority HQ', category: 'Business', distance: '0.2 km' },
      { name: 'GIFT City Metro Station', category: 'Transit', distance: '0.5 km' },
      { name: 'Grand Mercure Hotel', category: 'Hospitality', distance: '0.4 km' },
    ],
    faqs: [
      {
        q: 'Is Gift One Tower inside the SEZ processing zone?',
        a: 'Yes, it sits in Block 14, Zone 1 with IFSC SEZ allotment approvals.',
      },
      {
        q: 'Are fitted offices available on lease?',
        a: 'Select plug-and-play suites from 1,200 sq ft are available immediately.',
      },
    ],
    mapPos: { top: '34%', left: '58%' },
  },
  {
    id: 'shilp-centrica',
    slug: 'shilp-centrica',
    name: 'Shilp Centrica',
    monogram: 'SC',
    developerId: 'shilp',
    developerName: 'Shilp Group',
    developerMonogram: 'SG',
    category: 'commercial',
    transactions: ['buy', 'lease'],
    propertyType: 'Office',
    bhkOptions: ['Office'],
    block: 'Block 53',
    zoneLabel: 'Zone 5',
    zoneType: 'Unconfirmed',
    zoneNote:
      'Zone status pending final allotment verification. Source: Developer brochure (12 Nov 2026).',
    status: 'New launch',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/CAA15088',
    permitId: 'GIFT/UD/26/221',
    priceDisplay: '₹71.76 Lac - ₹2.21 Cr',
    priceShort: '₹9,200/sf',
    priceMinLakhs: 72,
    priceMaxLakhs: 221,
    rateSqft: 9200,
    rateDisplay: '₹9,200 /sq ft',
    sqftMin: 780,
    sqftMax: 2400,
    sizeDisplay: '780 - 2,400 sq ft',
    possessionDate: 'Jun 2028',
    launchDate: 'Oct 2025',
    updatedAgo: 'Updated 6d ago',
    photoCount: 6,
    heroImage: IMAGES.commTower3,
    gallery: [IMAGES.commTower3, IMAGES.commTower1, IMAGES.sitePlan1],
    configSummary: 'Offices',
    summaryLine: 'Commercial Suites in Block 53 · Buy',
    unitsTotal: '210 suites',
    projectArea: '1.1 Acres',
    towersCount: '1 Tower',
    floorsCount: '22 Floors',
    densityText: 'Boutique office suites overlooking Central Park spine',
    emiHeadline: 'EMI starts from ₹46.20 K/month',
    emiSubline: 'Flexible construction-linked plan available',
    advisorName: 'Rohan Kulkarni',
    advisorMonogram: 'RK',
    advisorPhoneMasked: '+91 98••• ••410',
    highlights: [
      'Column-free corner suites in Block 53',
      'Sky lounge and business conference deck',
      'Triple-height arrival lobby with concierge',
    ],
    units: [
      {
        id: 'sc-off',
        label: 'Boutique Office Suite',
        shortLabel: 'Office',
        tag: 'New booking',
        sqftMin: 780,
        sqftMax: 2400,
        areaBasis: 'Super built-up',
        priceDisplay: '₹71.76 Lac - ₹2.21 Cr',
        rateSqft: 9200,
      },
    ],
    floorPlans: [
      {
        id: 'sc-fp-1',
        group: 'Office',
        title: 'Suite A · 780 sq ft',
        possession: 'Possession Jun 2028',
        sqft: 780,
        priceDisplay: '₹71.76 Lac',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Shilp Centrica',
        status: 'New launch',
        completion: 'Jun 2028',
        phaseNote: '22 floors',
        progress: 22,
        rera: 'PR/GJ/GIFT/CAA15088',
        milestone: 'Excavation & piling',
      },
    ],
    amenities: ['Covered parking', 'Power backup', '24x7 security'],
    specs: [
      {
        title: 'Structure',
        summary: 'Earthquake-resistant RCC frame with DGU facade',
        detail: 'Low-E glass curtain wall reducing solar heat gain across all east-west elevations.',
      },
    ],
    landmarks: [
      { name: 'Central Park Promenade', category: 'Lifestyle', distance: '0.3 km' },
      { name: 'GIFT City Club', category: 'Hospitality', distance: '0.9 km' },
    ],
    faqs: [
      {
        q: 'Is the zone classification confirmed as DTA or SEZ?',
        a: 'Zone status is pending final allotment verification based on the Nov 2026 developer brochure.',
      },
    ],
    mapPos: { top: '52%', left: '72%' },
  },
  {
    id: 'the-address',
    slug: 'the-address',
    name: 'The Address',
    monogram: 'TA',
    developerId: 'bakeri',
    developerName: 'Bakeri Group',
    developerMonogram: 'BK',
    category: 'residential',
    transactions: ['buy', 'rent'],
    propertyType: 'Penthouse',
    bhkOptions: ['2 BHK', '3 BHK', '4 BHK'],
    block: 'Block 53',
    zoneLabel: 'Zone 5',
    zoneType: 'DTA',
    status: 'Under construction',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA12904',
    permitId: 'GIFT/UD/24/309',
    priceDisplay: '₹94.50 Lac - ₹1.45 Cr',
    priceShort: '₹94.5 L',
    priceMinLakhs: 94.5,
    priceMaxLakhs: 145,
    priceOnRequest: true,
    rateSqft: 9100,
    rateDisplay: '₹9,100 /sq ft',
    sqftMin: 1100,
    sqftMax: 3420,
    sizeDisplay: '3,420 sq ft',
    possessionDate: 'Mar 2028',
    launchDate: 'Jan 2025',
    updatedAgo: 'Updated 1w ago',
    photoCount: 9,
    heroImage: IMAGES.resTower2,
    gallery: [IMAGES.resTower2, IMAGES.resInterior1, IMAGES.resAmenity1],
    configSummary: '2, 3 BHK',
    summaryLine: '4 BHK Penthouses in Block 53, Zone 5',
    unitsTotal: '264 units',
    projectArea: '1.9 Acres',
    towersCount: '2 Towers',
    floorsCount: '29 Floors',
    densityText: '138 units per acre with sky decks',
    emiHeadline: 'Custom payment plans on request',
    emiSubline: 'Direct developer desk pricing for penthouse floors',
    advisorName: 'Rohan Kulkarni',
    advisorMonogram: 'RK',
    advisorPhoneMasked: '+91 98••• ••410',
    highlights: [
      'Private elevator foyers for 4 BHK penthouse residences',
      'Panoramic riverfront & skyline views from Block 53',
      'Walking distance to international school corridor',
    ],
    units: [
      {
        id: 'ta-2',
        label: '2 BHK Residence',
        shortLabel: '2 BHK',
        tag: 'Under construction',
        sqftMin: 1100,
        sqftMax: 1220,
        areaBasis: 'Super built-up',
        priceDisplay: '₹94.50 Lac',
        rateSqft: 8600,
      },
      {
        id: 'ta-4p',
        label: '4 BHK Penthouse',
        shortLabel: '4 BHK',
        tag: 'Price on request',
        sqftMin: 3420,
        sqftMax: 3420,
        areaBasis: 'Carpet area',
        priceDisplay: 'Price on request',
        rateSqft: 9100,
      },
    ],
    floorPlans: [
      {
        id: 'ta-fp-1',
        group: '4 BHK',
        title: '4 BHK Penthouse Deck',
        possession: 'Possession Mar 2028',
        sqft: 3420,
        priceDisplay: 'On request',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'East Wing',
        status: 'Under construction',
        completion: 'Mar 2028',
        phaseNote: '29 floors',
        progress: 48,
        rera: 'PR/GJ/GIFT/RAA12904',
        milestone: '14th floor slab complete',
      },
    ],
    amenities: ['Lap pool', 'Gymnasium', 'Clubhouse', 'Podium deck', 'Covered parking'],
    specs: [
      {
        title: 'Interiors',
        summary: 'Italian marble flooring in living & dining',
        detail: 'Concealed VRV air conditioning provision and double-glazed aluminum windows.',
      },
    ],
    landmarks: [
      { name: 'GIFT International School', category: 'Education', distance: '0.5 km' },
      { name: 'Sabarmati Riverfront Spine', category: 'Leisure', distance: '0.7 km' },
    ],
    faqs: [
      {
        q: 'Why do penthouse units show Price on request?',
        a: 'Floor-rise and terrace customization pricing is shared directly by the advisor desk.',
      },
    ],
    mapPos: { top: '70%', left: '56%' },
  },
  {
    id: 'shilp-north-sky',
    slug: 'shilp-north-sky',
    name: 'Shilp North Sky',
    monogram: 'SN',
    developerId: 'shilp',
    developerName: 'Shilp Group',
    developerMonogram: 'SG',
    category: 'residential',
    transactions: ['buy', 'rent'],
    propertyType: 'Apartment',
    bhkOptions: ['2 BHK', '3 BHK'],
    block: 'Block 38',
    zoneLabel: 'Zone 3',
    zoneType: 'DTA',
    status: 'Ready to move',
    badge: 'Ready to move',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA11450',
    permitId: 'GIFT/UD/22/189',
    priceDisplay: '₹86.40 Lac - ₹1.24 Cr',
    priceShort: '₹86.4 L',
    priceMinLakhs: 86.4,
    priceMaxLakhs: 124,
    rateSqft: 8200,
    rateDisplay: '₹8,200 /sq ft',
    sqftMin: 1054,
    sqftMax: 1512,
    sizeDisplay: '1,054 - 1,512 sq ft',
    possessionDate: 'Ready to move',
    launchDate: 'Jun 2022',
    updatedAgo: 'Updated 3d ago',
    photoCount: 0,
    noPhotos: true,
    heroImage: IMAGES.resTower3,
    gallery: [IMAGES.resTower3, IMAGES.resInterior1, IMAGES.resAmenity1],
    configSummary: '2, 3 BHK',
    summaryLine: '2, 3 BHK Apartments in Block 38, Zone 3',
    unitsTotal: '310 units',
    projectArea: '2.0 Acres',
    towersCount: '2 Towers',
    floorsCount: '25 Floors',
    densityText: '155 units per acre, immediate possession',
    emiHeadline: 'EMI starts at ₹22.30 K/month',
    emiSubline: 'Zero GST on ready-to-move OC units',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'Immediate possession with Occupancy Certificate received',
      'Zero GST benefit applicable on select inventory',
      'Ready clubhouse and landscaped central lawn',
    ],
    units: [
      {
        id: 'sns-2',
        label: '2 BHK Ready Home',
        shortLabel: '2 BHK',
        tag: 'Ready to move',
        sqftMin: 1054,
        sqftMax: 1120,
        areaBasis: 'Super built-up',
        priceDisplay: '₹86.40 Lac',
        rateSqft: 8200,
      },
      {
        id: 'sns-3',
        label: '3 BHK Ready Home',
        shortLabel: '3 BHK',
        tag: 'Ready to move',
        sqftMin: 1450,
        sqftMax: 1512,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.24 Cr',
        rateSqft: 8200,
      },
    ],
    floorPlans: [
      {
        id: 'sns-fp-1',
        group: '2 BHK',
        title: '2 BHK Classic',
        possession: 'Ready to move',
        sqft: 1054,
        priceDisplay: '₹86.40 Lac',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Tower North',
        status: 'Ready to move',
        completion: 'Completed',
        phaseNote: '25 floors',
        progress: 100,
        rera: 'PR/GJ/GIFT/RAA11450',
        milestone: 'Handover in progress',
      },
    ],
    amenities: ['Gymnasium', 'Clubhouse', '24x7 security', 'Covered parking', 'Power backup'],
    specs: [
      {
        title: 'Finishing',
        summary: 'Vitrified flooring and modular kitchen platform',
        detail: 'Ready utility connection with piped gas and district cooling.',
      },
    ],
    landmarks: [
      { name: 'Block 38 Plaza', category: 'Retail', distance: '0.2 km' },
      { name: 'Apollo Clinic GIFT', category: 'Healthcare', distance: '1.0 km' },
    ],
    faqs: [
      {
        q: 'Are units ready for immediate move-in?',
        a: 'Yes, OC is received and handover is active for both towers.',
      },
    ],
    mapPos: { top: '58%', left: '16%' },
  },
  {
    id: 'sobha-elysia',
    slug: 'sobha-elysia',
    name: 'Sobha Elysia',
    monogram: 'SE',
    developerId: 'sobha',
    developerName: 'Sobha Limited',
    developerMonogram: 'SL',
    category: 'residential',
    transactions: ['buy'],
    propertyType: 'Apartment',
    bhkOptions: ['3 BHK', '4 BHK'],
    block: 'Block 41',
    zoneLabel: 'Zone 4',
    zoneType: 'DTA',
    status: 'New launch',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA14810',
    permitId: 'GIFT/UD/26/108',
    priceDisplay: '₹1.48 Cr - ₹2.35 Cr',
    priceShort: '₹1.48 Cr',
    priceMinLakhs: 148,
    priceMaxLakhs: 235,
    rateSqft: 9400,
    rateDisplay: '₹9,400 /sq ft',
    sqftMin: 1575,
    sqftMax: 2500,
    sizeDisplay: '1,575 - 2,500 sq ft',
    possessionDate: 'Jun 2028',
    launchDate: 'Jan 2026',
    updatedAgo: 'Updated 1d ago',
    photoCount: 11,
    heroImage: IMAGES.resTower2,
    gallery: [IMAGES.resTower2, IMAGES.resTower1, IMAGES.resInterior1, IMAGES.resAmenity1],
    configSummary: '3, 4 BHK',
    summaryLine: '3, 4 BHK Apartments in Block 41, Zone 4',
    unitsTotal: '320 units',
    projectArea: '2.6 Acres',
    towersCount: '2 Towers',
    floorsCount: '38 Floors',
    densityText: 'Low-density twin towers with sky club',
    emiHeadline: 'EMI starts at ₹38.20 K/month',
    emiSubline: '20 years tenure · 8.50% p.a. indicative rate',
    advisorName: 'Rohan Kulkarni',
    advisorMonogram: 'RK',
    advisorPhoneMasked: '+91 98••• ••410',
    highlights: [
      '38-storey signature facade in Block 41',
      'Private balcony decks overlooking green belt',
      'Clubhouse spread across 22,000 sq ft',
    ],
    units: [
      {
        id: 'se-3',
        label: '3 BHK Residence',
        shortLabel: '3 BHK',
        tag: 'New launch',
        sqftMin: 1575,
        sqftMax: 1850,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.48 Cr - ₹1.74 Cr',
        rateSqft: 9400,
      },
      {
        id: 'se-4',
        label: '4 BHK Luxury',
        shortLabel: '4 BHK',
        tag: 'New launch',
        sqftMin: 2240,
        sqftMax: 2500,
        areaBasis: 'Super built-up',
        priceDisplay: '₹2.10 Cr - ₹2.35 Cr',
        rateSqft: 9400,
      },
    ],
    floorPlans: [
      {
        id: 'se-fp-1',
        group: '3 BHK',
        title: '3 BHK Elysia',
        possession: 'Possession Jun 2028',
        sqft: 1575,
        priceDisplay: '₹1.48 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Tower 1',
        status: 'New launch',
        completion: 'Jun 2028',
        phaseNote: '38 floors',
        progress: 20,
        rera: 'PR/GJ/GIFT/RAA14810',
        milestone: 'Foundation raft ongoing',
      },
    ],
    amenities: ['Lap pool', 'Gymnasium', 'Clubhouse', 'EV charging', 'Podium deck'],
    specs: [
      {
        title: 'Facade',
        summary: 'Acoustic double-glazed floor-to-ceiling windows',
        detail: 'Designed for energy savings with integrated district cooling.',
      },
    ],
    landmarks: [
      { name: 'GIFT City Metro Station', category: 'Transit', distance: '0.7 km' },
    ],
    faqs: [
      {
        q: 'What makes Sobha Elysia different from Dream Heights?',
        a: 'Elysia focuses on larger 3 and 4 BHK layouts with taller 38-storey towers.',
      },
    ],
    mapPos: { top: '24%', left: '34%' },
  },
  {
    id: 'sobha-avalon',
    slug: 'sobha-avalon',
    name: 'Sobha Avalon',
    monogram: 'SA',
    developerId: 'sobha',
    developerName: 'Sobha Limited',
    developerMonogram: 'SL',
    category: 'residential',
    transactions: ['buy', 'rent'],
    propertyType: 'Apartment',
    bhkOptions: ['2 BHK', '3 BHK'],
    block: 'Block 45',
    zoneLabel: 'Zone 4',
    zoneType: 'DTA',
    status: 'Ready to move',
    badge: 'Ready to move',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA09215',
    permitId: 'GIFT/UD/21/094',
    priceDisplay: '₹1.25 Cr - ₹1.85 Cr',
    priceShort: '₹1.25 Cr',
    priceMinLakhs: 125,
    priceMaxLakhs: 185,
    rateSqft: 8400,
    rateDisplay: '₹8,400 /sq ft',
    sqftMin: 1488,
    sqftMax: 2202,
    sizeDisplay: '1,488 - 2,202 sq ft',
    possessionDate: 'Ready to move',
    launchDate: 'Feb 2021',
    updatedAgo: 'Updated 5d ago',
    photoCount: 10,
    heroImage: IMAGES.resTower3,
    gallery: [IMAGES.resTower3, IMAGES.resAmenity1, IMAGES.resInterior1],
    configSummary: '2, 3 BHK',
    summaryLine: '2, 3 BHK · Block 45, Zone 4',
    unitsTotal: '276 units',
    projectArea: '1.8 Acres',
    towersCount: '2 Towers',
    floorsCount: '28 Floors',
    densityText: 'Established community in Block 45',
    emiHeadline: 'EMI starts at ₹32.40 K/month',
    emiSubline: 'Ready for immediate occupation',
    advisorName: 'Rohan Kulkarni',
    advisorMonogram: 'RK',
    advisorPhoneMasked: '+91 98••• ••410',
    highlights: [
      'Fully operational clubhouse and heated lap pool',
      'Active residents association in Block 45',
    ],
    units: [
      {
        id: 'sa-2',
        label: '2 BHK Ready',
        shortLabel: '2 BHK',
        tag: 'Ready to move',
        sqftMin: 1488,
        sqftMax: 1488,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.25 Cr',
        rateSqft: 8400,
      },
    ],
    floorPlans: [
      {
        id: 'sa-fp-1',
        group: '2 BHK',
        title: '2 BHK Avalon',
        possession: 'Ready to move',
        sqft: 1488,
        priceDisplay: '₹1.25 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Tower A & B',
        status: 'Ready to move',
        completion: 'Completed',
        phaseNote: '28 floors',
        progress: 100,
        rera: 'PR/GJ/GIFT/RAA09215',
        milestone: '100% complete',
      },
    ],
    amenities: ['Lap pool', 'Gymnasium', 'Clubhouse', '24x7 security', 'Covered parking'],
    specs: [
      {
        title: 'Flooring',
        summary: 'Premium vitrified tiles throughout',
        detail: 'Anti-skid balcony flooring and weatherproof exterior paint.',
      },
    ],
    landmarks: [
      { name: 'GIFT International School', category: 'Education', distance: '0.8 km' },
    ],
    faqs: [
      {
        q: 'Is resale or rental available?',
        a: 'Both developer ready stock and verified rentals are available through the advisor desk.',
      },
    ],
    mapPos: { top: '44%', left: '26%' },
  },
  {
    id: 'nila-vida',
    slug: 'nila-vida',
    name: 'Nila Vida',
    monogram: 'NV',
    developerId: 'nila',
    developerName: 'Nila Infrastructures',
    developerMonogram: 'NI',
    category: 'residential',
    transactions: ['buy', 'rent'],
    propertyType: 'Apartment',
    bhkOptions: ['1 BHK', '2 BHK'],
    block: 'Block 45',
    zoneLabel: 'Zone 4',
    zoneType: 'DTA',
    status: 'Under construction',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/RAA13602',
    permitId: 'GIFT/UD/25/112',
    priceDisplay: '₹78.00 Lac - ₹1.05 Cr',
    priceShort: '₹78.0 L',
    priceMinLakhs: 78,
    priceMaxLakhs: 105,
    rateSqft: 8300,
    rateDisplay: '₹8,300 /sq ft',
    sqftMin: 940,
    sqftMax: 1265,
    sizeDisplay: '940 - 1,265 sq ft',
    possessionDate: 'Sep 2027',
    launchDate: 'Apr 2025',
    updatedAgo: 'Updated 3d ago',
    photoCount: 7,
    heroImage: IMAGES.resTower2,
    gallery: [IMAGES.resTower2, IMAGES.resInterior1],
    configSummary: '2 BHK',
    summaryLine: '2 BHK Smart Homes in Block 45, Zone 4',
    unitsTotal: '240 units',
    projectArea: '1.3 Acres',
    towersCount: '1 Tower',
    floorsCount: '24 Floors',
    densityText: 'Smart compact homes for GIFT professionals',
    emiHeadline: 'EMI starts at ₹20.15 K/month',
    emiSubline: '20 years tenure · 8.50% p.a. indicative rate',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'Walk-to-work address adjacent to Block 41',
      'Rooftop jogging loop and coworking lounge',
    ],
    units: [
      {
        id: 'nv-2',
        label: '2 BHK Smart Home',
        shortLabel: '2 BHK',
        tag: 'New booking',
        sqftMin: 940,
        sqftMax: 1265,
        areaBasis: 'Super built-up',
        priceDisplay: '₹78.00 Lac - ₹1.05 Cr',
        rateSqft: 8300,
      },
    ],
    floorPlans: [
      {
        id: 'nv-fp-1',
        group: '2 BHK',
        title: '2 BHK Vida',
        possession: 'Possession Sep 2027',
        sqft: 940,
        priceDisplay: '₹78.00 Lac',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Tower Vida',
        status: 'Under construction',
        completion: 'Sep 2027',
        phaseNote: '24 floors',
        progress: 55,
        rera: 'PR/GJ/GIFT/RAA13602',
        milestone: '16th floor slab in progress',
      },
    ],
    amenities: ['Gymnasium', 'EV charging', '24x7 security', 'Power backup'],
    specs: [
      {
        title: 'Efficiency',
        summary: 'Zero-wastage compact layout with utility balcony',
        detail: 'Pre-fitted smart lock and district cooling thermostat.',
      },
    ],
    landmarks: [
      { name: 'GIFT City Metro Station', category: 'Transit', distance: '0.9 km' },
    ],
    faqs: [
      {
        q: 'Is Nila Vida suited for rental yield?',
        a: 'Yes, compact 2 BHK units attract consistent executive tenant demand.',
      },
    ],
    mapPos: { top: '48%', left: '42%' },
  },
  {
    id: 'brigade-ifc',
    slug: 'brigade-ifc',
    name: 'Brigade IFC',
    monogram: 'BI',
    developerId: 'brigade',
    developerName: 'Brigade Group',
    developerMonogram: 'BG',
    category: 'commercial',
    transactions: ['buy', 'lease'],
    propertyType: 'Office',
    bhkOptions: ['Office'],
    block: 'Block 53',
    zoneLabel: 'Zone 5',
    zoneType: 'DTA',
    status: 'Ready to move',
    badge: 'Featured',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/CAA09401',
    permitId: 'GIFT/UD/20/302',
    priceDisplay: '₹98.80 Lac - ₹6.45 Cr',
    priceShort: '₹10,400/sf',
    priceMinLakhs: 98.8,
    priceMaxLakhs: 645,
    rateSqft: 10400,
    rateDisplay: '₹10,400 /sq ft',
    sqftMin: 950,
    sqftMax: 6200,
    sizeDisplay: '950 - 6,200 sq ft',
    possessionDate: 'Ready to move',
    launchDate: 'May 2019',
    updatedAgo: 'Updated 2d ago',
    photoCount: 9,
    heroImage: IMAGES.commTower2,
    gallery: [IMAGES.commTower2, IMAGES.commTower1, IMAGES.sitePlan1],
    configSummary: 'Offices',
    summaryLine: 'DTA Offices in Block 53, Zone 5 · Buy / Lease',
    unitsTotal: '140 offices',
    projectArea: '1.5 Acres',
    towersCount: '1 Tower',
    floorsCount: '14 Floors',
    densityText: 'Grade-A DTA corporate tower near riverfront',
    emiHeadline: 'Lease starts from ₹78 /sq ft/month',
    emiSubline: 'Domestic Tariff Area — open to all Indian businesses',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'DTA zoning ideal for domestic corporate headquarters',
      'Direct access to riverfront arterial road',
      'Ground-floor retail arcade and banking lounge',
    ],
    units: [
      {
        id: 'bi-off',
        label: 'DTA Office Space',
        shortLabel: 'Office',
        tag: 'Buy / Lease',
        sqftMin: 950,
        sqftMax: 6200,
        areaBasis: 'Super built-up',
        priceDisplay: '₹98.80 Lac - ₹6.45 Cr',
        rateSqft: 10400,
      },
    ],
    floorPlans: [
      {
        id: 'bi-fp-1',
        group: 'Office',
        title: 'DTA Corner Plate',
        possession: 'Ready to move',
        sqft: 2150,
        priceDisplay: '₹2.24 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Brigade IFC',
        status: 'Ready to move',
        completion: 'Completed',
        phaseNote: '14 floors · DTA',
        progress: 100,
        rera: 'PR/GJ/GIFT/CAA09401',
        milestone: 'Operational',
      },
    ],
    amenities: ['Covered parking', 'Power backup', '24x7 security', 'EV charging'],
    specs: [
      {
        title: 'Building systems',
        summary: 'BMS-monitored HVAC and automated parking',
        detail: 'Triple-level basement parking with EV charging stations.',
      },
    ],
    landmarks: [
      { name: 'GIFT City Club', category: 'Hospitality', distance: '0.6 km' },
    ],
    faqs: [
      {
        q: 'Can non-SEZ companies occupy Brigade IFC?',
        a: 'Yes, it lies in the DTA zone and welcomes domestic corporate offices.',
      },
    ],
    mapPos: { top: '62%', left: '66%' },
  },
  {
    id: 'pragya-accelerator',
    slug: 'pragya-accelerator',
    name: 'Pragya Accelerator',
    monogram: 'PA',
    developerId: 'savvy',
    developerName: 'Savvy Infrastructures',
    developerMonogram: 'SI',
    category: 'commercial',
    transactions: ['buy', 'lease'],
    propertyType: 'Office',
    bhkOptions: ['Office'],
    block: 'Block 14',
    zoneLabel: 'Zone 1',
    zoneType: 'SEZ',
    status: 'Ready to move',
    badge: 'Ready to move',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/CAA07932',
    permitId: 'GIFT/UD/18/219',
    priceDisplay: '₹72.00 Lac - ₹2.10 Cr',
    priceShort: '₹72.0 L',
    priceMinLakhs: 72,
    priceMaxLakhs: 210,
    rateSqft: 9000,
    rateDisplay: '₹9,000 /sq ft',
    sqftMin: 800,
    sqftMax: 2330,
    sizeDisplay: '800 - 2,330 sq ft',
    possessionDate: 'Ready to move',
    launchDate: 'Nov 2017',
    updatedAgo: 'Updated 2d ago',
    photoCount: 6,
    heroImage: IMAGES.commTower3,
    gallery: [IMAGES.commTower3, IMAGES.commTower1],
    configSummary: 'Offices',
    summaryLine: 'by Savvy Infrastructures · Offices',
    unitsTotal: '96 suites',
    projectArea: '0.9 Acres',
    towersCount: '1 Tower',
    floorsCount: '16 Floors',
    densityText: 'Fintech & startup accelerator suites inside SEZ',
    emiHeadline: 'Lease starts from ₹68 /sq ft/month',
    emiSubline: 'Plug-and-play fintech pods available',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'Home to 40+ fintech and IFSC advisory firms',
      'Shared boardrooms and auditorium access',
    ],
    units: [
      {
        id: 'pa-pod',
        label: 'Fintech Suite',
        shortLabel: 'Office',
        tag: 'Ready to move',
        sqftMin: 800,
        sqftMax: 2330,
        areaBasis: 'Super built-up',
        priceDisplay: '₹72.00 Lac - ₹2.10 Cr',
        rateSqft: 9000,
      },
    ],
    floorPlans: [
      {
        id: 'pa-fp-1',
        group: 'Office',
        title: 'Accelerator Pod',
        possession: 'Ready to move',
        sqft: 800,
        priceDisplay: '₹72.00 Lac',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Pragya Tower',
        status: 'Ready to move',
        completion: 'Completed',
        phaseNote: '16 floors · SEZ',
        progress: 100,
        rera: 'PR/GJ/GIFT/CAA07932',
        milestone: 'Operational',
      },
    ],
    amenities: ['Covered parking', 'Power backup', '24x7 security'],
    specs: [
      {
        title: 'Connectivity',
        summary: 'Dual-provider leased line fiber ready',
        detail: 'Built for trading desks and financial services uptime requirements.',
      },
    ],
    landmarks: [
      { name: 'Gift One Tower', category: 'Business', distance: '0.2 km' },
    ],
    faqs: [
      {
        q: 'Are smaller suites available for IFSC startups?',
        a: 'Yes, suites start from 800 sq ft with immediate lease options.',
      },
    ],
    mapPos: { top: '28%', left: '72%' },
  },
  {
    id: 'signature-tower',
    slug: 'signature-tower',
    name: 'Signature Tower',
    monogram: 'ST',
    developerId: 'savvy',
    developerName: 'Savvy Infrastructures',
    developerMonogram: 'SI',
    category: 'commercial',
    transactions: ['buy', 'lease'],
    propertyType: 'Office',
    bhkOptions: ['Office'],
    block: 'Block 12',
    zoneLabel: 'Zone 1',
    zoneType: 'SEZ',
    status: 'New launch',
    badge: 'New launch',
    reraRegistered: true,
    reraId: 'PR/GJ/GANDHINAGAR/GIFT/CAA14412',
    permitId: 'GIFT/UD/25/508',
    priceDisplay: '₹1.30 Cr - ₹4.90 Cr',
    priceShort: '₹1.30 Cr',
    priceMinLakhs: 130,
    priceMaxLakhs: 490,
    rateSqft: 9800,
    rateDisplay: '₹9,800 /sq ft',
    sqftMin: 1325,
    sqftMax: 5000,
    sizeDisplay: '1,325 - 5,000 sq ft',
    possessionDate: 'Dec 2027',
    launchDate: 'Sep 2025',
    updatedAgo: 'Updated 3d ago',
    photoCount: 8,
    heroImage: IMAGES.commTower2,
    gallery: [IMAGES.commTower2, IMAGES.commTower3, IMAGES.sitePlan1],
    configSummary: 'SEZ Offices',
    summaryLine: 'SEZ Offices · Block 12 · Dec 2027',
    unitsTotal: '160 suites',
    projectArea: '1.6 Acres',
    towersCount: '1 Tower',
    floorsCount: '34 Floors',
    densityText: 'Next-gen Grade-A SEZ tower in Block 12',
    emiHeadline: 'EMI starts from ₹68.40 K/month',
    emiSubline: 'Pre-launch corporate floor plate pricing',
    advisorName: 'Meera Deshmukh',
    advisorMonogram: 'MD',
    advisorPhoneMasked: '+91 98••• ••205',
    highlights: [
      'Direct skybridge link to SEZ transit concourse',
      'IGBC Platinum targeted sustainability design',
    ],
    units: [
      {
        id: 'st-off',
        label: 'SEZ Executive Floor',
        shortLabel: 'Office',
        tag: 'New launch',
        sqftMin: 1325,
        sqftMax: 5000,
        areaBasis: 'Super built-up',
        priceDisplay: '₹1.30 Cr - ₹4.90 Cr',
        rateSqft: 9800,
      },
    ],
    floorPlans: [
      {
        id: 'st-fp-1',
        group: 'Office',
        title: 'SEZ Executive Suite',
        possession: 'Possession Dec 2027',
        sqft: 1325,
        priceDisplay: '₹1.30 Cr',
        image: IMAGES.resPlan1,
      },
    ],
    towers: [
      {
        name: 'Signature Tower',
        status: 'New launch',
        completion: 'Dec 2027',
        phaseNote: '34 floors · SEZ',
        progress: 31,
        rera: 'PR/GJ/GIFT/CAA14412',
        milestone: 'Podium framing ongoing',
      },
    ],
    amenities: ['Covered parking', 'Power backup', 'EV charging', '24x7 security'],
    specs: [
      {
        title: 'Design',
        summary: '4.1 m floor-to-floor height with raised flooring',
        detail: 'Built for international banking desks and data rooms.',
      },
    ],
    landmarks: [
      { name: 'SEZ Gate 2', category: 'Transit', distance: '0.3 km' },
    ],
    faqs: [
      {
        q: 'When is handover planned?',
        a: 'December 2027 as filed under Gujarat RERA.',
      },
    ],
    mapPos: { top: '20%', left: '46%' },
  },
];

export function formatArea(sqft: number, unit: AreaUnit): string {
  if (unit === 'sqm') {
    const sqm = sqft * 0.092903;
    return `${sqm.toFixed(1)} sq m`;
  }
  return `${sqft.toLocaleString('en-IN')} sq ft`;
}

export function formatAreaRange(sqftMin: number, sqftMax: number, unit: AreaUnit): string {
  if (sqftMin === sqftMax) {
    return formatArea(sqftMin, unit);
  }
  if (unit === 'sqm') {
    return `${(sqftMin * 0.092903).toFixed(1)} - ${(sqftMax * 0.092903).toFixed(1)} sq m`;
  }
  return `${sqftMin.toLocaleString('en-IN')} - ${sqftMax.toLocaleString('en-IN')} sq ft`;
}

export function formatRate(rateSqft: number, unit: AreaUnit): string {
  if (unit === 'sqm') {
    const rateSqm = Math.round(rateSqft / 0.092903);
    return `₹${rateSqm.toLocaleString('en-IN')} /sq m`;
  }
  return `₹${rateSqft.toLocaleString('en-IN')} /sq ft`;
}

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function getDeveloperBySlug(slug: string): Developer | undefined {
  return DEVELOPERS.find((d) => d.slug === slug || d.id === slug);
}

export function getProjectsByDeveloper(developerId: string): Project[] {
  return PROJECTS.filter((p) => p.developerId === developerId);
}

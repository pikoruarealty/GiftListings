/**
 * Candidate search links for the footer. Each one is a /listings filter, and the footer shows
 * it only while at least one project matches, so no option leads to an empty list.
 */

export interface FooterLink {
  label: string;
  href: string;
}

const link = (label: string, params: string): FooterLink => ({
  label,
  href: params ? `/listings?${params}` : '/listings',
});

const COM = 'mode=commercial';

export const RESIDENTIAL_LINKS: FooterLink[] = [
  link('2 BHK apartments', 'bedrooms=2'),
  link('3 BHK apartments', 'bedrooms=3'),
  link('4 BHK apartments', 'bedrooms=4'),
  link('Ready to move', 'stage=ready_to_move'),
  link('New launches', 'stage=new_launch'),
  link('Under construction', 'stage=under_construction'),
];

export const COMMERCIAL_LINKS: FooterLink[] = [
  link('Office spaces for sale', `${COM}&offer=buy&kind=office`),
  link('Office spaces for lease', `${COM}&offer=lease&kind=office`),
  link('Retail', `${COM}&kind=retail_showroom`),
  link('All commercial projects', COM),
];

function flats(offer: 'buy' | 'rent'): FooterLink[] {
  return [
    link('2 BHK flats in GIFT City', `offer=${offer}&bedrooms=2`),
    link('3 BHK flats in GIFT City', `offer=${offer}&bedrooms=3`),
    link('4 BHK flats in GIFT City', `offer=${offer}&bedrooms=4`),
    link('Ready to move flats in GIFT City', `offer=${offer}&stage=ready_to_move`),
    link('New launches in GIFT City', `offer=${offer}&stage=new_launch`),
    link('Under construction flats in GIFT City', `offer=${offer}&stage=under_construction`),
    link('Penthouses in GIFT City', `offer=${offer}&kind=penthouse`),
  ];
}

export const SEARCH_TABS = [
  { label: 'For buyers', heading: 'Find flats for sale', links: flats('buy') },
  { label: 'For tenants', heading: 'Find flats for rent', links: flats('rent') },
  {
    label: 'Commercial',
    heading: 'Find commercial space',
    links: [
      link('Offices for sale in GIFT City', `${COM}&offer=buy&kind=office`),
      link('Offices for lease in GIFT City', `${COM}&offer=lease&kind=office`),
      link('Full floors in GIFT City', `${COM}&kind=full_floor_plate`),
      link('Managed workspaces in GIFT City', `${COM}&kind=coworking_managed`),
      link('Retail spaces in GIFT City', `${COM}&kind=retail_showroom`),
      link('Ready to move commercial space', `${COM}&stage=ready_to_move`),
      link('Upcoming commercial projects', `${COM}&stage=upcoming`),
    ],
  },
];

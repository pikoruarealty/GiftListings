'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Heart,
  Share2,
  SlidersHorizontal,
  X,
  MapPin,
  Map as MapIcon,
  List,
  ShieldCheck,
  Info,
  Camera,
  ImageOff,
  ArrowUpDown,
  ChevronRight,
  RotateCcw,
  Building2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PROJECTS,
  RESIDENTIAL_BLOCKS,
  COMMERCIAL_BLOCKS,
  formatAreaRange,
  formatRate,
  type Project,
  type PropertyCategory,
  type TransactionType,
  type PossessionStatus,
  type ZoneType,
} from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { SmartImage } from '@/components/SmartImage';
import { MobileFooter } from '@/components/MobileFooter';
import { BackToTopButton } from '@/components/BackToTopButton';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rate-asc';

const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  'price-asc': 'Price: Low to high',
  'price-desc': 'Price: High to low',
  'rate-asc': 'Rate: Low to high',
};

const BHK_OPTIONS = ['1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Office'];
const PROPERTY_TYPES = ['Apartment', 'Penthouse', 'Office', 'Retail'] as const;
const POSSESSION_OPTIONS: PossessionStatus[] = [
  'Ready to move',
  'Under construction',
  'New launch',
];
const AMENITY_OPTIONS = [
  'Lap pool',
  'Gymnasium',
  'Clubhouse',
  'EV charging',
  'Covered parking',
  'Power backup',
];
const BUDGET_MAX_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '₹1 Cr', value: 100 },
  { label: '₹1.5 Cr', value: 150 },
  { label: '₹2 Cr', value: 200 },
  { label: '₹5 Cr', value: 500 },
];
const BUDGET_MIN_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '₹75 Lac', value: 75 },
  { label: '₹1 Cr', value: 100 },
  { label: '₹1.5 Cr', value: 150 },
];

export function ListingsClient() {
  const searchParams = useSearchParams();
  return <ListingsClientInner key={searchParams.toString()} />;
}

function ListingsClientInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isSaved,
    toggleSaved,
    areaUnit,
    setAreaUnit,
    openLeadSheet,
    openSiteVisitSheet,
    showToast,
  } = useApp();

  // Read initial params from URL
  const paramCategory = searchParams.get('category') as PropertyCategory | null;
  const paramTxn = searchParams.get('txn') as TransactionType | null;
  const paramQ = searchParams.get('q') ?? '';
  const paramBhk = searchParams.get('bhk') ?? '';
  const paramStatus = searchParams.get('status') as PossessionStatus | null;
  const paramZone = searchParams.get('zone') as ZoneType | null;
  const paramBlock = searchParams.get('block') ?? '';
  const paramMaxPrice = Number(searchParams.get('maxPrice') ?? 0) || 0;

  const [category, setCategory] = useState<'all' | PropertyCategory>(
    paramCategory === 'residential' || paramCategory === 'commercial' ? paramCategory : 'all'
  );
  const [txn, setTxn] = useState<'all' | TransactionType>(
    paramTxn === 'buy' || paramTxn === 'rent' || paramTxn === 'lease' ? paramTxn : 'all'
  );
  const [queryText, setQueryText] = useState(paramQ);
  const [selectedBhks, setSelectedBhks] = useState<string[]>(paramBhk ? [paramBhk] : []);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<PossessionStatus[]>(
    paramStatus && POSSESSION_OPTIONS.includes(paramStatus) ? [paramStatus] : []
  );
  const [selectedZone, setSelectedZone] = useState<'all' | 'SEZ' | 'DTA'>(
    paramZone === 'SEZ' || paramZone === 'DTA' ? paramZone : 'all'
  );
  const [selectedBlock, setSelectedBlock] = useState(paramBlock);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [minPriceLakhs, setMinPriceLakhs] = useState(0);
  const [maxPriceLakhs, setMaxPriceLakhs] = useState(paramMaxPrice);
  const [reraOnly, setReraOnly] = useState(false);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [selectedMapSlug, setSelectedMapSlug] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = PROJECTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (txn !== 'all' && !p.transactions.includes(txn)) return false;
      if (selectedZone !== 'all' && p.zoneType !== selectedZone) return false;
      if (selectedBlock && p.block.toLowerCase() !== selectedBlock.toLowerCase()) return false;
      if (selectedBhks.length > 0 && !selectedBhks.some((b) => p.bhkOptions.includes(b))) {
        return false;
      }
      if (selectedTypes.length > 0 && !selectedTypes.includes(p.propertyType)) return false;
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(p.status)) return false;
      if (minPriceLakhs > 0 && p.priceMaxLakhs < minPriceLakhs) return false;
      if (maxPriceLakhs > 0 && p.priceMinLakhs > maxPriceLakhs) return false;
      if (reraOnly && !p.reraRegistered) return false;
      if (withPhotosOnly && (p.noPhotos || p.photoCount === 0)) return false;
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((am) => p.amenities.includes(am))
      ) {
        return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.developerName,
          p.block,
          p.zoneLabel,
          p.zoneType ?? '',
          p.propertyType,
          p.configSummary,
          p.summaryLine,
          ...p.bhkOptions,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.priceMinLakhs - b.priceMinLakhs);
    if (sortBy === 'price-desc') sorted.sort((a, b) => b.priceMinLakhs - a.priceMinLakhs);
    if (sortBy === 'rate-asc') sorted.sort((a, b) => a.rateSqft - b.rateSqft);
    return sorted;
  }, [
    category,
    txn,
    queryText,
    selectedBhks,
    selectedTypes,
    selectedStatuses,
    selectedZone,
    selectedBlock,
    selectedAmenities,
    minPriceLakhs,
    maxPriceLakhs,
    reraOnly,
    withPhotosOnly,
    sortBy,
  ]);

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (txn !== 'all' ? 1 : 0) +
    (selectedZone !== 'all' ? 1 : 0) +
    (selectedBlock ? 1 : 0) +
    selectedBhks.length +
    selectedTypes.length +
    selectedStatuses.length +
    selectedAmenities.length +
    (minPriceLakhs > 0 ? 1 : 0) +
    (maxPriceLakhs > 0 ? 1 : 0) +
    (reraOnly ? 1 : 0) +
    (withPhotosOnly ? 1 : 0);

  const clearAllFilters = () => {
    setCategory('all');
    setTxn('all');
    setQueryText('');
    setSelectedBhks([]);
    setSelectedTypes([]);
    setSelectedStatuses([]);
    setSelectedZone('all');
    setSelectedBlock('');
    setSelectedAmenities([]);
    setMinPriceLakhs(0);
    setMaxPriceLakhs(0);
    setReraOnly(false);
    setWithPhotosOnly(false);
    setSortBy('featured');
    router.replace('/listings');
  };

  const triggerSkeletonRefresh = () => {
    setIsLoadingPreview(true);
    window.setTimeout(() => setIsLoadingPreview(false), 650);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Listings link copied');
      } else {
        showToast('Link ready to share');
      }
    } catch {
      showToast('Listings link copied');
    }
  };

  const summaryPillLabel = useMemo(() => {
    const parts: string[] = [];
    if (queryText) parts.push(queryText);
    else if (selectedBlock) parts.push(selectedBlock);
    else if (category === 'commercial') parts.push('Commercial');
    else if (category === 'residential') parts.push('Residential');
    else parts.push('GIFT City');
    if (selectedZone !== 'all') parts.push(selectedZone);
    if (selectedBhks.length === 1 && !queryText) parts.push(selectedBhks[0]);
    if (txn !== 'all') parts.push(txn[0].toUpperCase() + txn.slice(1));
    return parts.join(' · ');
  }, [queryText, selectedBlock, category, selectedZone, selectedBhks, txn]);

  const browseBlocks =
    category === 'commercial' ? COMMERCIAL_BLOCKS : RESIDENTIAL_BLOCKS.filter((b) => !b.disabled);

  const mapSelectedProject: Project | undefined =
    filteredProjects.find((p) => p.slug === selectedMapSlug) ?? filteredProjects[0];

  const toggleChipItem = <T extends string>(
    list: T[],
    setList: React.Dispatch<React.SetStateAction<T[]>>,
    value: T
  ) => {
    setList((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  return (
    <AppShell className="flex flex-col pb-24 lg:pb-0">
      <DesktopHeader />

      {/* Mobile Sticky Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant">
        <div className="flex items-center gap-xs px-md h-14">
          <Link
            href="/"
            aria-label="Back to home"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>

          <Link
            href="/search"
            className="flex-1 min-w-0 h-10 px-md rounded-full bg-surface-container-low border border-outline-variant flex items-center gap-xs text-body-sm text-on-surface"
          >
            <Search className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">{summaryPillLabel}</span>
          </Link>

          <Link
            href="/saved"
            aria-label="Saved projects"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share results"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
          >
            <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>

        {/* Sticky Filter Chip Row */}
        <div className="flex items-center gap-xs px-lg pb-sm overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md inline-flex items-center gap-xs ${
              activeFilterCount > 0
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-label-sm inline-flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              maxPriceLakhs > 0 || minPriceLakhs > 0
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            {maxPriceLakhs > 0 ? `≤ ₹${maxPriceLakhs >= 100 ? `${maxPriceLakhs / 100} Cr` : `${maxPriceLakhs} L`}` : 'Budget'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedBhks.includes('2 BHK')) {
                setSelectedBhks([]);
              } else {
                setSelectedBhks(['2 BHK']);
              }
            }}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              selectedBhks.includes('2 BHK')
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            2 BHK
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedBhks.includes('3 BHK')) {
                setSelectedBhks([]);
              } else {
                setSelectedBhks(['3 BHK']);
              }
            }}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              selectedBhks.includes('3 BHK')
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            3 BHK
          </button>

          <button
            type="button"
            onClick={() => toggleChipItem(selectedStatuses, setSelectedStatuses, 'Ready to move')}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              selectedStatuses.includes('Ready to move')
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            Ready to move
          </button>

          <button
            type="button"
            onClick={() => toggleChipItem(selectedStatuses, setSelectedStatuses, 'New launch')}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              selectedStatuses.includes('New launch')
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            New launch
          </button>

          <button
            type="button"
            onClick={() => setReraOnly((v) => !v)}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
              reraOnly
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            RERA registered
          </button>

          <button
            type="button"
            onClick={() => setSortOpen(true)}
            className={`shrink-0 h-9 px-md rounded-full border text-label-md inline-flex items-center gap-xs ${
              sortBy !== 'featured'
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sort</span>
          </button>
        </div>
      </header>

      {/* Desktop 2-Column Wrapper (transparent on mobile) */}
      <div className="lg:max-w-[1280px] lg:mx-auto lg:w-full lg:px-8 lg:py-8 lg:flex lg:items-start lg:gap-8 flex-1">
        {/* Desktop Sticky Left Filter Sidebar */}
        <aside
          aria-label="Filter listings"
          className="hidden lg:flex lg:flex-col lg:w-[290px] lg:shrink-0 lg:sticky lg:top-[92px] lg:max-h-[calc(100vh-116px)] lg:overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest p-5 gap-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
              <h2 className="text-title-lg text-on-surface">Filters</h2>
              {activeFilterCount > 0 ? (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-on-primary text-label-sm inline-flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              ) : null}
            </div>
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-label-sm text-primary hover:underline"
              >
                Clear all
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Category</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['all', 'residential', 'commercial'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`h-9 rounded-lg border text-label-sm capitalize ${
                    category === cat
                      ? 'border-primary bg-primary-tint text-primary font-bold'
                      : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Transaction</p>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'buy', 'rent', 'lease'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTxn(item)}
                  className={`h-8 px-3 rounded-full border text-label-sm capitalize ${
                    txn === item
                      ? 'border-primary bg-primary-tint text-primary font-bold'
                      : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Budget</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Minimum budget"
                value={minPriceLakhs}
                onChange={(e) => setMinPriceLakhs(Number(e.target.value))}
                className="h-9 px-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
              >
                {BUDGET_MIN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Min: {opt.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Maximum budget"
                value={maxPriceLakhs}
                onChange={(e) => setMaxPriceLakhs(Number(e.target.value))}
                className="h-9 px-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
              >
                {BUDGET_MAX_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Max: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Bedrooms / Unit</p>
            <div className="flex flex-wrap gap-1.5">
              {BHK_OPTIONS.map((bhk) => {
                const active = selectedBhks.includes(bhk);
                return (
                  <button
                    key={bhk}
                    type="button"
                    onClick={() => toggleChipItem(selectedBhks, setSelectedBhks, bhk)}
                    className={`h-8 px-3 rounded-full border text-label-sm ${
                      active
                        ? 'border-primary bg-primary-tint text-primary font-bold'
                        : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
                    }`}
                  >
                    {bhk}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Possession status</p>
            <div className="flex flex-wrap gap-1.5">
              {POSSESSION_OPTIONS.map((st) => {
                const active = selectedStatuses.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleChipItem(selectedStatuses, setSelectedStatuses, st)}
                    className={`h-8 px-3 rounded-full border text-label-sm ${
                      active
                        ? 'border-primary bg-primary-tint text-primary font-bold'
                        : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label-md font-bold text-on-surface">Block &amp; Zone</p>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'SEZ', 'DTA'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setSelectedZone(z)}
                  className={`h-8 px-3 rounded-full border text-label-sm ${
                    selectedZone === z
                      ? 'border-primary bg-primary-tint text-primary font-bold'
                      : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
                  }`}
                >
                  {z === 'all' ? 'All zones' : z}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter by block"
              value={selectedBlock}
              onChange={(e) => setSelectedBlock(e.target.value)}
              className="h-9 px-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
            >
              <option value="">All blocks</option>
              {['Block 12', 'Block 14', 'Block 38', 'Block 41', 'Block 45', 'Block 53'].map(
                (b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-outline-variant">
            <label className="flex items-center justify-between gap-2 cursor-pointer text-body-sm text-on-surface">
              <span>RERA registered only</span>
              <input
                type="checkbox"
                checked={reraOnly}
                onChange={(e) => setReraOnly(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer text-body-sm text-on-surface">
              <span>With photos only</span>
              <input
                type="checkbox"
                checked={withPhotosOnly}
                onChange={(e) => setWithPhotosOnly(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
            </label>
          </div>
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0">
          {/* Desktop Search Input & Results Header Bar */}
          <div className="px-lg lg:px-0 py-md lg:pt-0 lg:pb-6 flex flex-col gap-md bg-surface">
            <div className="hidden lg:flex items-center gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Search by project, developer, block, or BHK..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
              <select
                aria-label="Sort results"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
              >
                {(['featured', 'price-asc', 'price-desc', 'rate-asc'] as SortOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {SORT_LABELS[opt]}
                  </option>
                ))}
              </select>
              <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-lowest p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`h-8 px-3 rounded-md text-label-sm inline-flex items-center gap-1.5 ${
                    viewMode === 'list' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                  }`}
                >
                  <List className="w-4 h-4" aria-hidden="true" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`h-8 px-3 rounded-md text-label-sm inline-flex items-center gap-1.5 ${
                    viewMode === 'map' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                  }`}
                >
                  <MapIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Map</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-sm">
              <div>
                <h1 className="text-title-lg lg:text-headline-md text-on-surface tabular-nums">
                  {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}
                  <span className="hidden lg:inline font-normal text-on-surface-variant">
                    {' '}in GIFT City
                  </span>
                </h1>
                <p className="text-label-sm text-on-surface-variant">
                  {SORT_LABELS[sortBy]}
                  {selectedBlock ? ` · ${selectedBlock}` : ''}
                  {queryText ? ` · "${queryText}"` : ''}
                </p>
              </div>

              <div className="flex items-center gap-xs">
                <div className="inline-flex rounded-full border border-outline-variant bg-surface-container-lowest p-0.5">
                  <button
                    type="button"
                    onClick={() => setAreaUnit('sqft')}
                    className={`h-7 px-sm rounded-full text-label-sm ${
                      areaUnit === 'sqft'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    sq ft
                  </button>
                  <button
                    type="button"
                    onClick={() => setAreaUnit('sqm')}
                    className={`h-7 px-sm rounded-full text-label-sm ${
                      areaUnit === 'sqm'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    sq m
                  </button>
                </div>
                <button
                  type="button"
                  onClick={triggerSkeletonRefresh}
                  aria-label="Refresh results"
                  className="w-8 h-8 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

      {/* Main Content */}
      {isLoadingPreview ? (
        <div className="px-lg lg:px-0 flex flex-col gap-md pb-lg" aria-busy="true" aria-label="Loading projects">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden animate-pulse"
            >
              <div className="h-[190px] bg-surface-container-high" />
              <div className="p-md flex flex-col gap-sm">
                <div className="h-4 w-2/3 rounded bg-surface-container-high" />
                <div className="h-3 w-1/2 rounded bg-surface-container" />
                <div className="grid grid-cols-3 gap-sm pt-xs">
                  <div className="h-8 rounded bg-surface-container" />
                  <div className="h-8 rounded bg-surface-container" />
                  <div className="h-8 rounded bg-surface-container" />
                </div>
                <div className="h-10 rounded-lg bg-surface-container-high mt-xs" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="px-lg py-2xl flex flex-col items-center text-center gap-md">
          <div className="w-16 h-16 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center text-on-surface-variant">
            <Building2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-xs max-w-[260px]">
            <h2 className="text-headline-md text-on-surface">No matching projects</h2>
            <p className="text-body-sm text-on-surface-variant">
              Try removing a filter or widening your budget range across GIFT City blocks.
            </p>
          </div>
          <div className="flex flex-col w-full max-w-[240px] gap-sm">
            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
            >
              Clear filters
            </button>
            <Link
              href="/blocks"
              className="min-h-[44px] rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-label-lg inline-flex items-center justify-center"
            >
              Explore block map
            </Link>
          </div>
        </div>
      ) : viewMode === 'map' ? (
        <div className="px-lg lg:px-0 pb-lg flex flex-col lg:grid lg:grid-cols-[1fr_340px] lg:items-start gap-md lg:gap-6">
          {/* Interactive Schematic GIFT City Map */}
          <div className="relative h-[420px] lg:h-[560px] rounded-lg lg:rounded-xl border border-outline-variant bg-primary-tint overflow-hidden">
            {/* Block grid background */}
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-60 pointer-events-none">
              <div className="border-r border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Zone 4 · Block 41
              </div>
              <div className="border-r border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Zone 1 · SEZ
              </div>
              <div className="border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Block 12 / 14
              </div>
              <div className="border-r border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Block 45
              </div>
              <div className="border-r border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Central Park
              </div>
              <div className="border-b border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Block 53 · DTA
              </div>
              <div className="border-r border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Block 38
              </div>
              <div className="border-r border-primary/15 p-2 text-label-sm text-primary/50 font-medium">
                Zone 5
              </div>
              <div className="p-2 text-label-sm text-primary/50 font-medium">
                Riverfront Spine
              </div>
            </div>

            {/* Riverfront ribbon */}
            <div className="absolute bottom-0 inset-x-0 h-8 bg-primary-container/60 border-t border-primary/20 flex items-center justify-end px-md text-label-sm text-on-primary-container/70 pointer-events-none">
              Sabarmati Riverfront
            </div>

            {/* Price pins */}
            {filteredProjects.map((proj) => {
              const selected = mapSelectedProject?.slug === proj.slug;
              return (
                <button
                  key={proj.slug}
                  type="button"
                  onClick={() => setSelectedMapSlug(proj.slug)}
                  style={{ top: proj.mapPos.top, left: proj.mapPos.left }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 h-8 rounded-full text-label-sm font-bold tabular-nums shadow-sm transition-transform whitespace-nowrap border ${
                    selected
                      ? 'bg-primary text-on-primary border-primary scale-110 z-20'
                      : 'bg-surface-container-lowest text-on-surface border-outline-variant z-10 hover:border-primary'
                  }`}
                >
                  {proj.priceOnRequest ? 'On req.' : proj.priceShort}
                </button>
              );
            })}
          </div>

          {/* Selected Map Card */}
          {mapSelectedProject ? (
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
              <div className="flex gap-md p-md">
                <Link
                  href={`/projects/${mapSelectedProject.slug}`}
                  className="w-24 h-24 rounded-md overflow-hidden shrink-0 bg-surface-container-low"
                >
                  <SmartImage
                    src={mapSelectedProject.heroImage}
                    alt={mapSelectedProject.name}
                    className="w-full h-full object-cover"
                    fallbackLabel={mapSelectedProject.monogram}
                  />
                </Link>
                <div className="min-w-0 flex-1 flex flex-col justify-between gap-xs">
                  <div>
                    <div className="flex items-start justify-between gap-xs">
                      <Link
                        href={`/projects/${mapSelectedProject.slug}`}
                        className="text-title-lg text-on-surface truncate hover:text-primary"
                      >
                        {mapSelectedProject.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSaved(mapSelectedProject.slug, mapSelectedProject.name)
                        }
                        aria-label={isSaved(mapSelectedProject.slug) ? 'Unsave' : 'Save'}
                        className="text-on-surface-variant hover:text-primary shrink-0"
                      >
                        <Heart
                          className="w-5 h-5"
                          fill={isSaved(mapSelectedProject.slug) ? '#0E5E6F' : 'none'}
                          stroke={isSaved(mapSelectedProject.slug) ? '#0E5E6F' : 'currentColor'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <p className="text-body-sm text-on-surface-variant truncate">
                      {mapSelectedProject.block}, {mapSelectedProject.zoneLabel}
                      {mapSelectedProject.zoneType ? ` · ${mapSelectedProject.zoneType}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-sm">
                    <span className="text-title-sm font-bold text-on-surface tabular-nums">
                      {mapSelectedProject.priceOnRequest
                        ? 'Price on request'
                        : mapSelectedProject.priceDisplay}
                    </span>
                  </div>
                </div>
              </div>
              <div className="px-md pb-md grid grid-cols-2 gap-sm">
                <Link
                  href={`/projects/${mapSelectedProject.slug}`}
                  className="min-h-[40px] rounded-lg border border-outline-variant text-on-surface text-label-lg inline-flex items-center justify-center"
                >
                  View details
                </Link>
                <button
                  type="button"
                  onClick={() => openLeadSheet(mapSelectedProject.slug)}
                  className="min-h-[40px] rounded-lg bg-primary text-on-primary text-label-lg"
                >
                  Contact
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="px-lg lg:px-0 flex flex-col gap-lg pb-lg">
          {filteredProjects.map((project, index) => {
            const saved = isSaved(project.slug);
            const showPhotoLess = Boolean(project.noPhotos);
            const showUnconfirmedZone = project.zoneType === 'Unconfirmed';
            const reraPopoverKey = `rera-${project.slug}`;
            const zonePopoverKey = `zone-${project.slug}`;

            return (
              <React.Fragment key={project.slug}>
                <article className="rounded-lg lg:rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden lg:flex lg:flex-row">
                  {/* Card Media Header */}
                  {showPhotoLess ? (
                    <Link
                      href={`/projects/${project.slug}`}
                      className="h-[140px] lg:h-auto lg:w-[300px] lg:shrink-0 bg-surface-container-low border-b lg:border-b-0 lg:border-r border-outline-variant relative flex flex-col items-center justify-center gap-xs text-on-surface-variant"
                    >
                      <ImageOff className="w-6 h-6 opacity-70" aria-hidden="true" />
                      <span className="text-label-md">No photos uploaded</span>
                      <span className="absolute bottom-3 left-3 px-sm py-1 rounded-sm bg-surface-container-lowest border border-outline-variant text-label-md text-on-surface tabular-nums">
                        {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          toggleSaved(project.slug, project.name);
                        }}
                        aria-label={saved ? `Remove ${project.name} from saved` : `Save ${project.name}`}
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant inline-flex items-center justify-center"
                      >
                        <Heart
                          className="w-[18px] h-[18px]"
                          fill={saved ? '#0E5E6F' : 'none'}
                          stroke={saved ? '#0E5E6F' : 'currentColor'}
                          aria-hidden="true"
                        />
                      </button>
                    </Link>
                  ) : (
                    <div className="relative h-[200px] lg:h-auto lg:w-[300px] lg:shrink-0 bg-surface-container-low">
                      <Link href={`/projects/${project.slug}`} className="block w-full h-full">
                        <SmartImage
                          src={project.heroImage}
                          alt={project.name}
                          className="w-full h-full object-cover"
                          fallbackLabel={project.name}
                        />
                      </Link>

                      {/* Gradient scrim for bottom text */}
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-scrim/65 to-transparent pointer-events-none" />

                      {/* Top left badge */}
                      {project.badge ? (
                        <span className="absolute top-3 left-3 px-sm py-1 rounded-sm bg-surface-container-lowest text-on-surface text-label-sm font-bold shadow-sm">
                          {project.badge}
                        </span>
                      ) : null}

                      {/* Top right save button */}
                      <button
                        type="button"
                        onClick={() => toggleSaved(project.slug, project.name)}
                        aria-label={saved ? `Remove ${project.name} from saved` : `Save ${project.name}`}
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/95 text-on-surface inline-flex items-center justify-center shadow-sm"
                      >
                        <Heart
                          className="w-[18px] h-[18px]"
                          fill={saved ? '#0E5E6F' : 'none'}
                          stroke={saved ? '#0E5E6F' : 'currentColor'}
                          aria-hidden="true"
                        />
                      </button>

                      {/* Bottom left zone/enquiry badge */}
                      <div className="absolute bottom-3 left-3 flex items-center gap-xs">
                        {project.category === 'commercial' && project.zoneType === 'SEZ' ? (
                          <span className="px-2 py-0.5 rounded-sm bg-primary text-on-primary text-label-sm font-bold">
                            SEZ
                          </span>
                        ) : null}
                        {project.category === 'commercial' && project.zoneType === 'DTA' ? (
                          <span className="px-2 py-0.5 rounded-sm bg-surface-container-lowest text-on-surface text-label-sm font-bold">
                            DTA
                          </span>
                        ) : null}
                        {project.enquiryNotice ? (
                          <span className="px-2 py-0.5 rounded-sm bg-scrim/70 text-surface-container-lowest text-label-sm">
                            {project.enquiryNotice}
                          </span>
                        ) : null}
                      </div>

                      {/* Bottom right photo count */}
                      {project.photoCount > 0 ? (
                        <Link
                          href={`/projects/${project.slug}/gallery`}
                          className="absolute bottom-3 right-3 px-2 py-0.5 rounded-sm bg-scrim/70 text-surface-container-lowest text-label-sm inline-flex items-center gap-1 tabular-nums"
                        >
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{project.photoCount}</span>
                        </Link>
                      ) : null}
                    </div>
                  )}

                  {/* Card Body */}
                  <div className="p-md lg:p-5 flex-1 min-w-0 flex flex-col justify-between gap-md">
                    {/* Developer & Title */}
                    <div className="flex items-start gap-sm">
                      <Link
                        href={`/developers/${project.developerId === 'sobha' ? 'sobha-limited' : project.developerId === 'savvy' ? 'savvy-infrastructures' : project.developerId === 'shilp' ? 'shilp-group' : project.developerId === 'brigade' ? 'brigade-group' : project.developerId === 'bakeri' ? 'bakeri-group' : 'nila-infrastructures'}`}
                        className="w-10 h-10 rounded-full bg-primary-tint border border-outline-variant text-primary text-label-md font-bold flex items-center justify-center shrink-0"
                        aria-label={project.developerName}
                      >
                        {project.monogram}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-xs">
                          <Link
                            href={`/projects/${project.slug}`}
                            className="text-title-lg text-on-surface hover:text-primary truncate"
                          >
                            {project.name}
                          </Link>
                          <span className="text-label-sm text-on-surface-variant shrink-0">
                            {project.updatedAgo}
                          </span>
                        </div>
                        <p className="text-body-sm text-on-surface-variant truncate">
                          {project.developerName} · {project.block}, {project.zoneLabel}
                        </p>
                      </div>
                    </div>

                    {/* Verification / Zone Row */}
                    <div className="flex flex-wrap items-center gap-xs relative">
                      {project.reraRegistered ? (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPopover((prev) => (prev === reraPopoverKey ? null : reraPopoverKey))
                          }
                          className="h-7 px-sm rounded-sm bg-success-container text-on-success-container text-label-sm inline-flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>RERA verified</span>
                        </button>
                      ) : null}

                      {showUnconfirmedZone ? (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPopover((prev) => (prev === zonePopoverKey ? null : zonePopoverKey))
                          }
                          className="h-7 px-sm rounded-sm bg-warning-container text-on-warning-container text-label-sm inline-flex items-center gap-1"
                        >
                          <Info className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Zone unconfirmed</span>
                        </button>
                      ) : project.zoneType ? (
                        <span className="h-7 px-sm rounded-sm bg-primary-tint text-primary text-label-sm inline-flex items-center">
                          {project.zoneType}
                        </span>
                      ) : null}

                      <span className="h-7 px-sm rounded-sm bg-surface-container-low text-on-surface-variant text-label-sm inline-flex items-center">
                        {project.possessionDate}
                      </span>

                      {openPopover === reraPopoverKey ? (
                        <div className="w-full mt-xs rounded-md bg-surface-container-low border border-outline-variant p-sm flex items-start justify-between gap-sm">
                          <div className="min-w-0">
                            <p className="text-label-sm font-bold text-on-surface">Gujarat RERA ID</p>
                            <p className="text-label-sm text-on-surface-variant break-all tabular-nums">
                              {project.reraId}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOpenPopover(null)}
                            aria-label="Close RERA note"
                            className="text-on-surface-variant shrink-0"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}

                      {openPopover === zonePopoverKey && project.zoneNote ? (
                        <div className="w-full mt-xs rounded-md bg-warning-container/60 border border-warning/30 p-sm flex items-start justify-between gap-sm">
                          <p className="text-label-sm text-on-surface leading-snug">
                            {project.zoneNote}
                          </p>
                          <button
                            type="button"
                            onClick={() => setOpenPopover(null)}
                            aria-label="Close zone note"
                            className="text-on-surface-variant shrink-0"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {/* 3-Column Facts */}
                    <div className="grid grid-cols-3 gap-sm pt-sm border-t border-outline-variant">
                      <div className="min-w-0">
                        <p className="text-label-sm text-on-surface-variant">Price</p>
                        <p className="text-title-sm font-bold text-on-surface tabular-nums truncate">
                          {project.priceOnRequest ? 'On request' : project.priceShort}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-label-sm text-on-surface-variant">Avg. rate</p>
                        <p className="text-title-sm font-bold text-on-surface tabular-nums truncate">
                          {formatRate(project.rateSqft, areaUnit)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-label-sm text-on-surface-variant">Size</p>
                        <p className="text-title-sm font-bold text-on-surface tabular-nums truncate">
                          {formatAreaRange(project.sqftMin, project.sqftMax, areaUnit)}
                        </p>
                      </div>
                    </div>

                    {/* Compact Config Rows */}
                    {project.units.length > 0 ? (
                      <div className="rounded-md border border-outline-variant divide-y divide-outline-variant overflow-hidden">
                        {project.units.slice(0, 2).map((unit) => (
                          <button
                            key={unit.id}
                            type="button"
                            onClick={() =>
                              openLeadSheet(project.slug, { presetConfig: unit.shortLabel })
                            }
                            className="w-full px-md py-sm flex items-center justify-between gap-sm bg-surface hover:bg-primary-tint/40 text-left"
                          >
                            <div className="min-w-0">
                              <span className="text-label-md font-bold text-on-surface">
                                {unit.shortLabel}
                              </span>
                              <span className="text-label-sm text-on-surface-variant ml-xs tabular-nums">
                                {formatAreaRange(unit.sqftMin, unit.sqftMax, areaUnit)}
                              </span>
                            </div>
                            <span className="text-label-md text-primary tabular-nums shrink-0">
                              {unit.priceDisplay}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {/* Card Actions */}
                    <div className="grid grid-cols-2 gap-sm">
                      {project.priceOnRequest ? (
                        <button
                          type="button"
                          onClick={() => openLeadSheet(project.slug)}
                          className="min-h-[44px] rounded-lg border border-primary text-primary text-label-lg"
                        >
                          Request price
                        </button>
                      ) : (
                        <Link
                          href={`/projects/${project.slug}`}
                          className="min-h-[44px] rounded-lg border border-outline-variant text-on-surface text-label-lg inline-flex items-center justify-center"
                        >
                          View price
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => openLeadSheet(project.slug)}
                        className="min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
                      >
                        Contact
                      </button>
                    </div>
                  </div>
                </article>

                {/* In-list Browse by block module after 5th card (or end if fewer) */}
                {(index === 4 || (filteredProjects.length < 5 && index === filteredProjects.length - 1)) ? (
                  <section className="rounded-lg bg-warm-band border border-outline-variant p-md flex flex-col gap-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-title-lg text-on-surface">Browse by block</h2>
                        <p className="text-label-sm text-on-surface-variant">
                          Compare prices across GIFT City zones
                        </p>
                      </div>
                      <Link
                        href="/blocks"
                        className="text-label-md text-primary inline-flex items-center gap-0.5"
                      >
                        <span>Map</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="flex gap-sm overflow-x-auto no-scrollbar">
                      {browseBlocks.map((block) => (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() => {
                            setSelectedBlock(block.name);
                            showToast(`Filtered by ${block.name}`);
                          }}
                          className={`shrink-0 w-[148px] rounded-lg border p-sm text-left flex flex-col gap-xs ${
                            selectedBlock === block.name
                              ? 'border-primary bg-primary-tint'
                              : 'border-outline-variant bg-surface-container-lowest'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-xs">
                            <span className="text-title-sm font-bold text-on-surface">
                              {block.name}
                            </span>
                            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                          </div>
                          <span className="text-label-sm text-on-surface-variant">
                            {block.zoneLabel}
                            {block.zoneType ? ` · ${block.zoneType}` : ''}
                          </span>
                          <span className="text-label-md text-on-surface tabular-nums">
                            {formatRate(block.avgRateSqft, areaUnit)}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => openSiteVisitSheet(project.slug)}
                      className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-label-md"
                    >
                      Book a guided site tour
                    </button>
                  </section>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      )}
        </div>
      </div>

      <MobileFooter />
      <BackToTopButton aboveTabBar />

      {/* Floating Bottom-Center Map / List Pill (mobile only) */}
      {filteredProjects.length > 0 && !isLoadingPreview ? (
        <div className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
            className="h-11 px-lg rounded-full bg-on-surface text-surface-container-lowest text-label-lg shadow-md inline-flex items-center gap-xs"
          >
            {viewMode === 'list' ? (
              <>
                <MapIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Map</span>
              </>
            ) : (
              <>
                <List className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>List</span>
              </>
            )}
          </button>
        </div>
      ) : null}

      {/* Filters Bottom Sheet */}
      <AnimatePresence>
        {filtersOpen ? (
          <motion.div
            key="filters-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setFiltersOpen(false)}
            className="fixed inset-0 z-50 bg-scrim/50 flex items-end lg:items-center justify-center lg:p-6"
          >
            <motion.div
              key="filters-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] lg:max-w-[520px] max-h-[88vh] flex flex-col rounded-t-2xl lg:rounded-2xl bg-surface-container-lowest border-t lg:border border-outline-variant"
            >
              <div className="flex items-center justify-between px-lg py-md border-b border-outline-variant">
                <h2 className="text-headline-md text-on-surface">Filters</h2>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  aria-label="Close filters"
                  className="w-9 h-9 rounded-full bg-surface-container-low inline-flex items-center justify-center text-on-surface"
                >
                  <X className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-lg py-md flex flex-col gap-lg">
                {/* Category */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Category</p>
                  <div className="grid grid-cols-3 gap-sm">
                    {(['all', 'residential', 'commercial'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`h-10 rounded-lg border text-label-md capitalize ${
                          category === cat
                            ? 'border-primary bg-primary-tint text-primary'
                            : 'border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transaction */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Transaction</p>
                  <div className="flex flex-wrap gap-sm">
                    {(['all', 'buy', 'rent', 'lease'] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTxn(item)}
                        className={`h-9 px-md rounded-full border text-label-md capitalize ${
                          txn === item
                            ? 'border-primary bg-primary-tint text-primary'
                            : 'border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Budget */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Budget</p>
                  <div className="grid grid-cols-2 gap-sm">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface-variant">Min</span>
                      <select
                        value={minPriceLakhs}
                        onChange={(e) => setMinPriceLakhs(Number(e.target.value))}
                        className="h-10 px-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                      >
                        {BUDGET_MIN_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface-variant">Max</span>
                      <select
                        value={maxPriceLakhs}
                        onChange={(e) => setMaxPriceLakhs(Number(e.target.value))}
                        className="h-10 px-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                      >
                        {BUDGET_MAX_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {/* Property type */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Property type</p>
                  <div className="flex flex-wrap gap-sm">
                    {PROPERTY_TYPES.map((type) => {
                      const active = selectedTypes.includes(type);
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => toggleChipItem(selectedTypes, setSelectedTypes, type)}
                          className={`h-9 px-md rounded-full border text-label-md ${
                            active
                              ? 'border-primary bg-primary-tint text-primary'
                              : 'border-outline-variant text-on-surface-variant'
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bedrooms */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Bedrooms / Unit</p>
                  <div className="flex flex-wrap gap-sm">
                    {BHK_OPTIONS.map((bhk) => {
                      const active = selectedBhks.includes(bhk);
                      return (
                        <button
                          key={bhk}
                          type="button"
                          onClick={() => toggleChipItem(selectedBhks, setSelectedBhks, bhk)}
                          className={`h-9 px-md rounded-full border text-label-md ${
                            active
                              ? 'border-primary bg-primary-tint text-primary'
                              : 'border-outline-variant text-on-surface-variant'
                          }`}
                        >
                          {bhk}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Possession status */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Possession status</p>
                  <div className="flex flex-wrap gap-sm">
                    {POSSESSION_OPTIONS.map((st) => {
                      const active = selectedStatuses.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => toggleChipItem(selectedStatuses, setSelectedStatuses, st)}
                          className={`h-9 px-md rounded-full border text-label-md ${
                            active
                              ? 'border-primary bg-primary-tint text-primary'
                              : 'border-outline-variant text-on-surface-variant'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Block and Zone */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Block and Zone</p>
                  <div className="flex flex-wrap gap-sm mb-xs">
                    {(['all', 'SEZ', 'DTA'] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setSelectedZone(z)}
                        className={`h-9 px-md rounded-full border text-label-md ${
                          selectedZone === z
                            ? 'border-primary bg-primary-tint text-primary'
                            : 'border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {z === 'all' ? 'All zones' : z}
                      </button>
                    ))}
                  </div>
                  <select
                    value={selectedBlock}
                    onChange={(e) => setSelectedBlock(e.target.value)}
                    className="h-10 px-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                  >
                    <option value="">All blocks</option>
                    {['Block 12', 'Block 14', 'Block 38', 'Block 41', 'Block 45', 'Block 53'].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {/* Amenities */}
                <div className="flex flex-col gap-sm">
                  <p className="text-title-sm font-bold text-on-surface">Amenities</p>
                  <div className="flex flex-wrap gap-sm">
                    {AMENITY_OPTIONS.map((am) => {
                      const active = selectedAmenities.includes(am);
                      return (
                        <button
                          key={am}
                          type="button"
                          onClick={() => toggleChipItem(selectedAmenities, setSelectedAmenities, am)}
                          className={`h-9 px-md rounded-full border text-label-md ${
                            active
                              ? 'border-primary bg-primary-tint text-primary'
                              : 'border-outline-variant text-on-surface-variant'
                          }`}
                        >
                          {am}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Toggles */}
                <div className="flex flex-col gap-sm border-t border-outline-variant pt-md">
                  <label className="flex items-center justify-between gap-sm cursor-pointer min-h-[40px]">
                    <span className="text-body-md text-on-surface">With photos only</span>
                    <input
                      type="checkbox"
                      checked={withPhotosOnly}
                      onChange={(e) => setWithPhotosOnly(e.target.checked)}
                      className="w-5 h-5 accent-primary"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-sm cursor-pointer min-h-[40px]">
                    <span className="text-body-md text-on-surface">RERA registered only</span>
                    <input
                      type="checkbox"
                      checked={reraOnly}
                      onChange={(e) => setReraOnly(e.target.checked)}
                      className="w-5 h-5 accent-primary"
                    />
                  </label>
                </div>
              </div>

              <div className="px-lg py-md border-t border-outline-variant grid grid-cols-2 gap-sm bg-surface-container-lowest">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] rounded-lg border border-outline-variant text-on-surface text-label-lg"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg tabular-nums"
                >
                  Show {filteredProjects.length} results
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Sort Bottom Sheet */}
      <AnimatePresence>
        {sortOpen ? (
          <motion.div
            key="sort-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSortOpen(false)}
            className="fixed inset-0 z-50 bg-scrim/50 flex items-end lg:items-center justify-center lg:p-6"
          >
            <motion.div
              key="sort-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] lg:max-w-[420px] rounded-t-2xl lg:rounded-2xl bg-surface-container-lowest border-t lg:border border-outline-variant p-lg flex flex-col gap-sm"
            >
              <div className="flex items-center justify-between pb-xs">
                <h2 className="text-headline-md text-on-surface">Sort by</h2>
                <button
                  type="button"
                  onClick={() => setSortOpen(false)}
                  aria-label="Close sort"
                  className="w-9 h-9 rounded-full bg-surface-container-low inline-flex items-center justify-center"
                >
                  <X className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
              {(['featured', 'price-asc', 'price-desc', 'rate-asc'] as SortOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setSortBy(opt);
                    setSortOpen(false);
                  }}
                  className={`min-h-[44px] px-md rounded-lg text-left text-body-md flex items-center justify-between ${
                    sortBy === opt
                      ? 'bg-primary-tint text-primary font-bold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span>{SORT_LABELS[opt]}</span>
                  {sortBy === opt ? <span className="text-label-sm">Active</span> : null}
                </button>
              ))}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AppShell>
  );
}

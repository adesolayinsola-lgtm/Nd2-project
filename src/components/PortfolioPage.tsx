import React, { useState } from 'react';
import { Project, User } from '../server/types';
import { Theme } from '../types/theme';
import { RefreshCw, X, Plus, Layers, ArrowRight } from 'lucide-react';

interface PortfolioPageProps {
  projects: Project[];
  currentUser?: User | null;
  onOpenProject: (projectId: string) => void;
  onGoToDashboard: () => void;
  onNewProject: () => void;
  onOpenProfileSettings?: () => void;
  theme: Theme;
}

export interface InspirationSpark {
  id: string;
  title: string;
  category: string;
  image: string;
  designer: string;
  agency: string;
  tags: string[];
  colorPalette: string[];
  concept: string;
  likesCount: number;
}

const INSPIRATION_DATABASE: InspirationSpark[] = [
  {
    id: 'spark_1',
    title: 'Monolith Architectural Wayfinding & Identity',
    category: 'Brand Identity & Guidelines',
    image: 'https://images.unsplash.com/photo-1600132806370-bf17e65e942f?auto=format&fit=crop&w=1200&q=80',
    designer: 'Adeyiyinsola Otuyelu',
    agency: 'CanvrLab Architecture',
    tags: ['Minimalist', '3D Spatial', 'Typography'],
    colorPalette: ['#1c1917', '#f97316', '#e7e5e4', '#0c0a09'],
    concept: 'Sub-pixel vector signage system for modern high-rise corporate towers with high-contrast tactile materials.',
    likesCount: 342,
  },
  {
    id: 'spark_2',
    title: 'Kinetic Dynamic Typography & Poster System',
    category: 'Editorial & Print Design',
    image: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1200&q=80',
    designer: 'Collins Faleyimu',
    agency: 'Atelier Kinetics',
    tags: ['Experimental', 'CMYK Pre-press', 'Lettering'],
    colorPalette: ['#0f172a', '#38bdf8', '#f43f5e', '#ffffff'],
    concept: 'Swiss typography meets generative noise shaders for digital exhibition posters.',
    likesCount: 512,
  },
  {
    id: 'spark_3',
    title: 'Neomorphic Financial Mobile Dashboard UI',
    category: 'UI/UX & Mobile Product Design',
    image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
    designer: 'Patrick Uboh',
    agency: 'Okoro Ventures',
    tags: ['Dark Mode', 'Micro-Interactions', 'Data Viz'],
    colorPalette: ['#09090b', '#10b981', '#f59e0b', '#27272a'],
    concept: 'Zero-friction commercial escrow wallet UI with real-time NUBAN bank status indicators.',
    likesCount: 819,
  },
  {
    id: 'spark_4',
    title: 'Aura Modern Vector Monogram & Packaging',
    category: 'Packaging & Industrial',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    designer: 'Otuyelu Adeyiyinsola',
    agency: 'Paystack Design Lab',
    tags: ['Vector Precision', 'Foil Stamp', 'Eco-Luxury'],
    colorPalette: ['#18181b', '#fb923c', '#a1a1aa', '#fafafa'],
    concept: 'Sustainable luxury cosmetics packaging with embedded cryptographic QR authentication.',
    likesCount: 420,
  },
  {
    id: 'spark_5',
    title: '3D Spatial Isometric Studio Pavilion',
    category: '3D Architectural Visualization',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    designer: 'Lumina Dynamics',
    agency: 'Urban Studio Lagos',
    tags: ['Ray-Tracing', 'Concrete', 'Daylight Study'],
    colorPalette: ['#292524', '#f97316', '#78716c', '#f5f5f4'],
    concept: 'Minimalist brutalist concrete pavilion designed for creative agency collaborative review sessions.',
    likesCount: 631,
  },
  {
    id: 'spark_6',
    title: 'Fluid Organic Motion Graphics Key Visual',
    category: 'Motion Graphics & Promo',
    image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1200&q=80',
    designer: 'Collins Faleyimu',
    agency: 'Flutterwave Labs',
    tags: ['Particle Physics', 'Neon', 'Key Visual'],
    colorPalette: ['#020617', '#a855f7', '#06b6d4', '#ec4899'],
    concept: 'Volumetric particle animation key visual created for international design summit branding.',
    likesCount: 774,
  },
];

export const PortfolioPage: React.FC<PortfolioPageProps> = ({
  projects,
  currentUser,
  onOpenProject,
  onGoToDashboard,
  onNewProject,
  onOpenProfileSettings,
  theme,
}) => {
  const isDark = theme === 'dark';
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('All Disciplines');
  const [poppedSpark, setPoppedSpark] = useState<InspirationSpark | null>(null);

  const disciplines = [
    'All Disciplines',
    'Brand Identity & Guidelines',
    'Editorial & Print Design',
    'UI/UX & Mobile Product Design',
    '3D Architectural Visualization',
    'Packaging & Industrial',
    'Motion Graphics & Promo',
  ];

  // Pick next design reference from selected discipline
  const pickRandomReference = () => {
    let filtered = INSPIRATION_DATABASE;
    if (selectedDiscipline !== 'All Disciplines') {
      filtered = INSPIRATION_DATABASE.filter((s) => s.category === selectedDiscipline);
    }
    if (filtered.length === 0) filtered = INSPIRATION_DATABASE;
    const nextIdx = Math.floor(Math.random() * filtered.length);
    setPoppedSpark(filtered[nextIdx]);
  };

  const filteredSparks = selectedDiscipline === 'All Disciplines'
    ? INSPIRATION_DATABASE
    : INSPIRATION_DATABASE.filter((s) => s.category === selectedDiscipline);

  return (
    <div
      className={`min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
        isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
      }`}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Strip & Navigation Pill */}
        <div className={`p-6 sm:p-8 rounded-[3px] border flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
        }`}>
          <div className="space-y-2">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Studio Reference Archive</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-heading font-black tracking-tight">
              Design Inspiration &amp; Studio Showcase
            </h1>

            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Browse curated brand systems, editorial typography, and product UI references. Click any piece to inspect palette tokens and notes.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={pickRandomReference}
              className="px-4 py-2.5 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Open Random Reference</span>
            </button>
          </div>
        </div>

        {/* Filter & Discipline Selector Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            {disciplines.map((disc) => {
              const isActive = selectedDiscipline === disc;
              return (
                <button
                  key={disc}
                  onClick={() => setSelectedDiscipline(disc)}
                  className={`px-3.5 py-1.5 rounded-[3px] text-xs font-heading font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#f97316] text-white'
                      : isDark
                      ? 'bg-[#140f0a] border border-stone-800 text-stone-300 hover:text-white hover:border-stone-700'
                      : 'bg-white border border-stone-200 text-stone-700 hover:text-stone-900'
                  }`}
                >
                  {disc}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono opacity-75">
            Discipline Filter: <strong className="text-[#f97316]">{selectedDiscipline}</strong>
          </div>
        </div>

        {/* Inspiration Grid Feed */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSparks.map((spark) => (
            <div
              key={spark.id}
              onClick={() => setPoppedSpark(spark)}
              className={`rounded-[3px] border overflow-hidden transition-colors cursor-pointer group flex flex-col justify-between ${
                isDark 
                  ? 'bg-[#140f0a] border-stone-800 hover:border-[#f97316]/50' 
                  : 'bg-white border-stone-200 hover:border-[#f97316]/50 shadow-xs'
              }`}
            >
              <div>
                {/* Visual Preview */}
                <div className="relative h-60 w-full bg-stone-900 overflow-hidden">
                  <img
                    src={spark.image}
                    alt={spark.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-mono font-bold uppercase bg-black/80 text-white border border-white/15">
                      {spark.category}
                    </span>
                  </div>

                  <div className="absolute bottom-0 inset-x-0 px-3 py-2 bg-black/75 border-t border-white/10 flex items-center justify-between text-white font-mono text-xs">
                    <span className="truncate opacity-95">By {spark.designer}</span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-[#f97316] text-white text-[10px] font-bold">
                      {spark.likesCount} saves
                    </span>
                  </div>
                </div>

                {/* Info Content */}
                <div className="p-5 space-y-3">
                  <h3 className="font-heading font-black text-base group-hover:text-[#f97316] transition-colors line-clamp-1">
                    {spark.title}
                  </h3>

                  <p className={`text-xs line-clamp-2 leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                    {spark.concept}
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {spark.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${
                          isDark ? 'bg-[#18120c] border-stone-800 text-stone-300' : 'bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`px-5 py-3 border-t text-xs font-mono font-bold flex items-center justify-between ${
                isDark ? 'border-stone-800 bg-[#16110c]' : 'border-stone-100 bg-stone-50'
              }`}>
                <span className="text-[#f97316] group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                  <span>Inspect Reference</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <span className="opacity-50 text-[10px]">{spark.agency}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Reference Detail Modal */}
        {poppedSpark && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 animate-in fade-in duration-150 select-none">
            <div className={`w-full max-w-3xl max-h-[90vh] rounded-[3px] border shadow-2xl flex flex-col overflow-hidden ${
              isDark ? 'bg-[#140f0a] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
            }`}>
              
              {/* Modal Header */}
              <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between bg-[#2d2722] text-white">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#f97316]" />
                  <span className="font-heading font-black text-sm uppercase tracking-wider">
                    Studio Reference Details
                  </span>
                </div>
                <button
                  onClick={() => setPoppedSpark(null)}
                  className="p-1.5 rounded-xl border border-stone-600 hover:bg-white/10 text-stone-300 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                <div className="relative h-72 sm:h-96 w-full rounded-[3px] overflow-hidden bg-stone-900">
                  <img
                    src={poppedSpark.image}
                    alt={poppedSpark.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/75 text-amber-400 font-mono text-xs font-bold border border-white/10">
                    Category: {poppedSpark.category}
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-xl sm:text-2xl font-heading font-black tracking-tight">
                    {poppedSpark.title}
                  </h2>

                  <div className="flex items-center gap-4 text-xs font-mono opacity-80 flex-wrap">
                    <span>Creator: <strong className="text-[#f97316]">{poppedSpark.designer}</strong></span>
                    <span>Studio: <strong>{poppedSpark.agency}</strong></span>
                    <span>Appreciations: <strong>♥ {poppedSpark.likesCount}</strong></span>
                  </div>

                  <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                    {poppedSpark.concept}
                  </p>
                </div>

                {/* Color Palette Tokens */}
                <div className="space-y-2">
                  <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#f97316]">
                    Palette Moodboard Tokens
                  </div>
                  <div className="flex items-center gap-3">
                    {poppedSpark.colorPalette.map((hex) => (
                      <div key={hex} className="flex flex-col items-center gap-1">
                        <div
                          className="w-10 h-10 rounded-xl border border-black/20 shadow-md"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="text-[10px] font-mono opacity-70">{hex}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <button
                    onClick={() => {
                      setPoppedSpark(null);
                      onNewProject();
                    }}
                    className="px-5 py-2.5 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Deliverable From Reference</span>
                  </button>

                  <button
                    onClick={() => setPoppedSpark(null)}
                    className="px-4 py-2.5 rounded-[3px] border border-stone-500 font-heading font-bold text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

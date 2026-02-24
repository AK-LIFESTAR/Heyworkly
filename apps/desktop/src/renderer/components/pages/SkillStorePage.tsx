import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Store, Search, Download, Trash2, Star, RefreshCw,
  Loader2, Check, Package, Filter, Grid3x3, List,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

interface MarketplaceEntry {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: string;
  tags: string[];
  downloads: number;
  rating: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Communication': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'Email': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  'Code & DevOps': 'bg-green-500/10 text-green-400 border-green-500/20',
  'Project Management': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'CRM & Sales': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  'E-commerce & Payments': 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  'Spreadsheets & Databases': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  'Social Media': 'bg-red-500/10 text-red-400 border-red-500/20',
  'Calendar & Scheduling': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'Support & Helpdesk': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Storage & Files': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  'Design & Collaboration': 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'Marketing': 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  'Meetings': 'bg-teal-500/10 text-teal-400 border-teal-500/20',
};

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={10} className={i <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-hw-text-tertiary'} />
      ))}
      <span className="text-[10px] text-hw-text-tertiary ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

function SkillCard({ skill, installed, onInstall, onUninstall, installing }: {
  skill: MarketplaceEntry;
  installed: boolean;
  onInstall: () => void;
  onUninstall: () => void;
  installing: boolean;
}) {
  const catColor = CATEGORY_COLORS[skill.category] ?? 'bg-hw-surface text-hw-text-secondary border-hw-border';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-hw-surface border border-hw-border rounded-xl p-5 flex flex-col gap-3 transition-shadow hover:shadow-lg hover:shadow-hw-accent/5"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-hw-text truncate">{skill.name}</h3>
          <p className="text-xs text-hw-text-tertiary mt-0.5">by {skill.author}</p>
        </div>
        <span className={cn('text-[10px] px-2 py-0.5 rounded-full border shrink-0 ml-2', catColor)}>
          {skill.category}
        </span>
      </div>

      <p className="text-xs text-hw-text-secondary leading-relaxed line-clamp-2">{skill.description}</p>

      <div className="flex items-center gap-3 text-[10px] text-hw-text-tertiary">
        <Stars rating={skill.rating} />
        <span className="flex items-center gap-0.5">
          <Download size={8} /> {skill.downloads.toLocaleString()}
        </span>
        <span>v{skill.version}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {skill.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-hw-bg-tertiary text-hw-text-tertiary">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-2 border-t border-hw-border-subtle">
        {installed ? (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs text-hw-success">
              <Check size={12} /> Installed
            </span>
            <button
              onClick={onUninstall}
              className="flex items-center gap-1 text-xs text-hw-text-tertiary hover:text-hw-error transition-colors"
            >
              <Trash2 size={12} /> Remove
            </button>
          </div>
        ) : (
          <button
            onClick={onInstall}
            disabled={installing}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-hw-accent/10 text-hw-accent text-xs font-medium hover:bg-hw-accent/20 transition-colors disabled:opacity-50"
          >
            {installing ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            {installing ? 'Installing...' : 'Install'}
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function SkillStorePage() {
  const [skills, setSkills] = useState<MarketplaceEntry[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const api = (window as any).heyworkly;
      const [browsed, cats, installed] = await Promise.all([
        api.skills.browse(activeCategory ?? undefined, searchQuery || undefined),
        api.skills.categories(),
        api.skills.installed(),
      ]);
      setSkills(browsed ?? []);
      setCategories(cats ?? []);
      setInstalledIds(new Set((installed ?? []).map((s: any) => s.id)));
    } catch { /* not available */ }
    setLoading(false);
  }, [activeCategory, searchQuery]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleInstall = async (skillId: string) => {
    setInstallingId(skillId);
    try {
      await (window as any).heyworkly.skills.install(skillId);
      setInstalledIds((prev) => new Set([...prev, skillId]));
    } catch { /* failed */ }
    setInstallingId(null);
  };

  const handleUninstall = async (skillId: string) => {
    try {
      await (window as any).heyworkly.skills.uninstall(skillId);
      setInstalledIds((prev) => { const n = new Set(prev); n.delete(skillId); return n; });
    } catch { /* failed */ }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.2 }}
      className="h-full flex flex-col"
    >
      <div className="px-6 py-4 border-b border-hw-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Store size={20} className="text-hw-accent" />
            <div>
              <h1 className="text-lg font-semibold text-hw-text">Skill Store</h1>
              <p className="text-xs text-hw-text-tertiary">{skills.length} skills available &middot; {installedIds.size} installed</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')} className="p-2 rounded-lg text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors">
              {viewMode === 'grid' ? <List size={16} /> : <Grid3x3 size={16} />}
            </button>
            <button onClick={loadData} className="p-2 rounded-lg text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors">
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-hw-text-tertiary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills..."
              className="w-full pl-9 pr-3 py-2 bg-hw-surface border border-hw-border rounded-lg text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveCategory(null)}
            className={cn(
              'text-[11px] px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors',
              !activeCategory ? 'bg-hw-accent/10 text-hw-accent border-hw-accent/30' : 'bg-hw-surface text-hw-text-tertiary border-hw-border hover:text-hw-text'
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
              className={cn(
                'text-[11px] px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors',
                cat === activeCategory ? 'bg-hw-accent/10 text-hw-accent border-hw-accent/30' : 'bg-hw-surface text-hw-text-tertiary border-hw-border hover:text-hw-text'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 size={24} className="animate-spin text-hw-accent" />
          </div>
        ) : skills.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center">
            <Package size={32} className="text-hw-text-tertiary mb-2" />
            <p className="text-sm text-hw-text-tertiary">No skills found</p>
            <p className="text-xs text-hw-text-tertiary mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-3 gap-4'
              : 'space-y-3'
          )}>
            {skills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                installed={installedIds.has(skill.id)}
                onInstall={() => handleInstall(skill.id)}
                onUninstall={() => handleUninstall(skill.id)}
                installing={installingId === skill.id}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

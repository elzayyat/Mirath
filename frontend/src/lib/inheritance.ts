// src/lib/inheritance.ts

export type Madhab = 'general' | 'hanafi' | 'shafii' | 'maliki' | 'hanbali';

export interface DeceasedInfo {
  name: string;
  gender: 'male' | 'female';
  totalEstate: number;
  debts: number;
  funeralExpenses: number;
  bequests: number;
}

export interface Heir {
  id: string;
  type: HeirType;
  name: string;
  count: number;
}

export type HeirType =
  | 'husband' | 'wife'
  | 'son' | 'daughter'
  | 'father' | 'mother'
  | 'fullBrother' | 'fullSister'
  | 'paternalBrother' | 'paternalSister'
  | 'maternalBrother' | 'maternalSister'
  | 'paternalGrandfather' | 'paternalGrandmother'
  | 'maternalGrandmother'
  | 'sonsSon' | 'sonsDaughter';

export interface HeirDefinition {
  type: HeirType;
  label: string;
  labelAr: string;
  category: string;
  categoryAr: string;
  gender: 'male' | 'female';
  maxCount?: number;
  blockedBy?: HeirType[];
  blocks?: HeirType[];
  fixedShare?: (heirs: Heir[], madhab: Madhab) => { numerator: number; denominator: number } | null;
  isAsaba?: boolean;
  asabaPriority?: number;
}

export interface HeirShare {
  heir: { type: HeirType; name: string; count: number };
  amount: number;
  fraction: string;
  percentage: number;
  shareType: 'fard' | 'asaba' | 'fard_asaba' | 'blocked';
  explanation: string;
  explanationAr: string;
  blocked?: boolean;
  blockReason?: string;
  blockReasonAr?: string;
  quranicRef?: string;
  quranicText?: string;
}

export interface ShareAllocation {
  amount: number;
  fraction: string;
  numerator: number;
  denominator: number;
  awlApplied?: boolean;
  raddApplied?: boolean;
  asabaApplied?: boolean;
}

export interface CalculationStep {
  stepNumber: number;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  formula?: string;
}

export interface CalculationResult {
  shares: HeirShare[];
  distributableEstate: number;
  totalAllocated: number;
  awlApplied: boolean;
  raddApplied: boolean;
  awlFactor?: number;
  raddFactor?: number;
  notes: string[];
  notesAr: string[];
  steps: CalculationStep[];
  specialCase?: string;
  specialCaseAr?: string;
}

// ============ HEIR DEFINITIONS ============

export const AVAILABLE_HEIRS: HeirDefinition[] = [
  // Spouses
  { type: 'husband', label: 'Husband', labelAr: 'الزوج', category: 'Spouse', categoryAr: 'الزوج/الزوجة', gender: 'male', maxCount: 1,
    fixedShare: (heirs) => {
      const hasDescendants = heirs.some(h => ['son', 'daughter', 'sonsSon', 'sonsDaughter'].includes(h.type));
      return hasDescendants ? { numerator: 1, denominator: 4 } : { numerator: 1, denominator: 2 };
    }
  },
  { type: 'wife', label: 'Wife', labelAr: 'الزوجة', category: 'Spouse', categoryAr: 'الزوج/الزوجة', gender: 'female', maxCount: 4,
    fixedShare: (heirs) => {
      const hasDescendants = heirs.some(h => ['son', 'daughter', 'sonsSon', 'sonsDaughter'].includes(h.type));
      return hasDescendants ? { numerator: 1, denominator: 8 } : { numerator: 1, denominator: 4 };
    }
  },
  // Children
  { type: 'son', label: 'Son', labelAr: 'الابن', category: 'Children', categoryAr: 'الأبناء', gender: 'male', isAsaba: true, asabaPriority: 1,
    blocks: ['fullBrother', 'paternalBrother', 'maternalBrother', 'fullSister', 'paternalSister', 'sonsSon']
  },
  { type: 'daughter', label: 'Daughter', labelAr: 'البنت', category: 'Children', categoryAr: 'الأبناء', gender: 'female',
    fixedShare: (heirs) => {
      const hasSon = heirs.some(h => h.type === 'son');
      if (hasSon) return null; // Asaba with son
      const daughters = heirs.filter(h => h.type === 'daughter');
      const count = daughters.reduce((sum, d) => sum + d.count, 0);
      if (count === 1) return { numerator: 1, denominator: 2 };
      if (count >= 2) return { numerator: 2, denominator: 3 };
      return null;
    },
    isAsaba: true,
    asabaPriority: 2
  },
  // Parents
  { type: 'father', label: 'Father', labelAr: 'الأب', category: 'Parents', categoryAr: 'الوالدان', gender: 'male',
    fixedShare: (heirs) => {
      const hasDescendants = heirs.some(h => ['son', 'daughter', 'sonsSon', 'sonsDaughter'].includes(h.type));
      return hasDescendants ? { numerator: 1, denominator: 6 } : null;
    },
    isAsaba: true,
    asabaPriority: 1,
    blocks: ['paternalGrandfather']
  },
  { type: 'mother', label: 'Mother', labelAr: 'الأم', category: 'Parents', categoryAr: 'الوالدان', gender: 'female',
    fixedShare: (heirs) => {
      const hasDescendants = heirs.some(h => ['son', 'daughter', 'sonsSon', 'sonsDaughter'].includes(h.type));
      const hasMultipleSiblings = heirs.filter(h => ['fullBrother', 'fullSister', 'paternalBrother', 'paternalSister', 'maternalBrother', 'maternalSister'].includes(h.type))
        .reduce((sum, h) => sum + h.count, 0) >= 2;
      if (hasDescendants || hasMultipleSiblings) return { numerator: 1, denominator: 6 };
      const hasBothParentsAndSpouse = heirs.some(h => h.type === 'father') && heirs.some(h => h.type === 'husband' || h.type === 'wife');
      if (hasBothParentsAndSpouse) return { numerator: 1, denominator: 3 };
      return { numerator: 1, denominator: 3 };
    }
  },
  // Grandparents
  { type: 'paternalGrandfather', label: 'Paternal Grandfather', labelAr: 'الجد لأب', category: 'Grandparents', categoryAr: 'الأجداد', gender: 'male',
    isAsaba: true, asabaPriority: 3,
    blockedBy: ['father', 'son']
  },
  { type: 'paternalGrandmother', label: 'Paternal Grandmother', labelAr: 'الجدة لأب', category: 'Grandparents', categoryAr: 'الأجداد', gender: 'female',
    fixedShare: () => ({ numerator: 1, denominator: 6 }),
    blockedBy: ['mother', 'father']
  },
  { type: 'maternalGrandmother', label: 'Maternal Grandmother', labelAr: 'الجدة لأم', category: 'Grandparents', categoryAr: 'الأجداد', gender: 'female',
    fixedShare: () => ({ numerator: 1, denominator: 6 }),
    blockedBy: ['mother']
  },
  // Siblings
  { type: 'fullBrother', label: 'Full Brother', labelAr: 'الأخ الشقيق', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'male',
    isAsaba: true, asabaPriority: 4,
    blockedBy: ['son', 'father', 'sonsSon'],
    blocks: ['paternalBrother', 'paternalSister']
  },
  { type: 'fullSister', label: 'Full Sister', labelAr: 'الأخت الشقيقة', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'female',
    fixedShare: (heirs) => {
      const hasFullBrother = heirs.some(h => h.type === 'fullBrother');
      if (hasFullBrother) return null;
      const hasSon = heirs.some(h => h.type === 'son');
      if (hasSon) return null;
      const sisters = heirs.filter(h => h.type === 'fullSister');
      const count = sisters.reduce((sum, s) => sum + s.count, 0);
      if (count === 1) return { numerator: 1, denominator: 2 };
      if (count >= 2) return { numerator: 2, denominator: 3 };
      return null;
    },
    isAsaba: true, asabaPriority: 5,
    blockedBy: ['son', 'father', 'sonsSon', 'fullBrother']
  },
  { type: 'paternalBrother', label: 'Paternal Brother', labelAr: 'الأخ لأب', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'male',
    isAsaba: true, asabaPriority: 5,
    blockedBy: ['son', 'father', 'fullBrother', 'sonsSon']
  },
  { type: 'paternalSister', label: 'Paternal Sister', labelAr: 'الأخت لأب', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'female',
    fixedShare: (heirs) => {
      const hasPaternalBrother = heirs.some(h => h.type === 'paternalBrother');
      if (hasPaternalBrother) return null;
      const hasSon = heirs.some(h => h.type === 'son');
      if (hasSon) return null;
      const hasFullBrother = heirs.some(h => h.type === 'fullBrother');
      if (hasFullBrother) return null;
      const sisters = heirs.filter(h => h.type === 'paternalSister');
      const count = sisters.reduce((sum, s) => sum + s.count, 0);
      if (count === 1) return { numerator: 1, denominator: 2 };
      if (count >= 2) return { numerator: 2, denominator: 3 };
      return null;
    },
    blockedBy: ['son', 'father', 'fullBrother', 'fullSister', 'paternalBrother', 'sonsSon']
  },
  { type: 'maternalBrother', label: 'Maternal Brother', labelAr: 'الأخ لأم', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'male',
    fixedShare: () => ({ numerator: 1, denominator: 6 }),
    blockedBy: ['son', 'daughter', 'father', 'sonsSon']
  },
  { type: 'maternalSister', label: 'Maternal Sister', labelAr: 'الأخت لأم', category: 'Siblings', categoryAr: 'الإخوة والأخوات', gender: 'female',
    fixedShare: (heirs) => {
      const siblings = heirs.filter(h => ['maternalBrother', 'maternalSister'].includes(h.type));
      const totalCount = siblings.reduce((sum, s) => sum + s.count, 0);
      if (totalCount === 1) return { numerator: 1, denominator: 6 };
      if (totalCount >= 2) return { numerator: 1, denominator: 3 };
      return null;
    },
    blockedBy: ['son', 'daughter', 'father', 'sonsSon']
  },
  // Descendants of children
  { type: 'sonsSon', label: "Son's Son", labelAr: 'ابن الابن', category: 'Descendants', categoryAr: 'أبناء الأبناء', gender: 'male',
    isAsaba: true, asabaPriority: 2,
    blockedBy: ['son', 'sonsSon']
  },
  { type: 'sonsDaughter', label: "Son's Daughter", labelAr: 'بنت الابن', category: 'Descendants', categoryAr: 'أبناء الأبناء', gender: 'female',
    fixedShare: (heirs) => {
      const hasSonsSon = heirs.some(h => h.type === 'sonsSon');
      if (hasSonsSon) return null;
      const daughters = heirs.filter(h => h.type === 'sonsDaughter');
      const count = daughters.reduce((sum, d) => sum + d.count, 0);
      if (count === 1) return { numerator: 1, denominator: 2 };
      if (count >= 2) return { numerator: 2, denominator: 3 };
      return null;
    },
    blockedBy: ['son', 'daughter']
  },
];

// Helper functions
export function getHeirLabel(type: HeirType): string {
  return AVAILABLE_HEIRS.find(h => h.type === type)?.label || type;
}

export function getHeirLabelAr(type: HeirType): string {
  return AVAILABLE_HEIRS.find(h => h.type === type)?.labelAr || type;
}

// Check if an heir has descendants
function hasDescendants(heirs: Heir[]): boolean {
  return heirs.some(h => ['son', 'daughter', 'sonsSon', 'sonsDaughter'].includes(h.type));
}

// Apply Hajb (exclusion) rules
function applyHajb(heirs: Heir[], deceasedGender: string): Heir[] {
  const result: Heir[] = [];
  const heirMap = new Map(heirs.map(h => [h.type, h]));

  for (const heir of heirs) {
    const definition = AVAILABLE_HEIRS.find(d => d.type === heir.type);
    if (!definition) continue;

    let isBlocked = false;
    let blockReason = '';
    let blockReasonAr = '';

    // Check blocking rules
    if (definition.blockedBy) {
      for (const blockerType of definition.blockedBy) {
        const blocker = heirMap.get(blockerType);
        if (blocker && blocker.count > 0) {
          isBlocked = true;
          const blockerDef = AVAILABLE_HEIRS.find(d => d.type === blockerType);
          blockReason = `Blocked by ${blockerDef?.label || blockerType}`;
          blockReasonAr = `محجوب بسبب وجود ${blockerDef?.labelAr || blockerType}`;
          break;
        }
      }
    }

    // Special case: Husband/Wife cannot be blocked
    if (heir.type === 'husband' || heir.type === 'wife') {
      isBlocked = false;
    }

    // Special case: Paternal grandmother with mother present (depends on madhab)
    if (heir.type === 'paternalGrandmother') {
      const hasMother = heirs.some(h => h.type === 'mother');
      if (hasMother) {
        isBlocked = true;
        blockReason = 'Blocked by mother (in General view)';
        blockReasonAr = 'محجوبة بسبب وجود الأم (في الرأي العام)';
      }
    }

    if (!isBlocked) {
      result.push(heir);
    } else {
      result.push({ ...heir, name: `${heir.name} (Blocked)` });
    }
  }

  return result;
}

// Calculate fixed shares (Faraidh)
function calculateFixedShares(
  heirs: Heir[],
  netEstate: number,
  madhab: Madhab
): { shares: Map<string, ShareAllocation>; totalFraction: number } {
  const shares = new Map();
  let totalFraction = 0;

  for (const heir of heirs) {
    const definition = AVAILABLE_HEIRS.find(d => d.type === heir.type);
    if (!definition) continue;

    let fixedShare = null;
    if (definition.fixedShare) {
      fixedShare = definition.fixedShare(heirs, madhab);
    }

    if (fixedShare) {
      const { numerator, denominator } = fixedShare;
      const fractionValue = numerator / denominator;
      const amount = netEstate * fractionValue;

      shares.set(heir.type, {
        amount,
        fraction: `${numerator}/${denominator}`,
        numerator,
        denominator,
      });

      totalFraction += fractionValue;
    } else if (definition.isAsaba) {
      // Will handle asaba later
      shares.set(heir.type, { amount: 0, fraction: 'Asaba', numerator: 0, denominator: 1 });
    }
  }

  return { shares, totalFraction };
}

// Apply Awl (proportional reduction when shares exceed 100%)
function applyAwl(
  shares: Map<string, ShareAllocation>,
  totalFraction: number,
  netEstate: number
): { shares: Map<string, ShareAllocation>; factor: number } {
  const factor = 1 / totalFraction;
  const newShares = new Map();

  for (const [type, data] of shares.entries()) {
    const newAmount = netEstate * (data.numerator / data.denominator) * factor;
    const newNumerator = data.numerator;
    const newDenominator = Math.round(data.denominator / factor);

    newShares.set(type, {
      ...data,
      amount: newAmount,
      fraction: `${newNumerator}/${newDenominator}`,
      awlApplied: true,
    });
  }

  return { shares: newShares, factor };
}

// Distribute Asaba (residue)
function distributeAsaba(
  heirs: Heir[],
  shares: Map<string, any>,
  netEstate: number,
  totalAllocated: number
): Map<string, any> {
  const asabaHeirs = heirs
    .filter(h => {
      const def = AVAILABLE_HEIRS.find(d => d.type === h.type);
      return def?.isAsaba && !shares.has(h.type);
    })
    .sort((a, b) => {
      const defA = AVAILABLE_HEIRS.find(d => d.type === a.type);
      const defB = AVAILABLE_HEIRS.find(d => d.type === b.type);
      return (defA?.asabaPriority || 999) - (defB?.asabaPriority || 999);
    });

  if (asabaHeirs.length === 0) return shares;

  const remainingAmount = netEstate - totalAllocated;
  if (remainingAmount <= 0) return shares;

  // Calculate male:female ratio (2:1 for Asaba)
  let maleShares = 0;
  let femaleShares = 0;

  for (const heir of asabaHeirs) {
    const def = AVAILABLE_HEIRS.find(d => d.type === heir.type);
    if (def?.gender === 'male') {
      maleShares += heir.count * 2;
    } else {
      femaleShares += heir.count * 1;
    }
  }

  const totalAsabaShares = maleShares + femaleShares;
  const unitValue = remainingAmount / totalAsabaShares;

  for (const heir of asabaHeirs) {
    const def = AVAILABLE_HEIRS.find(d => d.type === heir.type);
    const shareCount = def?.gender === 'male' ? heir.count * 2 : heir.count * 1;
    const amount = unitValue * shareCount;

    shares.set(heir.type, {
      amount,
      fraction: 'Asaba',
      asabaApplied: true,
    });
  }

  return shares;
}

// Apply Radd (surplus return when shares under 100%)
function applyRadd(
  shares: Map<string, any>,
  heirs: Heir[],
  netEstate: number,
  totalAllocated: number,
  madhab: Madhab
): { shares: Map<string, ShareAllocation>; factor: number } {
  const remainingAmount = netEstate - totalAllocated;
  if (remainingAmount <= 0.01) return { shares, factor: 1 };

  // Get heirs eligible for Radd (exclude spouses in most madhabs)
  const eligibleHeirs = heirs.filter(h => {
    if (madhab === 'hanafi' || madhab === 'hanbali' || madhab === 'general') {
      return h.type !== 'husband' && h.type !== 'wife';
    }
    if (madhab === 'maliki') {
      return h.type !== 'wife';
    }
    return true; // Shafii includes spouses in some opinions
  });

  const eligibleShareTypes: string[] = eligibleHeirs.map(h => h.type);
  let totalEligibleFraction = 0;

  for (const [type, data] of shares.entries()) {
    if (eligibleShareTypes.includes(type) && data.numerator && data.denominator) {
      totalEligibleFraction += data.numerator / data.denominator;
    }
  }

  if (totalEligibleFraction === 0) return { shares, factor: 1 };

  const factor = 1 / totalEligibleFraction;
  const newShares = new Map();

  for (const [type, data] of shares.entries()) {
    if (eligibleShareTypes.includes(type) && data.numerator && data.denominator) {
      const newAmount = netEstate * (data.numerator / data.denominator) * factor;
      newShares.set(type, { ...data, amount: newAmount, raddApplied: true });
    } else {
      newShares.set(type, data);
    }
  }

  return { shares: newShares, factor };
}

// Format fraction to readable string
function formatFraction(numerator: number, denominator: number): string {
  if (numerator === 0) return '0';
  if (numerator === denominator) return '1';
  return `${numerator}/${denominator}`;
}

// Main calculation function
export function calculateInheritance(
  deceased: DeceasedInfo,
  heirs: Heir[],
  madhab: Madhab
): CalculationResult {
  const steps: CalculationStep[] = [];

  // Step 1: Calculate Net Estate
  const grossEstate = deceased.totalEstate;
  const totalDeductions = deceased.debts + deceased.funeralExpenses;
  const maxBequest = Math.max(0, (grossEstate - totalDeductions) / 3);
  const bequestAmount = Math.min(deceased.bequests, maxBequest);
  const netEstate = grossEstate - totalDeductions - bequestAmount;

  steps.push({
    stepNumber: 1,
    title: 'Calculate Net Estate',
    titleAr: 'حساب صافي التركة',
    description: `Total assets (${grossEstate}) minus debts (${deceased.debts}), funeral expenses (${deceased.funeralExpenses}), and bequests (${bequestAmount})`,
    descriptionAr: `إجمالي الأصول (${grossEstate}) ناقص الديون (${deceased.debts}) ومصاريف الجنازة (${deceased.funeralExpenses}) والوصايا (${bequestAmount})`,
    formula: `${grossEstate} - ${totalDeductions} - ${bequestAmount} = ${netEstate}`,
  });

  // Step 2: Apply Hajb (Exclusion)
  const eligibleHeirs = applyHajb(heirs, deceased.gender);

  steps.push({
    stepNumber: 2,
    title: 'Apply Hajb (Exclusion Rules)',
    titleAr: 'تطبيق الحجب',
    description: `${heirs.length} heirs before exclusion, ${eligibleHeirs.length} after applying Hajb rules`,
    descriptionAr: `${heirs.length} وارث قبل الحجب، ${eligibleHeirs.length} بعد تطبيق قواعد الحجب`,
  });

  // Step 3: Calculate Fixed Shares
  let { shares, totalFraction } = calculateFixedShares(eligibleHeirs, netEstate, madhab);
  let totalAllocated = 0;
  let awlApplied = false;
  let awlFactor = 1;
  let raddApplied = false;
  let raddFactor = 1;

  for (const [_, data] of shares.entries()) {
    totalAllocated += data.amount || 0;
  }

  steps.push({
    stepNumber: 3,
    title: 'Calculate Fixed Shares (Faraidh)',
    titleAr: 'حساب الأنصبة المقدرة (الفرائض)',
    description: `Total fixed shares fraction: ${(totalFraction * 100).toFixed(2)}%`,
    descriptionAr: `مجموع الأنصبة المقدرة: ${(totalFraction * 100).toFixed(2)}%`,
    formula: `Total = ${totalFraction.toFixed(4)} of estate`,
  });

  // Step 4: Apply Awl if needed
  if (totalFraction > 1) {
    const result = applyAwl(shares, totalFraction, netEstate);
    shares = result.shares;
    awlFactor = result.factor;
    awlApplied = true;

    steps.push({
      stepNumber: 4,
      title: 'Apply Awl (Proportional Reduction)',
      titleAr: 'تطبيق العول',
      description: `Fixed shares exceed 100% (${(totalFraction * 100).toFixed(2)}%). All shares reduced proportionally.`,
      descriptionAr: `الأنصبة المقدرة تجاوزت 100% (${(totalFraction * 100).toFixed(2)}%). تم تخفيض جميع الأنصبة بنسبة متساوية.`,
      formula: `Reduction factor: 1/${totalFraction.toFixed(4)} = ${awlFactor.toFixed(4)}`,
    });

    // Recalculate total allocated
    totalAllocated = 0;
    for (const [_, data] of shares.entries()) {
      totalAllocated += data.amount || 0;
    }
  }

  // Step 5: Distribute Asaba
  shares = distributeAsaba(eligibleHeirs, shares, netEstate, totalAllocated);

  // Recalculate total allocated after Asaba
  totalAllocated = 0;
  for (const [_, data] of shares.entries()) {
    totalAllocated += data.amount || 0;
  }

  steps.push({
    stepNumber: 5,
    title: 'Distribute Asaba (Residuary Heirs)',
    titleAr: 'توزيع العصبة',
    description: `Remaining estate after fixed shares: ${(netEstate - totalAllocated + (shares.size > 0 ? 0 : netEstate)).toFixed(2)}`,
    descriptionAr: `ما تبقى من التركة بعد الأنصبة المقدرة: ${(netEstate - totalAllocated + (shares.size > 0 ? 0 : netEstate)).toFixed(2)}`,
  });

  // Step 6: Apply Radd if needed
  if (totalAllocated < netEstate && totalAllocated > 0) {
    const result = applyRadd(shares, eligibleHeirs, netEstate, totalAllocated, madhab);
    shares = result.shares;
    raddFactor = result.factor;
    raddApplied = true;

    steps.push({
      stepNumber: 6,
      title: 'Apply Radd (Surplus Return)',
      titleAr: 'تطبيق الرد',
      description: `Surplus of ${(netEstate - totalAllocated).toFixed(2)} returned proportionally to eligible heirs (excluding spouses in most madhabs).`,
      descriptionAr: `الفائض وقدره ${(netEstate - totalAllocated).toFixed(2)} تم رده بنسبة متساوية للورثة المستحقين (باستثناء الزوج/الزوجة في معظم المذاهب).`,
    });
  }

  // Build final shares list
  const finalShares: HeirShare[] = [];

  for (const heir of eligibleHeirs) {
    const shareData = shares.get(heir.type);
    const definition = AVAILABLE_HEIRS.find(d => d.type === heir.type);
    const amount = shareData?.amount || 0;
    const percentage = netEstate > 0 ? (amount / netEstate) * 100 : 0;

    let shareType: 'fard' | 'asaba' | 'fard_asaba' | 'blocked' = 'fard';
    let explanation = '';
    let explanationAr = '';
    let quranicRef = '';
    let quranicText = '';

    if (shareData?.awlApplied) {
      explanation += ' (Awl applied) ';
      explanationAr += ' (تم تطبيق العول) ';
    }
    if (shareData?.raddApplied) {
      explanation += ' (Radd applied) ';
      explanationAr += ' (تم تطبيق الرد) ';
    }
    if (shareData?.asabaApplied) {
      shareType = 'asaba';
      explanation = `Receives residue as Asaba heir. ${explanation}`;
      explanationAr = `يرث الباقي كعاصب. ${explanationAr}`;
    } else if (shareData?.fraction && shareData.fraction !== 'Asaba') {
      shareType = 'fard';
      // Add Quranic references based on heir type
      switch (heir.type) {
        case 'husband':
          quranicRef = 'Surah An-Nisa 4:12';
          quranicText = 'وَلَكُمْ نِصْفُ مَا تَرَكَ أَزْوَاجُكُمْ إِن لَّمْ يَكُن لَّهُنَّ وَلَدٌ';
          explanation = `Husband receives ${shareData.fraction} of estate${shareData.awlApplied ? ' (after Awl)' : ''}.`;
          explanationAr = `الزوج يرث ${shareData.fraction} من التركة${shareData.awlApplied ? ' (بعد العول)' : ''}.`;
          break;
        case 'wife':
          quranicRef = 'Surah An-Nisa 4:12';
          quranicText = 'وَلَهُنَّ الرُّبُعُ مِمَّا تَرَكْتُمْ إِن لَّمْ يَكُن لَّكُمْ وَلَدٌ';
          explanation = `Wife receives ${shareData.fraction} of estate${shareData.awlApplied ? ' (after Awl)' : ''}.`;
          explanationAr = `الزوجة ترث ${shareData.fraction} من التركة${shareData.awlApplied ? ' (بعد العول)' : ''}.`;
          break;
        case 'daughter':
          quranicRef = 'Surah An-Nisa 4:11';
          quranicText = 'فَإِن كُنَّ نِسَاءً فَوْقَ اثْنَتَيْنِ فَلَهُنَّ ثُلُثَا مَا تَرَكَ';
          explanation = `Daughter receives ${shareData.fraction} of estate${shareData.asabaApplied ? ' plus Asaba' : ''}.`;
          explanationAr = `البنت ترث ${shareData.fraction} من التركة${shareData.asabaApplied ? ' بالإضافة إلى العصبة' : ''}.`;
          break;
        case 'mother':
          quranicRef = 'Surah An-Nisa 4:11';
          quranicText = 'وَلأَبَوَيْهِ لِكُلِّ وَاحِدٍ مِّنْهُمَا السُّدُسُ مِمَّا تَرَكَ إِن كَانَ لَهُ وَلَدٌ';
          explanation = `Mother receives ${shareData.fraction} of estate.`;
          explanationAr = `الأم ترث ${shareData.fraction} من التركة.`;
          break;
        case 'father':
          quranicRef = 'Surah An-Nisa 4:11';
          quranicText = 'وَلأَبَوَيْهِ لِكُلِّ وَاحِدٍ مِّنْهُمَا السُّدُسُ مِمَّا تَرَكَ إِن كَانَ لَهُ وَلَدٌ';
          explanation = `Father receives ${shareData.fraction} of estate${shareData.asabaApplied ? ' and residue as Asaba' : ''}.`;
          explanationAr = `الأب يرث ${shareData.fraction} من التركة${shareData.asabaApplied ? ' والباقي كعاصب' : ''}.`;
          break;
        default:
          explanation = `Receives ${shareData.fraction} of estate.`;
          explanationAr = `يرث ${shareData.fraction} من التركة.`;
      }
    } else if (!shareData) {
      shareType = 'blocked';
      explanation = `Blocked by Hajb rules.`;
      explanationAr = `محجوب وفقاً لقواعد الحجب.`;
    }

    finalShares.push({
      heir: {
        type: heir.type,
        name: definition?.label || heir.type,
        count: heir.count,
      },
      amount,
      fraction: shareData?.fraction || '0',
      percentage,
      shareType,
      explanation: explanation.trim(),
      explanationAr: explanationAr.trim(),
      blocked: shareType === 'blocked',
      blockReason: shareType === 'blocked' ? `Excluded by Hajb` : undefined,
      blockReasonAr: shareType === 'blocked' ? `محجوب` : undefined,
      quranicRef: quranicRef || undefined,
      quranicText: quranicText || undefined,
    });
  }

  // Add blocked heirs that weren't in eligible list
  for (const heir of heirs) {
    if (!eligibleHeirs.find(h => h.type === heir.type)) {
      const definition = AVAILABLE_HEIRS.find(d => d.type === heir.type);
      finalShares.push({
        heir: {
          type: heir.type,
          name: definition?.label || heir.type,
          count: heir.count,
        },
        amount: 0,
        fraction: '0',
        percentage: 0,
        shareType: 'blocked',
        explanation: `Blocked by Hajb rules due to presence of blocking heir.`,
        explanationAr: `محجوب وفقاً لقواعد الحجب بسبب وجود وارث مانع.`,
        blocked: true,
        blockReason: `Excluded by Hajb`,
        blockReasonAr: `محجوب`,
      });
    }
  }

  const notes: string[] = [];
  const notesAr: string[] = [];

  if (awlApplied) {
    notes.push(`Awl (عول) was applied because fixed shares exceeded 100%. All shares were proportionally reduced by factor ${awlFactor.toFixed(4)}.`);
    notesAr.push(`تم تطبيق العول لأن الأنصبة المقدرة تجاوزت 100%. تم تخفيض جميع الأنصبة بنسبة ${awlFactor.toFixed(4)}.`);
  }
  if (raddApplied) {
    notes.push(`Radd (رد) was applied because distributed shares were less than 100%. Surplus returned proportionally to eligible heirs.`);
    notesAr.push(`تم تطبيق الرد لأن الأنصبة الموزعة كانت أقل من 100%. تم رد الفائض بنسبة متساوية للورثة المستحقين.`);
  }
  if (deceased.bequests > maxBequest && maxBequest > 0) {
    notes.push(`Bequests exceeded the 1/3 limit (max ${maxBequest.toFixed(2)}). Reduced to ${bequestAmount.toFixed(2)}.`);
    notesAr.push(`الوصايا تجاوزت حد الثلث (الحد الأقصى ${maxBequest.toFixed(2)}). تم تخفيضها إلى ${bequestAmount.toFixed(2)}.`);
  }

  // Check for special case: Umariyatain
  const hasHusbandOrWife = heirs.some(h => h.type === 'husband' || h.type === 'wife');
  const hasParents = heirs.some(h => h.type === 'father') && heirs.some(h => h.type === 'mother');
  const noChildren = !hasDescendants(heirs);
  let specialCase: string | undefined;
  let specialCaseAr: string | undefined;

  if (hasHusbandOrWife && hasParents && noChildren) {
    specialCase = 'Umariyatain (عمريتين) - Mother receives 1/3 of remainder after spouse, not 1/3 of total estate.';
    specialCaseAr = 'عمريتين - الأم ترث ثلث ما تبقى بعد الزوج/الزوجة، وليس ثلث التركة كاملة.';
  }

  return {
    shares: finalShares,
    distributableEstate: netEstate,
    totalAllocated,
    awlApplied,
    raddApplied,
    awlFactor: awlApplied ? awlFactor : undefined,
    raddFactor: raddApplied ? raddFactor : undefined,
    notes,
    notesAr,
    steps,
    specialCase,
    specialCaseAr,
  };
}

// Validation function for heirs
export interface ValidationError {
  severity: 'error' | 'warning';
  message: string;
  messageAr: string;
}

export function validateHeirs(heirs: Heir[], deceasedGender: string): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check for duplicate spouse
  const hasHusband = heirs.some(h => h.type === 'husband');
  const hasWife = heirs.some(h => h.type === 'wife');

  if (hasHusband && hasWife) {
    errors.push({
      severity: 'error',
      message: 'Cannot have both husband and wife as heirs - check deceased gender',
      messageAr: 'لا يمكن وجود زوج وزوجة معاً كوارثين - تحقق من جنس المتوفى',
    });
  }

  if (deceasedGender === 'male' && hasHusband) {
    errors.push({
      severity: 'error',
      message: 'Husband cannot be an heir when deceased is male',
      messageAr: 'الزوج لا يمكن أن يكون وارثاً عندما يكون المتوفى ذكراً',
    });
  }

  if (deceasedGender === 'female' && hasWife) {
    errors.push({
      severity: 'error',
      message: 'Wife cannot be an heir when deceased is female',
      messageAr: 'الزوجة لا يمكن أن تكون وارثة عندما تكون المتوفاة أنثى',
    });
  }

  // Check wife count
  const wife = heirs.find(h => h.type === 'wife');
  if (wife && wife.count > 4) {
    errors.push({
      severity: 'error',
      message: 'Maximum 4 wives allowed in Islamic law',
      messageAr: 'الحد الأقصى 4 زوجات في الشريعة الإسلامية',
    });
  }

  return errors;
}

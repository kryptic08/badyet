export function normalizeName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function splitPhp(
  centavos: number,
  options?: { hidden?: boolean; showCentavos?: boolean }
): { whole: string; cents: string } {
  if (options?.hidden) {
    return { whole: '₱••••', cents: '' };
  }
  const neg = centavos < 0 ? '-' : '';
  const abs = Math.abs(Math.round(centavos));
  if (options?.showCentavos === false) {
    const rounded = Math.round(abs / 100);
    return { whole: `${neg}₱${rounded.toLocaleString('en-PH')}`, cents: '' };
  }
  const pesos = Math.floor(abs / 100);
  const rem = abs % 100;
  return {
    whole: `${neg}₱${pesos.toLocaleString('en-PH')}`,
    cents: `.${String(rem).padStart(2, '0')}`,
  };
}

export function formatPhp(
  centavos: number,
  options?: { hidden?: boolean; showCentavos?: boolean }
): string {
  const { whole, cents } = splitPhp(centavos, options);
  return `${whole}${cents}`;
}

export function evalCalcExpression(expr: string): number {
  const cleaned = expr.replace(/[^0-9+\-*/.]/g, '').replace(/[+\-*/.]+$/, '');
  if (!cleaned) return 0;
  try {
    // Safe arithmetic evaluator for basic + - * / expressions
    const tokens = cleaned.match(/(\d+\.?\d*|\.\d+|[+\-*/])/g);
    if (!tokens || tokens.length === 0) return 0;

    // First pass: * and /
    const stack: (number | string)[] = [];
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if ((tok === '*' || tok === '/') && stack.length > 0 && i + 1 < tokens.length) {
        const prev = Number(stack.pop());
        const next = Number(tokens[i + 1]);
        if (tok === '*') {
          stack.push(prev * next);
        } else {
          stack.push(next === 0 ? prev : prev / next);
        }
        i += 2;
      } else {
        stack.push(tok === '+' || tok === '-' ? tok : Number(tok));
        i += 1;
      }
    }

    // Second pass: + and -
    let result = typeof stack[0] === 'number' ? stack[0] : 0;
    let idx = 1;
    while (idx < stack.length) {
      const op = stack[idx];
      const val = typeof stack[idx + 1] === 'number' ? (stack[idx + 1] as number) : 0;
      if (op === '+') result += val;
      else if (op === '-') result -= val;
      idx += 2;
    }

    return Number.isFinite(result) && result >= 0 ? Math.round(result * 100) / 100 : 0;
  } catch {
    return 0;
  }
}

export function getDateGroupLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startYesterday = new Date(startToday);
  startYesterday.setDate(startYesterday.getDate() - 1);
  const startTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (startTarget.getTime() === startToday.getTime()) return 'Today';
  if (startTarget.getTime() === startYesterday.getTime()) return 'Yesterday';
  return d.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
}

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isSameDay) {
    return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

export function formatDueBadge(dueDateIso: string): { label: string; daysAway: number; isUrgent: boolean } {
  const parts = dueDateIso.split('-').map(Number);
  const due = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: `Overdue ${Math.abs(diffDays)}d`, daysAway: diffDays, isUrgent: true };
  if (diffDays === 0) return { label: 'Due Today', daysAway: 0, isUrgent: true };
  if (diffDays === 1) return { label: 'Due Tomorrow', daysAway: 1, isUrgent: true };
  if (diffDays <= 5) return { label: `Due in ${diffDays}d`, daysAway: diffDays, isUrgent: true };
  return {
    label: `Due ${due.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`,
    daysAway: diffDays,
    isUrgent: false,
  };
}

export function getCutoffInfo(mode: 'kinsenas' | 'monthly' | 'custom', customDay: number): {
  label: string;
  daysLeft: number;
  startDate: Date;
} {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const day = now.getDate();
  const lastDayOfMonth = new Date(y, m + 1, 0).getDate();
  const monthShort = now.toLocaleDateString('en-PH', { month: 'short' });

  if (mode === 'kinsenas') {
    if (day <= 15) {
      return {
        label: `Kinsenas · ${monthShort} 1–15`,
        daysLeft: Math.max(1, 15 - day + 1),
        startDate: new Date(y, m, 1),
      };
    }
    return {
      label: `Katapusan · ${monthShort} 16–${lastDayOfMonth}`,
      daysLeft: Math.max(1, lastDayOfMonth - day + 1),
      startDate: new Date(y, m, 16),
    };
  }
  if (mode === 'monthly') {
    return {
      label: `${monthShort} ${y} Cycle`,
      daysLeft: Math.max(1, lastDayOfMonth - day + 1),
      startDate: new Date(y, m, 1),
    };
  }
  const safeDay = Math.min(28, Math.max(1, customDay));
  if (day >= safeDay) {
    const nextEnd = new Date(y, m + 1, safeDay);
    const daysLeft = Math.max(1, Math.ceil((nextEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    return { label: `Cutoff · Every ${safeDay}th`, daysLeft, startDate: new Date(y, m, safeDay) };
  }
  const nextEnd = new Date(y, m, safeDay);
  const daysLeft = Math.max(1, Math.ceil((nextEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  return { label: `Cutoff · Every ${safeDay}th`, daysLeft, startDate: new Date(y, m - 1, safeDay) };
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

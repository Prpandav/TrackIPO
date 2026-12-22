const REGISTRAR_META = {
  kfintech: {
    label: 'KFintech',
    tone: 'brand',
  },
  linkintime: {
    label: 'Link Intime',
    tone: 'indigo',
  },
  bigshare: {
    label: 'Bigshare',
    tone: 'warning',
  },
  cameo: {
    label: 'Cameo',
    tone: 'success',
  },
};

const IPO_STATUS_LABELS = {
  upcoming: 'Upcoming',
  open: 'Open',
  closed: 'Closed',
  allotting: 'Allotting',
  allotted: 'Allotted',
  listed: 'Listed',
};

export function getRegistrarMeta(registrar) {
  const key = String(registrar || '').toLowerCase().trim();
  return (
    REGISTRAR_META[key] || {
      label: registrar || 'Registrar',
      tone: 'neutral',
    }
  );
}

export function formatIpoStatus(status) {
  const key = String(status || '').toLowerCase().trim();
  if (!key) return 'TBA';
  return IPO_STATUS_LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatPrice(val) {
  if (!val || val === '--') return 'Book Building';
  let clean = String(val)
    .replace(/&amp;#8377;?/gi, '₹')
    .replace(/&#?8377;?/gi, '₹')
    .replace(/&amp;/gi, '&')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .trim();
  if (clean && !clean.startsWith('₹') && /^[0-9]/.test(clean)) {
    clean = `₹${clean}`;
  }
  return clean || 'Book Building';
}

export function parseGmp(gmp, gmpPercent) {
  const cleanGmp = gmp
    ? String(gmp)
        .replace(/&amp;#8377;?/gi, '')
        .replace(/&#?8377;?/gi, '')
        .replace(/₹/g, '')
        .trim()
    : '';

  if (!cleanGmp || cleanGmp === '--') {
    return { label: '—', positive: false };
  }

  const gmpNum = parseFloat(cleanGmp.replace(/[^0-9.-]/g, ''));
  if (!isNaN(gmpNum) && gmpNum > 0) {
    return {
      label: `+₹${cleanGmp}${gmpPercent ? ` (${gmpPercent})` : ''}`,
      positive: true,
    };
  }
  if (!isNaN(gmpNum) && gmpNum === 0) {
    return { label: '₹0 (0%)', positive: false };
  }
  return { label: `₹${cleanGmp}`, positive: false };
}

export function getInitials(text, fallback = 'IP', maxLength = 2) {
  const cleaned = String(text || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, maxLength)
    .toUpperCase();
  return cleaned || fallback;
}

export function formatAllotmentQty(item, emptyLabel = '—') {
  if (item?.shares_allotted) {
    return `${item.shares_allotted} ${item.shares_allotted === 1 ? 'share' : 'shares'}`;
  }
  if (item?.lots_allotted) {
    return `${item.lots_allotted} ${item.lots_allotted === 1 ? 'lot' : 'lots'}`;
  }
  return emptyLabel;
}

export function isValidPan(pan) {
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(String(pan || '').toUpperCase().trim());
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

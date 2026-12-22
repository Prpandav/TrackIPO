import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { Badge } from './ui/Badge';

const STATUS_MAP = {
  allotted: { label: 'Allotted', tone: 'success', icon: CheckCircle2 },
  not_allotted: { label: 'Not Allotted', tone: 'danger', icon: XCircle },
  checking: { label: 'Checking', tone: 'info', icon: Loader2, spin: true },
  manual_required: { label: 'Manual Check', tone: 'warning', icon: AlertTriangle },
  failed: { label: 'Failed', tone: 'danger', icon: XCircle },
  pending: { label: 'Pending', tone: 'neutral', icon: Clock },
};

export const StatusBadge = ({ status, size = 'md', className }) => {
  const cfg = STATUS_MAP[status] || STATUS_MAP.pending;
  const Icon = cfg.icon;

  return (
    <Badge tone={cfg.tone} size={size} className={className}>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${cfg.spin ? 'animate-spin' : ''}`} />
      <span>{cfg.label}</span>
    </Badge>
  );
};

export default StatusBadge;

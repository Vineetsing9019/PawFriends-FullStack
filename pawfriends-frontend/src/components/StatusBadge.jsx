const WORDS = { REVIEW: 'In review', VISIT: 'Visit booked', WITHDRAWN: 'Removed' };

// "AVAILABLE" -> "Available", "REVIEW" -> "In review": the words for a status in a menu
export function statusWord(status) {
  return WORDS[status] || (status ? status[0] + status.slice(1).toLowerCase() : '');
}

// Coloured label for a status
export default function StatusBadge({ status }) {
  const colours = {
    AVAILABLE: 'text-bg-success',
    APPROVED: 'text-bg-success',
    PENDING: 'text-bg-warning',
    VISIT: 'text-bg-info',
    REVIEW: 'text-bg-info',
    ADOPTED: 'text-bg-primary',
    REJECTED: 'text-bg-danger',
    CANCELLED: 'text-bg-secondary',
    WITHDRAWN: 'text-bg-secondary',
  };
  return <span className={'badge ' + (colours[status] || 'text-bg-secondary')}>{statusWord(status).toUpperCase()}</span>
}

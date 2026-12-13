// Coloured label for a status
export default function StatusBadge({ status }) {
  const colours = {
    AVAILABLE: 'text-bg-success',
    APPROVED: 'text-bg-success',
    PENDING: 'text-bg-warning',
    REVIEW: 'text-bg-info',
    ADOPTED: 'text-bg-primary',
    REJECTED: 'text-bg-danger',
    CANCELLED: 'text-bg-secondary',
  };
  const words = { REVIEW: 'IN REVIEW' };
  return <span className={'badge ' + (colours[status] || 'text-bg-secondary')}>{words[status] || status}</span>
}

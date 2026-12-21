import { Badge } from './badge';

/**
 * Says only that the project has a RERA registration number on file. It is not an
 * endorsement or verification (the registration number and its source are on the
 * project page). Renders nothing when there is no number.
 */
export function ReraBadge({ registrationNo }: { registrationNo: string | null }) {
  if (!registrationNo) return null;
  return (
    <Badge tone="positive" className="shrink-0">
      RERA
    </Badge>
  );
}

import { RoutePreviewShell } from '@/components/layout/RoutePreviewShell';
import { SHELL_ROUTE_COPY } from '@/lib/config/shell-routes';

export default function RefundsPage() {
  return <RoutePreviewShell {...SHELL_ROUTE_COPY.refunds!} />;
}

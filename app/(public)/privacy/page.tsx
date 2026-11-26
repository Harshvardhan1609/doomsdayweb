import { RoutePreviewShell } from '@/components/layout/RoutePreviewShell';
import { SHELL_ROUTE_COPY } from '@/lib/config/shell-routes';

export default function PrivacyPage() {
  return <RoutePreviewShell {...SHELL_ROUTE_COPY.privacy!} />;
}

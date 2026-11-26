'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { exportAdminCsvAction } from '@/lib/server/actions/admin';
import { Button, Toast } from '@/components/ui';

export function CsvExportButton({
  module,
  label = 'Export CSV (PII masked)',
}: {
  module: 'users' | 'audit' | 'interest';
  label?: string;
}) {
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ open: boolean; title: string; desc: string }>({
    open: false,
    title: '',
    desc: '',
  });

  async function handleExport() {
    setExporting(true);
    const res = await exportAdminCsvAction({ module, maskPii: true });
    setExporting(false);

    if (!res.ok) {
      setToast({
        open: true,
        title: 'Export failed',
        desc: `${res.error} (Ref: ${res.correlationId.slice(0, 8)})`,
      });
      return;
    }

    const blob = new Blob([res.data.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = res.data.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setToast({
      open: true,
      title: `Exported ${res.data.rowCount} row(s)`,
      desc: `PII masked & logged in audit_log (Ref: ${res.correlationId.slice(0, 8)})`,
    });
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={handleExport} disabled={exporting}>
        <Download className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
        {label}
      </Button>
      <Toast
        open={toast.open}
        tone="success"
        title={toast.title}
        description={toast.desc}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </>
  );
}

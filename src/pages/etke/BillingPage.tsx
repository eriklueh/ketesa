import { useQuery } from "@tanstack/react-query";
import { Download, CreditCard, Copy } from "lucide-react";
import { useState } from "react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import type { Payment } from "../../providers/types";
import createLogger from "../../utils/logger";

const log = createLogger("billing");

const TruncatedUUID = ({ uuid }: { uuid: string }) => {
  const short = `${uuid.slice(0, 8)}...${uuid.slice(-6)}`;
  const copyToClipboard = () => navigator.clipboard.writeText(uuid);

  return (
    <span className="inline-flex items-center gap-1" title={uuid}>
      <span className="font-mono text-xs">{short}</span>
      <button type="button" onClick={copyToClipboard} className="rounded p-0.5 hover:bg-accent">
        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
      </button>
    </span>
  );
};

export function BillingPage() {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const notify = useNotify();
  const translate = useTranslate();
  const locale = useLocale();
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  useDocTitle(translate("etkecc.billing.name"));

  const { data, isLoading, error } = useQuery({
    queryKey: ["payments", etkeccAdmin, locale],
    queryFn: () => dataProvider.getPayments(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const paymentsData = data?.payments ?? [];
  const maintenance = data?.maintenance ?? false;
  const failure = error instanceof Error ? error.message : error ? String(error) : null;

  const handleInvoiceDownload = async (transactionId: string) => {
    if (!etkeccAdmin || downloadingInvoice) return;
    try {
      setDownloadingInvoice(transactionId);
      await dataProvider.getInvoice(etkeccAdmin, locale, transactionId);
      notify("etkecc.billing.helper.download_started", { type: "info" });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error downloading invoice";
      notify(errorMessage, { type: "error", raw: true });
      log.error("failed to download invoice", { transactionId, error: err });
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const downloadInvoiceButton = (payment: Payment) => {
    const isInvoiceAvailable = typeof payment.invoice_id === "string" && /^[0-9]+$/.test(payment.invoice_id);

    if (!isInvoiceAvailable) {
      return (
        <span className="text-xs text-muted-foreground">
          {translate("etkecc.billing.helper.invoice_not_available")}
        </span>
      );
    }

    const isDownloading = downloadingInvoice === payment.transaction_id;

    return (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => handleInvoiceDownload(payment.transaction_id)}
        disabled={isDownloading}
      >
        <Download className="h-3.5 w-3.5" />
        {translate(isDownloading ? "etkecc.billing.helper.downloading" : "etkecc.billing.fields.invoice")}
      </button>
    );
  };

  const header = (
    <div>
      <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
        <CreditCard className="h-6 w-6" />
        {translate("etkecc.billing.name")}
      </h2>
      <div className="mt-1 text-sm text-muted-foreground">
        <p>
          {translate("etkecc.billing.description1")}{" "}
          <a
            href="https://etke.cc/help/payments/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/help/payments
          </a>
          .
        </p>
        <p>
          {translate("etkecc.billing.description2")}{" "}
          <a
            href="https://etke.cc/help/payments/#how-to-add-company-details-to-the-invoices"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/help/payments/#how-to-add-company-details-to-the-invoices
          </a>
          .
        </p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <p className="text-muted-foreground">{translate("etkecc.billing.helper.loading")}</p>
      </div>
    );
  }

  if (failure) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <div>
          <p className="text-foreground">
            {translate("etkecc.billing.helper.loading_failed1")}
            <br />
            {translate("etkecc.billing.helper.loading_failed2")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {translate("etkecc.billing.helper.loading_failed3")}{" "}
            <a
              href="https://etke.cc/contacts/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              etke.cc/contacts
            </a>{" "}
            {translate("etkecc.billing.helper.loading_failed4")}
          </p>
          <p className="mt-1 text-sm text-destructive">{failure}</p>
        </div>
      </div>
    );
  }

  if (maintenance) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-950/30">
          <p>
            {translate("etkecc.maintenance.title")}
            <br />
            {translate("etkecc.maintenance.try_again")}
            <br />
            {translate("etkecc.maintenance.note")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {header}

      <div>
        <h3 className="mb-3 text-lg font-semibold text-foreground">{translate("etkecc.billing.title")}</h3>

        {paymentsData.length === 0 ? (
          <div>
            <p className="text-foreground">{translate("etkecc.billing.no_payments")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {translate("etkecc.billing.no_payments_helper")}{" "}
              <a
                href="https://etke.cc/contacts/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                etke.cc/contacts
              </a>
              .
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted">
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.fields.transaction_id")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.fields.email")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.fields.type")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.fields.amount")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.fields.paid_at")}
                    </th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                      {translate("etkecc.billing.helper.download_invoice")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paymentsData.map(payment => (
                    <tr key={payment.transaction_id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2">
                        <TruncatedUUID uuid={payment.transaction_id} />
                      </td>
                      <td className="px-4 py-2 text-foreground">{payment.email}</td>
                      <td className="px-4 py-2 text-foreground">
                        {translate(
                          `etkecc.billing.enums.type.${payment.is_subscription ? "subscription" : "one_time"}`
                        )}
                      </td>
                      <td className="px-4 py-2 text-foreground">
                        {payment.amount.toFixed(2)} {payment.currency}
                      </td>
                      <td className="px-4 py-2 text-foreground">
                        {new Date(payment.paid_at).toLocaleDateString(locale)}
                      </td>
                      <td className="px-4 py-2">{downloadInvoiceButton(payment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-2 sm:hidden">
              {paymentsData.map(payment => (
                <div
                  key={payment.transaction_id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {payment.amount.toFixed(2)} {payment.currency}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(payment.paid_at).toLocaleDateString(locale)}
                      {" \u00B7 "}
                      {translate(`etkecc.billing.enums.type.${payment.is_subscription ? "subscription" : "one_time"}`)}
                    </p>
                    <span className="mt-0.5 inline-block rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                      {payment.email}
                    </span>
                  </div>
                  <div>{downloadInvoiceButton(payment)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default BillingPage;

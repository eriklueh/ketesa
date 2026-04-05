import { useTranslate } from "../../../i18n/provider";
import { Card, CardContent } from "~/components/ui/card";

interface Threepid {
  medium: string;
  address: string;
}

interface ThreepidsTabProps {
  record: Record<string, unknown>;
}

export function ThreepidsTab({ record }: ThreepidsTabProps) {
  const translate = useTranslate();
  const threepids = (record.threepids as Threepid[] | undefined) || [];

  if (threepids.length === 0) {
    return (
      <div className="rounded-lg border border-border py-12 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/50">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {translate("resources.users.fields.medium")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {translate("resources.users.fields.address")}
                </th>
              </tr>
            </thead>
            <tbody>
              {threepids.map((tp, i) => (
                <tr
                  key={`${tp.medium}-${tp.address}-${i}`}
                  className="border-b border-border/40 last:border-0 hover:bg-muted/40 transition-colors"
                >
                  <td className="px-4 py-3 text-foreground">{tp.medium}</td>
                  <td className="px-4 py-3 text-foreground break-all">{tp.address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default ThreepidsTab;

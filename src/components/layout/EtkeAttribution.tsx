import { useAppContext } from "../../Context";
import { useInstanceConfig } from "../../utils/instanceConfig";

/**
 * Simple footer component showing "Powered by etke.cc" branding.
 * Only renders when etkeccAdmin is configured and attributions are not disabled.
 */
export function EtkeAttribution() {
  const { etkeccAdmin } = useAppContext();
  const icfg = useInstanceConfig();

  if (!etkeccAdmin || icfg.disabled.attributions) return null;

  return (
    <div className="border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">
      Powered by{" "}
      <a href="https://etke.cc" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
        etke.cc
      </a>
    </div>
  );
}

export default EtkeAttribution;

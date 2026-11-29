"use client";

import { useAirAware } from "@/components/AirAwareProvider";
import { ImpactExplainer } from "@/components/ImpactExplainer";

export default function ImpactPage() {
  const { scale } = useAirAware();

  return <ImpactExplainer scale={scale} />;
}

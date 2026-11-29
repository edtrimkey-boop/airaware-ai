"use client";

import { useAirAware } from "@/components/AirAwareProvider";
import { IndoorAirCoach } from "@/components/IndoorAirCoach";

export default function IndoorPage() {
  const { summary, scale } = useAirAware();

  return <IndoorAirCoach summary={summary} scale={scale} />;
}

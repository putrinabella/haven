import { HomeScreen } from "@/features/home/components/HomeScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export default function HomePage() {
  return <HomeScreen />;
}

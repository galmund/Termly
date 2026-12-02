import { SettingsView } from "@/components/SettingsView";
import { getThemeChoice } from "@/lib/data";

export default async function SettingsPage() {
  return <SettingsView theme={await getThemeChoice()} />;
}

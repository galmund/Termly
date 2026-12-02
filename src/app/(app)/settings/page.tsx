import { SettingsView } from "@/components/SettingsView";
import { getThemeChoice } from "@/lib/data";
import { requireUser } from "@/lib/session";

export default async function SettingsPage() {
  const [theme, user] = await Promise.all([getThemeChoice(), requireUser()]);
  return <SettingsView theme={theme} account={{ name: user.name, email: user.email, image: user.image ?? null }} />;
}

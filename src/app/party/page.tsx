import type { Metadata } from "next";
import roster from "@/data/agents.json";
import { PartyDashboard } from "@/components/party/PartyDashboard";

export const metadata: Metadata = { title: "Party finder" };

// Keep the main LFG flow independent of wiki API uptime.
export default function PartyPage() {
  const agents = roster
    .map((a) => ({
      id: a.uuid,
      name: a.displayName,
      role: a.role.displayName,
      icon: a.displayIcon,
      roleIcon: a.role.displayIcon,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const roles = [...new Map(agents.map((a) => [a.role, a.roleIcon]))].map(([name, icon]) => ({ name, icon }));
  return <PartyDashboard agents={agents} roles={roles} />;
}

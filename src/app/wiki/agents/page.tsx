import type { Metadata } from "next";
import "./select.css";
import { getAgents, ROLE_ORDER } from "@/lib/valorant-api";
import { AgentGrid } from "@/components/wiki/AgentGrid";

export const metadata: Metadata = { title: "Agents" };

export default async function AgentsPage() {
  const agents = await getAgents();
  const roles = ROLE_ORDER.filter((r) => agents.some((a) => a.role?.displayName === r));
  const slim = agents.map((a) => ({
    slug: a.slug,
    name: a.displayName,
    role: a.role?.displayName || "",
    icon: a.displayIcon,
    portrait: a.fullPortrait || a.displayIcon,
    roleIcon: a.role?.displayIcon || "",
    abilities: a.abilities.map((x) => x.displayName),
  }));
  return <AgentGrid agents={slim} roles={roles} />;
}

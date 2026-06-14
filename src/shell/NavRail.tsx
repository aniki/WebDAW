/* ============================================================
   NavRail — left vertical navigation.
   ============================================================ */
import { I } from "../components/icons";
import { useProjectStore } from "../state/projectStore";
import type { ViewId } from "../state/types";

const ITEMS: { id: ViewId; label: string; icon: keyof typeof I }[] = [
  { id: "seq", label: "Seq", icon: "seq" },
  { id: "synth", label: "Synth", icon: "synth" },
  { id: "set", label: "Setup", icon: "gear" },
];

// editors are reached by clicking a track; highlight Seq while they're open
const EDITOR_VIEWS: ViewId[] = ["roll", "beat"];

export function NavRail() {
  const view = useProjectStore((s) => s.currentView);
  const setView = useProjectStore((s) => s.setView);
  return (
    <nav className="nav">
      <div className="nav-logo"><I.logo width="26" height="26" /></div>
      {ITEMS.map((it) => {
        const Icon = I[it.icon];
        const active = view === it.id || (it.id === "seq" && EDITOR_VIEWS.includes(view));
        return (
          <button key={it.id} className={"nav-item" + (active ? " active" : "")} onClick={() => setView(it.id)}>
            <Icon />
            <span>{it.label}</span>
          </button>
        );
      })}
      <div className="nav-spacer" />
      <button className="nav-item"><I.power /><span>Power</span></button>
    </nav>
  );
}

import { useState, useRef, useEffect, useCallback } from "react";

const LINKS = [
  { from: "youth_footfall", to: "shop_appeal", polarity: "+", desc: "More youth → shops adapt to youth tastes" },
  { from: "shop_appeal", to: "youth_footfall", polarity: "+", desc: "More appealing shops → more youth visit" },
  { from: "shop_variety", to: "shop_appeal", polarity: "+", desc: "Greater variety → more youth-relevant options" },
  { from: "tenant_occupancy", to: "shop_variety", polarity: "+", desc: "More tenants → wider range of shops" },
  { from: "rental_revenue", to: "maintenance", polarity: "+", desc: "Higher revenue → more funds for upkeep" },
  { from: "tenant_occupancy", to: "rental_revenue", polarity: "+", desc: "More tenants → higher rental income" },
  { from: "maintenance", to: "physical_condition", polarity: "+", desc: "More investment → better appearance" },
  { from: "physical_condition", to: "shop_appeal", polarity: "+", desc: "Better appearance → more attractive to youth" },
  { from: "physical_condition", to: "tenant_occupancy", polarity: "+", desc: "Better condition → attracts tenants" },
  { from: "youth_footfall", to: "tenant_occupancy", polarity: "+", desc: "More visitors → viable for new tenants" },
  { from: "comfort", to: "dwell_time", polarity: "+", desc: "Better comfort → people stay longer" },
  { from: "dwell_time", to: "youth_footfall", polarity: "+", desc: "Longer stays → more spending & return visits" },
  { from: "accessibility", to: "youth_footfall", polarity: "−", desc: "More friction (B1→L2) → fewer casual visits" },
  { from: "playground", to: "dwell_time", polarity: "+", desc: "Active playground → families & youth stay longer" },
  { from: "physical_condition", to: "playground", polarity: "+", desc: "Better upkeep → playground is maintained" },
  { from: "mcdonalds", to: "youth_footfall", polarity: "+", desc: "McDonald's draws youth to the centre" },
  { from: "mcdonalds", to: "shop_appeal", polarity: "+", desc: "Only youth-relevant tenant — masks broader decline" },
  { from: "older_demo", to: "shop_appeal", polarity: "−", desc: "Catering to older residents → less youth appeal" },
  { from: "youth_footfall", to: "older_demo", polarity: "−", desc: "Low youth presence reinforces older-skewing tenant decisions" },
  { from: "comfort", to: "youth_footfall", polarity: "+", desc: "Better thermal comfort → youth more willing to visit" },
];

const LOOPS = [
  { id: "R1", label: "R1: Decline Spiral", nodes: ["youth_footfall", "shop_appeal"], color: "#b91c1c", desc: "Low youth → shops don't cater to youth → even lower youth footfall. Core vicious cycle." },
  { id: "R2", label: "R2: Vacancy Spiral", nodes: ["tenant_occupancy", "shop_variety", "shop_appeal", "youth_footfall"], color: "#c2410c", desc: "Shops close → less variety → fewer visitors → more closures." },
  { id: "R3", label: "R3: Investment Spiral", nodes: ["rental_revenue", "maintenance", "physical_condition", "tenant_occupancy"], color: "#7c3aed", desc: "Less revenue → less maintenance → dated look → fewer tenants → less revenue." },
  { id: "R4", label: "R4: Demographic Lock-in", nodes: ["youth_footfall", "older_demo", "shop_appeal"], color: "#4338ca", desc: "Low youth → older demographic dominance → household-only shops → even less youth appeal." },
  { id: "B1", label: "B1: McDonald's Anchor", nodes: ["mcdonalds", "youth_footfall"], color: "#15803d", desc: "McDonald's partially stabilises youth traffic — but masks root causes and limits spillover." },
];

const CAT_COLORS = {
  demand: { border: "#b45309", text: "#92400e", fill: "#fef3c7" },
  offering: { border: "#1d4ed8", text: "#1e3a8a", fill: "#dbeafe" },
  business: { border: "#7c3aed", text: "#5b21b6", fill: "#ede9fe" },
  environment: { border: "#dc2626", text: "#991b1b", fill: "#fee2e2" },
  asset: { border: "#15803d", text: "#14532d", fill: "#dcfce7" },
};
const CAT_LABELS = { demand: "Demand & Footfall", offering: "Tenant Offering", business: "Business Viability", environment: "Physical Environment", asset: "Underutilised Assets" };

const NODE_R = 44;

function makeNodes(w, h) {
  const headerH = 50;
  const availH = h - headerH;
  const pad = 80;
  const defs = [
    { id: "youth_footfall", label: "Youth\nFootfall", px: 0.5, py: 0.1, category: "demand" },
    { id: "shop_appeal", label: "Shop Appeal\nto Youth", px: 0.22, py: 0.22, category: "offering" },
    { id: "shop_variety", label: "Shop Variety\n& Mix", px: 0.1, py: 0.5, category: "offering" },
    { id: "tenant_occupancy", label: "Tenant\nOccupancy", px: 0.2, py: 0.74, category: "business" },
    { id: "rental_revenue", label: "Rental\nRevenue", px: 0.42, py: 0.88, category: "business" },
    { id: "maintenance", label: "Maintenance\nInvestment", px: 0.65, py: 0.88, category: "business" },
    { id: "physical_condition", label: "Physical\nAppearance", px: 0.82, py: 0.65, category: "environment" },
    { id: "comfort", label: "Thermal\nComfort", px: 0.85, py: 0.35, category: "environment" },
    { id: "accessibility", label: "Access\nFriction", px: 0.72, py: 0.12, category: "environment" },
    { id: "playground", label: "Playground\nUtilisation", px: 0.5, py: 0.48, category: "asset" },
    { id: "dwell_time", label: "Dwell\nTime", px: 0.55, py: 0.27, category: "demand" },
    { id: "mcdonalds", label: "McDonald's\nAnchor Effect", px: 0.33, py: 0.07, category: "asset" },
    { id: "older_demo", label: "Older Resident\nDependency", px: 0.06, py: 0.2, category: "demand" },
  ];
  return defs.map(n => ({
    ...n,
    x: pad + n.px * (w - pad * 2),
    y: headerH + pad + n.py * (availH - pad * 2),
  }));
}

function curveCtrl(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 1;
  const off = Math.min(d * 0.22, 70);
  return { cx: (x1 + x2) / 2 + (-dy / d) * off, cy: (y1 + y2) / 2 + (dx / d) * off };
}

function bezAt(x1, y1, cx, cy, x2, y2, t) {
  const m = 1 - t;
  return { x: m * m * x1 + 2 * m * t * cx + t * t * x2, y: m * m * y1 + 2 * m * t * cy + t * t * y2 };
}

function bezAngle(x1, y1, cx, cy, x2, y2, t) {
  const m = 1 - t;
  return Math.atan2(2 * m * (cy - y1) + 2 * t * (y2 - cy), 2 * m * (cx - x1) + 2 * t * (x2 - cx));
}

function findT(x1, y1, cx, cy, x2, y2, tx, ty, r, fromEnd) {
  if (fromEnd) {
    for (let t = 1; t >= 0; t -= 0.004) {
      const p = bezAt(x1, y1, cx, cy, x2, y2, t);
      if (Math.hypot(p.x - tx, p.y - ty) >= r + 14) return t;
    }
    return 0.85;
  }
  for (let t = 0; t <= 1; t += 0.004) {
    const p = bezAt(x1, y1, cx, cy, x2, y2, t);
    if (Math.hypot(p.x - tx, p.y - ty) >= r + 5) return t;
  }
  return 0.15;
}

function polXY(x1, y1, cx, cy, x2, y2) {
  const p = bezAt(x1, y1, cx, cy, x2, y2, 0.4);
  const dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: p.x + (-dy / d) * 16, y: p.y + (dx / d) * 16 };
}

function useWindowSize() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const handler = () => setS({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return s;
}

export default function CLD() {
  const { w, h } = useWindowSize();
  const svgRef = useRef(null);
  const [hovNode, setHovNode] = useState(null);
  const [hovLink, setHovLink] = useState(null);
  const [selLoop, setSelLoop] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const [tip, setTip] = useState(null);
  const [showLeg, setShowLeg] = useState(true);

  const nodes = makeNodes(w, h);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(z => Math.max(0.3, Math.min(3, z * (e.deltaY > 0 ? 0.93 : 1.07))));
  }, []);

  useEffect(() => {
    const el = svgRef.current;
    if (el) { el.addEventListener("wheel", handleWheel, { passive: false }); return () => el.removeEventListener("wheel", handleWheel); }
  }, [handleWheel]);

  const onDown = (e) => { setDragging(true); dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; };
  const onMove = (e) => { if (dragging) setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y }); };
  const onUp = () => setDragging(false);

  const hlNodes = selLoop
    ? LOOPS.find(l => l.id === selLoop)?.nodes || []
    : hovNode ? [hovNode, ...LINKS.filter(l => l.from === hovNode || l.to === hovNode).flatMap(l => [l.from, l.to])] : [];
  const hlLinks = selLoop
    ? LINKS.filter(l => { const ln = LOOPS.find(lo => lo.id === selLoop)?.nodes || []; return ln.includes(l.from) && ln.includes(l.to); })
    : hovNode ? LINKS.filter(l => l.from === hovNode || l.to === hovNode) : hovLink ? [hovLink] : [];

  return (
    <div style={{ width: "100vw", height: "100vh", background: "linear-gradient(145deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)", fontFamily: "'JetBrains Mono', 'Fira Code', monospace", overflow: "hidden", color: "#1e293b", position: "relative" }}>

      {/* Header */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 50, padding: "0 20px", borderBottom: "1px solid rgba(0,0,0,0.08)", background: "rgba(255,255,255,0.85)", backdropFilter: "blur(12px)", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 20 }}>
        <div>
          <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, background: "linear-gradient(135deg, #b45309, #dc2626)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Causal Loop Diagram</h1>
          <p style={{ fontSize: 10, color: "#64748b", margin: 0 }}>Taman Jurong Shopping Centre — Root Cause Analysis</p>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ fontSize: 10, color: "#94a3b8" }}>Scroll to zoom · Drag to pan · Hover nodes & edges</span>
          <button onClick={() => setShowLeg(p => !p)} style={{ background: showLeg ? "rgba(0,0,0,0.06)" : "rgba(0,0,0,0.03)", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 4, padding: "4px 10px", color: "#64748b", fontSize: 10, cursor: "pointer", fontFamily: "inherit" }}>{showLeg ? "Hide" : "Show"} Legend</button>
        </div>
      </div>

      {/* SVG fills entire viewport */}
      <svg
        ref={svgRef}
        style={{ position: "absolute", top: 0, left: 0, width: "100vw", height: "100vh", cursor: dragging ? "grabbing" : "grab" }}
        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
      >
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="glowS"><feGaussianBlur stdDeviation="8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`} style={{ transformOrigin: `${w / 2}px ${h / 2}px` }}>
          {/* Grid */}
          {Array.from({ length: Math.ceil(w / 40) + 1 }).map((_, i) =>
            Array.from({ length: Math.ceil(h / 40) + 1 }).map((_, j) => (
              <circle key={`${i}-${j}`} cx={i * 40} cy={j * 40} r={0.5} fill="rgba(0,0,0,0.06)" />
            ))
          )}

          {/* Links */}
          {LINKS.map((link, i) => {
            const from = nodes.find(n => n.id === link.from), to = nodes.find(n => n.id === link.to);
            if (!from || !to) return null;
            const { cx, cy } = curveCtrl(from.x, from.y, to.x, to.y);
            const tS = findT(from.x, from.y, cx, cy, to.x, to.y, from.x, from.y, NODE_R, false);
            const tE = findT(from.x, from.y, cx, cy, to.x, to.y, to.x, to.y, NODE_R, true);
            const sp = bezAt(from.x, from.y, cx, cy, to.x, to.y, tS);
            const ep = bezAt(from.x, from.y, cx, cy, to.x, to.y, tE);
            const ea = bezAngle(from.x, from.y, cx, cy, to.x, to.y, tE);
            const mp = bezAt(from.x, from.y, cx, cy, to.x, to.y, (tS + tE) / 2);
            const nc = { x: 2 * mp.x - sp.x / 2 - ep.x / 2, y: 2 * mp.y - sp.y / 2 - ep.y / 2 };
            const d = `M ${sp.x} ${sp.y} Q ${nc.x} ${nc.y} ${ep.x} ${ep.y}`;
            const pp = polXY(from.x, from.y, cx, cy, to.x, to.y);
            const hl = hlLinks.length === 0 || hlLinks.includes(link);
            const dim = hlLinks.length > 0 && !hlLinks.includes(link);
            const col = link.polarity === "+" ? "#15803d" : "#dc2626";
            return (
              <g key={i} style={{ opacity: dim ? 0.08 : 1, transition: "opacity 0.3s", cursor: "pointer" }}
                onMouseEnter={(e) => { e.stopPropagation(); setHovLink(link); setTip({ text: link.desc, x: e.clientX, y: e.clientY }); }}
                onMouseMove={(e) => setTip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                onMouseLeave={() => { setHovLink(null); setTip(null); }}>
                <path d={d} fill="none" stroke={col} strokeWidth={hl && hlLinks.length > 0 ? 2.5 : 1.5} strokeDasharray={link.polarity === "−" ? "6 4" : "none"} filter={hl && hlLinks.length > 0 ? "url(#glow)" : "none"} />
                <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
                <polygon points="0,-5 12,0 0,5" fill={col} transform={`translate(${ep.x},${ep.y}) rotate(${ea * 180 / Math.PI})`} />
                <text x={pp.x} y={pp.y} textAnchor="middle" dominantBaseline="central" fill={col} fontSize={14} fontWeight={700}>{link.polarity}</text>
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const cat = CAT_COLORS[node.category];
            const dim = hlNodes.length > 0 && !(hlNodes.includes(node.id));
            const hov = hovNode === node.id;
            const lines = node.label.split("\n");
            return (
              <g key={node.id} style={{ cursor: "pointer", opacity: dim ? 0.12 : 1, transition: "opacity 0.3s" }}
                onMouseEnter={(e) => { e.stopPropagation(); setHovNode(node.id); }}
                onMouseLeave={() => setHovNode(null)}>
                {hov && <circle cx={node.x} cy={node.y} r={NODE_R + 8} fill="none" stroke={cat.border} strokeWidth={1} opacity={0.3} filter="url(#glowS)" />}
                <circle cx={node.x} cy={node.y} r={NODE_R} fill={cat.fill} stroke={cat.border} strokeWidth={hov ? 2.5 : 1.5} />
                {lines.map((line, li) => (
                  <text key={li} x={node.x} y={node.y + (li - (lines.length - 1) / 2) * 14} textAnchor="middle" dominantBaseline="central" fill={cat.text} fontSize={10.5} fontWeight={600}>{line}</text>
                ))}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Tooltip */}
      {tip && (
        <div style={{ position: "fixed", left: tip.x + 14, top: tip.y - 10, background: "rgba(255,255,255,0.95)", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 6, padding: "8px 12px", fontSize: 11, color: "#1e293b", maxWidth: 240, pointerEvents: "none", zIndex: 100, backdropFilter: "blur(8px)", lineHeight: 1.4, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>{tip.text}</div>
      )}

      {/* Floating Legend */}
      {showLeg && (
        <div style={{ position: "fixed", top: 62, right: 16, width: 220, background: "rgba(255,255,255,0.92)", backdropFilter: "blur(16px)", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 10, padding: "14px", display: "flex", flexDirection: "column", gap: 14, zIndex: 30, maxHeight: "calc(100vh - 80px)", overflowY: "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 8px 0" }}>Categories</h3>
            {Object.entries(CAT_LABELS).map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
                <div style={{ width: 9, height: 9, borderRadius: "50%", border: `2px solid ${CAT_COLORS[k].border}`, background: CAT_COLORS[k].fill, flexShrink: 0 }} />
                <span style={{ fontSize: 10, color: "#475569" }}>{v}</span>
              </div>
            ))}
          </div>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 8px 0" }}>Link Types</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}><svg width={24} height={8}><line x1={0} y1={4} x2={24} y2={4} stroke="#15803d" strokeWidth={2} /></svg><span style={{ fontSize: 10, color: "#475569" }}>+ Same direction</span></div>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}><svg width={24} height={8}><line x1={0} y1={4} x2={24} y2={4} stroke="#dc2626" strokeWidth={2} strokeDasharray="4 3" /></svg><span style={{ fontSize: 10, color: "#475569" }}>− Opposite direction</span></div>
          </div>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 8px 0" }}>Feedback Loops</h3>
            {LOOPS.map(loop => (
              <button key={loop.id} onClick={() => setSelLoop(selLoop === loop.id ? null : loop.id)}
                style={{ display: "block", width: "100%", background: selLoop === loop.id ? "rgba(0,0,0,0.04)" : "transparent", border: `1px solid ${selLoop === loop.id ? loop.color : "rgba(0,0,0,0.08)"}`, borderRadius: 6, padding: "7px 9px", textAlign: "left", cursor: "pointer", transition: "all 0.2s", color: selLoop === loop.id ? loop.color : "#475569", marginBottom: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 600 }}>{loop.label}</div>
                {selLoop === loop.id && <div style={{ fontSize: 9.5, color: "#64748b", marginTop: 4, lineHeight: 1.4, fontFamily: "system-ui, sans-serif" }}>{loop.desc}</div>}
              </button>
            ))}
          </div>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); setSelLoop(null); }}
            style={{ background: "rgba(0,0,0,0.03)", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 6, padding: "6px", color: "#94a3b8", fontSize: 9, cursor: "pointer", fontFamily: "inherit", textTransform: "uppercase", letterSpacing: "0.05em" }}>Reset View</button>
        </div>
      )}
    </div>
  );
}
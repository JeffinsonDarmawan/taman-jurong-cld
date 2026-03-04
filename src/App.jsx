import { useState, useRef, useEffect, useCallback } from "react";

const BASE_NODES = [
  // === DEMAND CLUSTER ===
  { id: "youth_footfall", label: "Youth\nFootfall", px: 0.44, py: 0.04, category: "demand" },
  { id: "dwell_time", label: "Dwell\nTime", px: 0.56, py: 0.20, category: "demand" },
  { id: "older_demo", label: "Older Resident\nDependency", px: 0.03, py: 0.04, category: "demand" },

  // === SHOP APPEAL CLUSTER (decomposed) ===
  { id: "shop_appeal", label: "Shop Appeal\nto Youth", px: 0.17, py: 0.20, category: "appeal", intervention: true },
  { id: "tenant_mix", label: "Tenant Mix\nDiversity", px: 0.05, py: 0.36, category: "appeal", intervention: true },
  { id: "experiential", label: "Experiential\nOfferings", px: 0.18, py: 0.50, category: "appeal", intervention: true },
  { id: "price_point", label: "Price Point\nAlignment", px: 0.04, py: 0.54, category: "appeal" },
  { id: "brand_perception", label: "Brand &\nSocial Presence", px: 0.32, py: 0.44, category: "appeal", intervention: true },

  // === PHYSICAL APPEARANCE CLUSTER (decomposed) ===
  { id: "physical_condition", label: "Overall\nAppearance", px: 0.82, py: 0.48, category: "appearance", intervention: true },
  { id: "facade", label: "Facade\nCondition", px: 0.70, py: 0.64, category: "appearance" },
  { id: "lighting", label: "Lighting\nQuality", px: 0.90, py: 0.34, category: "appearance", intervention: true },
  { id: "cleanliness", label: "Cleanliness &\nMaintenance", px: 0.96, py: 0.54, category: "appearance" },
  { id: "greenery", label: "Greenery &\nLandscaping", px: 0.92, py: 0.70, category: "appearance", intervention: true },

  // === ENVIRONMENT ===
  { id: "comfort", label: "Thermal\nComfort", px: 0.80, py: 0.20, category: "environment" },
  { id: "accessibility", label: "Access Friction\n(B1→L2)", px: 0.66, py: 0.06, category: "environment" },
  { id: "perceived_safety", label: "Perceived\nSafety", px: 0.74, py: 0.12, category: "environment" },

  // === BUSINESS ===
  { id: "tenant_occupancy", label: "Tenant\nOccupancy", px: 0.22, py: 0.72, category: "business" },
  { id: "rental_revenue", label: "Rental\nRevenue", px: 0.42, py: 0.84, category: "business" },
  { id: "maintenance", label: "Maintenance\nInvestment", px: 0.62, py: 0.88, category: "business" },

  // === ASSETS ===
  { id: "playground", label: "Playground\nUtilisation", px: 0.46, py: 0.40, category: "asset", intervention: true },
  { id: "mcdonalds", label: "McDonald's\nAnchor Effect", px: 0.30, py: 0.04, category: "asset" },
  { id: "foodcourt", label: "Existing\nFood Court", px: 0.44, py: 0.20, category: "asset" },

  // === INTERVENTIONS ===
  { id: "social_media", label: "Social Media\nAmplification", px: 0.44, py: 0.58, category: "intervention", intervention: true },
];

const LINKS = [
  // Core loops
  { from: "shop_appeal", to: "youth_footfall", polarity: "+", desc: "More appealing shops → more youth visit" },
  { from: "youth_footfall", to: "shop_appeal", polarity: "+", desc: "More youth → shops adapt to youth tastes" },
  { from: "youth_footfall", to: "tenant_occupancy", polarity: "+", desc: "More visitors → viable for new tenants" },
  { from: "youth_footfall", to: "older_demo", polarity: "−", desc: "Low youth presence reinforces older-skewing decisions" },
  { from: "older_demo", to: "shop_appeal", polarity: "−", desc: "Catering to older residents → less youth appeal" },
  { from: "tenant_occupancy", to: "rental_revenue", polarity: "+", desc: "More tenants → higher rental income" },
  { from: "rental_revenue", to: "maintenance", polarity: "+", desc: "Higher revenue → more funds for upkeep" },
  { from: "maintenance", to: "physical_condition", polarity: "+", desc: "More investment → better overall appearance" },
  { from: "physical_condition", to: "tenant_occupancy", polarity: "+", desc: "Better condition → attracts tenants" },
  { from: "dwell_time", to: "youth_footfall", polarity: "+", desc: "Longer stays → more spending & return visits" },
  { from: "comfort", to: "dwell_time", polarity: "+", desc: "Better thermal comfort → people stay longer" },
  { from: "comfort", to: "youth_footfall", polarity: "+", desc: "Better comfort → youth more willing to visit" },
  { from: "accessibility", to: "youth_footfall", polarity: "−", desc: "B1 carpark to L2 shops → discourages casual visits" },
  { from: "mcdonalds", to: "youth_footfall", polarity: "+", desc: "McDonald's is the only tenant drawing youth traffic" },

  // Shop Appeal decomposition
  { from: "tenant_mix", to: "shop_appeal", polarity: "+", desc: "More diverse youth-oriented tenants → higher appeal" },
  { from: "experiential", to: "shop_appeal", polarity: "+", desc: "Events and activities create reasons to visit" },
  { from: "price_point", to: "shop_appeal", polarity: "+", desc: "Affordable prices for students → more accessible" },
  { from: "brand_perception", to: "shop_appeal", polarity: "+", desc: "Positive online image → youth discover and visit" },
  { from: "tenant_occupancy", to: "tenant_mix", polarity: "+", desc: "More tenants → wider variety of shop types" },
  { from: "experiential", to: "brand_perception", polarity: "+", desc: "Events create shareable content → social media buzz" },
  { from: "brand_perception", to: "youth_footfall", polarity: "+", desc: "Online visibility drives physical visits" },

  // Physical Appearance decomposition
  { from: "facade", to: "physical_condition", polarity: "+", desc: "Better facade → improved overall appearance" },
  { from: "lighting", to: "physical_condition", polarity: "+", desc: "Good lighting → space feels modern and inviting" },
  { from: "cleanliness", to: "physical_condition", polarity: "+", desc: "Clean environment → better impression" },
  { from: "greenery", to: "physical_condition", polarity: "+", desc: "Plants and landscaping soften the dated look" },
  { from: "lighting", to: "perceived_safety", polarity: "+", desc: "Well-lit spaces feel safer, especially evenings" },
  { from: "perceived_safety", to: "dwell_time", polarity: "+", desc: "Feeling safe → willing to stay longer" },
  { from: "physical_condition", to: "shop_appeal", polarity: "+", desc: "Better-looking centre → more attractive to youth" },
  { from: "maintenance", to: "cleanliness", polarity: "+", desc: "Investment → cleaner, better-maintained spaces" },
  { from: "maintenance", to: "facade", polarity: "+", desc: "Investment → facade repairs and repainting" },

  // Playground
  { from: "physical_condition", to: "playground", polarity: "+", desc: "Better upkeep → playground is maintained and usable" },
  { from: "playground", to: "dwell_time", polarity: "+", desc: "Active playground → families & youth stay longer" },

  // Food court (existing asset, not a draw for youth)
  { from: "foodcourt", to: "dwell_time", polarity: "+", desc: "Food court enables longer visits but doesn't specifically attract youth" },

  // Intervention links
  { from: "social_media", to: "brand_perception", polarity: "+", desc: "Active social channels build youth awareness" },
  { from: "social_media", to: "youth_footfall", polarity: "+", desc: "Online promotion drives physical visits" },

  // Greenery cross-links
  { from: "greenery", to: "comfort", polarity: "+", desc: "Shade from plants → slightly cooler environment" },
  { from: "greenery", to: "playground", polarity: "+", desc: "Green surroundings make playground more inviting" },

  // Close the Safety-Dwell loop (via revenue chain)
  { from: "maintenance", to: "lighting", polarity: "+", desc: "Maintenance investment → improved lighting infrastructure" },
];

const LOOPS = [
  { id: "R1", label: "R1: Decline Spiral", nodes: ["youth_footfall", "shop_appeal"], color: "#b91c1c", desc: "Low youth → shops don't cater to youth → even lower youth footfall. The core vicious cycle." },
  { id: "R2", label: "R2: Vacancy Spiral", nodes: ["tenant_occupancy", "tenant_mix", "shop_appeal", "youth_footfall"], color: "#c2410c", desc: "Shops close → less variety → fewer visitors → more closures." },
  { id: "R3", label: "R3: Investment Spiral", nodes: ["rental_revenue", "maintenance", "physical_condition", "tenant_occupancy"], color: "#7c3aed", desc: "Less revenue → less maintenance → dated look → fewer tenants → less revenue." },
  { id: "R4", label: "R4: Demographic Lock-in", nodes: ["youth_footfall", "older_demo", "shop_appeal"], color: "#4338ca", desc: "Low youth → older demographic dominance → household-only shops → less youth appeal." },
  { id: "R5", label: "R5: Perception Loop", nodes: ["brand_perception", "youth_footfall", "shop_appeal", "experiential"], color: "#0369a1", desc: "No online presence → youth unaware → low visits → no events → nothing to share → no presence." },
  { id: "R6", label: "R6: Safety-Dwell Loop", nodes: ["lighting", "perceived_safety", "dwell_time", "youth_footfall", "tenant_occupancy", "rental_revenue", "maintenance"], color: "#0e7490", desc: "Poor lighting → feels unsafe → shorter stays → fewer visits → less revenue → less maintenance → poor lighting." },
];

const CAT_COLORS = {
  demand: { border: "#b45309", text: "#92400e", fill: "#fef3c7" },
  appeal: { border: "#1d4ed8", text: "#1e3a8a", fill: "#dbeafe" },
  appearance: { border: "#dc2626", text: "#991b1b", fill: "#fee2e2" },
  business: { border: "#7c3aed", text: "#5b21b6", fill: "#ede9fe" },
  environment: { border: "#64748b", text: "#334155", fill: "#f1f5f9" },
  asset: { border: "#15803d", text: "#14532d", fill: "#dcfce7" },
  intervention: { border: "#0369a1", text: "#0c4a6e", fill: "#e0f2fe" },
};
const CAT_LABELS = {
  demand: "Demand & Footfall",
  appeal: "Shop Appeal (decomposed)",
  appearance: "Physical Appearance (decomposed)",
  business: "Business Viability",
  environment: "Physical Environment",
  asset: "Existing Assets",
  intervention: "Your Interventions",
};

const NODE_R = 40;

function curveCtrl(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 1;
  const off = Math.min(d * 0.2, 60);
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
  return { x: p.x + (-dy / d) * 14, y: p.y + (dx / d) * 14 };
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

  const pad = 65;
  const nodes = BASE_NODES.map(n => ({
    ...n,
    x: pad + n.px * (w - pad * 2),
    y: 50 + pad + n.py * (h - 50 - pad * 2),
  }));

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

  // Cluster bounding boxes
  const clusters = [
    { category: "appeal", color: "#1d4ed8", label: "SHOP APPEAL CLUSTER" },
    { category: "appearance", color: "#dc2626", label: "PHYSICAL APPEARANCE CLUSTER" },
  ];

  return (
    <div style={{ width: "100vw", height: "100vh", background: "linear-gradient(145deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)", fontFamily: "'JetBrains Mono', 'Fira Code', monospace", overflow: "hidden", color: "#1e293b", position: "relative" }}>
      {/* Header */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 50, padding: "0 20px", borderBottom: "1px solid rgba(0,0,0,0.08)", background: "rgba(255,255,255,0.85)", backdropFilter: "blur(12px)", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 20 }}>
        <div>
          <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, background: "linear-gradient(135deg, #b45309, #dc2626)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Causal Loop Diagram — Enhanced</h1>
          <p style={{ fontSize: 10, color: "#64748b", margin: 0 }}>Taman Jurong Shopping Centre — Decomposed Root Causes & Interventions</p>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ fontSize: 10, color: "#94a3b8" }}>Scroll to zoom · Drag to pan · Hover nodes & edges</span>
          <button onClick={() => setShowLeg(p => !p)} style={{ background: showLeg ? "rgba(0,0,0,0.06)" : "rgba(0,0,0,0.03)", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 4, padding: "4px 10px", color: "#64748b", fontSize: 10, cursor: "pointer", fontFamily: "inherit" }}>{showLeg ? "Hide" : "Show"} Legend</button>
        </div>
      </div>

      <svg ref={svgRef} style={{ position: "absolute", top: 0, left: 0, width: "100vw", height: "100vh", cursor: dragging ? "grabbing" : "grab" }}
        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}>
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="glowS"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`} style={{ transformOrigin: `${w / 2}px ${h / 2}px` }}>
          {/* Grid */}
          {Array.from({ length: Math.ceil(w / 40) + 1 }).map((_, i) =>
            Array.from({ length: Math.ceil(h / 40) + 1 }).map((_, j) => (
              <circle key={`${i}-${j}`} cx={i * 40} cy={j * 40} r={0.5} fill="rgba(0,0,0,0.04)" />
            ))
          )}

          {/* Cluster backgrounds */}
          {clusters.map((cl, ci) => {
            const cNodes = nodes.filter(n => n.category === cl.category);
            if (cNodes.length === 0) return null;
            const xs = cNodes.map(n => n.x), ys = cNodes.map(n => n.y);
            const mx = Math.min(...xs) - 58, my = Math.min(...ys) - 52;
            const Mx = Math.max(...xs) + 58, My = Math.max(...ys) + 52;
            return (
              <g key={ci}>
                <rect x={mx} y={my} width={Mx - mx} height={My - my} rx={16} fill={cl.color + "08"} stroke={cl.color + "20"} strokeWidth={1.5} strokeDasharray="8 5" />
                <text x={mx + 12} y={my + 14} fontSize={8} fontWeight={700} fill={cl.color + "60"} letterSpacing="0.1em">{cl.label}</text>
              </g>
            );
          })}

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
              <g key={i} style={{ opacity: dim ? 0.06 : 1, transition: "opacity 0.3s", cursor: "pointer" }}
                onMouseEnter={(e) => { e.stopPropagation(); setHovLink(link); setTip({ text: link.desc, x: e.clientX, y: e.clientY }); }}
                onMouseMove={(e) => setTip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                onMouseLeave={() => { setHovLink(null); setTip(null); }}>
                <path d={d} fill="none" stroke={col} strokeWidth={hl && hlLinks.length > 0 ? 2.5 : 1.2} strokeDasharray={link.polarity === "−" ? "6 4" : "none"} filter={hl && hlLinks.length > 0 ? "url(#glow)" : "none"} />
                <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
                <polygon points="0,-4.5 11,0 0,4.5" fill={col} transform={`translate(${ep.x},${ep.y}) rotate(${ea * 180 / Math.PI})`} />
                <text x={pp.x} y={pp.y} textAnchor="middle" dominantBaseline="central" fill={col} fontSize={12} fontWeight={700}>{link.polarity}</text>
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const cat = CAT_COLORS[node.category];
            const dim = hlNodes.length > 0 && !hlNodes.includes(node.id);
            const hov = hovNode === node.id;
            const lines = node.label.split("\n");
            const isIntervention = node.intervention;
            return (
              <g key={node.id} style={{ cursor: "pointer", opacity: dim ? 0.12 : 1, transition: "opacity 0.3s" }}
                onMouseEnter={(e) => { e.stopPropagation(); setHovNode(node.id); }}
                onMouseLeave={() => setHovNode(null)}>
                {hov && <circle cx={node.x} cy={node.y} r={NODE_R + 8} fill="none" stroke={cat.border} strokeWidth={1} opacity={0.3} filter="url(#glowS)" />}
                {isIntervention && <circle cx={node.x} cy={node.y} r={NODE_R + 4} fill="none" stroke={cat.border} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.5} />}
                <circle cx={node.x} cy={node.y} r={NODE_R} fill={cat.fill} stroke={cat.border} strokeWidth={hov ? 2.5 : 1.5} />
                {isIntervention && <text x={node.x + NODE_R - 8} y={node.y - NODE_R + 10} fontSize={10} fill={cat.border}>★</text>}
                {lines.map((line, li) => (
                  <text key={li} x={node.x} y={node.y + (li - (lines.length - 1) / 2) * 13} textAnchor="middle" dominantBaseline="central" fill={cat.text} fontSize={9.5} fontWeight={600}>{line}</text>
                ))}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Tooltip */}
      {tip && (
        <div style={{ position: "fixed", left: tip.x + 14, top: tip.y - 10, background: "rgba(255,255,255,0.95)", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 6, padding: "8px 12px", fontSize: 11, color: "#1e293b", maxWidth: 260, pointerEvents: "none", zIndex: 100, backdropFilter: "blur(8px)", lineHeight: 1.4, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>{tip.text}</div>
      )}

      {/* Floating Legend */}
      {showLeg && (
        <div style={{ position: "fixed", top: 62, right: 16, width: 230, background: "rgba(255,255,255,0.94)", backdropFilter: "blur(16px)", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 10, padding: "14px", display: "flex", flexDirection: "column", gap: 12, zIndex: 30, maxHeight: "calc(100vh - 80px)", overflowY: "auto", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 6px 0" }}>Categories</h3>
            {Object.entries(CAT_LABELS).map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}>
                <div style={{ width: 9, height: 9, borderRadius: "50%", border: `2px solid ${CAT_COLORS[k].border}`, background: CAT_COLORS[k].fill, flexShrink: 0 }} />
                <span style={{ fontSize: 9.5, color: "#475569" }}>{v}</span>
              </div>
            ))}
          </div>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 6px 0" }}>Markers</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}>
              <span style={{ fontSize: 10 }}>★</span>
              <span style={{ fontSize: 9.5, color: "#475569" }}>Intervention point (actionable)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <svg width={16} height={16}><circle cx={8} cy={8} r={6} fill="none" stroke="#64748b" strokeWidth={1} strokeDasharray="3 2" /></svg>
              <span style={{ fontSize: 9.5, color: "#475569" }}>Dashed ring = intervention node</span>
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 6px 0" }}>Link Types</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}><svg width={24} height={8}><line x1={0} y1={4} x2={24} y2={4} stroke="#15803d" strokeWidth={2} /></svg><span style={{ fontSize: 9.5, color: "#475569" }}>+ Same direction</span></div>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}><svg width={24} height={8}><line x1={0} y1={4} x2={24} y2={4} stroke="#dc2626" strokeWidth={2} strokeDasharray="4 3" /></svg><span style={{ fontSize: 9.5, color: "#475569" }}>− Opposite direction</span></div>
          </div>
          <div>
            <h3 style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", margin: "0 0 6px 0" }}>Feedback Loops</h3>
            {LOOPS.map(loop => (
              <button key={loop.id} onClick={() => setSelLoop(selLoop === loop.id ? null : loop.id)}
                style={{ display: "block", width: "100%", background: selLoop === loop.id ? "rgba(0,0,0,0.04)" : "transparent", border: `1px solid ${selLoop === loop.id ? loop.color : "rgba(0,0,0,0.08)"}`, borderRadius: 6, padding: "6px 8px", textAlign: "left", cursor: "pointer", transition: "all 0.2s", color: selLoop === loop.id ? loop.color : "#475569", marginBottom: 3 }}>
                <div style={{ fontSize: 9.5, fontWeight: 600 }}>{loop.label}</div>
                {selLoop === loop.id && <div style={{ fontSize: 9, color: "#64748b", marginTop: 3, lineHeight: 1.4, fontFamily: "system-ui, sans-serif" }}>{loop.desc}</div>}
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
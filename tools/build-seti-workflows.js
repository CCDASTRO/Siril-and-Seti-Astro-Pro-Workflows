const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
let sequence;
let workflowKey;

function id() {
  return crypto.createHash("sha256").update(`${workflowKey}:${sequence++}`).digest("hex").slice(0, 12);
}

function step(command_id, label_override, note, options = {}) {
  return {
    id: id(),
    command_id,
    note,
    enabled: options.enabled !== false,
    kind: options.kind || "action",
    lane: options.lane || "main",
    inputs: options.inputs || [],
    outputs: options.outputs || [],
    preset: options.preset || {},
    label_override
  };
}

function heading(label, note, lane = "main") {
  return step("", label, note, { kind: "note", lane });
}

const targets = [
  {
    file: "Master_Workflow_Seti_v1.0.json", key: "master", target: "Master Color Image",
    description: "Complete configurable workflow for calibrated, integrated color masters.",
    detail: "Protect faint structure and star color; adjust the optional enhancement steps for the target.",
    stars: "darkstar", stretch: "ghs", hdr: true, texture: true
  },
  {
    file: "Galaxy_Workflow_Seti.json", key: "galaxy", target: "Galaxy",
    description: "Broadband galaxy workflow preserving dust lanes, natural star colors, faint halos, and spiral detail.",
    detail: "Keep gradient correction conservative so galaxy halos, tidal streams, and IFN are not mistaken for background.",
    stars: "darkstar", stretch: "ghs", hdr: true, texture: true
  },
  {
    file: "Emission_Nebula_Workflow_Seti.json", key: "emission", target: "Emission Nebula",
    description: "Emission-nebula workflow emphasizing faint gas, controlled stars, and smooth low-noise structure.",
    detail: "Preserve faint outer nebulosity and avoid aggressive color or local-contrast transitions.",
    stars: "sxt", stretch: "ghs", hdr: false, texture: true
  },
  {
    file: "Reflection_Nebula_Workflow_Seti.json", key: "reflection", target: "Reflection Nebula",
    description: "Reflection-nebula workflow protecting subtle blue dust, broadband color, and faint surrounding structure.",
    detail: "Use neutral backgrounds and restrained saturation so reflected blue light remains natural.",
    stars: "darkstar", stretch: "ghs", hdr: false, texture: true
  },
  {
    file: "Dark_Nebula_Workflow_Seti.json", key: "dark", target: "Dark Nebula / IFN",
    description: "Dark-nebula and IFN workflow designed to retain extremely faint dust and smooth background transitions.",
    detail: "Treat large-scale dust as signal. Use the lightest effective gradient correction and noise reduction.",
    stars: "darkstar", stretch: "stat", hdr: false, texture: true
  },
  {
    file: "Planetary_Nebula_Workflow_Seti.json", key: "planetary", target: "Planetary Nebula",
    description: "Planetary-nebula workflow balancing bright-core detail, faint shells, sharp structure, and controlled stars.",
    detail: "Protect the bright core while revealing faint outer shells; inspect sharpening for ringing.",
    stars: "sxt", stretch: "ghs", hdr: true, texture: true
  },
  {
    file: "Globular_Cluster_Workflow_Seti.json", key: "globular", target: "Globular Cluster",
    description: "Globular-cluster workflow preserving star color, resolving the core, and avoiding clipped stellar profiles.",
    detail: "Keep star separation and recombination gentle; never trade resolved stellar profiles for excess contrast.",
    stars: "darkstar", stretch: "ghs", hdr: true, texture: false
  },
  {
    file: "Comet_Workflow_Seti.json", key: "comet", target: "Comet",
    description: "Comet workflow preserving the nucleus, coma, ion and dust tails, and a controlled star field.",
    detail: "Crop only stacking edges. Process gradients and detail without erasing the extended tail or introducing nucleus artifacts.",
    stars: "sxt", stretch: "ghs", hdr: true, texture: true, comet: true
  }
];

function build(t) {
  workflowKey = t.key;
  sequence = 0;
  const s = [];
  s.push(heading("1 — Linear preparation", `${t.detail} Run only one enabled option in each CHOICE block.`));
  s.push(step("crop", "Crop stacking artifacts", "Remove only unusable borders; retain real faint signal."));
  s.push(step("pedestal", "Pedestal / black-point check", "Correct an offset only when needed; do not clip the background."));
  s.push(heading("CHOICE — Gradient correction", "Auto Background Extraction is enabled. Disable it before enabling GraXpert."));
  s.push(step("abe", "Gradient — Auto Background Extraction", `Default for ${t.target}. Inspect the model to ensure it contains no astronomical structure.`));
  s.push(step("graxpert", "Alternative — GraXpert", "Use GraXpert instead of ABE when its model is cleaner; do not run both by default.", { enabled: false }));
  s.push(step("plate_solve", "Plate solve / restore astrometry", "Run when valid WCS metadata is absent or when downstream color calibration needs coordinates."));
  s.push(step("background_neutral", "Background neutralization", "Apply after gradient removal; sample true background rather than faint target signal."));
  s.push(step("white_balance", "Color calibration / white balance", "Use catalog-based calibration when available, then verify realistic stellar and target color."));
  s.push(step("aberrationai", "Optional — Aberration correction", "Use only when inspection shows correctable optical distortion.", { enabled: false }));

  s.push(heading("2 — Linear detail and noise", "Apply sharpening before strong noise reduction. Use only one enabled tool per CHOICE block."));
  s.push(heading("CHOICE — Sharpening", "BlurXTerminator mirrors the Siril default; Cosmic Clarity and SyQon Parallax are alternatives."));
  s.push(step("rcastro", "Sharpen — BlurXTerminator", "Start conservatively and inspect small stars and high-contrast edges for ringing.", { preset: { product: "bxt" } }));
  s.push(step("cosmic_clarity", "Alternative — Cosmic Clarity Sharpen", "Use instead of BlurXTerminator.", { enabled: false, preset: { mode: "sharpen" } }));
  s.push(step("syqontools", "Alternative — SyQon Parallax", "Use instead of BlurXTerminator.", { enabled: false, preset: { family: "sharpening" } }));
  s.push(heading("CHOICE — Noise reduction", "NoiseXTerminator mirrors the Siril default; Cosmic Clarity and SyQon Prism are alternatives."));
  s.push(step("rcastro", "Denoise — NoiseXTerminator", "Reduce noise without erasing low-contrast structure; evaluate at 100% scale.", { preset: { product: "nxt" } }));
  s.push(step("cosmic_clarity", "Alternative — Cosmic Clarity Denoise", "Use instead of NoiseXTerminator.", { enabled: false, preset: { mode: "denoise" } }));
  s.push(step("syqontools", "Alternative — SyQon Prism", "Use instead of NoiseXTerminator.", { enabled: false, preset: { family: "denoise" } }));

  s.push(heading("3 — Star separation", "Run exactly one star-removal option. It creates the starless and stars-only lane inputs."));
  s.push(step("remove_stars", "Separate stars — DarkStar", "Default native Seti option for this target.", { enabled: t.stars === "darkstar", outputs: ["starless", "stars_only"], preset: { tool: "darkstar" } }));
  s.push(step("rcastro", "Separate stars — StarXTerminator", "RC-Astro option mirroring the Siril workflow default.", { enabled: t.stars === "sxt", outputs: ["starless", "stars_only"], preset: { product: "sxt" } }));
  s.push(step("remove_stars", "Alternative — StarNet", "Use instead of the enabled star-removal step.", { enabled: false, outputs: ["starless", "stars_only"], preset: { tool: "starnet" } }));
  s.push(step("syqontools", "Alternative — SyQon Starless", "Use instead of the enabled star-removal step.", { enabled: false, outputs: ["starless", "stars_only"], preset: { family: "starless" } }));

  s.push(heading("4 — Starless processing", "Work on the starless result while preserving the stars-only image for recombination.", "starless"));
  s.push(heading("CHOICE — Stretch", "One stretch is enabled. Disable it before selecting another.", "starless"));
  s.push(step("ghs", "Stretch — Generalized Hyperbolic Stretch", "Stretch in small increments while protecting highlights and the background.", { lane: "starless", enabled: t.stretch === "ghs", inputs: ["starless"], outputs: ["starless_stretched"] }));
  s.push(step("stat_stretch", "Stretch — Statistical Stretch", "Target-neutral automatic alternative; verify that faint signal and highlights remain controlled.", { lane: "starless", enabled: t.stretch === "stat", inputs: ["starless"], outputs: ["starless_stretched"] }));
  s.push(step("levels", "Alternative — Levels", "Manual stretch alternative.", { lane: "starless", enabled: false, inputs: ["starless"], outputs: ["starless_stretched"] }));
  s.push(step("curves", "Curves / global contrast", "Build contrast gradually and avoid crushed shadows or hard transitions.", { lane: "starless", inputs: ["starless_stretched"] }));
  s.push(step("texture_clarity", "Texture and local detail", "Use a low amount and mask smooth background regions.", { lane: "starless", enabled: t.texture }));
  s.push(step("wavescale_hdr", "Optional — HDR compression", "Use for bright cores or high-dynamic-range structure only.", { lane: "starless", enabled: t.hdr }));
  s.push(step("clahe", "Optional — CLAHE local contrast", "Apply lightly and watch for halos or amplified noise.", { lane: "starless", enabled: false }));
  s.push(step("remove_green", "Optional — Green reduction", "Use only when an unwanted green cast remains after color calibration.", { lane: "starless", enabled: false }));
  s.push(step("satchroma", "Color grading / saturation", "Increase chroma selectively; preserve natural transitions and avoid clipped channels.", { lane: "starless", outputs: ["starless_final"] }));
  if (t.comet) s.push(step("convo", "Optional — Comet detail enhancement", "Configure a conservative comet-detail or Larson–Sekanina-style operation and inspect the nucleus for artifacts.", { lane: "starless", enabled: false }));

  s.push(heading("5 — Stars-only processing", "Stretch and refine stars independently. Keep stars smaller than, but consistent with, the original image.", "stars"));
  s.push(step("star_stretch", "Star stretch", "Use a gentle stretch that retains stellar color and unsaturated cores.", { lane: "stars", inputs: ["stars_only"], outputs: ["stars_stretched"] }));
  s.push(step("curves", "Stars-only curves", "Adjust contrast and saturation minimally.", { lane: "stars", inputs: ["stars_stretched"], outputs: ["stars_final"] }));
  s.push(step("halo_b_gon", "Optional — Halo reduction", "Use only on objectionable halos and inspect for dark rings.", { lane: "stars", enabled: false, outputs: ["stars_final"] }));

  s.push(heading("6 — Recombine and export", "Recombine only after both branches are complete; compare with the original integrated master.", "merge"));
  s.push(step("add_stars", "Restore / add stars", "Combine starless_final and stars_final without clipping highlights or creating dark seams.", { lane: "merge", inputs: ["starless_final", "stars_final"], outputs: ["final_color"] }));
  s.push(step("save_as", "Save final image", "Archive a full-resolution master before producing web or print derivatives.", { lane: "merge", inputs: ["final_color"] }));

  return { schema_version: 2, name: `Chuck Faranda ${t.target} Workflow`, description: t.description, lanes: ["main", "starless", "stars", "merge"], steps: s };
}

for (const target of targets) {
  const output = path.join(root, target.file);
  fs.writeFileSync(output, JSON.stringify(build(target), null, 2) + "\n", "utf8");
  console.log(`wrote ${target.file}`);
}

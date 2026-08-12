const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const files = fs.readdirSync(root).filter((name) => /_Seti(?:_v\d+\.\d+)?\.json$/.test(name)).sort();
const commands = new Set();
const ids = new Set();
let failed = false;

for (const file of files) {
  const workflow = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  const errors = [];
  if (workflow.schema_version !== 2) errors.push("schema_version must be 2");
  if (!Array.isArray(workflow.lanes) || !workflow.lanes.length) errors.push("lanes must be nonempty");
  if (!Array.isArray(workflow.steps) || !workflow.steps.length) errors.push("steps must be nonempty");
  for (const [index, step] of (workflow.steps || []).entries()) {
    const at = `step ${index + 1}`;
    for (const key of ["id", "command_id", "note", "enabled", "kind", "lane", "inputs", "outputs", "preset", "label_override"])
      if (!(key in step)) errors.push(`${at}: missing ${key}`);
    if (!/^[0-9a-f]{12}$/.test(step.id || "")) errors.push(`${at}: invalid id`);
    if (ids.has(step.id)) errors.push(`${at}: duplicate id across library`); else ids.add(step.id);
    if (!workflow.lanes.includes(step.lane)) errors.push(`${at}: unknown lane ${step.lane}`);
    if (!Array.isArray(step.inputs) || !Array.isArray(step.outputs)) errors.push(`${at}: inputs/outputs must be arrays`);
    if (!step.preset || Array.isArray(step.preset) || typeof step.preset !== "object") errors.push(`${at}: preset must be an object`);
    if (step.kind === "action" && !step.command_id) errors.push(`${at}: action has no command_id`);
    if (step.command_id) commands.add(step.command_id);
  }
  const produced = new Set((workflow.steps || []).flatMap((step) => step.outputs || []));
  for (const step of (workflow.steps || []))
    for (const input of step.inputs || [])
      if (!produced.has(input)) errors.push(`${step.label_override}: input ${input} is never produced`);
  console.log(`${errors.length ? "FAIL" : "PASS"} ${file}: ${(workflow.steps || []).length} steps, ${workflow.lanes.length} lanes`);
  for (const error of errors) console.error(`  - ${error}`);
  failed ||= errors.length > 0;
}

if (files.length !== 8) { console.error(`FAIL expected 8 Seti workflows, found ${files.length}`); failed = true; }
if (commands.size < 20) { console.error(`FAIL expected broad command coverage, found ${commands.size}`); failed = true; }
console.log(`${files.length} workflows; ${ids.size} unique steps; ${commands.size} commands`);
process.exitCode = failed ? 1 : 0;

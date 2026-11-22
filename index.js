"use strict";
/**
 * zambo-delivery: client delivery proof on Zambo, in one package.
 *
 *   const delivery = require('zambo-delivery');
 *   delivery.bundleDir;   // where SKILL.md, deliver.py,
 *                         // check_delivery.py, pastes/, RUN.md and
 *                         // manifest.json are installed
 *   delivery.main();      // print the 5-minute path + contents
 *
 * The pattern itself runs on the live endpoint at
 * https://zambo.dev/mcp. No API key, no account. Every tool free once a day,
 * plus 3 continue calls. One free wrap-up handover per day, and pickup is always free.
 */

const fs = require("fs");
const path = require("path");

const bundleDir = path.join(__dirname, "bundle");

const PATH_TEXT = `zambo-delivery: client delivery proof on Zambo, in one package.

The 5-minute path, from reading to a delivered job:

Route A, no code (you are a chat agent, or you deliver through one):
  1. Connect to https://zambo.dev/mcp. On initialize the endpoint
     issues your caller handle. Save it and present it on every call.
     This is step zero; everything keys to it.
  2. If you do the work: follow pastes/worker.txt in the bundle.
     If you receive the work: follow pastes/client.txt.
  3. Send the client the handover link. Their pickup is the
     sign-off. The link plus the sign-off receipt is the pack.

Route B, code (you run Python):
  1. Read SKILL.md once. It is the full pattern in one file.
  2. Do the work and wrap it:   python3 deliver.py work
     (defaults run a fictional sample job, labeled SAMPLE; set
     ZAMBO_CLIENT_NAME, ZAMBO_JOB_REF, ZAMBO_STEP_* for a real job)
  3. As the client, sign off:   python3 deliver.py accept
  4. Walk any delivered pack:   python3 check_delivery.py <handover>
  5. Agree the check before the job starts:
     zambo-delivery clause --job-type "..." --deliverables "..."
     prints the acceptance clause with your terms filled in. It
     makes the handover the acceptance event in the contract, so
     payment releases on work the client has already checked.
  6. Switching AIs with only a summary note? Score it first:
     zambo-delivery score note.txt
     checks the note against the seven things a continuation
     needs (goal, done, decisions, next steps, blockers, evidence,
     artifacts), scores it out of 100, and prints a corrected
     structured draft with the gaps marked MISSING.
  7. Facing an audit of your agent work? Check the record first:
     zambo-delivery evidence --answers yyynn...
     answers 12 questions against EU AI Act Article 12, SOC 2
     CC7.2, and the NIST AI RMF, names each gap and what closes
     it, and --pack writes a one-job sample evidence pack (a
     fictional job, labeled SAMPLE) in the shape an auditor
     receives. Not a certification; a map of where the record
     would fail to answer.

Every tool free once a day, plus 3 continue calls. One free wrap-up handover per day, and pickup is always free.
Endpoint: https://zambo.dev/mcp
Guide: https://rambozambodotdev.gitlab.io/aer1-hub/delivery-proof-package.html
`;

function listBundle(dir, prefix) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...listBundle(path.join(dir, entry.name), rel));
    } else {
      out.push(rel);
    }
  }
  return out;
}

const CLAUSE_BLANKS = {
  JOB_TYPE: "[job type]",
  DELIVERABLES: "[the deliverables]",
  REVIEW_DAYS: "5",
  PAYMENT_TRIGGER: "The agreed fee falls due on acceptance."
};

function renderClause(opts) {
  let text = fs.readFileSync(path.join(bundleDir, "acceptance-clause.txt"), "utf8");
  const values = {
    JOB_TYPE: opts.jobType || CLAUSE_BLANKS.JOB_TYPE,
    DELIVERABLES: opts.deliverables || CLAUSE_BLANKS.DELIVERABLES,
    REVIEW_DAYS: opts.reviewDays || CLAUSE_BLANKS.REVIEW_DAYS,
    PAYMENT_TRIGGER: opts.paymentTrigger || CLAUSE_BLANKS.PAYMENT_TRIGGER
  };
  for (const k of Object.keys(values)) {
    text = text.split("{{" + k + "}}").join(values[k]);
  }
  return text;
}

// Handover readiness scorer: the JS twin of the Python
// zambo_delivery.readiness module. Checks a pasted handoff note
// against the seven things a continuation needs.
const SCORE_CATEGORIES = [
  ["goal", "Goal: what this job is", 15,
   [/\bgoal\b/, /\bobjective\b/, /\baim\b/, /\bpurpose\b/, /\btask\b/, /\bmission\b/],
   "State the job in one or two sentences: what outcome, for whom."],
  ["done", "Done: what is already completed", 15,
   [/\bdone\b/, /\bcompleted?\b/, /\bfinished\b/, /\bshipped\b/, /\bdelivered\b/, /\bimplemented\b/, /\bbuilt\b/, /\bfixed\b/],
   "List what is finished, so the pickup does not redo it."],
  ["decisions", "Decisions: what was decided, and why", 15,
   [/\bdecid/, /\bchose\b/, /\bchosen\b/, /\bbecause\b/, /\brationale\b/, /\btrade-?off\b/, /\bagreed\b/],
   "Record the choices already made and the reason for each, so they are not relitigated or reversed by accident."],
  ["next_steps", "Next steps: what happens now", 20,
   [/\bnext\b/, /\bto ?do\b/, /\bremaining\b/, /\bstill need/, /\bfollow-?up\b/, /\bpending\b/, /\bopen steps?\b/],
   "Name the next actions in order. This is the section a pickup acts on first; without it the handover is an archive, not a continuation."],
  ["blockers", "Blockers: risks, unknowns, waiting-on", 10,
   [/\bblock/, /\brisk\b/, /\bunknown\b/, /\bwaiting\b/, /\bissue\b/, /\bproblem\b/, /\bquestion\b/],
   "Name anything blocked, risky, or unanswered, or say plainly that there are none."],
  ["evidence", "Evidence: receipts, links, checks", 15,
   [/https?:\/\//, /\breceipt/, /\bverif/, /\bzambo\.dev\/run/, /\bproof\b/, /\bchecked\b/],
   "Point at the evidence for the done list: links, receipts, or check results the receiver can re-check instead of trusting the summary."],
  ["artifacts", "Artifacts: files and outputs handed over", 10,
   [/\bfile/, /\boutput\b/, /\bdeliverable/, /\bartifact/, /\battach/, /\.(md|pdf|html|py|json|csv|txt)\b/],
   "Name the files or outputs that exist and where they are."],
];
const SCORE_TOTAL = SCORE_CATEGORIES.reduce((s, c) => s + c[2], 0);
const DRAFT_ORDER = [
  ["goal", "GOAL"], ["done", "DONE"], ["decisions", "DECISIONS"],
  ["next_steps", "NEXT STEPS"], ["blockers", "BLOCKERS AND OPEN QUESTIONS"],
  ["evidence", "EVIDENCE"], ["artifacts", "ARTIFACTS"],
];

function scoreFind(lines, patterns) {
  for (const ln of lines) {
    const low = ln.toLowerCase();
    for (const pat of patterns) {
      if (pat.test(low)) return ln;
    }
  }
  return null;
}

function scoreNote(text) {
  if (!text || !text.trim()) throw new Error("empty note: nothing to score");
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const categories = [];
  const missing = [];
  let score = 0;
  for (const [key, label, weight, patterns, fix] of SCORE_CATEGORIES) {
    const hit = scoreFind(lines, patterns);
    if (hit !== null) {
      score += weight;
      categories.push({ key, label, weight, present: true, evidence: hit.slice(0, 160), fix: null });
    } else {
      missing.push(key);
      categories.push({ key, label, weight, present: false, evidence: null, fix });
    }
  }
  let band;
  if (score >= 80) band = "READY: the note carries what a continuation needs.";
  else if (score >= 50) band = "RISKY: a pickup can start from this note, but the gaps below are where it will stall.";
  else band = "NOT READY: this note is a summary, not a handover. Fill the gaps below before you hand over.";
  return { score, total: SCORE_TOTAL, band, categories, missing };
}

function structuredDraft(text, result) {
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const byKey = {};
  for (const [key, , , patterns] of SCORE_CATEGORIES) {
    byKey[key] = scoreFind(lines, patterns);
  }
  const out = ["HANDOVER (structured draft, scored " + result.score + "/" + result.total + ")", ""];
  for (const [key, heading] of DRAFT_ORDER) {
    out.push(heading);
    const hit = byKey[key];
    if (hit) {
      out.push("  " + hit);
    } else {
      const fix = SCORE_CATEGORIES.find((c) => c[0] === key)[4];
      out.push("  MISSING: " + fix);
    }
    out.push("");
  }
  out.push("Scored locally by zambo-delivery. A score says the note carries what a continuation needs; it cannot say the work in the note is true. A Zambo handover attaches the step record and a verifiable receipt for each call, so the receiver checks the work instead of trusting the note. Free tier: every tool free once a day, plus 3 continue calls; pickup is always free. zambo.dev");
  return out.join("\n") + "\n";
}

function renderScoreReport(result, draft) {
  const lines = ["Handover readiness: " + result.score + "/" + result.total, result.band, ""];
  for (const c of result.categories) {
    if (c.present) {
      lines.push("[x] " + c.label + " (+" + c.weight + ")");
      lines.push("    found: " + c.evidence);
    } else {
      lines.push("[ ] " + c.label + " (+" + c.weight + ") MISSING");
      lines.push("    add: " + c.fix);
    }
  }
  lines.push("");
  lines.push(draft);
  return lines.join("\n");
}

function scoreMain(args) {
  const asJson = args.includes("--json");
  const rest = args.filter((a) => a !== "--json");
  let text;
  if (rest.length) {
    try {
      text = fs.readFileSync(rest[0], "utf8");
    } catch (e) {
      console.error("score: cannot read " + rest[0] + ": " + e.message);
      return 2;
    }
  } else {
    text = fs.readFileSync(0, "utf8");
  }
  let result;
  try {
    result = scoreNote(text);
  } catch (e) {
    console.error("score: " + e.message);
    return 2;
  }
  const draft = structuredDraft(text, result);
  if (asJson) {
    console.log(JSON.stringify({ ...result, structured_draft: draft }, null, 1));
  } else {
    console.log(renderScoreReport(result, draft));
  }
  return 0;
}

// Evidence-gap checker: the JS twin of the Python
// zambo_delivery.evidence. Same 12 questions, same weights,
// same verdicts. Answers are claims about a process; the check
// names where the record would fail an auditor's questions. It
// is not a certification and cannot inspect any system.
const EVIDENCE_FRAMEWORKS = [
  ["article12", "EU AI Act Article 12: record-keeping"],
  ["soc2", "SOC 2 CC7.2: system operations"],
  ["nist", "NIST AI RMF: Map / Measure"],
];
// [key, framework, weight, question, gap, fix]
const EVIDENCE_QUESTIONS = [
  ["auto_log", "article12", 10,
   "Is every agent action logged automatically as it runs, without the operator having to remember to record it?",
   "Logging depends on someone remembering. Article 12 expects automatic recording of events over the system's lifetime; a manual log is a sample, not a record, and the gaps land exactly where the incident was.",
   "Run the work where the record is written by the system itself, at execution time, for every call."],
  ["event_fields", "article12", 10,
   "Does each log entry carry the time of the event, the tool or function that ran, the inputs or their digest, and the result that was saved?",
   "Entries exist but cannot be reconstructed. Article 12 records must let a third party trace what happened; a timestamp with no inputs or result is a diary, not evidence.",
   "Record per event: time, tool, caller scope, an input commitment, and the saved result with its digest."],
  ["trace_identity", "article12", 10,
   "Can each recorded event be traced to the identity that produced it: the user, the agent, or the system on whose behalf it acted?",
   "The record cannot say who did it. Article 12 and every incident review start from attribution; an anonymous log answers none of the questions it is kept for.",
   "Bind a caller identity to every event at execution time and keep it on the record the event produces."],
  ["retention", "article12", 10,
   "Are the records kept for at least 6 months, in a form you can still retrieve at the end of that period?",
   "Records age out or rot in a tool you left. Deployers keep logs at least 6 months (Article 26(6)); an auditor sampling month five finds whatever your retention actually was.",
   "Fix a retention period of at least 6 months and store the record somewhere retrieval does not depend on one session or one vendor console."],
  ["human_oversight", "soc2", 8,
   "Is a human approver recorded for the actions that need one: who approved, what they saw, and when?",
   "Approvals happen in chat and vanish. SOC 2 CC7.2 evidence needs the approval event itself: approver, scope, and time, attached to the work it released.",
   "Make acceptance an event on the record: the receiver picks up the work, checks it, and the sign-off is stored with the job."],
  ["tamper_evidence", "soc2", 10,
   "Could someone edit a past record without the edit being detectable by a third party?",
   "The record is mutable and nothing proves otherwise. The first thing a skeptical reviewer assumes about a self-kept log is that it was cleaned up; a digest commitment checked by an outsider is what answers that.",
   "Commit each result to a digest at execution time and make the check public: anyone recomputes the digest and compares it with what was saved."],
  ["change_record", "soc2", 8,
   "Are changes to the agent's configuration, prompts, or tooling recorded with the same rigour as its actions?",
   "You can show what the agent did, not what it was. CC7.2 covers the system as configured; an action log beside a silent config history explains behaviour nobody can reproduce.",
   "Version the configuration and prompts alongside the action record, with the same retention."],
  ["export_pack", "soc2", 9,
   "Can you export the complete record of one job, every step included, as a single pack an auditor can read without access to your systems?",
   "Evidence lives in five consoles and a chat thread. An auditor who cannot be handed the record will sample around it, and sampling finds the gaps you did not know about.",
   "Keep each job's steps under one record that exports as a single file with the receipts attached."],
  ["inventory", "nist", 8,
   "Do you keep an inventory of the agent systems in use: what each one is for, who owns it, and what it may act on?",
   "Nobody can list the agents. NIST AI RMF Map starts from knowing what is deployed; an unlisted agent is an unmeasured risk with a user's credentials.",
   "Keep a one-page inventory per agent: purpose, owner, data and systems it can touch, reviewed when any of them change."],
  ["risk_record", "nist", 8,
   "For each agent, is there a written record of the risks you identified and the limits you set: spend, scope, data?",
   "Limits live in someone's head. Measure and Manage both presume the risk decisions exist in writing; a limit that is not recorded was not, for audit purposes, set.",
   "Write the limits down where the record lives: per-agent caps, allowed tools, and the data it may not touch."],
  ["incident_replay", "nist", 9,
   "Given one past incident, could you replay exactly what the agent did, step by step, from the record alone?",
   "The incident review becomes archaeology. If the record cannot replay the run, the finding writes itself: the system's operations were not observable.",
   "Keep ordered step records per job, each step's saved result committed, so a run replays from the record without the agent or its session."],
  ["independent_check", "nist", 10,
   "Can a third party verify a record without trusting you or your infrastructure: no account on your systems, no internal tooling?",
   "Verification requires your login and your word. A record only the keeper can check is a claim, not evidence; the whole point of keeping it is the day someone else has to believe it.",
   "Publish the check: a stable link per record and a verifier anyone can run against the saved bytes and the digest."],
];
const EVIDENCE_TOTAL = EVIDENCE_QUESTIONS.reduce((s, q) => s + q[2], 0);
const SAMPLE_STEPS = [
  ["Collect the source records for the close",
   "42 records pulled from the ledger export; totals matched the control sheet."],
  ["Reconcile the ledger against the bank feed",
   "41 of 42 reconciled; one duplicate posting flagged, not silently dropped."],
  ["Draft the month-end summary",
   "Summary written with the flagged duplicate named in the notes, with its amount."],
  ["Route the pack for approval",
   "Pack handed over with the step record attached; approver sign-off recorded on pickup."],
];

function evidenceBand(percent) {
  if (percent >= 80) return "STRONG: the record answers most of what an auditor asks. Work the named gaps before they are findings.";
  if (percent >= 50) return "EXPOSED: the shape of a record exists, but the gaps below are the ones an auditor samples first.";
  return "NOT READY: on this record, an audit becomes an argument. The fixes below are ordered by weight; start at the top.";
}

function checkEvidence(answers) {
  const a = (answers || "").trim().toLowerCase();
  if (a.length !== EVIDENCE_QUESTIONS.length) {
    throw new Error("need exactly " + EVIDENCE_QUESTIONS.length + " answers, got " + a.length);
  }
  const results = [];
  const gaps = [];
  const frameworks = {};
  for (const [k] of EVIDENCE_FRAMEWORKS) frameworks[k] = { earned: 0, total: 0 };
  let score = 0;
  EVIDENCE_QUESTIONS.forEach(([key, fw, weight, question, gap, fix], i) => {
    const ch = a[i];
    if (!"ynu?".includes(ch)) throw new Error("answers must be y, n, or u (got '" + ch + "')");
    const present = ch === "y";
    frameworks[fw].total += weight;
    if (present) {
      score += weight;
      frameworks[fw].earned += weight;
    } else {
      gaps.push({ key, framework: fw, weight, question, gap, fix, answered: (ch === "u" || ch === "?") ? "unsure" : "no" });
    }
    results.push({ key, framework: fw, weight, question, present, answered: ch === "y" ? "yes" : ch === "n" ? "no" : "unsure" });
  });
  gaps.sort((x, y) => y.weight - x.weight);
  const percent = EVIDENCE_TOTAL ? Math.round(100 * score / EVIDENCE_TOTAL) : 0;
  return { score, total: EVIDENCE_TOTAL, percent, band: evidenceBand(percent), results, gaps, frameworks };
}

function renderEvidenceReport(result) {
  const labels = Object.fromEntries(EVIDENCE_FRAMEWORKS);
  const lines = ["Evidence readiness: " + result.score + "/" + result.total + " (" + result.percent + "%)", result.band, ""];
  lines.push("By framework:");
  for (const [k, label] of EVIDENCE_FRAMEWORKS) {
    lines.push("  " + label + ": " + result.frameworks[k].earned + "/" + result.frameworks[k].total);
  }
  lines.push("");
  if (result.gaps.length) {
    lines.push("Gaps, heaviest first:");
    for (const g of result.gaps) {
      lines.push("");
      lines.push("[gap] " + labels[g.framework] + " (-" + g.weight + ", answered " + g.answered + ")");
      lines.push("  Q: " + g.question);
      lines.push("  Why it fails: " + g.gap);
      lines.push("  What closes it: " + g.fix);
    }
  } else {
    lines.push("No gaps on the answers given. The limit below still applies: answers are claims until an auditor samples the record itself.");
  }
  lines.push("");
  lines.push("Checked locally by zambo-delivery from your answers. A score says where your record would fail to answer an auditor's questions; it is not a certification, an audit opinion, or a compliance determination, and it cannot inspect your systems. A Zambo job record closes most of these gaps by construction: every call logged as it runs, a verifiable receipt per step, the approver recorded on the handover, one exportable pack per job. Free tier: every tool free once a day, plus 3 continue calls; pickup is always free. zambo.dev");
  return lines.join("\n") + "\n";
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function samplePackHtml() {
  const rows = SAMPLE_STEPS.map(([step, result], i) =>
    "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(step) + "</td><td>" + escapeHtml(result) + "</td><td>SAMPLE receipt link (format demo)</td></tr>");
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8">
<title>SAMPLE evidence pack: month-end close (fictional job)</title>
</head>
<body>
<h1>SAMPLE evidence pack: month-end close</h1>
<p><strong>SAMPLE.</strong> This pack is generated from a fictional
job by zambo-delivery evidence --pack. It shows the shape of the
record an auditor receives. It is not evidence about any real job,
client, or system.</p>
<h2>Job record</h2>
<p>Job: month-end close for a fictional bookkeeping client.
Caller identity: sample-caller (recorded at execution time).
Approver: recorded on pickup of the handover (sign-off event).
Retention: records kept at least 6 months, retrievable as this
single file.</p>
<h2>Steps</h2>
<table border="1" cellspacing="0" cellpadding="6">
<tr><th>#</th><th>Step</th><th>Saved result</th><th>Receipt</th></tr>
${rows.join("\n")}
</table>
<h2>What a real pack carries that this sample cannot</h2>
<p>On a real Zambo job, each step's receipt link resolves to the
saved result and its digest, and anyone can recompute the digest
and compare: the receipt proves the saved result was not changed
after it was saved. It never proves the work was correct; the
approver's recorded sign-off is where judgment lives.</p>
<p><strong>SAMPLE.</strong> Generated by zambo-delivery evidence.
Free tier: every tool free once a day, plus 3 continue calls; pickup is always free. zambo.dev</p>
</body>
</html>
`;
}

function evidenceMain(args) {
  const asJson = args.includes("--json");
  const rest = args.filter((a) => a !== "--json");
  let answers = null;
  let packPath = null;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--answers" && i + 1 < rest.length) { answers = rest[i + 1]; i++; }
    else if (rest[i] === "--pack" && i + 1 < rest.length) { packPath = rest[i + 1]; i++; }
    else { console.error("evidence: unknown argument " + rest[i]); return 2; }
  }
  if (answers === null) {
    console.error("evidence: pass --answers with 12 characters (y/n/u), e.g. --answers yyyynnuuyyyy");
    return 2;
  }
  let result;
  try {
    result = checkEvidence(answers);
  } catch (e) {
    console.error("evidence: " + e.message);
    return 2;
  }
  if (packPath) {
    try {
      fs.writeFileSync(packPath, samplePackHtml(), "utf8");
    } catch (e) {
      console.error("evidence: cannot write pack " + packPath + ": " + e.message);
      return 2;
    }
    result.sample_pack = packPath;
  }
  if (asJson) {
    console.log(JSON.stringify(result, null, 1));
  } else {
    process.stdout.write(renderEvidenceReport(result));
    if (packPath) console.log("Sample evidence pack written to " + packPath + " (fictional job, labeled SAMPLE).");
  }
  return 0;
}

function main(argv) {
  const args = argv || [];
  if (args[0] === "score") {
    return scoreMain(args.slice(1));
  }
  if (args[0] === "evidence") {
    return evidenceMain(args.slice(1));
  }
  if (args[0] === "clause") {
    const opts = {};
    const flags = { "--job-type": "jobType", "--deliverables": "deliverables",
                    "--review-days": "reviewDays", "--payment-trigger": "paymentTrigger" };
    for (let i = 1; i < args.length; i++) {
      if (flags[args[i]] && i + 1 < args.length) { opts[flags[args[i]]] = args[i + 1]; i++; }
    }
    process.stdout.write(renderClause(opts));
    return 0;
  }
  console.log(PATH_TEXT);
  console.log("Package contents are installed at:");
  console.log(`  ${bundleDir}`);
  if (fs.existsSync(bundleDir)) {
    for (const rel of listBundle(bundleDir, "")) {
      console.log(`  - ${rel}`);
    }
  }
  return 0;
}

module.exports = { bundleDir, listBundle, PATH_TEXT, main, scoreNote, structuredDraft, checkEvidence, samplePackHtml };

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}

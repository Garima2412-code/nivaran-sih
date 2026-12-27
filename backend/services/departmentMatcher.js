const Department = require("../models/Department");

const normalize = (str) =>
  String(str || "")
    .toLowerCase()
    .replace(/[&/_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const DOMAIN_GROUPS = [
  [
    "water",
    "water supply",
    "water supply board",
    "water leakage",
    "no water",
    "contaminated water",
    "low water pressure",
  ],
  [
    "electricity",
    "power supply",
    "electricity power supply",
    "electricity board",
    "power outage",
    "power cut",
    "street lighting",
    "streetlight",
    "electrical",
  ],
  [
    "drainage",
    "sewerage",
    "sewage",
    "drainage department",
    "blocked drain",
    "sewage overflow",
    "open manhole",
  ],
  [
    "roads",
    "roads infrastructure",
    "roads and public works",
    "public works",
    "pothole",
    "damaged road",
    "footpath",
  ],
  [
    "waste",
    "waste management",
    "solid waste management",
    "municipal corporation",
    "garbage",
    "sanitation",
    "illegal dumping",
  ],
  [
    "parks",
    "parks and horticulture",
    "horticulture",
    "park maintenance",
    "fallen tree",
  ],
  [
    "building",
    "building and town planning",
    "town planning",
    "illegal construction",
    "building violation",
  ],
  [
    "public health",
    "health",
    "mosquito",
    "hygiene",
    "health hazard",
  ],
];

const findDomainGroup = (text) => {
  const norm = normalize(text);
  if (!norm) return null;
  for (const group of DOMAIN_GROUPS) {
    if (group.some((kw) => norm === kw || norm.includes(kw) || kw.includes(norm))) {
      return group;
    }
  }
  return null;
};

/**
 * Matches an AI classification result against existing MongoDB Department documents,
 * handling differences in capitalization, spacing, and common civic domain aliases.
 * Never creates duplicate departments.
 */
const matchDepartment = async (aiResult) => {
  if (!aiResult || !aiResult.success) return null;

  const candidates = [aiResult.department, aiResult.category]
    .map((v) => normalize(v))
    .filter((v) => v && v !== "uncategorized");

  if (candidates.length === 0) return null;

  const departments = await Department.find().lean();
  if (!departments.length) return null;

  // 1. Exact normalized match on name or category
  for (const cand of candidates) {
    const exact = departments.find(
      (d) => normalize(d.name) === cand || normalize(d.category) === cand
    );
    if (exact) return exact;
  }

  // 2. Substring match on name or category
  for (const cand of candidates) {
    const partial = departments.find((d) => {
      const dn = normalize(d.name);
      const dc = normalize(d.category);
      return (
        (dn && (dn.includes(cand) || cand.includes(dn))) ||
        (dc && (dc.includes(cand) || cand.includes(dc)))
      );
    });
    if (partial) return partial;
  }

  // 3. Domain group / alias match (e.g. "Solid Waste Management" <-> "Waste Management", "Sewerage" <-> "Drainage Department")
  for (const cand of candidates) {
    const group = findDomainGroup(cand);
    if (!group) continue;
    const aliasMatch = departments.find((d) => {
      const dn = normalize(d.name);
      const dc = normalize(d.category);
      return group.some((kw) => dn.includes(kw) || dc.includes(kw));
    });
    if (aliasMatch) return aliasMatch;
  }

  return null;
};

module.exports = { matchDepartment, normalize };

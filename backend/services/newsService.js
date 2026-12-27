const axios = require("axios");

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
let rssCache = { fetchedAt: 0, items: [] };

const DEPARTMENT_KEYWORDS = {
  waste: ["waste", "garbage", "sanitation", "swachh", "solid waste", "municipal", "cleanliness", "landfill", "recycling"],
  water: ["water", "jal", "pipeline", "drinking water", "water supply", "reservoir", "amrut", "conservation"],
  electricity: ["power", "electricity", "grid", "transformer", "solar", "energy", "outage", "streetlight", "discom"],
  roads: ["road", "highway", "pothole", "infrastructure", "bridge", "transport", "footpath", "public works", "morth"],
  drainage: ["drain", "sewer", "sewerage", "flood", "stormwater", "monsoon", "waterlogging", "sanitation"],
  general: ["urban", "municipal", "civic", "smart city", "mohua", "governance", "public"],
};

const DEMO_NEWS_BY_DOMAIN = {
  waste: [
    {
      id: "demo-waste-1",
      title: "Swachh Bharat Mission – Urban 2.0: Solid Waste Processing & Legacy Dumpsite Remediation Guidelines",
      summary: "Ministry of Housing & Urban Affairs (MoHUA) operational framework for 100% source segregation, door-to-door collection, and scientific waste processing across ULBs.",
      source: "MoHUA / Swachh Bharat Mission Urban (Reference)",
      publishedAt: "2026-11-15T09:00:00.000Z",
      url: "https://sbmurban.org/",
      isDemoData: true,
    },
    {
      id: "demo-waste-2",
      title: "CPCB Municipal Solid Waste Management Rules & Extended Producer Responsibility Advisory",
      summary: "Central Pollution Control Board guidance on daily collection schedules, material recovery facilities (MRFs), and prevention of open dumping.",
      source: "Central Pollution Control Board (Reference)",
      publishedAt: "2026-10-28T10:30:00.000Z",
      url: "https://cpcb.nic.in/",
      isDemoData: true,
    },
    {
      id: "demo-waste-3",
      title: "National Cleanliness & Zero-Waste Ward Action Plan for Municipal Corporations",
      summary: "Standard operating procedures for municipal sanitation teams on hotspot elimination, bio-methanation, and citizen grievance SLA compliance.",
      source: "Press Information Bureau / MoHUA (Reference)",
      publishedAt: "2026-10-05T08:15:00.000Z",
      url: "https://mohua.gov.in/",
      isDemoData: true,
    },
  ],
  water: [
    {
      id: "demo-water-1",
      title: "AMRUT 2.0: Urban Water Supply & Non-Revenue Water (NRW) Leakage Reduction Initiative",
      summary: "Guidelines for municipal water boards on rapid pipeline leak repair, 24x7 pressurized supply zones, and water quality monitoring.",
      source: "Ministry of Housing & Urban Affairs (Reference)",
      publishedAt: "2026-11-12T09:00:00.000Z",
      url: "https://mohua.gov.in/",
      isDemoData: true,
    },
    {
      id: "demo-water-2",
      title: "Ministry of Jal Shakti: Urban Water Quality Testing & Contamination Response Protocol",
      summary: "Mandatory chlorination checks, NABL-accredited lab testing, and emergency tanker deployment standards during supply interruptions.",
      source: "Ministry of Jal Shakti (Reference)",
      publishedAt: "2026-10-22T11:00:00.000Z",
      url: "https://jalshakti-dowr.gov.in/",
      isDemoData: true,
    },
  ],
  electricity: [
    {
      id: "demo-elec-1",
      title: "Ministry of Power: Revamped Distribution Sector Scheme (RDSS) & Feeder Reliability Standards",
      summary: "Framework for reducing AT&C losses, upgrading distribution transformers, and minimizing urban power outage restoration times.",
      source: "Ministry of Power (Reference)",
      publishedAt: "2026-11-10T09:30:00.000Z",
      url: "https://powermin.gov.in/",
      isDemoData: true,
    },
    {
      id: "demo-elec-2",
      title: "Central Electricity Authority: Public Electrical Safety & Overhead Line Maintenance Advisory",
      summary: "Preventive maintenance norms for live-wire hazards, transformer fencing, and LED streetlight energy efficiency.",
      source: "Central Electricity Authority (Reference)",
      publishedAt: "2026-10-18T14:00:00.000Z",
      url: "https://cea.nic.in/",
      isDemoData: true,
    },
  ],
  roads: [
    {
      id: "demo-roads-1",
      title: "MoRTH & IRC Guidelines for Rapid Pothole Repair & Monsoon Road Maintenance",
      summary: "Technical specifications for cold-mix patching, bituminous resurfacing, and pedestrian footpath accessibility standards.",
      source: "Ministry of Road Transport & Highways (Reference)",
      publishedAt: "2026-11-08T10:00:00.000Z",
      url: "https://morth.nic.in/",
      isDemoData: true,
    },
    {
      id: "demo-roads-2",
      title: "Urban Road Safety & Work-Zone Barricading Compliance Circular",
      summary: "Mandatory signage, night-time reflectors, and citizen safety corridors during municipal road repair works.",
      source: "MoHUA Urban Transport Division (Reference)",
      publishedAt: "2026-10-14T09:00:00.000Z",
      url: "https://mohua.gov.in/",
      isDemoData: true,
    },
  ],
  drainage: [
    {
      id: "demo-drain-1",
      title: "NDMA & MoHUA Urban Stormwater Drainage & Pre-Monsoon Desilting Action Plan",
      summary: "SOP for municipal drainage boards on mechanized desilting, open manhole covers, and flood-hotspot mitigation.",
      source: "National Disaster Management Authority (Reference)",
      publishedAt: "2026-11-14T08:45:00.000Z",
      url: "https://ndma.gov.in/",
      isDemoData: true,
    },
    {
      id: "demo-drain-2",
      title: "National Policy on Faecal Sludge & Septage Management (FSSM) in Urban Areas",
      summary: "Safe mechanized cleaning of sewers, prevention of sewage overflow, and protective gear compliance for sanitation workers.",
      source: "MoHUA / AMRUT (Reference)",
      publishedAt: "2026-10-20T12:00:00.000Z",
      url: "https://mohua.gov.in/",
      isDemoData: true,
    },
  ],
  general: [
    {
      id: "demo-gen-1",
      title: "MoHUA Smart Cities & Citizen-Centric e-Governance Charter",
      summary: "National guidelines on time-bound civic grievance redressal, SLA accountability, and transparent public service delivery.",
      source: "Ministry of Housing & Urban Affairs (Reference)",
      publishedAt: "2026-11-01T10:00:00.000Z",
      url: "https://mohua.gov.in/",
      isDemoData: true,
    },
  ],
};

const detectDomainKey = (departmentName = "", departmentCategory = "") => {
  const combined = `${departmentName} ${departmentCategory}`.toLowerCase();
  if (/waste|garbage|trash|sanitation|municipal/.test(combined)) return "waste";
  if (/water/.test(combined)) return "water";
  if (/electric|power|light/.test(combined)) return "electricity";
  if (/road|highway|public works|infrastructure/.test(combined)) return "roads";
  if (/drain|sewer|flood/.test(combined)) return "drainage";
  return "general";
};

const decodeXmlEntities = (str = "") =>
  String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();

const parseRssItems = (xml, sourceName) => {
  const items = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const title = decodeXmlEntities(titleMatch?.[1] || "");
    const url = decodeXmlEntities(linkMatch?.[1] || "");
    const summary = decodeXmlEntities(descMatch?.[1] || "").slice(0, 240);
    const publishedAt = dateMatch?.[1] ? new Date(dateMatch[1].trim()).toISOString() : new Date().toISOString();

    if (title && url) {
      items.push({
        id: `rss-${Buffer.from(url).toString("base64").slice(0, 16)}`,
        title,
        summary: summary || "Official government press release / public update.",
        source: sourceName,
        publishedAt,
        url,
        isDemoData: false,
      });
    }
  }
  return items;
};

const fetchLiveOfficialRss = async () => {
  if (Date.now() - rssCache.fetchedAt < CACHE_TTL_MS && rssCache.items.length > 0) {
    return rssCache.items;
  }

  const feeds = [
    {
      url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
      source: "Press Information Bureau (PIB India)",
    },
  ];

  const collected = [];
  for (const feed of feeds) {
    try {
      const resp = await axios.get(feed.url, {
        timeout: 4000,
        headers: { "User-Agent": "JanSahayAI-CivicPortal/1.0" },
      });
      if (typeof resp.data === "string") {
        collected.push(...parseRssItems(resp.data, feed.source));
      }
    } catch {
      // Gracefully ignore unavailable external RSS sources
    }
  }

  // Deduplicate by normalized title
  const seen = new Set();
  const unique = [];
  for (const item of collected) {
    const key = item.title.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  if (unique.length > 0) {
    rssCache = { fetchedAt: Date.now(), items: unique };
  }
  return unique;
};

const getDepartmentNews = async ({ departmentName = "", departmentCategory = "" } = {}) => {
  const domainKey = detectDomainKey(departmentName, departmentCategory);
  const keywords = DEPARTMENT_KEYWORDS[domainKey] || DEPARTMENT_KEYWORDS.general;

  const liveItems = await fetchLiveOfficialRss();
  const matchedLive = liveItems.filter((item) => {
    const haystack = `${item.title} ${item.summary}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  });

  if (matchedLive.length > 0) {
    return {
      domain: domainKey,
      hasLiveItems: true,
      isDemoFallback: false,
      articles: matchedLive.slice(0, 8),
    };
  }

  // Fallback to clearly labeled demonstration/reference government updates
  const demoArticles = DEMO_NEWS_BY_DOMAIN[domainKey] || DEMO_NEWS_BY_DOMAIN.general;
  return {
    domain: domainKey,
    hasLiveItems: false,
    isDemoFallback: true,
    articles: demoArticles,
  };
};

module.exports = { getDepartmentNews, detectDomainKey };

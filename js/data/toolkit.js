/* Toolkit data (Phase 7). Presentation-free.
   - groups / tools: the confirmed categories and tools from content.js. Names listed in unconfirmed.js
     are filtered out here as well, so they can never render.
   - describe(tool): a neutral one-line description of the tool itself (what it is), never a claim
     about proficiency or usage. No ratings anywhere.
   - seenIn(tool): where a tool is documented as used, derived only from published pairings:
       1. a role's stack tags,           2. a role's bullets (the tool named in the text),
       3. a project's stack and models,  4. a project's documented workflow and summary text,
       5. PAIRINGS below, for confirmed toolkit notes that name a role.
     A tool with no pairing returns []; the UI then says "Listed in my toolkit". */
import { confirmed, projects, roles, toolkitGroups, toolkitTools } from "./content.js";
import { unconfirmedTools } from "./unconfirmed.js";

const blocked = new Set(unconfirmedTools.map((name) => name.toLowerCase()));

export const groups = confirmed(toolkitGroups);
export const tools = confirmed(toolkitTools).filter((tool) => !blocked.has(tool.name.toLowerCase()));

/* Presentation-only areas for the studio toolkit. Every id is an existing confirmed tool. */
export const displayGroups = [
  { id: "programming", name: "Programming", blurb: "Languages used to write and query the work.", tools: ["python", "sql"] },
  {
    id: "machine-learning",
    name: "Machine Learning",
    blurb: "Classical models and methods for prediction and grouping.",
    tools: ["scikit-learn", "linear-regression", "logistic-regression", "random-forest", "pca", "k-means", "dbscan"],
  },
  {
    id: "deep-learning",
    name: "Deep Learning",
    blurb: "Neural networks and vision tools used in the projects.",
    tools: ["pytorch", "tensorflow", "keras", "ann", "lstm", "opencv", "esrgan", "ocr", "tesseract"],
  },
  { id: "genai", name: "GenAI and LLMs", blurb: "Building applications on large language models.", tools: ["llms", "langchain", "huggingface"] },
  { id: "agentic", name: "Agentic AI", blurb: "Orchestration and tool connections for agent workflows.", tools: ["langgraph", "mcp"] },
  { id: "rag", name: "RAG and Retrieval", blurb: "Retrieval and vector stores that ground model answers.", tools: ["rag", "pinecone", "chromadb"] },
  { id: "backend", name: "Backend and Web", blurb: "Services and interfaces that put a model behind an application.", tools: ["fastapi", "django", "react", "node"] },
  { id: "databases", name: "Databases", blurb: "Stores used for application and analytical data.", tools: ["mysql", "mongodb", "cassandra", "redis", "amazon-rds"] },
  { id: "cloud", name: "Cloud and DevOps", blurb: "Packaging, orchestration and cloud runtime.", tools: ["docker", "kubernetes", "jenkins", "aws"] },
  {
    id: "finops",
    name: "FinOps and Observability",
    blurb: "Traces, metrics and the systems that make request cost visible.",
    tools: ["opentelemetry", "prometheus", "grafana", "clickhouse", "envoy"],
  },
  {
    id: "data-viz",
    name: "Data and Visualisation",
    blurb: "Frames, plots and dashboards for inspecting data.",
    tools: ["pandas", "numpy", "matplotlib", "seaborn", "power-bi", "tableau"],
  },
];

const toolById = new Map(tools.map((tool) => [tool.id, tool]));

export function toolsFor(groupId) {
  const area = displayGroups.find((group) => group.id === groupId);
  if (area) return area.tools.map((id) => toolById.get(id)).filter(Boolean);
  return tools.filter((tool) => tool.group === groupId);
}

export function areaFor(toolId) {
  return displayGroups.find((group) => group.tools.includes(toolId)) || null;
}

const DESCRIPTORS = {
  python: "General-purpose programming language",
  sql: "Query language for relational data",
  llms: "Large language models",
  langchain: "Framework for composing LLM applications",
  langgraph: "Graph-based orchestration for multi-agent LLM workflows",
  rag: "Retrieval-augmented generation: answers grounded in retrieved context",
  mcp: "Model Context Protocol, a standard way to connect tools and data to LLMs",
  pinecone: "Managed vector database",
  chromadb: "Open-source vector store",
  huggingface: "Hub and libraries for open models and datasets",
  pytorch: "Deep learning framework",
  tensorflow: "Deep learning framework",
  keras: "High-level neural network API",
  "scikit-learn": "Classical machine learning library for Python",
  ann: "Artificial neural network",
  "linear-regression": "Regression model for continuous targets",
  "logistic-regression": "Linear model for classification",
  "random-forest": "Ensemble of decision trees",
  pca: "Principal component analysis, for dimensionality reduction",
  opencv: "Computer vision library",
  esrgan: "GAN-based image super-resolution",
  ocr: "Extracting text from images",
  tesseract: "Open-source OCR engine",
  "k-means": "Centroid-based clustering",
  dbscan: "Density-based clustering",
  lstm: "Recurrent neural network for sequences",
  fastapi: "Python framework for web APIs",
  django: "Python web framework",
  react: "JavaScript UI library",
  node: "JavaScript runtime",
  docker: "Container packaging and runtime",
  kubernetes: "Container orchestration",
  jenkins: "CI/CD automation server",
  aws: "Amazon Web Services cloud platform",
  opentelemetry: "Open standard for traces, metrics and logs",
  prometheus: "Metrics collection and alerting",
  grafana: "Dashboards for metrics and logs",
  clickhouse: "Column-oriented analytics database",
  envoy: "Service proxy",
  mysql: "Relational database",
  mongodb: "Document database",
  cassandra: "Wide-column distributed database",
  redis: "In-memory data store",
  "amazon-rds": "Managed relational databases on AWS",
  pandas: "Data frames for Python",
  numpy: "Numerical arrays for Python",
  matplotlib: "Plotting library for Python",
  seaborn: "Statistical plotting built on Matplotlib",
  "power-bi": "Business intelligence dashboards",
  tableau: "Business intelligence dashboards",
};

/* Other spellings of a tool name as it appears in roles and projects. */
const ALIASES = {
  llms: ["LLMs", "LLM"],
  react: ["React.js", "React"],
  ocr: ["Optical Character Recognition (OCR)", "OCR"],
  tesseract: ["Tesseract OCR", "Tesseract"],
  "decision-trees": ["Decision Trees", "Decision Tree"],
};

/* Confirmed toolkit notes that name a role but whose tool is not in that role's stack or bullets. */
const PAIRINGS = {
  opentelemetry: ["role:infobell"],
  clickhouse: ["role:infobell"],
  envoy: ["role:infobell"],
};

/* Short labels for the network drawing only (the full name is used everywhere else). */
const SHORT = { ocr: "OCR", tesseract: "Tesseract", "linear-regression": "Linear Reg.", "logistic-regression": "Logistic Reg." };

export function describe(tool) {
  return DESCRIPTORS[tool.id] || "";
}

export function shortName(tool) {
  return SHORT[tool.id] || tool.name;
}

function namesFor(tool) {
  return ALIASES[tool.id] || [tool.name];
}

function escapeRe(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentions(text, names) {
  if (!text) return false;
  return names.some((name) => new RegExp(`(^|[^A-Za-z0-9])${escapeRe(name)}($|[^A-Za-z0-9])`, "i").test(text));
}

function inList(list, names) {
  const wanted = names.map((n) => n.toLowerCase());
  return (list || []).some((item) => wanted.includes(String(item).toLowerCase()));
}

const liveRoles = confirmed(roles);
const liveProjects = confirmed(projects);

function roleRef(role) {
  return { kind: "role", id: role.id, label: role.org, detail: role.title, href: `#experience/${role.id}` };
}

function projectRef(project) {
  return { kind: "project", id: project.id, label: project.title, detail: "Project", href: `#projects/${project.id}` };
}

export function seenIn(tool) {
  const names = namesFor(tool);
  const out = [];
  for (const role of liveRoles) {
    if (inList(role.stack, names) || (role.bullets || []).some((b) => mentions(b, names))) out.push(roleRef(role));
  }
  for (const project of liveProjects) {
    const file = project.caseFile || {};
    const texts = [project.summary, ...(file.models || []), ...(file.workflow || []).flatMap((s) => [s.label, s.detail])];
    if (inList(project.stack, names) || texts.some((t) => mentions(t, names))) out.push(projectRef(project));
  }
  for (const ref of PAIRINGS[tool.id] || []) {
    const [kind, id] = ref.split(":");
    const role = kind === "role" && liveRoles.find((r) => r.id === id);
    if (role && !out.some((o) => o.kind === "role" && o.id === id)) out.push(roleRef(role));
  }
  return out;
}

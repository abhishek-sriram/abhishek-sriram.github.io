export const profile = {
  status: "confirmed",
  name: "Abhishek Sriram",
  jobTitle: "AI Engineer",
  worksFor: "Infobell IT",
  place: "Bengaluru",
  eyebrow: "Applied AI Field Journal / 2026",
  headline: "I build AI systems that leave the notebook, and explain how they work.",
  headlineEmphasis: "and explain how they work.",
  descriptor: "AI Engineer · GenAI · Agentic AI · RAG · MLOps",
  building: {
    label: "Currently building",
    title: "Agentic AI and LLM infrastructure",
    detail: "Multi-agent platforms · FinOps · Observability",
    employer: "AI Engineer at Infobell IT, Bengaluru",
  },
  openTo: "Bengaluru, India, open to AI, ML and GenAI roles",
  email: "abhisriram15@gmail.com",
  linkedin: "https://www.linkedin.com/in/abhishek-sriram-ds/",
  github: "https://github.com/abhishek-sriram",
  resume: "https://drive.google.com/file/d/1ddiqAXpytsoOKVhqtTgkt3pZsqa_loIk/view",
  paper: "https://ieeexplore.ieee.org/document/11554646",
};

export const about = {
  status: "confirmed",
  lede: "Most AI projects fail not because of the model, but because they never make it to production.",
  intro:
    "I'm an AI Engineer with 1+ years of experience building production-grade systems across generative AI, agentic AI, machine learning and NLP.",
  interests:
    "I care about retrieval quality, latency, observability, privacy and LLM infrastructure as much as the model itself.",
  focus: "My current focus is Agentic AI and LLM infrastructure at Infobell IT.",
  // TODO(owner): supply a Currently learning line when ready; stays hidden while null.
  currentlyLearning: null,
  // TODO(owner): authentic portrait path when available; layout is complete without it.
  portrait: null,
  journey: [
    { status: "confirmed", when: "2023 to 2026", title: "M.Tech Data Science" },
    { status: "confirmed", when: "2024", title: "First AI and ML internships" },
    { status: "confirmed", when: "2025", title: "AI Trainee" },
    { status: "confirmed", when: "2026", title: "AI Engineer at Infobell IT" },
  ],
  facts: [
    { term: "Based in", detail: "Bengaluru, India" },
    { term: "Focus", detail: "LLMs, RAG, Agentic AI" },
    { term: "Open to", detail: "AI, ML and GenAI Engineer roles" },
  ],
  /* Phase 8: each principle has a "why it matters" line (general engineering reasoning, not a claim about
     results) and "where it shows up" evidence. Every evidence quote is copied from a confirmed role bullet,
     role summary or project summary above, and tools/sections-static.mjs fails the build if a quote is not
     found there. A principle only lists work that names it; most projects do not cover all four. */
  principles: [
    {
      id: "retrieval",
      status: "confirmed",
      title: "Retrieval quality",
      body: "How reliably the system surfaces the right context before the model answers.",
      why: "In a RAG system the model can only answer from what retrieval hands it. When the wrong passages come back, the answer is wrong no matter how capable the model is.",
      evidence: [
        { kind: "role", id: "infobell", quote: "B4iGo AI: multimodal LLM and RAG with context-aware retrieval across multiple data vaults, with privacy and integrity in mind." },
        { kind: "role", id: "procode", quote: "Semantic search with Gemini 2.0 Flash for an AI-powered legislative assembly eBook, reaching 94% retrieval accuracy." },
        { kind: "project", id: "rag-qa", quote: "A question-answering bot that retrieves relevant passages from an uploaded PDF and has an LLM answer from them, behind a simple web interface." },
      ],
    },
    {
      id: "latency",
      status: "confirmed",
      title: "Latency",
      body: "How long a user waits before getting a useful response.",
      why: "A correct answer that arrives too late still fails the person waiting for it. Every retrieval step, tool call and model call adds to that wait, so it has to be designed for, not tuned at the end.",
      evidence: [
        { kind: "role", id: "infosys", quote: "ANN stress-detection system deployed as a real-time Django and MySQL web app." },
      ],
    },
    {
      id: "observability",
      status: "confirmed",
      title: "Observability",
      body: "Being able to see what the system did, and where it went wrong.",
      why: "LLM systems often fail quietly: a weak retrieval or a slow tool call rarely raises an error. Traces and metrics are how you find where a request went wrong and what it cost.",
      evidence: [
        { kind: "role", id: "infobell", quote: "Infobell Agentic Fabric: FinOps and observability layers for an LLM gateway, with a reported 30% reduction in cost per request and MTTR." },
      ],
    },
    {
      id: "privacy",
      status: "confirmed",
      title: "Privacy",
      body: "Keeping user and proprietary data out of places it should not go.",
      why: "AI systems pass user and company data through retrievers, prompts and third-party models. Each hop is a place it can leak, so the boundaries have to be designed rather than assumed.",
      evidence: [
        { kind: "role", id: "infobell", quote: "B4iGo AI: multimodal LLM and RAG with context-aware retrieval across multiple data vaults, with privacy and integrity in mind." },
      ],
    },
  ],
};

export const proof = [
  {
    status: "confirmed",
    kind: "count",
    value: 94,
    suffix: "%",
    caption: "retrieval accuracy (CODEWORK semantic search)",
    href: "#experience/procode",
  },
  {
    status: "confirmed",
    kind: "count",
    value: 30,
    suffix: "%",
    caption: "reported cut in cost per request and MTTR (Infobell Agentic Fabric)",
    href: "#experience/infobell",
  },
  {
    status: "confirmed",
    kind: "link",
    label: "ICICV 2026",
    href: "https://ieeexplore.ieee.org/document/11554646",
    caption: "paper (IEEE Xplore)",
  },
];

export const roles = [
  {
    id: "infobell",
    status: "confirmed",
    org: "Infobell IT",
    title: "AI Engineer",
    place: "Bengaluru",
    datetime: "2026-01",
    datetimeEnd: null,
    when: "Jan 2026 - Present",
    current: true,
    openByDefault: true,
    group: "primary",
    startMonth: "2026-01",
    endMonth: null,
    summary: "LLM and RAG applications, multi-agent workflows, and FinOps for an LLM gateway.",
    stack: ["LLMs", "RAG", "LangGraph", "LangChain", "Pinecone", "MCP", "FastAPI", "Docker", "Kubernetes", "Prometheus", "Grafana"],
    bullets: [
      "B4iGo AI: multimodal LLM and RAG with context-aware retrieval across multiple data vaults, with privacy and integrity in mind.",
      "InfraVision AI: React, FastAPI and a LangGraph multi-agent pipeline for requirement extraction, cost estimation and PDF proposals.",
      "Infobell Agentic Fabric: FinOps and observability layers for an LLM gateway, with a reported 30% reduction in cost per request and MTTR.",
    ],
  },
  {
    id: "procode",
    status: "confirmed",
    org: "CODEWORK",
    title: "AI Trainee",
    place: "Chennai",
    datetime: "2025-02",
    datetimeEnd: "2025-08",
    when: "Feb 2025 - Aug 2025",
    current: false,
    openByDefault: true,
    group: "primary",
    startMonth: "2025-02",
    endMonth: "2025-08",
    summary: "Semantic search, multilingual chatbots, and archive restoration.",
    stack: ["Python", "FastAPI", "LLMs", "HuggingFace", "RAG", "LangChain", "OpenCV", "Optical Character Recognition (OCR)"],
    bullets: [
      "Semantic search with Gemini 2.0 Flash for an AI-powered legislative assembly eBook, reaching 94% retrieval accuracy.",
      "Multilingual LLaMA 3 chatbot automating queries on the organisation's website.",
      "ESRGAN enhancement of historical Spanish baptism record images and Tesseract OCR to extract structured data.",
    ],
  },
  {
    id: "infosys",
    status: "confirmed",
    org: "Infosys Springboard",
    title: "AI Intern",
    place: "Remote",
    datetime: "2024-10",
    datetimeEnd: "2024-12",
    when: "Oct 2024 - Dec 2024",
    current: false,
    openByDefault: false,
    group: "earlier",
    startMonth: "2024-10",
    endMonth: "2024-12",
    summary: "ANN stress-detection system deployed as a real-time Django and MySQL web app.",
    stack: ["ANN", "Python", "Django", "Pandas", "NumPy", "Matplotlib", "Seaborn", "Scikit-learn", "TensorFlow", "MySQL"],
    bullets: [
      "ANN stress-detection system at 93.3% accuracy from physiological data, with preprocessing and feature extraction, deployed as a real-time Django and MySQL web app.",
    ],
  },
  {
    id: "feynn",
    status: "confirmed",
    org: "Feynn Labs",
    title: "ML Intern",
    place: "Remote",
    datetime: "2024-08",
    datetimeEnd: "2024-10",
    when: "Aug 2024 - Oct 2024",
    current: false,
    openByDefault: false,
    group: "earlier",
    startMonth: "2024-08",
    endMonth: "2024-10",
    summary: "Real estate valuation, crop forecasts, and EV-market segmentation.",
    stack: ["Linear Regression", "Logistic Regression", "Random Forest", "PCA", "K-Means"],
    bullets: [
      "Real estate valuation model, crop-yield and disease-risk forecasts (Linear Regression, Random Forest), and EV-market segmentation for the Indian EV sector (PCA and K-Means).",
    ],
  },
];

/* Phase 5: project case files.
   Every field below is sourced from the project's public repository README / code or from facts
   already confirmed on the live site. `source` on a result says where it comes from:
     "repo"        — stated in the public repository (README, notebook or code)
     "publication" — the IEEE Xplore record
     "owner"       — stated on the live portfolio, not found in the repository; owner to confirm the source
   Entries with status "todo" never render (see confirmed()). */
export const projectCategories = [
  { id: "ml", label: "Machine learning" },
  { id: "dl", label: "Deep learning" },
  { id: "nlp", label: "NLP" },
  { id: "genai", label: "GenAI & RAG" },
];

export const projects = [
  {
    id: "mindpulse",
    status: "confirmed",
    tier: "gallery",
    lead: true,
    no: "01",
    title: "MindPulse",
    kind: "Research system",
    statusTag: "Published",
    result: "ICICV 2026",
    summary:
      "Full-stack AI platform screening young adults for depression and anxiety using PHQ-9 and GAD-7, with ML severity prediction, SHAP explainability and personalized LLaMA 3.3 70B guidance.",
    dates: "2026",
    categories: ["ml", "genai"],
    stack: ["PHQ-9", "GAD-7", "SHAP", "LLaMA 3.3 70B", "Groq"],
    caseFile: {
      problem:
        "Screening young adults for depression and anxiety usually stops at a questionnaire score, which says little about what drove it or what to do next.",
      objective:
        "Build a screening platform that goes beyond the raw PHQ-9 and GAD-7 scores: predict severity, explain it, track it over time and return symptom-specific guidance. It is a screening aid, not a diagnostic tool.",
      workflow: [
        { label: "PHQ-9 + GAD-7", detail: "Questionnaire intake" },
        { label: "Severity model", detail: "ML severity prediction" },
        { label: "SHAP", detail: "Which responses drove the prediction" },
        { label: "Mental Health Index", detail: "One trackable score" },
        { label: "Risk escalation", detail: "Combines the signals into a risk level" },
        { label: "LLaMA 3.3 70B via Groq", detail: "Symptom-specific guidance" },
        { label: "Longitudinal tracking", detail: "Assessments saved over time" },
      ],
      models: ["ML severity prediction", "SHAP explainability", "LLaMA 3.3 70B (via Groq)"],
      results: [
        { status: "confirmed", source: "publication", text: "Published at ICICV 2026, IEEE Xplore." },
      ],
      considerations: [
        "Responses are self-reported, so the output is a screening signal, not a diagnosis.",
        "Generated guidance is support, not clinical advice, and relies on a hosted third-party API.",
      ],
      systemsLink: "#systems",
      todo: ["F1 severity model", "F2 Mental Health Index formula", "F3 escalation rules", "F4 storage"],
    },
    publication: true,
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/MindPulse-A-Multi-Modal-AI-System-For-Early-Detection-Of-Mental-Health-Crisis-In-Young-Adults",
      },
      { label: "Paper", href: "https://ieeexplore.ieee.org/document/11554646" },
    ],
  },
  {
    id: "rag-qa",
    status: "confirmed",
    tier: "gallery",
    lead: false,
    no: "02",
    title: "RAG-based QA Chatbot",
    kind: "Personal project",
    statusTag: "Personal project",
    result: null,
    summary:
      "RAG-powered question-answering chatbot over PDF sources, with embeddings in ChromaDB, a Mistral AI LLM and a Gradio interface.",
    dates: "Aug - Oct 2025",
    categories: ["genai", "nlp"],
    stack: ["LangChain", "ChromaDB", "Mistral AI", "Gradio"],
    caseFile: {
      problem:
        "Users need answers drawn from the content of their own PDF documents, not from a model's general knowledge.",
      objective:
        "A question-answering bot that retrieves relevant passages from an uploaded PDF and has an LLM answer from them, behind a simple web interface.",
      workflow: [
        { label: "PDF", detail: "Loaded with PyPDFLoader" },
        { label: "Split", detail: "RecursiveCharacterTextSplitter" },
        { label: "Embed", detail: "Text embeddings per chunk" },
        { label: "ChromaDB", detail: "Vector store" },
        { label: "Retriever", detail: "Similarity search" },
        { label: "Mistral AI LLM", detail: "RetrievalQA chain answers" },
        { label: "Gradio", detail: "Upload a PDF, ask a question" },
      ],
      models: ["Mistral AI LLM through a LangChain RetrievalQA chain"],
      results: [],
      considerations: [],
      todo: ["F7 chunk size (README and code differ)", "F8 embedding model"],
    },
    publication: false,
    links: [{ label: "Repository", href: "https://github.com/abhishek-sriram/RAG-based-QA-Chatbot" }],
  },
  {
    id: "courses",
    status: "confirmed",
    tier: "gallery",
    lead: false,
    no: "03",
    title: "Personalized Course Recommender",
    kind: "Personal project",
    statusTag: "Personal project",
    result: "40% engagement",
    summary:
      "Personalized online course recommender built with EDA, K-Means and DBSCAN, with a 40% engagement improvement.",
    dates: "May - Jun 2024",
    categories: ["ml"],
    stack: ["EDA", "K-Means", "DBSCAN", "KNN", "NMF", "Scikit-surprise"],
    caseFile: {
      problem:
        "Learners on large course platforms face too many options and struggle to pick courses that match their interests, goals and level.",
      objective:
        "Compare several recommendation approaches, content-based, clustering-based and collaborative filtering, to personalise course suggestions.",
      workflow: [
        { label: "EDA", detail: "Genres, enrollments, top courses" },
        { label: "Content-based", detail: "User-profile and course-similarity models" },
        { label: "Clustering", detail: "K-Means / DBSCAN user groups" },
        { label: "Collaborative filtering", detail: "KNN, NMF, neural embeddings" },
        { label: "Recommendations", detail: "Courses per user" },
      ],
      models: [
        "User-profile × genre dot product with a threshold",
        "Course similarity matrix (cosine similarity)",
        "K-Means and DBSCAN clustering",
        "KNN (Scikit-surprise), NMF and a neural-network embedding model",
      ],
      results: [
        { status: "confirmed", source: "owner", text: "40% engagement improvement." },
        { status: "confirmed", source: "repo", text: "The user-profile model produced the most recommendations; the stacking classifier performed best." },
      ],
      considerations: ["The course similarity matrix is costly at scale; NMF keeps that complexity manageable."],
      todo: ["Source of the 40% engagement figure"],
    },
    publication: false,
    links: [
      { label: "Repository", href: "https://github.com/abhishek-sriram/Personalized-Online-Course-Recommender-System" },
    ],
  },
  {
    id: "spacex",
    status: "confirmed",
    tier: "gallery",
    lead: false,
    no: "04",
    title: "SpaceX Falcon 9 Landing Prediction",
    kind: "Personal project",
    statusTag: "Personal project",
    /* The live site shows "91.11%". It is not in the repository (the notebook's test-set accuracy is 0.944 for all
       four classifiers), so it stays hidden until the owner confirms the figure and what it measures. */
    result: null,
    resultPending: { status: "todo", text: "91.11%" },
    summary:
      "SpaceX Falcon 9 first-stage landing prediction from APIs and web scraping, with Logistic Regression, Decision Trees and KNN.",
    dates: "Mar - Apr 2024",
    categories: ["ml"],
    stack: ["SpaceX API", "BeautifulSoup", "SQL", "Folium", "Plotly Dash", "scikit-learn"],
    caseFile: {
      problem:
        "Falcon 9 launches are cheaper because the first stage can be reused, so whether it lands decides the cost of a launch.",
      objective:
        "Build a pipeline that predicts whether the first stage lands, and find which factors influence landing success.",
      workflow: [
        { label: "SpaceX API", detail: "GET requests, JSON to pandas" },
        { label: "Wikipedia", detail: "Launch tables via BeautifulSoup" },
        { label: "Wrangling", detail: "Missing values, one-hot encoding" },
        { label: "EDA", detail: "Plots, SQL, Folium maps, Plotly Dash" },
        { label: "Classifiers", detail: "Tuned with GridSearchCV" },
        { label: "Landing outcome", detail: "Landed or not" },
      ],
      models: ["Logistic Regression", "Support Vector Machine", "Decision Tree", "K-Nearest Neighbors"],
      results: [
        { status: "confirmed", source: "repo", text: "Decision Tree classifier was the best model for predicting landing outcomes." },
        { status: "confirmed", source: "repo", text: "Flight number, payload mass and orbit type significantly influence landing success." },
        { status: "todo", source: "owner", text: "91.11%" },
      ],
      considerations: ["The confusion matrix showed some false positives."],
      todo: ["91.11%: which metric and which split"],
    },
    publication: false,
    links: [{ label: "Repository", href: "https://github.com/abhishek-sriram/SpaceX-Falcon-9-Landing-Prediction" }],
  },
  {
    id: "sentiment",
    status: "confirmed",
    tier: "gallery",
    lead: false,
    no: "05",
    title: "Sentiment Analysis on Movie Reviews",
    kind: "Personal project",
    statusTag: "Personal project",
    result: "87% accuracy",
    summary: "Sentiment analysis on 50,000 IMDB movie reviews with an LSTM classifier reaching 87% accuracy.",
    dates: "Oct - Nov 2024",
    categories: ["ml", "dl", "nlp"],
    stack: ["LSTM", "IMDB", "Bag of Words", "Pickle"],
    caseFile: {
      problem: "Movie reviews are free text; telling positive from negative opinion at scale needs an automated, NLP-based method.",
      objective: "Classify IMDB movie reviews as positive or negative with NLP preprocessing and a deep learning model.",
      workflow: [
        { label: "IMDB reviews", detail: "50,000 labelled reviews" },
        { label: "Cleaning", detail: "HTML, symbols, case, stop words, stemming" },
        { label: "Bag of Words", detail: "Word-frequency features" },
        { label: "LSTM", detail: "Long short-term memory model" },
        { label: "Positive / negative", detail: "Best model saved with pickle" },
      ],
      models: ["LSTM (long short-term memory)"],
      results: [{ status: "confirmed", source: "owner", text: "87% accuracy." }],
      considerations: [],
      todo: ["Source of the 87% figure"],
    },
    publication: false,
    links: [{ label: "Repository", href: "https://github.com/abhishek-sriram/Sentiment-Analysis-Movie-Reviews" }],
  },
];

export const publication = {
  status: "confirmed",
  key: "Citation",
  authors: "Abhishek Sriram, Ishwarya K",
  title: "MindPulse: A Multimodal AI Framework for Early Detection of Mental Health Crisis in Young Adults",
  venue: "Proceedings of the 7th International Conference on Intelligent Communication Technologies and Virtual Mobile Networks (ICICV 2026), IEEE Xplore, 2026",
  doi: "10.1109/ICICV68925.2026.11554646",
  href: "https://ieeexplore.ieee.org/document/11554646",
  // Phase 8: the venue string above, split into its parts for the detail drawer. Nothing new is added.
  proceedings:
    "Proceedings of the 7th International Conference on Intelligent Communication Technologies and Virtual Mobile Networks",
  conference: "ICICV 2026",
  library: "IEEE Xplore",
  year: "2026",
  projectId: "mindpulse",
  contribution: null,
  evidence: null,
};

export const education = [
  {
    status: "confirmed",
    kind: "education",
    title: "M.Tech Data Science",
    org: "SRM Institute of Science and Technology",
    place: "Chennai",
    when: "Aug 2023 to May 2026",
  },
  {
    status: "confirmed",
    kind: "education",
    title: "B.Tech Electrical and Electronics Engineering",
    org: "SASTRA Deemed University",
    place: "Thanjavur",
    when: "Jul 2018 to Jun 2022",
  },
];

export const certificates = [
  {
    status: "confirmed",
    kind: "certificate",
    group: "GenAI and Agentic AI",
    title: "IBM RAG and Agentic AI",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/professional-cert/certificate/VPC7NMN2PNAD",
  },
  {
    status: "confirmed",
    kind: "certificate",
    group: "GenAI and Agentic AI",
    title: "IBM Generative AI Engineering",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/5NXFMXSFB3ZC",
  },
  {
    status: "confirmed",
    kind: "certificate",
    group: "Data Science",
    title: "IBM Data Science Professional Certificate",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/2LSFASPTBKLM",
  },
  {
    status: "confirmed",
    kind: "certificate",
    group: "DevOps and Software Engineering",
    title: "IBM DevOps and Software Engineering Professional Certificate",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/ACPOW8H9IVWY",
  },
];

export const systemsMeta = {
  status: "confirmed",
  title: "How MindPulse works",
  lead: "Select a component to see what it does, what goes in and out, and where it sits in the flow. Or trace one request from questionnaire to guidance.",
};

export const toolkitGroups = [
  { id: "programming", name: "Programming", status: "confirmed" },
  { id: "genai", name: "GenAI and LLM", status: "confirmed" },
  { id: "ml", name: "ML and DL", status: "confirmed" },
  { id: "backend", name: "Backend and web", status: "confirmed" },
  { id: "infra", name: "Infrastructure", status: "confirmed" },
  { id: "observability", name: "Observability", status: "confirmed" },
  { id: "databases", name: "Databases", status: "confirmed" },
  { id: "data-viz", name: "Data and visualisation", status: "confirmed" },
];

export const toolkitTools = [
  { id: "python", name: "Python", group: "programming", status: "confirmed" },
  { id: "sql", name: "SQL", group: "programming", status: "confirmed" },

  { id: "llms", name: "LLMs", group: "genai", status: "confirmed" },
  { id: "langchain", name: "LangChain", group: "genai", status: "confirmed" },
  {
    id: "langgraph",
    name: "LangGraph",
    group: "genai",
    status: "confirmed",
    note: "Multi-agent orchestration in InfraVision AI",
  },
  { id: "rag", name: "RAG", group: "genai", status: "confirmed" },
  { id: "mcp", name: "MCP", group: "genai", status: "confirmed" },
  { id: "pinecone", name: "Pinecone", group: "genai", status: "confirmed" },
  {
    id: "chromadb",
    name: "ChromaDB",
    group: "genai",
    status: "confirmed",
    note: "Vector store in the RAG QA Chatbot",
  },
  { id: "huggingface", name: "HuggingFace", group: "genai", status: "confirmed" },

  { id: "pytorch", name: "PyTorch", group: "ml", status: "confirmed" },
  { id: "tensorflow", name: "TensorFlow", group: "ml", status: "confirmed" },
  { id: "keras", name: "Keras", group: "ml", status: "confirmed" },
  { id: "scikit-learn", name: "Scikit-learn", group: "ml", status: "confirmed" },
  { id: "ann", name: "ANN", group: "ml", status: "confirmed" },
  { id: "linear-regression", name: "Linear Regression", group: "ml", status: "confirmed" },
  { id: "logistic-regression", name: "Logistic Regression", group: "ml", status: "confirmed" },
  { id: "random-forest", name: "Random Forest", group: "ml", status: "confirmed" },
  { id: "pca", name: "PCA", group: "ml", status: "confirmed" },
  { id: "opencv", name: "OpenCV", group: "ml", status: "confirmed" },
  {
    id: "esrgan",
    name: "ESRGAN",
    group: "ml",
    status: "confirmed",
    note: "Archive restoration",
  },
  {
    id: "ocr",
    name: "Optical Character Recognition (OCR)",
    group: "ml",
    status: "confirmed",
    note: "Archive restoration",
  },
  {
    id: "tesseract",
    name: "Tesseract OCR",
    group: "ml",
    status: "confirmed",
    note: "Archive restoration",
  },
  {
    id: "k-means",
    name: "K-Means",
    group: "ml",
    status: "confirmed",
    note: "Course Recommender",
  },
  {
    id: "dbscan",
    name: "DBSCAN",
    group: "ml",
    status: "confirmed",
    note: "Course Recommender",
  },
  {
    id: "lstm",
    name: "LSTM",
    group: "ml",
    status: "confirmed",
    note: "Sentiment Analysis",
  },

  { id: "fastapi", name: "FastAPI", group: "backend", status: "confirmed" },
  { id: "django", name: "Django", group: "backend", status: "confirmed" },
  { id: "react", name: "React.js", group: "backend", status: "confirmed" },
  { id: "node", name: "Node.js", group: "backend", status: "confirmed" },

  { id: "docker", name: "Docker", group: "infra", status: "confirmed" },
  { id: "kubernetes", name: "Kubernetes", group: "infra", status: "confirmed" },
  { id: "jenkins", name: "Jenkins", group: "infra", status: "confirmed" },
  { id: "aws", name: "AWS", group: "infra", status: "confirmed" },

  {
    id: "opentelemetry",
    name: "OpenTelemetry",
    group: "observability",
    status: "confirmed",
    note: "LLM observability work at Infobell IT",
  },
  { id: "prometheus", name: "Prometheus", group: "observability", status: "confirmed" },
  { id: "grafana", name: "Grafana", group: "observability", status: "confirmed" },
  {
    id: "clickhouse",
    name: "ClickHouse",
    group: "observability",
    status: "confirmed",
    note: "LLM observability work at Infobell IT",
  },
  {
    id: "envoy",
    name: "Envoy",
    group: "observability",
    status: "confirmed",
    note: "LLM observability work at Infobell IT",
  },

  { id: "mysql", name: "MySQL", group: "databases", status: "confirmed" },
  { id: "mongodb", name: "MongoDB", group: "databases", status: "confirmed" },
  { id: "cassandra", name: "Cassandra", group: "databases", status: "confirmed" },
  { id: "redis", name: "Redis", group: "databases", status: "confirmed" },
  // TODO(owner): PostgreSQL was briefed for Databases but is not confirmed in content; omit until verified.
  { id: "amazon-rds", name: "Amazon RDS", group: "databases", status: "confirmed" },

  { id: "pandas", name: "Pandas", group: "data-viz", status: "confirmed" },
  { id: "numpy", name: "NumPy", group: "data-viz", status: "confirmed" },
  { id: "matplotlib", name: "Matplotlib", group: "data-viz", status: "confirmed" },
  { id: "seaborn", name: "Seaborn", group: "data-viz", status: "confirmed" },
  { id: "power-bi", name: "Power BI", group: "data-viz", status: "confirmed" },
  { id: "tableau", name: "Tableau", group: "data-viz", status: "confirmed" },
];

/* Phase 6: hero capability index. Each area is backed by confirmed roles or projects above;
   `evidence` links point at those entries. No ratings or proficiency levels by design.
   `tags` match the queryIndex tags so a hero query can light the matching areas. */
export const capabilities = [
  {
    id: "genai",
    status: "confirmed",
    label: "GenAI & LLMs",
    body: "LLM applications: multimodal LLM and RAG at Infobell IT, a multilingual LLaMA 3 chatbot at CODEWORK, and LLaMA 3.3 70B guidance in MindPulse.",
    tags: ["llm", "multimodal"],
    evidence: [
      { label: "Infobell IT", href: "#experience/infobell" },
      { label: "CODEWORK", href: "#experience/procode" },
      { label: "MindPulse", href: "#projects/mindpulse" },
    ],
  },
  {
    id: "agents",
    status: "confirmed",
    label: "Agentic systems",
    body: "Multi-agent workflows, including a LangGraph pipeline for requirement extraction, cost estimation and PDF proposals (InfraVision AI).",
    tags: ["agents"],
    evidence: [{ label: "Infobell IT", href: "#experience/infobell" }],
  },
  {
    id: "rag",
    status: "confirmed",
    label: "RAG & retrieval",
    body: "Context-aware retrieval across multiple data vaults, semantic search reaching 94% retrieval accuracy, and a PDF question-answering chatbot on ChromaDB.",
    tags: ["rag", "search"],
    evidence: [
      { label: "Infobell IT", href: "#experience/infobell" },
      { label: "CODEWORK", href: "#experience/procode" },
      { label: "RAG-based QA Chatbot", href: "#projects/rag-qa" },
    ],
  },
  {
    id: "ml",
    status: "confirmed",
    label: "Machine learning",
    body: "Severity prediction with SHAP explainability, an ANN stress-detection system, recommenders, landing-outcome classifiers and forecasting models.",
    tags: ["ml", "ann"],
    evidence: [
      { label: "MindPulse", href: "#projects/mindpulse" },
      { label: "Infosys Springboard", href: "#experience/infosys" },
      { label: "Projects", href: "#projects" },
    ],
  },
  {
    id: "nlp",
    status: "confirmed",
    label: "NLP",
    body: "Text pipelines from cleaning and Bag of Words to an LSTM sentiment classifier, plus document splitting and retrieval for question answering.",
    tags: ["nlp"],
    evidence: [
      { label: "Sentiment Analysis", href: "#projects/sentiment" },
      { label: "RAG-based QA Chatbot", href: "#projects/rag-qa" },
    ],
  },
  {
    id: "infra",
    status: "confirmed",
    label: "LLM infrastructure",
    body: "The Infobell Agentic Fabric LLM gateway at Infobell IT, in a stack that includes FastAPI, Docker and Kubernetes.",
    tags: ["mlops"],
    evidence: [{ label: "Infobell IT", href: "#experience/infobell" }],
  },
  {
    id: "finops",
    status: "confirmed",
    label: "FinOps & observability",
    body: "FinOps and observability layers for an LLM gateway, with a reported 30% reduction in cost per request and MTTR. Prometheus and Grafana are in the stack.",
    tags: ["finops", "observability"],
    evidence: [{ label: "Infobell IT", href: "#experience/infobell" }],
  },
];

export const queryIndex = [
  {
    id: "infobell",
    status: "confirmed",
    type: "role",
    title: "AI Engineer",
    org: "Infobell IT",
    tags: ["multimodal", "llm", "rag", "agents", "mlops"],
    href: "#experience/infobell",
  },
  {
    id: "procode",
    status: "confirmed",
    type: "role",
    title: "AI Trainee",
    org: "CODEWORK",
    tags: ["search", "llm"],
    href: "#experience/procode",
  },
  {
    id: "infosys",
    status: "confirmed",
    type: "role",
    title: "AI Intern",
    org: "Infosys Springboard",
    tags: ["ml", "ann"],
    href: "#experience/infosys",
  },
  {
    id: "feynn",
    status: "confirmed",
    type: "role",
    title: "ML Intern",
    org: "Feynn Labs",
    tags: ["ml"],
    href: "#experience/feynn",
  },
  {
    id: "b4igo",
    status: "confirmed",
    type: "project",
    title: "B4iGo",
    org: "Infobell IT",
    tags: ["multimodal", "llm", "rag", "agents"],
    href: "#experience/infobell",
  },
  {
    id: "infravision",
    status: "confirmed",
    type: "project",
    title: "InfraVision AI",
    org: "Infobell IT",
    tags: ["agents"],
    href: "#experience/infobell",
  },
  {
    id: "agentic-fabric",
    status: "confirmed",
    type: "project",
    title: "Infobell Agentic Fabric",
    org: "Infobell IT",
    tags: ["agents", "llm", "mlops"],
    href: "#experience/infobell",
  },
  {
    id: "legislative-search",
    status: "confirmed",
    type: "project",
    title: "Semantic search",
    org: "CODEWORK",
    tags: ["search", "llm"],
    href: "#experience/procode",
  },
  {
    id: "mindpulse",
    status: "confirmed",
    type: "project",
    title: "MindPulse",
    org: "",
    tags: ["healthcare", "ml", "llm", "multimodal", "research"],
    href: "#projects/mindpulse",
  },
  {
    id: "rag-qa",
    status: "confirmed",
    type: "project",
    title: "RAG-based QA Chatbot",
    org: "",
    tags: ["rag", "llm"],
    href: "#projects/rag-qa",
  },
  {
    id: "sentiment",
    status: "confirmed",
    type: "project",
    title: "Sentiment Analysis on Movie Reviews",
    org: "",
    tags: ["nlp", "ml"],
    href: "#projects/sentiment",
  },
  {
    id: "course-recommender",
    status: "confirmed",
    type: "project",
    title: "Personalized Course Recommender",
    org: "",
    tags: ["ml"],
    href: "#projects/courses",
  },
  {
    id: "spacex",
    status: "confirmed",
    type: "project",
    title: "SpaceX Falcon 9 Landing Prediction",
    org: "",
    tags: ["ml"],
    href: "#projects/spacex",
  },
  {
    id: "mindpulse-paper",
    status: "confirmed",
    type: "paper",
    title:
      "MindPulse: A Multimodal AI Framework for Early Detection of Mental Health Crisis in Young Adults",
    org: "IEEE Xplore",
    tags: ["research", "healthcare", "multimodal", "icicv"],
    href: "https://ieeexplore.ieee.org/document/11554646",
  },
];


export function confirmed(items) {
  return (items || []).filter((item) => item && item.status === "confirmed");
}

/* Blueprint-only candidates. Kept here with needs-review so they never render by accident. */
export const blueprintReview = [
  { id: "javascript", name: "JavaScript", status: "needs-review" },
  { id: "linux", name: "Linux", status: "needs-review" },
  { id: "rest-apis", name: "REST APIs", status: "needs-review" },
  { id: "gcp", name: "GCP", status: "needs-review" },
  { id: "portrait", name: "Portrait", status: "needs-review" },
];

export const profile = {
  name: "Abhishek Sriram",
  jobTitle: "AI Engineer",
  worksFor: "Infobell IT Solutions",
  place: "Bengaluru",
  support: "AI Engineer at Infobell IT, Bengaluru. LLM, RAG and agentic systems.",
  email: "abhisriram15@gmail.com",
  linkedin: "https://www.linkedin.com/in/abhishek-sriram-ds/",
  github: "https://github.com/abhishek-sriram",
  resume: "https://drive.google.com/file/d/1ddiqAXpytsoOKVhqtTgkt3pZsqa_loIk/view",
  paper: "https://ieeexplore.ieee.org/document/11554646",
};

export const about = {
  lede: "Most AI projects fail not because of the model, but because they never make it to production.",
  body: "I'm an AI Engineer with 1+ years of experience building production-grade systems across generative AI, agentic AI, machine learning and NLP. At Infobell IT I work on LLM and RAG applications, multi-agent workflows, and the cost and observability layers behind an LLM gateway. Before that I built semantic search and chatbots at Pro Code Work. I care about retrieval quality, latency, observability and privacy as much as the model itself.",
  facts: [
    { term: "Based in", detail: "Bengaluru, India" },
    { term: "Focus", detail: "LLMs, RAG, Agentic AI" },
    { term: "Open to", detail: "AI, ML and GenAI Engineer roles" },
  ],
  principles: [
    {
      id: "retrieval",
      title: "Retrieval quality",
      body: "How reliably the system surfaces the right context before the model answers.",
    },
    {
      id: "latency",
      title: "Latency",
      body: "How long a user waits before getting a useful response.",
    },
    {
      id: "observability",
      title: "Observability",
      body: "Being able to see what the system did, and where it went wrong.",
    },
    {
      id: "privacy",
      title: "Privacy",
      body: "Keeping user and proprietary data out of places it should not go.",
    },
  ],
};

export const proof = [
  {
    kind: "count",
    value: 94,
    suffix: "%",
    caption: "retrieval accuracy, legislative eBook semantic search (Pro Code Work)",
  },
  {
    kind: "count",
    value: 30,
    suffix: "%",
    caption: "reported reduction in cost per request and MTTR (Infobell Agentic Fabric)",
  },
  {
    kind: "link",
    label: "ICICV 2026",
    href: "https://ieeexplore.ieee.org/document/11554646",
    caption: "MindPulse paper, IEEE Xplore",
  },
];

export const roles = [
  {
    id: "infobell",
    org: "Infobell IT Solutions",
    barLabel: "Infobell IT",
    title: "AI Engineer",
    place: "Bengaluru",
    datetime: "2026-01",
    datetimeEnd: null,
    when: "Jan 2026 - Present",
    barWhen: "Jan 2026 - Present",
    current: true,
    startMonth: "2026-01",
    endMonth: null,
    items: [
      {
        id: "b4igo-note",
        title: "B4iGo",
        summary: "Natural-language access to digital footprints across privacy-preserving data vaults.",
        stack: ["LLM", "RAG", "Multimodal"],
        body: "Multimodal LLM and RAG chatbot giving natural-language access to users' digital footprints, personal information and end-of-life preferences. Context-aware retrieval pipelines across multiple data vaults that preserve privacy and integrity.",
      },
      {
        id: "infravision",
        title: "InfraVision AI",
        summary: "Plain-language project briefs become multi-cloud architectures and PDF proposals.",
        stack: ["React", "FastAPI", "LangGraph"],
        body: "Full-stack (React, FastAPI) agentic platform with a LangGraph multi-agent pipeline that turns plain-language project descriptions into multi-cloud infrastructure architectures, with LLM-driven requirement extraction, cost estimation and automated PDF proposal delivery.",
      },
      {
        id: "agentic-fabric",
        title: "Infobell Agentic Fabric",
        summary: "FinOps and observability for a production LLM gateway.",
        stack: ["FastAPI", "OpenTelemetry", "Envoy"],
        body: "FinOps and observability layers for a production-grade LLM gateway (Python, FastAPI, Amazon RDS, ClickHouse, OpenTelemetry/OTLP, Envoy): cost- and quality-aware model routing, token-level cost estimation, pre/post-inference cost metering, FOCUS 1.4 cost reconciliation, unit-economics analytics and end-to-end distributed tracing. A reported 30% reduction in cost per request and in MTTR.",
        metric: {
          value: 30,
          suffix: "%",
          caption: "reported reduction in cost per request and MTTR",
        },
      },
    ],
  },
  {
    id: "procode",
    org: "Pro Code Work IT Solutions",
    barLabel: "Pro Code Work",
    title: "AI Trainee",
    place: "Chennai",
    datetime: "2025-02",
    datetimeEnd: "2025-08",
    when: "Feb 2025 - Aug 2025",
    barWhen: "Feb 2025 - Aug 2025",
    current: false,
    startMonth: "2025-02",
    endMonth: "2025-08",
    items: [
      {
        id: "legislative-search",
        title: "Semantic search",
        summary: "Legislative assembly eBook search with Gemini 2.0 Flash.",
        stack: ["Gemini 2.0 Flash", "Semantic search", "eBook"],
        body: "Semantic search with Gemini 2.0 Flash for an AI-powered legislative assembly eBook, reaching 94% retrieval accuracy.",
        metric: {
          value: 94,
          suffix: "%",
          caption: "retrieval accuracy",
        },
      },
      {
        id: "llama-chatbot",
        title: "Multilingual chatbot",
        summary: "LLaMA 3 chatbot automating queries on the organisation's website.",
        stack: ["LLaMA 3", "Multilingual", "Chatbot"],
        body: "Multilingual LLaMA 3 chatbot automating queries on the organisation's website.",
      },
      {
        id: "archive-ocr",
        title: "Archive restoration",
        summary: "ESRGAN enhancement and Tesseract OCR on historical baptism records.",
        stack: ["ESRGAN", "Tesseract OCR", "OCR"],
        body: "ESRGAN enhancement of historical Spanish baptism record images and Tesseract OCR to extract structured data.",
      },
    ],
  },
];

export const projects = [
  {
    id: "mindpulse",
    lead: true,
    no: "01",
    title: "MindPulse",
    result: "Published at ICICV 2026",
    dates: "2026",
    stack: ["PHQ-9", "GAD-7", "SHAP", "LLaMA 3.3 70B", "Groq"],
    bullets: [
      "Full-stack AI platform screening young adults for depression and anxiety using PHQ-9 and GAD-7",
      "Extended with ML severity prediction, SHAP explainability, a custom Mental Health Index, real-time risk escalation and longitudinal tracking",
      "LLaMA 3.3 70B (via Groq) generates personalized, symptom-specific guidance instead of generic advice",
    ],
    publication: true,
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/MindPulse-A-Multi-Modal-AI-System-For-Early-Detection-Of-Mental-Health-Crisis-In-Young-Adults",
      },
      {
        label: "Published paper",
        href: "https://ieeexplore.ieee.org/document/11554646",
      },
      { label: "Architecture", href: "#systems/mindpulse" },
    ],
  },
  {
    id: "rag-qa",
    lead: false,
    no: "02",
    title: "RAG-Powered QA Chatbot",
    result: null,
    dates: "Aug - Oct 2025",
    stack: ["LangChain", "PyPDFLoader", "RecursiveCharacterTextSplitter", "ChromaDB", "Mistral AI", "Gradio"],
    bullets: [
      "RAG-powered question-answering chatbot over PDF sources",
      "LangChain with PyPDFLoader and RecursiveCharacterTextSplitter",
      "Embeddings in ChromaDB, a Mistral AI LLM, and a Gradio interface",
    ],
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/RAG-based-QA-Chatbot",
      },
    ],
  },
  {
    id: "sentiment",
    lead: false,
    no: "03",
    title: "Sentiment Analysis - Movie Reviews",
    result: "87%",
    dates: "Oct - Nov 2024",
    stack: ["IMDB", "LSTM"],
    bullets: [
      "Sentiment analysis on 50,000 IMDB movie reviews",
      "Cleaning, stop-word removal and stemming",
      "LSTM classifier reaching 87% accuracy",
    ],
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/Sentiment-Analysis-Movie-Reviews",
      },
    ],
  },
  {
    id: "courses",
    lead: false,
    no: "04",
    title: "Personalized Online Course Recommender System",
    result: "+40% engagement",
    dates: "May - Jun 2024",
    stack: ["EDA", "K-Means", "DBSCAN"],
    bullets: [
      "Personalized online course recommender built with EDA, K-Means and DBSCAN",
      "40% engagement improvement",
    ],
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/Personalized-Online-Course-Recommender-System",
      },
    ],
  },
  {
    id: "spacex",
    lead: false,
    no: "05",
    title: "SpaceX Falcon9 Landing Prediction",
    result: "91.11%",
    dates: "Mar - Apr 2024",
    stack: ["Logistic Regression", "Decision Trees", "KNN"],
    bullets: [
      "SpaceX Falcon 9 first-stage landing prediction from APIs and web scraping",
      "EDA with Logistic Regression, Decision Trees and KNN",
      "91.11% accuracy; KPIs include payload mass and orbit type",
    ],
    links: [
      {
        label: "Repository",
        href: "https://github.com/abhishek-sriram/SpaceX-Falcon-9-Landing-Prediction",
      },
    ],
  },
];

export const publication = {
  key: "Citation",
  authors: "Abhishek Sriram, Ishwarya K",
  title: "MindPulse: A Multimodal AI Framework for Early Detection of Mental Health Crisis in Young Adults",
  venue: "Proceedings of the 7th International Conference on Intelligent Communication Technologies and Virtual Mobile Networks (ICICV 2026), IEEE Xplore, 2026",
  doi: "10.1109/ICICV68925.2026.11554646",
  href: "https://ieeexplore.ieee.org/document/11554646",
};

export const education = [
  {
    kind: "education",
    title: "M.Tech Data Science",
    org: "SRM Institute of Science and Technology",
    place: "Chennai",
    when: "Aug 2023 - May 2026",
  },
  {
    kind: "education",
    title: "B.Tech Electrical and Electronics Engineering",
    org: "SASTRA Deemed University",
    place: "Thanjavur",
    when: "Jul 2018 - Jun 2022",
  },
];

export const certificates = [
  {
    kind: "certificate",
    title: "IBM RAG and Agentic AI",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/professional-cert/certificate/VPC7NMN2PNAD",
  },
  {
    kind: "certificate",
    title: "IBM Generative AI Engineering",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/5NXFMXSFB3ZC",
  },
  {
    kind: "certificate",
    title: "IBM Data Science Professional Certificate",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/2LSFASPTBKLM",
  },
  {
    kind: "certificate",
    title: "IBM DevOps and Software Engineering Professional Certificate",
    org: "IBM / Coursera",
    href: "https://www.coursera.org/account/accomplishments/specialization/ACPOW8H9IVWY",
  },
];

export const systemsMeta = {
  title: "How MindPulse works",
  lead: "Click a component and read why it is there and what it costs.",
};

export const toolkitLayers = [
  { id: "data", name: "Data" },
  { id: "models", name: "Models" },
  { id: "retrieval", name: "Retrieval" },
  { id: "orchestration", name: "Orchestration" },
  { id: "serving", name: "Serving" },
  { id: "observability", name: "Observability" },
  { id: "visualisation", name: "Visualisation" },
];

export const toolkitUses = [
  { id: "b4igo", name: "B4iGo" },
  { id: "infravision", name: "InfraVision AI" },
  { id: "fabric", name: "Infobell Agentic Fabric" },
  { id: "procode", name: "Pro Code Work" },
  { id: "rag-qa", name: "RAG QA Chatbot" },
  { id: "mindpulse", name: "MindPulse" },
  { id: "also", name: "Also in the stack" },
];

export const toolkitTools = [
  { id: "sql", name: "SQL", layer: "data", use: "also", useIndex: 0 },
  { id: "mysql", name: "MySQL", layer: "data", use: "also", useIndex: 1 },
  { id: "mongodb", name: "MongoDB", layer: "data", use: "also", useIndex: 2 },
  { id: "amazon-rds", name: "Amazon RDS", layer: "data", use: "fabric", useIndex: 2 },
  { id: "clickhouse", name: "ClickHouse", layer: "data", use: "fabric", useIndex: 3 },
  { id: "pandas", name: "Pandas", layer: "data", use: "also", useIndex: 3 },
  { id: "numpy", name: "NumPy", layer: "data", use: "also", useIndex: 4 },

  { id: "pytorch", name: "PyTorch", layer: "models", use: "also", useIndex: 5 },
  { id: "tensorflow", name: "TensorFlow", layer: "models", use: "also", useIndex: 6 },
  { id: "keras", name: "Keras", layer: "models", use: "also", useIndex: 7 },
  { id: "scikit-learn", name: "Scikit-learn", layer: "models", use: "also", useIndex: 8 },
  { id: "llms", name: "LLMs", layer: "models", use: "b4igo", useIndex: 0 },
  { id: "gemini", name: "Gemini 2.0 Flash", layer: "models", use: "procode", useIndex: 0 },
  { id: "llama-3", name: "LLaMA 3", layer: "models", use: "procode", useIndex: 1 },
  { id: "mistral", name: "Mistral AI", layer: "models", use: "rag-qa", useIndex: 2 },
  { id: "esrgan", name: "ESRGAN", layer: "models", use: "procode", useIndex: 2 },
  { id: "tesseract", name: "Tesseract OCR", layer: "models", use: "procode", useIndex: 3 },
  { id: "regression", name: "Regression", layer: "models", use: "also", useIndex: 9 },
  { id: "logistic-regression", name: "Logistic Regression", layer: "models", use: "also", useIndex: 10 },
  { id: "svm", name: "SVM", layer: "models", use: "also", useIndex: 11 },
  { id: "decision-trees", name: "Decision Trees", layer: "models", use: "also", useIndex: 12 },
  { id: "random-forest", name: "Random Forest", layer: "models", use: "also", useIndex: 13 },
  { id: "gradient-boosting", name: "Gradient Boosting", layer: "models", use: "also", useIndex: 14 },
  { id: "k-means", name: "K-Means", layer: "models", use: "also", useIndex: 15 },
  { id: "dbscan", name: "DBSCAN", layer: "models", use: "also", useIndex: 16 },
  { id: "cnn", name: "CNN", layer: "models", use: "also", useIndex: 17 },
  { id: "rnn", name: "RNN", layer: "models", use: "also", useIndex: 18 },
  { id: "ann", name: "ANN", layer: "models", use: "also", useIndex: 19 },

  { id: "rag", name: "RAG", layer: "retrieval", use: "b4igo", useIndex: 1 },
  { id: "pinecone", name: "Pinecone", layer: "retrieval", use: "also", useIndex: 20 },
  { id: "chromadb", name: "ChromaDB", layer: "retrieval", use: "rag-qa", useIndex: 0 },

  { id: "langchain", name: "LangChain", layer: "orchestration", use: "rag-qa", useIndex: 1 },
  { id: "langgraph", name: "LangGraph", layer: "orchestration", use: "infravision", useIndex: 1 },
  { id: "mcp", name: "MCP", layer: "orchestration", use: "also", useIndex: 21 },

  { id: "python", name: "Python", layer: "serving", use: "fabric", useIndex: 0 },
  { id: "fastapi", name: "FastAPI", layer: "serving", use: "infravision", useIndex: 0 },
  { id: "react", name: "React.js", layer: "serving", use: "infravision", useIndex: 2 },
  { id: "node", name: "Node.js", layer: "serving", use: "also", useIndex: 22 },
  { id: "aws", name: "AWS", layer: "serving", use: "also", useIndex: 23 },
  { id: "docker", name: "Docker", layer: "serving", use: "also", useIndex: 24 },
  { id: "kubernetes", name: "Kubernetes", layer: "serving", use: "also", useIndex: 25 },
  { id: "jenkins", name: "Jenkins", layer: "serving", use: "also", useIndex: 26 },
  { id: "envoy", name: "Envoy", layer: "serving", use: "fabric", useIndex: 1 },

  { id: "prometheus", name: "Prometheus", layer: "observability", use: "also", useIndex: 27 },
  { id: "grafana", name: "Grafana", layer: "observability", use: "also", useIndex: 28 },
  { id: "opentelemetry", name: "OpenTelemetry", layer: "observability", use: "fabric", useIndex: 4 },

  { id: "matplotlib", name: "Matplotlib", layer: "visualisation", use: "also", useIndex: 29 },
  { id: "seaborn", name: "Seaborn", layer: "visualisation", use: "also", useIndex: 30 },
  { id: "tableau", name: "Tableau", layer: "visualisation", use: "also", useIndex: 31 },
  { id: "power-bi", name: "Power BI", layer: "visualisation", use: "also", useIndex: 32 },
];

export const queryIndex = [
  {
    id: "infobell",
    type: "role",
    title: "AI Engineer",
    org: "Infobell IT Solutions",
    tags: ["multimodal", "llm", "rag", "agents", "mlops"],
    href: "#experience-infobell",
  },
  {
    id: "procode",
    type: "role",
    title: "AI Trainee",
    org: "Pro Code Work IT Solutions",
    tags: ["search", "llm"],
    href: "#experience-procode",
  },
  {
    id: "b4igo",
    type: "project",
    title: "B4iGo",
    org: "Infobell IT Solutions",
    tags: ["multimodal", "llm", "rag", "agents"],
    href: "#b4igo-note",
  },
  {
    id: "infravision",
    type: "project",
    title: "InfraVision AI",
    org: "Infobell IT Solutions",
    tags: ["agents"],
    href: "#infravision",
  },
  {
    id: "agentic-fabric",
    type: "project",
    title: "Infobell Agentic Fabric",
    org: "Infobell IT Solutions",
    tags: ["agents", "llm", "mlops"],
    href: "#agentic-fabric",
  },
  {
    id: "legislative-search",
    type: "project",
    title: "Semantic search",
    org: "Pro Code Work IT Solutions",
    tags: ["search", "llm"],
    href: "#legislative-search",
  },
  {
    id: "mindpulse",
    type: "project",
    title: "MindPulse",
    org: "",
    tags: ["healthcare", "ml", "llm", "multimodal", "research"],
    href: "#project-mindpulse",
  },
  {
    id: "rag-qa",
    type: "project",
    title: "RAG-Powered QA Chatbot",
    org: "",
    tags: ["rag", "llm"],
    href: "#project-rag-qa",
  },
  {
    id: "sentiment",
    type: "project",
    title: "Sentiment Analysis - Movie Reviews",
    org: "",
    tags: ["nlp", "ml"],
    href: "#project-sentiment",
  },
  {
    id: "course-recommender",
    type: "project",
    title: "Personalized Online Course Recommender System",
    org: "",
    tags: ["ml"],
    href: "#project-courses",
  },
  {
    id: "spacex",
    type: "project",
    title: "SpaceX Falcon9 Landing Prediction",
    org: "",
    tags: ["ml"],
    href: "#project-spacex",
  },
  {
    id: "mindpulse-paper",
    type: "paper",
    title:
      "MindPulse: A Multimodal AI Framework for Early Detection of Mental Health Crisis in Young Adults",
    org: "IEEE Xplore",
    tags: ["research", "healthcare", "multimodal", "icicv"],
    href: "https://ieeexplore.ieee.org/document/11554646",
  },
];

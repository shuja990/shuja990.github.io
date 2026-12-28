// My CV as data: where it happened, then what I did there.
const CV = [
  ['Senior Product Engineer, Bitsol', 'RAG bots and AI agents in Python and Node.js for US healthcare companies, with agent skills and plugins'],
  ['Senior Product Engineer, Bitsol', 'Services on AWS (EC2, ECS), with features built test-first (TDD)'],
  ['Senior Product Engineer, Bitsol', 'Technical talks with clients, project scoping and estimates'],
  ['Technical Lead, Ropstam', 'Stripe payment flows, OpenAI and other LLM features, and long multi-step workflows'],
  ['Technical Lead, Ropstam', 'Architecture across projects: data models, API contracts and service boundaries for MERN, Next.js and mobile'],
  ['Technical Lead, Ropstam', 'Redis caching on busy endpoints'],
  ['Technical Lead, Ropstam', 'Mentoring through code reviews and pair programming, plus internal standards for API design, Git and security'],
  ['Technical Lead, Ropstam', 'Production incident response, from root cause to safeguards'],
  ['Team Lead, Ropstam', 'RAG pipelines with LangChain, FAISS and Pinecone (vector database) for questions about documents, with prompt caching to cut OpenAI costs'],
  ['Team Lead, Ropstam', 'Real-time chat, notifications and shared editing with WebSockets (Socket.io) and Redis'],
  ['Team Lead, Ropstam', 'AWS (EC2, S3, RDS) with load balancing and auto-scaling'],
  ['Team Lead, Ropstam', 'Moved JavaScript codebases to TypeScript'],
  ['Team Lead, Ropstam', 'Sprint planning, PR reviews and Bitbucket CI/CD pipelines'],
  ['MERN Developer, Ropstam', 'Whole apps with Express.js, MongoDB and React on Node.js'],
  ['MERN Developer, Ropstam', 'Stripe and PayPal subscriptions with webhooks and idempotency keys'],
  ['MERN Developer, Ropstam', 'JWT login with refresh token rotation, and OAuth2'],
  ['MERN Developer, Ropstam', 'Faster MongoDB reports with compound indexes'],
  ['Freelance', 'Deployment on AWS and DigitalOcean'],
  ['Formula 1 chatbot', 'RAG with Gemini and a PostgreSQL vector database (pgvector), in Next.js and TypeScript, on Vercel'],
  ['LifePilot', 'AI agents in TypeScript on Gemini, Groq and DeepSeek, with Next.js, PostgreSQL and a GitHub Actions scheduler'],
  ['SmartFormBot', 'Playwright and Puppeteer browser automation on Node.js, set up with JSON schema files'],
  ['PR Review', 'Claude (Anthropic) code reviews with React, Vite, Tailwind, Express and SQLite'],
  ['domquake', 'Playwright test tooling, published on npm'],
  ['Skills list', 'NestJS, Docker, Jest, Swagger (OpenAPI), Redux, React Query, Shadcn, Mantine, Material UI, GraphQL (Apollo), REST, background jobs and queues, Mongoose, Puppeteer, PM2, Postman, Git, HTML, CSS, Copilot, Cursor, Claude Code, Firebase, Shopify, Twilio, Cloudinary, Plaid, Google Maps'],
  ['Working knowledge only', 'FastAPI, Lambda, CloudWatch, React Native, Sentry, GCP, Azure'],
];

// Skills to look for. "Name" or "Name=other|spellings". A leading ! means capitals matter.
const SKILLS = `TypeScript;JavaScript=(?<!\\.)js|es6;!Go=Golang;Python;Java;C#=\\.net|dotnet;C++;PHP;Ruby=rails|ruby on rails;Rust;Kotlin;Swift;Scala;Elixir;
React Native;React Query=tanstack query;React=react\\.?js;Next.js=nextjs|next js;Vue=vue\\.?js|nuxt;Angular;Svelte=sveltekit;Redux;Tailwind=tailwindcss|tailwind css;Shadcn;Material UI=mui;Mantine;HTML=html5;CSS=css3|sass|scss;Vite;Webpack;Three.js;D3;Figma;Storybook;Accessibility=a11y|wcag;
Node.js=node|nodejs|node js;Express=express\\.?js;NestJS=nest\\.?js;FastAPI;Django;Flask;Laravel;Spring=spring boot;GraphQL;Apollo;REST=restful|rest apis?;gRPC;WebSockets=websocket|web sockets|socket\\.io;Real-time=realtime|real time;Microservices=microservice;Kafka;RabbitMQ;Queues=queue|background jobs|bullmq;Webhooks=webhook;Swagger=openapi;tRPC;
PostgreSQL=postgres;MySQL;SQLite;SQL Server=mssql;MongoDB=mongo;Mongoose;Redis;DynamoDB;Elasticsearch=elastic search|opensearch;Firebase=firestore;Supabase;Prisma;TypeORM;Snowflake;BigQuery;
AWS=amazon web services;EC2;ECS;S3;RDS;Lambda;CloudWatch;GCP=google cloud;Azure;DigitalOcean;Vercel;Docker=containers;Kubernetes=k8s;Terraform;Ansible;Helm;Jenkins;GitHub Actions;CI/CD=ci cd|continuous integration|continuous delivery;Linux;Nginx;Datadog;Grafana;Prometheus;Sentry;
Stripe;PayPal;Plaid;Shopify;Twilio;Cloudinary;Google Maps;Salesforce;WordPress;
LLM=llms|large language models?;OpenAI=gpt|chatgpt;Anthropic=claude;Gemini;LangChain;LangGraph;RAG=retrieval augmented generation|retrieval-augmented generation;Vector database=vector databases|vector dbs?|pinecone|faiss|pgvector;AI agents=ai agent|agents|agentic;Healthcare=healthtech|health tech;MCP=model context protocol;Prompt caching;PyTorch;TensorFlow;Machine learning;
Playwright;Puppeteer;Cypress;Selenium;Jest;Vitest;Unit tests=unit testing;TDD=test-driven development|test driven development|test-first;End-to-end tests=e2e|end-to-end testing|end to end;Postman;
JWT;OAuth=oauth2|oauth 2\\.0;Idempotency=idempotent;Load balancing;Caching=cache;Code reviews=code review;Mentoring=mentor|mentorship;Incident response=incidents|on-call;Git;Bitbucket;npm`
  .replace(/\n/g, '').split(';').map((entry) => {
    const [head, rest] = entry.split('=');
    const name = head.replace(/^!/, '');
    const words = [name.replace(/[.+]/g, '\\$&'), ...(rest ? rest.split('|') : [])];
    if (name === 'Go') words[0] = 'Go(?! (?:ahead|to|for|on)\\b)'; // the language, not the verb
    return { name, find: new RegExp(`(?<![\\w+#])(?:${words.join('|')})(?![\\w+#])`, head[0] === '!' ? '' : 'i') };
  });

import type { Program } from '../types/index.ts';
import type { ProgramOverride } from '../types/platform.ts';
import { mergePrograms } from '../utils/catalog.ts';
import { getCategories } from './categories.ts';

/**
 * Centralized program catalog for SSR Tech Hub.
 * Content entries are structured for easy updates when final batch dates,
 * fee structures, and instructor details are confirmed by SSR Technologies.
 */
export const programs: Program[] = [
  {
    id: 'prog-mern-fullstack',
    slug: 'full-stack-web-development-react-node',
    title: 'Full-Stack Web Development with React & Node.js',
    categorySlug: 'full-stack-development',
    categoryName: 'Full-Stack Web Development',
    shortDescription:
      'Build responsive web interfaces, RESTful backend services, and database-driven applications from first principles.',
    fullDescription:
      'This structured track guides learners through modern frontend development with React and TypeScript, server-side API engineering with Node.js and Express, relational and document database concepts, authentication flows, and deployment readiness. Designed around consistent hands-on practice rather than passive lectures.',
    technologies: ['HTML & CSS', 'TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Git'],
    technologyGroups: [
      { group: 'Frontend', items: ['HTML5', 'CSS3 / Tailwind CSS', 'JavaScript (ES6+)', 'TypeScript', 'React'] },
      { group: 'Backend & APIs', items: ['Node.js', 'Express', 'REST API Design', 'Input Validation'] },
      { group: 'Data & Workflow', items: ['PostgreSQL', 'SQL Basics', 'Git & GitHub', 'Deployment Concepts'] },
    ],
    level: 'Beginner to Intermediate',
    learningMode: 'Instructor-Led',
    eligibility: [
      'Students, graduates, or learners looking to move into web application development.',
      'No prior framework experience required; basic computer literacy is sufficient.',
      'Access to a laptop capable of running VS Code and a modern browser.',
    ],
    outcomes: [
      'Structure responsive, accessible web pages across mobile, tablet, and desktop screens.',
      'Develop modular React interfaces with clear component state and form validation.',
      'Build and test RESTful API endpoints connected to a structured database.',
      'Use Git branching workflows to manage code cleanly and collaborate with peers.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Web Foundations & Responsive Layouts',
        description: 'Semantic HTML markup, modern CSS layout systems, typography scale, and mobile-first responsive grids.',
        topics: ['Semantic HTML', 'Flexbox & CSS Grid', 'Tailwind CSS utilities', 'Accessibility basics'],
      },
      {
        moduleNumber: 2,
        title: 'JavaScript & TypeScript Essentials',
        description: 'Core programming logic, asynchronous patterns, DOM interaction, and static typing for reliable code.',
        topics: ['Functions & scope', 'Promises & async/await', 'Array transformations', 'TypeScript interfaces'],
      },
      {
        moduleNumber: 3,
        title: 'Frontend Engineering with React',
        description: 'Building reusable UI components, routing multi-page experiences, and handling forms cleanly.',
        topics: ['Component architecture', 'Hooks & state flow', 'Client-side routing', 'API integration'],
      },
      {
        moduleNumber: 4,
        title: 'Backend APIs & Relational Databases',
        description: 'Designing Express routes, validating requests, modeling SQL tables, and protecting user data.',
        topics: ['REST route design', 'Request validation', 'Schema modeling & SQL joins', 'Error handling'],
      },
      {
        moduleNumber: 5,
        title: 'Integration, Testing & Deployment',
        description: 'Connecting frontend and backend layers, configuring environment variables, and deploying cleanly.',
        topics: ['End-to-end integration', 'Environment configuration', 'Git workflow', 'Production build checks'],
      },
    ],
    practicalLearning: [
      'Guided coding labs during each core module to reinforce concepts immediately.',
      'Incremental assignments covering layout systems, API endpoints, and database queries.',
      'End-to-end capstone build bringing together UI, API validation, and persistence.',
    ],
    projects: [
      {
        title: 'Program Enquiry & Course Directory Portal',
        description: 'Multi-page web catalog with search, category filters, and validated enquiry submission API.',
        technologies: ['React', 'TypeScript', 'Express', 'SQL'],
      },
      {
        title: 'Task & Milestone Tracker Application',
        description: 'Full-stack workflow workspace with status filtering, editing dialogs, and structured API error states.',
        technologies: ['React', 'Node.js', 'PostgreSQL'],
      },
    ],
    careerRelevance: [
      'Frontend Web Developer',
      'Full-Stack JavaScript Developer',
      'UI Engineering Associate',
      'Junior Backend API Developer',
    ],
    accentTheme: 'teal',
    image: '/src/assets/images/track_fullstack_1798029902459.jpg',
    featured: true,
    published: true,
    displayOrder: 1,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-python-data',
    slug: 'python-for-data-analytics-and-sql',
    title: 'Python for Data Analytics & SQL',
    categorySlug: 'data-and-ai',
    categoryName: 'Data Science & Applied AI',
    shortDescription:
      'Master practical data analysis using Python, Pandas, SQL querying, and clear visual storytelling.',
    fullDescription:
      'Designed for learners who want to work confidently with structured datasets. You will write clean SQL queries, clean and transform tabular records in Python, uncover trends using descriptive statistics, and communicate findings through clear charts and reports.',
    technologies: ['Python', 'SQL', 'Pandas', 'NumPy', 'Matplotlib', 'Jupyter'],
    technologyGroups: [
      { group: 'Core Analysis', items: ['Python 3', 'Pandas', 'NumPy', 'Jupyter Notebooks'] },
      { group: 'Data Querying', items: ['SQL (SELECT, JOIN, GROUP BY)', 'Window Functions', 'Data Integrity'] },
      { group: 'Reporting', items: ['Matplotlib', 'Seaborn Basics', 'Chart Design Principles'] },
    ],
    level: 'Beginner',
    learningMode: 'Instructor-Led',
    eligibility: [
      'Open to students, analysts, and beginners from both technical and non-technical backgrounds.',
      'Comfort with basic spreadsheets is helpful but not mandatory.',
    ],
    outcomes: [
      'Query, join, and aggregate multi-table relational datasets accurately with SQL.',
      'Clean missing values, inconsistent formats, and duplicates using Pandas.',
      'Perform exploratory data analysis and summarize trends objectively.',
      'Present analytical insights clearly using well-labeled charts.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Python Programming for Data Tasks',
        description: 'Variables, collections, control flow, functions, and reading structured CSV/JSON files.',
        topics: ['Lists & dictionaries', 'Loops & comprehensions', 'File I/O', 'Error handling'],
      },
      {
        moduleNumber: 2,
        title: 'Relational Databases & SQL Querying',
        description: 'Filtering, aggregating, joining tables, and writing readable analytical queries.',
        topics: ['WHERE & ORDER BY', 'INNER & LEFT JOINs', 'Subqueries & CTEs', 'Aggregation logic'],
      },
      {
        moduleNumber: 3,
        title: 'Data Cleaning with Pandas & NumPy',
        description: 'Reshaping datasets, handling null entries, grouping metrics, and validating outputs.',
        topics: ['DataFrames & indexing', 'Missing data strategies', 'Merge & pivot tables', 'Date/time handling'],
      },
      {
        moduleNumber: 4,
        title: 'Exploratory Analysis & Visual Reporting',
        description: 'Choosing appropriate chart types, avoiding misleading visuals, and writing concise summaries.',
        topics: ['Distributions & outliers', 'Comparison charts', 'Summary notebooks', 'Presentation structure'],
      },
    ],
    practicalLearning: [
      'SQL problem sets modeled around realistic business reporting tables.',
      'Notebook walkthroughs demonstrating step-by-step data cleaning.',
      'Analytical summary exercise translating raw CSV data into clear takeaways.',
    ],
    projects: [
      {
        title: 'Retail Sales Exploratory Report',
        description: 'End-to-end cleanup and visual breakdown of seasonal category performance and anomalies.',
        technologies: ['Python', 'Pandas', 'Matplotlib'],
      },
      {
        title: 'Academic Enrollment SQL Workbook',
        description: 'Multi-table relational schema analysis answering cohort and course demand questions.',
        technologies: ['SQL', 'PostgreSQL'],
      },
    ],
    careerRelevance: [
      'Junior Data Analyst',
      'Business Reporting Associate',
      'SQL / MIS Analyst',
      'Operations Analytics Support',
    ],
    accentTheme: 'emerald',
    image: '/src/assets/images/track_data_ai_1798029904100.jpg',
    featured: true,
    published: true,
    displayOrder: 2,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-cloud-devops',
    slug: 'cloud-infrastructure-and-devops-fundamentals',
    title: 'Cloud Infrastructure & DevOps Fundamentals',
    categorySlug: 'cloud-and-devops',
    categoryName: 'Cloud & DevOps',
    shortDescription:
      'Build practical grounding in Linux systems, Git automation, Docker containers, CI/CD, and cloud core concepts.',
    fullDescription:
      'Understand how modern software moves reliably from a developer workstation to cloud infrastructure. This track focuses on Linux CLI fluency, networking essentials, reproducible container builds with Docker, automated build-and-test pipelines, and foundational cloud service architecture.',
    technologies: ['Linux', 'Bash', 'Git', 'Docker', 'GitHub Actions', 'Cloud Core'],
    technologyGroups: [
      { group: 'Systems', items: ['Linux CLI', 'Permissions & Processes', 'Bash Scripting', 'Networking Basics'] },
      { group: 'Containers & Delivery', items: ['Docker', 'Docker Compose', 'GitHub Actions', 'CI/CD Concepts'] },
      { group: 'Operations', items: ['Cloud Architecture Basics', 'IAM Principles', 'Logging & Health Checks'] },
    ],
    level: 'Intermediate',
    learningMode: 'Guided Hybrid',
    eligibility: [
      'Familiarity with basic programming or web application structure is recommended.',
      'Suitable for developers, computer science students, and aspiring systems engineers.',
    ],
    outcomes: [
      'Navigate Linux environments comfortably for file management, services, and troubleshooting.',
      'Containerize multi-service applications cleanly using Dockerfiles and Compose.',
      'Configure automated build, lint, and test pipelines on code pushes.',
      'Explain core cloud concepts across compute, storage, networking, and access control.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Linux Administration & Shell Workflows',
        description: 'Filesystems, permissions, package management, environment variables, and shell scripting.',
        topics: ['SSH & file hierarchy', 'Users & permissions', 'Process inspection', 'Bash automation'],
      },
      {
        moduleNumber: 2,
        title: 'Networking & Web Delivery Basics',
        description: 'IP addressing, DNS resolution, HTTP/HTTPS lifecycle, reverse proxies, and TLS concepts.',
        topics: ['TCP/IP essentials', 'DNS & ports', 'HTTP status codes', 'Reverse proxy routing'],
      },
      {
        moduleNumber: 3,
        title: 'Containerization with Docker',
        description: 'Writing clean multi-stage Dockerfiles, managing volumes, and orchestrating local stacks.',
        topics: ['Images & layers', 'Dockerfile optimization', 'Docker Compose', 'Container debugging'],
      },
      {
        moduleNumber: 4,
        title: 'CI/CD Pipelines & Cloud Foundations',
        description: 'Automated testing workflows, secrets hygiene, and mapping core cloud compute and storage services.',
        topics: ['Pipeline triggers', 'Environment secrets', 'IAM least privilege', 'Service health checks'],
      },
    ],
    practicalLearning: [
      'Hands-on Linux CLI labs focusing on realistic troubleshooting scenarios.',
      'Packaging a sample web app and database into a reproducible Docker Compose setup.',
      'Authoring a working CI workflow to lint and build code automatically.',
    ],
    careerRelevance: [
      'Junior DevOps Engineer',
      'Cloud Support Associate',
      'Build & Release Coordinator',
      'Systems Administration Trainee',
    ],
    accentTheme: 'navy',
    image: '/src/assets/images/track_cloud_devops_1798029905523.jpg',
    featured: true,
    published: true,
    displayOrder: 3,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-java-spring',
    slug: 'java-backend-and-spring-boot',
    title: 'Java Programming & Spring Boot APIs',
    categorySlug: 'enterprise-systems',
    categoryName: 'Backend & Enterprise Systems',
    shortDescription:
      'Learn structured object-oriented Java and build maintainable REST services using Spring Boot and SQL.',
    fullDescription:
      'A focused backend engineering program covering core Java syntax, collections, exception handling, object-oriented design patterns, and building layered REST APIs with Spring Boot, data validation, and relational database persistence.',
    technologies: ['Java', 'Spring Boot', 'Maven', 'SQL', 'REST APIs', 'JUnit'],
    level: 'Beginner to Intermediate',
    learningMode: 'Instructor-Led',
    eligibility: [
      'Suitable for graduates and students aiming for backend or enterprise Java roles.',
      'Prior programming exposure helps accelerate the early modules.',
    ],
    outcomes: [
      'Write clean, strongly typed object-oriented Java programs using standard collections.',
      'Structure layered Spring Boot services separating controllers, business logic, and repositories.',
      'Validate incoming API payloads and return structured error responses.',
      'Persist and query application data using relational tables.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Core Java & Object-Oriented Design',
        description: 'Classes, encapsulation, inheritance, interfaces, generics, and exception handling.',
        topics: ['OOP pillars', 'Collections framework', 'Streams basics', 'Clean exception design'],
      },
      {
        moduleNumber: 2,
        title: 'SQL & Data Access Patterns',
        description: 'Schema normalization, constraints, indexing fundamentals, and JDBC/JPA mapping concepts.',
        topics: ['Relational schema design', 'CRUD queries', 'Transactions', 'ORM fundamentals'],
      },
      {
        moduleNumber: 3,
        title: 'REST APIs with Spring Boot',
        description: 'Project setup, dependency injection, DTO validation, and HTTP response conventions.',
        topics: ['Controller & Service layers', 'Bean validation', 'Exception handlers', 'Pagination & filtering'],
      },
      {
        moduleNumber: 4,
        title: 'Testing & Maintainable APIs',
        description: 'Unit testing service logic, API collection verification, and clean documentation habits.',
        topics: ['JUnit fundamentals', 'Postman testing', 'Config profiles', 'Logging discipline'],
      },
    ],
    practicalLearning: [
      'Daily OOP refactoring exercises comparing procedural and modular Java.',
      'Building a complete CRUD backend API with DTO validation and clear error codes.',
    ],
    careerRelevance: [
      'Java Backend Developer',
      'Enterprise Application Trainee',
      'Software Engineer (Backend)',
    ],
    accentTheme: 'slate',
    image: '/src/assets/images/track_java_backend_1798029904676.jpg',
    featured: true,
    published: true,
    displayOrder: 4,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-uiux-react',
    slug: 'ui-ux-principles-and-modern-frontend',
    title: 'UI/UX Principles & Modern Frontend Design',
    categorySlug: 'ui-ux-and-frontend',
    categoryName: 'UI/UX & Frontend Engineering',
    shortDescription:
      'Bridge interface usability principles, design systems, and responsive React implementation.',
    fullDescription:
      'Learn how clear layout hierarchy, typography, spacing tokens, and accessibility rules translate directly into maintainable frontend code. Ideal for learners who care about both how interfaces feel and how cleanly they are built.',
    technologies: ['UI Design Systems', 'HTML & CSS', 'Tailwind CSS', 'React', 'Accessibility'],
    level: 'Beginner to Intermediate',
    learningMode: 'Practical Workshop',
    eligibility: [
      'Students, aspiring frontend developers, and designers who want to implement their layouts in code.',
    ],
    outcomes: [
      'Apply typography hierarchy, spacing scales, and color contrast rules consistently.',
      'Build reusable component systems that scale across mobile, tablet, and desktop breakpoints.',
      'Audit interfaces for keyboard focus, semantic markup, and readable contrast.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Information Hierarchy & Visual Systems',
        description: 'Grid systems, typographic scale, whitespace rhythm, and readable color pairing.',
        topics: ['Layout grids', 'Typography pairing', 'Color contrast (WCAG AA)', 'Component states'],
      },
      {
        moduleNumber: 2,
        title: 'Responsive CSS & Design Tokens',
        description: 'Translating layouts into semantic HTML and tokenized CSS rules.',
        topics: ['Mobile-first CSS', 'Tailwind design tokens', 'Fluid typography', 'Interactive transitions'],
      },
      {
        moduleNumber: 3,
        title: 'Interactive Components in React',
        description: 'Building accessible navigation drawers, accordions, filter bars, and validated forms.',
        topics: ['Component props & slots', 'Keyboard accessibility', 'ARIA fundamentals', 'Reduced motion'],
      },
    ],
    practicalLearning: [
      'Converting a multi-page layout blueprint into a responsive component library.',
      'Accessibility and mobile viewport review across 320px to 1440px widths.',
    ],
    careerRelevance: [
      'Frontend Developer',
      'UI Developer',
      'Design Systems Associate',
    ],
    accentTheme: 'mint',
    image: '/src/assets/images/track_uiux_frontend_1798029905469.jpg',
    featured: false,
    published: true,
    displayOrder: 5,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-python-foundations',
    slug: 'python-programming-foundations',
    title: 'Python Programming Foundations',
    categorySlug: 'programming-foundations',
    categoryName: 'Programming Foundations',
    shortDescription:
      'Build strong programming fundamentals, logical problem-solving habits, and clean code structure using Python.',
    fullDescription:
      'A clear, beginner-friendly introduction to software programming. Learners build fluency step by step—starting from variables and conditionals through functions, data structures, file handling, and introductory object-oriented programming.',
    technologies: ['Python', 'VS Code', 'CLI Basics', 'Problem Solving'],
    level: 'Beginner',
    learningMode: 'Instructor-Led',
    eligibility: [
      'Complete beginners, college students, and learners preparing for specialized data or backend tracks.',
    ],
    outcomes: [
      'Break down practical problems into clean, testable Python functions.',
      'Select appropriate data structures (lists, tuples, sets, dictionaries) for common tasks.',
      'Read error tracebacks methodically and debug issues independently.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Syntax, Logic & Control Flow',
        description: 'Types, expressions, conditionals, loops, and structured console programs.',
        topics: ['Variables & types', 'Boolean logic', 'Iteration patterns', 'Input validation'],
      },
      {
        moduleNumber: 2,
        title: 'Functions, Modules & Data Structures',
        description: 'Writing reusable code with Python collections and clean function signatures.',
        topics: ['Lists, dicts & sets', 'Function scope', 'Standard library modules', 'Unit check habits'],
      },
      {
        moduleNumber: 3,
        title: 'Files, Exceptions & Intro OOP',
        description: 'Handling external text/CSV files safely and organizing code with simple classes.',
        topics: ['Reading & writing files', 'Try/except blocks', 'Classes & objects', 'Mini CLI utility'],
      },
    ],
    practicalLearning: [
      'Short progressive coding drills reviewed for readability and correctness.',
      'Small command-line utility project combining file I/O, validation, and modular design.',
    ],
    careerRelevance: [
      'Foundation for Data Analytics & AI tracks',
      'Foundation for Backend Web Development',
      'Automation Scripting Readiness',
    ],
    accentTheme: 'cyan',
    image: '/src/assets/images/track_python_coding_1798045586427.jpg',
    featured: false,
    published: true,
    displayOrder: 6,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-ml-foundations',
    slug: 'applied-machine-learning-foundations',
    title: 'Applied Machine Learning Foundations',
    categorySlug: 'data-and-ai',
    categoryName: 'Data Science & Applied AI',
    shortDescription:
      'Understand supervised and unsupervised modeling workflows, evaluation metrics, and practical validation.',
    fullDescription:
      'Go beyond calling black-box libraries by learning how data preparation, feature selection, train/test splits, baseline models, and honest evaluation metrics work together in real machine learning projects.',
    technologies: ['Python', 'Pandas', 'Scikit-Learn', 'Statistics', 'Notebooks'],
    level: 'Intermediate',
    learningMode: 'Guided Hybrid',
    eligibility: [
      'Working knowledge of Python, Pandas, and basic algebra/statistics is recommended.',
    ],
    outcomes: [
      'Prepare clean, leak-free training and validation datasets.',
      'Train and compare regression, classification, and clustering baselines.',
      'Evaluate model behavior using appropriate error and classification metrics.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Statistical Thinking & Data Prep',
        description: 'Distributions, correlation, scaling, encoding, and preventing data leakage.',
        topics: ['Train/validation splits', 'Feature scaling', 'Categorical encoding', 'Baseline thinking'],
      },
      {
        moduleNumber: 2,
        title: 'Regression & Classification Models',
        description: 'Linear models, decision trees, ensembles, and interpreting model trade-offs.',
        topics: ['Linear & logistic regression', 'Trees & random forests', 'Overfitting control', 'Hyperparameters'],
      },
      {
        moduleNumber: 3,
        title: 'Evaluation & Responsible Practice',
        description: 'Confusion matrices, precision/recall, cross-validation, and clear error analysis.',
        topics: ['MAE/RMSE & R²', 'Precision, recall, F1', 'Cross-validation', 'Model limitations'],
      },
    ],
    practicalLearning: [
      'Guided comparison notebooks evaluating multiple models on structured tabular datasets.',
      'Error analysis exercise explaining where and why a model misclassifies cases.',
    ],
    careerRelevance: [
      'ML Engineering Trainee',
      'Data Science Associate',
      'Analytics Specialist',
    ],
    accentTheme: 'emerald',
    image: '/src/assets/images/track_ml_analytics_1798045586621.jpg',
    featured: false,
    published: true,
    displayOrder: 7,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-sql-databases',
    slug: 'relational-databases-and-sql-mastery',
    title: 'Relational Databases & SQL Engineering',
    categorySlug: 'enterprise-systems',
    categoryName: 'Backend & Enterprise Systems',
    shortDescription:
      'Design normalized relational schemas, write complex analytical SQL, and understand query performance.',
    fullDescription:
      'Databases sit behind nearly every reliable business application. This practical program covers relational modeling, constraints, joins, common table expressions, transactions, and introductory indexing principles.',
    technologies: ['SQL', 'PostgreSQL', 'Schema Design', 'Transactions'],
    level: 'Beginner to Intermediate',
    learningMode: 'Practical Workshop',
    eligibility: [
      'Open to developers, data learners, QA testers, and computer science students.',
    ],
    outcomes: [
      'Translate business requirements into normalized relational table designs.',
      'Write clear multi-table joins, aggregations, CTEs, and window functions.',
      'Identify common indexing and transaction safety considerations.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Relational Modeling & Constraints',
        description: 'Entities, primary/foreign keys, normalization forms, and integrity rules.',
        topics: ['ER modeling', '1NF to 3NF', 'Data types & constraints', 'Relationships'],
      },
      {
        moduleNumber: 2,
        title: 'Analytical & Operational SQL',
        description: 'Writing maintainable SELECT queries, joins, grouping logic, and window functions.',
        topics: ['JOIN variations', 'GROUP BY & HAVING', 'CTEs & subqueries', 'ROW_NUMBER & RANK'],
      },
      {
        moduleNumber: 3,
        title: 'Transactions & Query Inspection',
        description: 'ACID concepts, lock awareness, and reading basic query execution plans.',
        topics: ['Transactions & rollback', 'Index fundamentals', 'EXPLAIN basics', 'Safe migrations'],
      },
    ],
    practicalLearning: [
      'Interactive schema modeling workshops and query-tuning exercises.',
      'Comprehensive SQL query set spanning reporting and transactional scenarios.',
    ],
    careerRelevance: [
      'Database Developer Associate',
      'Backend Engineering Support',
      'BI / Reporting Analyst',
    ],
    accentTheme: 'slate',
    image: '/src/assets/images/track_sql_database_1798045586095.jpg',
    featured: false,
    published: true,
    displayOrder: 8,
    contentStatus: 'configurable',
  },
  {
    id: 'prog-java-foundations',
    slug: 'core-java-and-problem-solving',
    title: 'Core Java & Algorithmic Problem Solving',
    categorySlug: 'programming-foundations',
    categoryName: 'Programming Foundations',
    shortDescription:
      'Strengthen coding fundamentals, data structures, and object-oriented thinking using Java.',
    fullDescription:
      'A structured foundation course focused on writing disciplined Java code, mastering core data structures (arrays, lists, stacks, queues, maps), analyzing time/space complexity, and building confidence solving technical problems.',
    technologies: ['Java', 'OOP', 'Data Structures', 'Algorithms'],
    level: 'Beginner',
    learningMode: 'Instructor-Led',
    eligibility: [
      'Students preparing for technical coursework, coding evaluations, or backend Java training.',
    ],
    outcomes: [
      'Implement clean Java programs using classes, interfaces, and standard collections.',
      'Analyze solution efficiency using basic time and space complexity concepts.',
      'Approach unfamiliar algorithmic problems methodically with step-by-step tracing.',
    ],
    curriculum: [
      {
        moduleNumber: 1,
        title: 'Java Syntax & Structured Logic',
        description: 'Primitives, control structures, arrays, strings, and modular methods.',
        topics: ['Type system', 'Loops & recursion basics', 'String manipulation', 'Debugging'],
      },
      {
        moduleNumber: 2,
        title: 'Object-Oriented Design in Java',
        description: 'Designing maintainable classes, inheritance hierarchies, and interfaces.',
        topics: ['Encapsulation', 'Polymorphism', 'Abstract classes & interfaces', 'Collections'],
      },
      {
        moduleNumber: 3,
        title: 'Essential Data Structures & Complexity',
        description: 'Stacks, queues, hash maps, sorting/searching, and Big-O intuition.',
        topics: ['Time & space analysis', 'HashMap & HashSet', 'Searching & sorting', 'Problem tracing'],
      },
    ],
    practicalLearning: [
      'Structured problem sets progressing from syntax fluency to multi-step data structure tasks.',
      'Code walkthroughs emphasizing readability and edge-case thinking.',
    ],
    careerRelevance: [
      'Preparation for Java Enterprise tracks',
      'Stronger foundation for software developer assessments',
    ],
    accentTheme: 'cyan',
    image: '/src/assets/images/track_core_java_1798045587240.jpg',
    featured: false,
    published: true,
    displayOrder: 9,
    contentStatus: 'configurable',
  },
];

let catalog: Program[] = programs;

/** Loads the courses edited in the admin area on top of the built-in list above. */
export function applyProgramOverrides(overrides: ProgramOverride[]): void {
  catalog = mergePrograms(programs, overrides, getCategories());
}

export function getPublishedPrograms(): Program[] {
  return [...catalog]
    .filter((p) => p.published)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getFeaturedPrograms(): Program[] {
  return getPublishedPrograms().filter((p) => p.featured);
}

export function getProgramBySlug(slug: string): Program | undefined {
  return catalog.find((p) => p.slug === slug && p.published);
}

export function getProgramsByCategory(categorySlug: string): Program[] {
  return getPublishedPrograms().filter((p) => p.categorySlug === categorySlug);
}

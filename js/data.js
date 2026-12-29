// All portfolio content lives here. Edit this file to update the site.
const GH = 'https://github.com/vash57/';
const DEV = 'https://dev.to/chaubeydev55/';

export const PROFILE = {
  name: 'Dev Kumar Chaubey',
  role: 'Full Stack · Machine Learning · Data Analytics',
  tagline: 'I build things block by block: web platforms, ML models and data stories.',
  location: 'Hyderabad, India',
  email: 'chaubeydev55@gmail.com',
  resume: 'Resume.pdf',
  about: [
    'I am a Computer Science undergrad who likes to build the whole thing, not just one layer of it.',
    'I started with HTML, PHP and MySQL, building a college management system that people around me could actually use. That taught me the full chain: screens, logic, data.',
    'Then I got curious about what machines can be fooled by. That became two deepfake detectors (one for faces, one for voices) and a run of local-first AI tools that work without any cloud.',
    'A national hackathon later handed me large Aadhaar datasets, and I found I enjoy making messy data tell the truth just as much.',
    'I like leading hackathon teams from a rough idea to a working demo, and I write up what I build so others can reuse it.',
  ],
  facts: [
    ['Degree', 'B.Tech CSE, 2023 – 2027'],
    ['CGPA', '8.74 / 10'],
    ['Podiums', '6 (4× 1st · 1× 2nd · 1× 3rd)'],
    ['Member', 'Computer Society of India'],
    ['Speaks', 'Hindi, English'],
    ['Off duty', 'Cricket, music, nature walks'],
  ],
};

export const LINKS = [
  ['GitHub', 'https://github.com/vash57'],
  ['LinkedIn', 'https://www.linkedin.com/in/dev-kumar-chaubey-3b52aa297'],
  ['X', 'https://x.com/DEVKUMARCHAUBE7'],
  ['DEV', 'https://dev.to/chaubeydev55'],
  ['YouTube', 'https://www.youtube.com/@dev.k.c0370'],
  ['Credly', 'https://www.credly.com/users/dev-kumar.8fff3e8e'],
];

export const TRACKS = { fs: 'Full Stack', ml: 'Machine Learning', da: 'Data Analytics', ai: 'Local AI' };

// `key` matches a building on the Project Isle (see world.js).
export const PROJECTS = [
  { key: 'xray', name: 'Java X-Ray Local', track: 'fs', building: 'The glass lab',
    one: 'Watch a Java program run one line at a time: stack frames, heap objects, bytecode and complexity.',
    features: ['Compiles your code, runs it in a second JVM and attaches as a debugger through the Java Debug Interface', 'Explains every step in plain English and links each bytecode instruction to its source line', 'Complexity analysis view and a quiz mode', 'Runs entirely on your own computer'],
    stack: ['Java', 'Spring Boot', 'React', 'JDI', 'javap'], repo: GH + 'java-x-ray-local', demo: 'https://vash57.github.io/java-x-ray-local/', demoLabel: 'Live demo' },
  { key: 'deepfake', name: 'Adaptive Deepfake Detector', track: 'ml', building: 'The observatory',
    one: 'Upload a face image and it tells you whether a human or an AI made it.',
    features: ['Image preprocessing, feature extraction and a deep-learning classifier', 'A feedback loop so the model keeps learning from corrected predictions', 'Web front end for uploading images', '1st prize at the VCET Project Expo'],
    stack: ['Python', 'OpenCV', 'TensorFlow / Keras'], repo: GH + 'adaptive-deepfake-detector', demo: 'https://youtu.be/Q_r4AA_52Hw', demoLabel: 'Demo video' },
  { key: 'audio', name: 'DeepFake Audio Detection', track: 'ml', building: 'The radio mast',
    one: 'Separates cloned or AI-generated speech from a genuine human voice.',
    features: ['Audio preprocessing and feature extraction pipeline', 'Training and inference with TensorFlow/Keras and PyTorch models', 'Wrapped in a Django web app so anyone can upload a clip'],
    stack: ['Python', 'Django', 'TensorFlow / Keras', 'PyTorch'], repo: GH + 'DeepFakeAudio' },
  { key: 'uidai', name: 'UIDAI Data Analytics', track: 'da', building: 'The bar-chart towers',
    one: 'Aadhaar Seva 2.0: finding where and why Aadhaar centres get overcrowded.',
    features: ['Cleaned and merged large public enrolment, demographic and biometric-update datasets', 'Surfaced trends by region, age group and update type with clear charts', 'Proposed a web solution to cut centre visits', 'Built for the UIDAI Data Hackathon 2026'],
    stack: ['Python', 'Pandas', 'NumPy', 'Matplotlib', 'Jupyter'], repo: GH + 'UIDAI' },
  { key: 'heritage', name: 'HeritageHub', track: 'fs', building: 'The pavilion',
    one: 'A college management system and an Indian culture learning portal in one platform.',
    features: ['Secure login with separate student and teacher dashboards', 'Announcements, study material, issue reporting and feedback modules', 'A cultural showcase section', 'Responsive interface'],
    stack: ['PHP', 'MySQL', 'JavaScript', 'HTML / CSS'], demo: 'https://heritagehub.infinityfree.me/Vash/student.html?i=1', demoLabel: 'Live site' },
  { key: 'eco', name: 'EcoLearn', track: 'fs', building: 'The greenhouse',
    one: 'Gamified environmental education: learn, take green challenges, earn badges.',
    features: ['Quizzes, green challenges, points, badges and progress tracking', 'Automatic certificate generation', 'Smart India Hackathon internal round runner-up'],
    stack: ['PHP', 'MySQL', 'JavaScript'], demo: 'https://youtu.be/8ggnLosqMQA', demoLabel: 'Demo video',
    extra: ['Certificate', 'sih-ecolearn'] },
  { key: 'phantom', name: 'PHANTOM.exe', track: 'ai', building: 'The haunted tower',
    one: 'An AI developer companion that haunts your terminal and never phones home.',
    features: ['Streams answers from a local Ollama model: explain, debug, review, teach', 'Four personas, a real command system and local JSON memory', 'No account, no telemetry, no cloud keys'],
    stack: ['Python', 'Ollama', 'CLI'], repo: GH + 'PHANTOM', post: DEV + 'phantomexe-building-a-ghost-inside-your-terminal-hacktoberfest-week-4-5b42' },
  { key: 'lazyfile', name: 'LazyFile', track: 'ai', building: 'The warehouse',
    one: 'A cautious file organiser: previews every move, never overwrites, never deletes.',
    features: ['Rule engine sorts files into 14 categories, with optional local-AI naming', 'Dry runs by default, collision checks and one-click verified undo', 'Zero dependencies: Python standard library and a browser dashboard'],
    stack: ['Python', 'Ollama', 'Vanilla JS'], repo: GH + 'LazyFile', post: DEV + 'lazyfile-let-local-ai-clean-up-your-downloads-3b0e' },
  { key: 'abeyyaar', name: 'AbeyYaar', track: 'ai', building: 'The campfire',
    one: 'An open-source AI friend for students: careers, learning, decisions, everyday doubts.',
    features: ['Runs privately on local models with Ollama and Gemma', 'Covers placements, résumés, learning paths and buying decisions', 'Built to grow module by module'],
    stack: ['Python', 'Ollama', 'Gemma'], repo: GH + 'AbeyYaar', post: DEV + 'abeyyaar-an-ai-friend-for-studntsbuilt-with-python-ollama-gemma-4-33f5' },
  { key: 'hustle', name: 'HustleCraft', track: 'fs', building: 'The market stall',
    one: 'An AI toolkit for freelancers: proposals, ad copy and pricing estimates.',
    features: ['Works with Groq cloud, a local Ollama model or a zero-config offline engine', 'Streaming typewriter interface with execution traces', 'No build step and no pip installs'],
    stack: ['Python', 'JavaScript', 'Groq', 'Ollama'], repo: GH + 'HustleCraft', post: DEV + 'hustlecraft-ai-open-source-ai-toolkit-for-freelancers-side-hustlers-2nie' },
  { key: 'offline', name: 'OfflineMode', track: 'ai', building: 'The windmill',
    one: 'An AI that helps you use AI less: one offline activity, then it gets out of the way.',
    features: ['Suggests one concrete, free, offline activity for your mood and time', 'Quiet timers and an optional reflection, saved only in your browser', 'Nothing ever touches the internet'],
    stack: ['Python', 'Ollama', 'Gemma', 'Vanilla JS'], repo: GH + 'OfflineMode', post: DEV + 'offlinemode-a-local-ai-companion-244' },
];

// Inventory. `c` is the block colour of the slot.
export const SKILLS = [
  { group: 'Languages', items: [['C', '#7d8ea3'], ['Java', '#d9763c'], ['Python', '#4d8fd1'], ['JavaScript', '#e8c63a'], ['SQL', '#5fb3a1']] },
  { group: 'Full Stack', items: [['HTML5', '#e0653a'], ['CSS3', '#3f7fd6'], ['PHP', '#8a8fd6'], ['MySQL', '#3d8fa6'], ['Spring Boot', '#6dbb5a'], ['React', '#5fd0e6'], ['Django', '#2f7d5b'], ['XAMPP', '#f09a3c']] },
  { group: 'Machine Learning & AI', items: [['TensorFlow / Keras', '#f0a03a'], ['OpenCV', '#6aa84f'], ['PyTorch', '#e0553a'], ['LLMs', '#b488ff'], ['Prompt engineering', '#c9a0ff'], ['Ollama', '#e6e9ee'], ['Gemma', '#6f9cff']] },
  { group: 'Data Analytics', items: [['Pandas', '#8b6fd6'], ['NumPy', '#4f8fd6'], ['Matplotlib', '#d6a04f'], ['Jupyter', '#f0803a'], ['Data cleaning', '#7fbf9a'], ['EDA', '#c7d65a']] },
  { group: 'Core CS', items: [['DSA', '#9aa3ad'], ['OOP', '#9aa3ad'], ['DBMS', '#9aa3ad'], ['Computer Networks', '#9aa3ad']] },
  { group: 'Tools & Cloud', items: [['Git & GitHub', '#e6e9ee'], ['VS Code', '#3f9be0'], ['Google Cloud', '#f0c23a'], ['Oracle Cloud', '#d9543c'], ['Vercel', '#e6e9ee']] },
];

// Every certificate, stored as page images in certs/ so it opens inside the site. PDFs were converted page by page.
const cert = (title, issuer, ...files) => ({ title, issuer, pages: files.map(f => `certs/${f}.jpg`) });
export const CERTIFICATES = {
  'pod-project-expo': cert('Project Expo · 1st prize', 'VCET · UDBHAV 2K25', 'pod-project-expo'),
  'pod-paper-vcet': cert('Paper Presentation · 1st prize', 'VCET · UDBHAV 2K25', 'pod-paper-vcet'),
  'pod-poster': cert('Poster Presentation · 1st prize', 'VCET · UDBHAV 2K25', 'pod-poster'),
  'pod-debug-2k25': cert('Code Debugging · 1st prize', 'SIET · Siddhahastha 2K25', 'pod-debug-2k25'),
  'pod-debug-2k26': cert('Code Debugging · 2nd prize', 'SIET · Siddhahastha 2K26', 'pod-debug-2k26'),
  'pod-paper-technoera': cert('Paper Presentation · 3rd prize', 'SIIET · Technoera 2K26', 'pod-paper-technoera'),
  'sih-ecolearn': cert('Smart India Hackathon · internal round runner-up', 'SIET · EcoLearn team', 'sih-ecolearn'),
  'intern-codsoft': cert('Java Programming Internship', 'CodSoft', 'intern-codsoft'),
  'intern-prodigy': cert('Generative AI Internship', 'Prodigy InfoTech', 'intern-prodigy'),
  'oracle-oci': cert('Oracle Cloud Infrastructure 2025 Certified Foundations Associate', 'Oracle University', 'oracle-oci'),
  'nptel-ds': cert('Data Science using Python', 'NPTEL · Swayam', 'nptel-ds'),
  'sap-unnati': cert('Code Unnati · AI, ML, Deep Learning, SAP BTP', 'SAP · Edunet Foundation', 'sap-unnati'),
  'gfg-workshop': cert('Classroom workshop', 'GeeksforGeeks', 'gfg-workshop'),
  'kyp': cert('Kushal Yuva Program', 'Bihar Skill Development Mission', 'kyp'),
};

export const PODIUMS = [
  [1, 'Project Expo', 'VCET · UDBHAV 2K25', 'pod-project-expo'],
  [1, 'Paper Presentation', 'VCET · UDBHAV 2K25', 'pod-paper-vcet'],
  [1, 'Poster Presentation', 'VCET · UDBHAV 2K25', 'pod-poster'],
  [1, 'Code Debugging', 'SIET · Siddhahastha 2K25', 'pod-debug-2k25'],
  [2, 'Code Debugging', 'SIET · Siddhahastha 2K26', 'pod-debug-2k26'],
  [3, 'Paper Presentation', 'SIIET · Technoera 2K26', 'pod-paper-technoera'],
];

export const INTERNSHIPS = [
  { role: 'Java Programming Intern', org: 'CodSoft', span: '1 month', what: 'Built Java applications using OOP, collections, exception handling and file handling.', cert: 'intern-codsoft', code: GH + 'CODSOFT' },
  { role: 'Generative AI Intern', org: 'Prodigy InfoTech', span: '1 month', what: 'Worked with LLMs and prompt engineering; built AI-powered prototypes for text and image generation.', cert: 'intern-prodigy', code: GH + 'PRODIGY' },
];

// [name, certificate id] or, where there is only an online badge profile, [name, null, url]
export const CERTS = [
  ['Oracle Cloud Infrastructure', 'oracle-oci'],
  ['NPTEL · Data Science using Python', 'nptel-ds'],
  ['SAP Code Unnati · AI, ML, Deep Learning, SAP BTP', 'sap-unnati'],
  ['GeeksforGeeks Workshop', 'gfg-workshop'],
  ['KYP · Kushal Yuva Program', 'kyp'],
  ['Google Cloud Arcade Facilitator Program', null, 'https://www.credly.com/users/dev-kumar.8fff3e8e'],
];

export const EDUCATION = [
  { what: 'B.Tech, Computer Science & Engineering', where: 'Siddhartha Institute of Engineering & Technology, Hyderabad', when: '2023 – 2027', score: '8.74 CGPA' },
  { what: 'Class XII, Science', where: 'Purnea College, Bihar (BSEB)', when: '2023', score: '69.0%' },
  { what: 'Class X', where: 'Utkramit Madhyamik Vidyalaya Haruwdanga, Bihar (BSEB)', when: '2021', score: '89.2%' },
];

export const NOTES = [
  ['30 Oct 2026', 'PHANTOM.exe: Building a Ghost Inside Your Terminal', DEV + 'phantomexe-building-a-ghost-inside-your-terminal-hacktoberfest-week-4-5b42'],
  ['24 Oct 2026', 'LazyFile: Let Local AI Clean Up Your Downloads', DEV + 'lazyfile-let-local-ai-clean-up-your-downloads-3b0e'],
  ['18 Oct 2026', 'HustleCraft AI: Open-Source AI Toolkit for Freelancers & Side Hustlers', DEV + 'hustlecraft-ai-open-source-ai-toolkit-for-freelancers-side-hustlers-2nie'],
  ['08 Oct 2026', 'OfflineMode: A Local AI Companion', DEV + 'offlinemode-a-local-ai-companion-244'],
  ['05 Oct 2026', 'AbeyYaar: An AI Friend for Students', DEV + 'abeyyaar-an-ai-friend-for-studntsbuilt-with-python-ollama-gemma-4-33f5'],
];

// Places on the home island. `id` matches world.js.
export const PLACES = [
  { id: 'about', label: 'About', building: 'Spawn House', hint: 'Who I am' },
  { id: 'skills', label: 'Skills', building: 'Coding Tower', hint: 'My inventory' },
  { id: 'projects', label: 'Projects', building: 'Project Island', hint: '11 builds' },
  { id: 'journey', label: 'Journey', building: 'Achievement Hall', hint: 'Wins & work' },
  { id: 'education', label: 'Education', building: 'Knowledge Library', hint: 'Where I studied' },
  { id: 'contact', label: 'Contact', building: 'Communication Hub', hint: 'Say hello' },
];

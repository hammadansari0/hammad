import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import { config } from '../src/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const HOME_CONTENT = {
  greetingTyped: "Hello, I'm ",
  name: 'Hammad Ansari',
  tagline:
    'A dedicated full-stack developer skilled in the MERN stack, with a growing enthusiasm for DevOps and scalable deployment practices.',
  ctaLabel: 'Get In Touch',
  ctaScrollTarget: 'contact',
  profileImage: '/assets/hammad.png',
  backgroundImage: '/assets/background.svg',
  socialLinks: [
    { platform: 'github', url: 'https://github.com/hammadansari0/' },
    { platform: 'linkedin', url: 'https://www.linkedin.com/in/hammad-ansari001/' },
    { platform: 'mail', url: 'mailto:info@hammadansari.com.np' },
    { platform: 'whatsapp', url: 'https://wa.link/xuy47a' },
  ],
};

const ABOUT_CONTENT = {
  heading: 'About Me',
  subheading: 'Full-Stack Web Developer (MERN) | Junior DevOps Engineer',
  bio:
    'Computer Science graduate with hands-on experience in full-stack web development, database management, and IT systems. Proficient in modern JavaScript frameworks, RESTful API integration, and deployment tools including Docker, Kubernetes, and AWS. Certified in DevOps practices with strong problem-solving skills, attention to detail, and ability to quickly learn new technologies.',
  skillGroups: [
    {
      label: 'Technical Skills',
      skills: [
        'React JS', 'Node JS', 'JavaScript', 'Data Structures', 'Laravel',
        'API Integration', 'Sqlite', 'MySQL', 'GitHub', 'Github Actions',
        'MongoDB', 'Web Development', 'Google Sheets', 'Vercel', 'Render',
        'CI/CD', 'Js Frameworks', 'Testing', 'Debugging', 'Ubuntu linux',
        'Docker', 'Kubernetes', 'Jenkins', 'Terraform', 'Ansible',
        'Prometheus', 'Grafana',
      ],
    },
    {
      label: 'Soft Skills',
      skills: [
        'Team player', 'Time Management', 'Decision Making', 'Critical Thinking',
        'Collaboration', 'Problem Solving', 'Adaptability', 'Leadership',
        'Attention to detail',
      ],
    },
    {
      label: 'Office Skills',
      skills: [
        'Technical Documentation', 'Office Suite', 'Email & Internet Handling',
        'Networking',
      ],
    },
  ],
};

const EXPERIENCE_CONTENT = {
  heading: 'Work Experience',
  backgroundImage: '/assets/experience.svg',
  items: [
    {
      company: 'Ultimate Coder',
      role: 'Frontend Intern',
      duration: 'Apr 2025 – May 2025',
      bullets: [
        'Integrated and tested 10+ RESTful APIs within frontend applications, ensuring seamless data flow and reducing integration issues.',
        'Collaborated with backend teams to implement API endpoints per business requirements, enhancing user experience by ~25%. ',
        'Implemented secure authentication using Bearer Tokens and utilized Postman for API testing and validation.',
      ],
    },
    {
      company: 'Ultimate Coder',
      role: 'Next.js Developer',
      duration: 'Dec 2025 – Apr 2026',
      bullets: [
        'Designed and implemented 10+ dynamic pages and reusable UI components, reducing development time for new features by ~30%',
        'Integrated 15+ RESTful APIs to enable seamless data exchange, minimizing data latency and improving application responsiveness.',
        'Implemented JWT-based session management and role-based access control (RBAC) to ensure secure user authentication and minimize unauthorized access risks.',
      ],
    },
  ],
};

const EDUCATION_CONTENT = {
  heading: 'Education',
  backgroundImage: '/assets/experience.svg',
  items: [
    {
      institution: 'GIET University',
      degree: 'B.Tech CSE',
      duration: '2021 – 2025',
      gpa: 'GPA: 7.82/10.0',
      details: 'Major with Web Development',
    },
    {
      institution: 'Trinity International College',
      degree: 'High School',
      duration: '2018 – 2020',
      gpa: 'GPA: 2.77/4.0',
      details: '',
    },
  ],
};

const PROJECTS_CONTENT = {
  heading: 'Projects',
  items: [
    {
      name: 'EMS Frontend',
      description:
        'Built a full-stack application with Next.js featuring secure authentication, token verification, RBAC, and responsive UI.',
      image: '/assets/sample.jpg',
      liveUrl: 'https://ems-frontend-mbgu.vercel.app/',
      githubUrl: null,
    },
    {
      name: 'Next E-store(E-commerce)',
      description:
        'Full-stack e-commerce app in Next.js with cart, orders, admin panel. Uses MongoDB, Clerk, Inngest, Cloudinary. Deployed on Vercel.',
      image: '/assets/sample.jpg',
      liveUrl: 'https://next-ecommerce-ten-eta.vercel.app/',
      githubUrl: 'https://github.com/hammadansari0/next-ecommerce',
    },
    {
      name: 'UI for Hospital Management',
      description:
        'A responsive hospital management UI built in React with effective state management, ensuring a seamless and user-friendly experience.',
      image: '/assets/sample.jpg',
      liveUrl: 'https://hms-sandy.vercel.app/',
      githubUrl: 'https://github.com/hammadansari0/hms',
    },
    {
      name: 'Website for Brother Textile Industry',
      description:
        'A modern website built for Brother Textile Industry to showcase their products and strengthen their digital presence.',
      image: '/assets/sample.jpg',
      liveUrl: 'https://btextile.com.np/',
      githubUrl: 'https://github.com/hammadansari0/btextile',
    },
    {
      name: 'Finance Tracker API',
      description:
        'A Backend Project built in Nest Js for tracking financial transactions with features for categorization, reporting, and data visualization.',
      image: '/assets/sample.jpg',
      liveUrl: null,
      githubUrl: 'https://github.com/hammadansari0/finance-tracker',
    },
    {
      name: 'CICD Pipeline for Microservice Application',
      description:
        'A complete three-tier web application built using modern DevOps practices and containerized infrastructure.',
      image: '/assets/sample.jpg',
      liveUrl: null,
      githubUrl: 'https://github.com/hammadansari0/devops-vote-cicd',
    },
  ],
};

const CONTACT_CONTENT = {
  heading: 'Contact Me',
  blurb: 'You can also reach me on my social platforms:',
  socialLinks: [
    { platform: 'linkedin', url: 'https://www.linkedin.com/in/hammad-ansari001/' },
    { platform: 'github', url: 'https://github.com/hammadansari0/' },
    { platform: 'instagram', url: 'https://www.instagram.com/hammad__ansari__/' },
    { platform: 'whatsapp', url: 'https://wa.link/xuy47a' },
  ],
};

const SITE_SETTINGS_CONTENT = {
  logoText: 'Hammad',
  footerBrandName: 'Hammad.',
  footerTagline:
    'Passionate developer crafting sleek and elegant web experiences with the MERN stack while focusing on beautiful user interfaces and exceptional user experiences.',
  footerConnectBlurb: "Let's build something amazing together.",
  footerCopyrightName: 'Hammad.',
  socialLinks: [
    { platform: 'github', url: 'https://github.com/hammadansari0/' },
    { platform: 'linkedin', url: 'https://www.linkedin.com/in/hammad-ansari001/' },
    { platform: 'mail', url: 'mailto:info@hammadansari.com.np' },
    { platform: 'whatsapp', url: 'https://wa.link/xuy47a' },
  ],
};

const BUILTIN_SECTIONS = [
  { key: 'home', type: 'home', title: 'Home', content: HOME_CONTENT },
  { key: 'about', type: 'about', title: 'About', content: ABOUT_CONTENT },
  { key: 'experience', type: 'experience', title: 'Experience', content: EXPERIENCE_CONTENT },
  { key: 'education', type: 'education', title: 'Education', content: EDUCATION_CONTENT },
  { key: 'projects', type: 'projects', title: 'Projects', content: PROJECTS_CONTENT },
  { key: 'contact', type: 'contact', title: 'Contact', content: CONTACT_CONTENT },
];

async function run() {
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
  });

  console.log('Running schema (001_init.sql)...');
  const schemaSql = fs.readFileSync(path.join(__dirname, '001_init.sql'), 'utf8');
  await connection.query(schemaSql);

  // Upgrade path for DBs created before draft/publish support existed.
  // MariaDB 10.0+ / MySQL 8.0.29+ support ADD COLUMN IF NOT EXISTS.
  await connection.query(
    'ALTER TABLE section_content ADD COLUMN IF NOT EXISTS draft_content JSON NULL AFTER content'
  );

  console.log('Running schema (002_message_replies.sql)...');
  await connection.query(fs.readFileSync(path.join(__dirname, '002_message_replies.sql'), 'utf8'));

  console.log('Running schema (003_inbound_replies.sql)...');
  await connection.query(fs.readFileSync(path.join(__dirname, '003_inbound_replies.sql'), 'utf8'));

  const [existingSections] = await connection.query('SELECT COUNT(*) as count FROM sections');
  const sectionsAlreadySeeded = existingSections[0].count > 0;

  if (sectionsAlreadySeeded) {
    console.log('Sections already seeded — skipping section/site-settings seed.');
  } else {
    console.log('Seeding built-in sections...');
    for (let i = 0; i < BUILTIN_SECTIONS.length; i++) {
      const section = BUILTIN_SECTIONS[i];
      const [result] = await connection.execute(
        'INSERT INTO sections (`key`, type, title, sort_order, is_visible, is_removable) VALUES (?, ?, ?, ?, 1, 0)',
        [section.key, section.type, section.title, i + 1]
      );
      await connection.execute(
        'INSERT INTO section_content (section_id, content) VALUES (?, ?)',
        [result.insertId, JSON.stringify(section.content)]
      );
      console.log(`  seeded section: ${section.key}`);
    }

    console.log('Seeding site_settings...');
    await connection.execute(
      'INSERT INTO site_settings (id, content) VALUES (1, ?) ON DUPLICATE KEY UPDATE content = ?',
      [JSON.stringify(SITE_SETTINGS_CONTENT), JSON.stringify(SITE_SETTINGS_CONTENT)]
    );
  }

  const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM admin_users');
  if (existingUsers[0].count > 0) {
    console.log('admin_users already has at least one row — skipping admin seed.');
  } else {
    const username = 'hammad';
    const tempPassword = crypto.randomBytes(9).toString('base64url');
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    await connection.execute(
      'INSERT INTO admin_users (username, password_hash) VALUES (?, ?)',
      [username, passwordHash]
    );

    console.log('');
    console.log('================================================================');
    console.log(' SAVE THIS — CMS admin credentials (shown only once):');
    console.log(`   username: ${username}`);
    console.log(`   password: ${tempPassword}`);
    console.log('================================================================');
    console.log('');
  }

  await connection.end();
  console.log('Done.');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

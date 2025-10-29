import React, { ReactElement } from 'react';
import type { NavLink, Service, CaseStudy, Testimonial, TrainingCourse, TeamMember, HeroSlide, WhyUsItem, FaqItem } from './types';
import { ChartBarIcon, CodeBracketIcon, DocumentTextIcon, AcademicCapIcon, PresentationChartLineIcon, BeakerIcon, LightBulbIcon, UsersIcon, CheckCircleIcon } from './components/Icons';

export const LOGO_URL = 'data:image/png;base64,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';

export const NAV_LINKS: NavLink[] = [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Training', path: '/training' },
  { name: 'Case Studies', path: '/case-studies' },
  { name: 'About Us', path: '/about' },
  { name: 'Contact', path: '/contact' },
];

export const HERO_SLIDES_DATA: HeroSlide[] = [
  {
    id: 1,
    imageUrl: 'https://picsum.photos/seed/hero1/1920/1080',
    headline: [
        { text: 'Empowering ', highlighted: false },
        { text: 'Growth', highlighted: true },
        { text: ' with ', highlighted: false },
        { text: 'Data Science', highlighted: true },
        { text: '.', highlighted: false },
    ],
    subhead: 'Premier data science and research consulting in Nairobi, Kenya. We deliver actionable insights for NGOs, businesses, and researchers across East Africa and globally.',
  },
  {
    id: 2,
    imageUrl: 'https://picsum.photos/seed/hero2/1920/1080',
    headline: [
        { text: 'Capacity Building for the ', highlighted: false },
        { text: 'Digital Age', highlighted: true },
        { text: '.', highlighted: false },
    ],
    subhead: 'Unlock your team\'s potential with our expert-led corporate training in R, Python, Power BI, and advanced research methodologies.',
  },
  {
    id: 3,
    imageUrl: 'https://picsum.photos/seed/hero3/1920/1080',
    headline: [
        { text: 'From Raw Data to ', highlighted: false },
        { text: 'Strategic Impact', highlighted: true },
        { text: '.', highlighted: false },
    ],
    subhead: 'Leverage our end-to-end M&E and data visualization services to track progress, demonstrate impact, and drive strategic decision-making.',
  },
];

export const SERVICES_DATA: Service[] = [
  {
    id: 'data-analysis',
    title: 'Data Science & Predictive Modeling',
    shortDescription: 'Leverage machine learning and advanced statistics to forecast trends and inform strategy.',
    longDescription: 'Our data science services transform your raw data into your most valuable strategic asset. We move beyond simple descriptive analytics to build, test, and deploy sophisticated predictive models using cutting-edge machine learning algorithms. Our process involves rigorous data pre-processing, feature engineering, model selection, and validation to ensure robust and reliable results. Whether it\'s forecasting demand, predicting customer churn, or optimizing pricing strategies, our Nairobi-based team provides the expertise to uncover hidden patterns and give your organization a decisive competitive edge.',
    icon: React.createElement(ChartBarIcon),
    tools: ['R', 'Python', 'Scikit-learn', 'TensorFlow', 'PyTorch', 'SPSS', 'Stata', 'SQL'],
    industries: ['FinTech', 'E-commerce', 'Healthcare', 'AgriTech', 'Insurance', 'Telecommunications']
  },
  {
    id: 'research-design',
    title: 'Strategic Research & Survey Design',
    shortDescription: 'Crafting methodologically sound research frameworks for impactful results.',
    longDescription: 'A successful research project is built on a foundation of robust design. We partner with academic institutions, NGOs, and businesses to develop comprehensive research strategies that are both methodologically sound and practically feasible. Our services cover the entire design phase: from formulating clear, testable hypotheses and selecting appropriate quantitative, qualitative, or mixed-methodologies, to designing unbiased survey instruments and defining rigorous sampling strategies. We ensure your research is ethical, credible, and perfectly aligned to answer your most critical questions with defensible evidence.',
    icon: React.createElement(BeakerIcon),
    tools: ['Methodology Design', 'Sampling Strategy', 'Power Analysis', 'Questionnaire Development', 'Grant Proposals'],
    industries: ['Academia', 'Non-Profit', 'Development', 'Market Research', 'Public Policy']
  },
  {
    id: 'data-collection',
    title: 'Digital Data Collection & Management',
    shortDescription: 'Ensuring high-quality, secure, and efficient data capture from the field.',
    longDescription: 'Harness the power of digital technology for faster, more accurate, and more secure field research. We specialize in designing and deploying mobile data collection systems using platforms like ODK, KoBoToolbox, and SurveyCTO. Our team manages the entire workflow, from digitizing complex multi-language surveys with intricate skip logic, to training and managing enumerators. We implement real-time data quality checks and back-end monitoring dashboards, ensuring the integrity and security of your data from the moment it\'s captured to its final analysis.',
    icon: React.createElement(DocumentTextIcon),
    tools: ['ODK', 'KoBoToolbox', 'SurveyCTO', 'CSPro', 'Real-time Monitoring', 'Enumerator Training'],
    industries: ['Public Health', 'Agriculture', 'Social Sciences', 'Humanitarian Aid', 'Market Research']
  },
  {
    id: 'data-visualization',
    title: 'Business Intelligence & Dashboards',
    shortDescription: 'Creating interactive dashboards that turn complex data into clear stories.',
    longDescription: 'Unlock the stories hidden in your data with our Business Intelligence (BI) and visualization services. We transform spreadsheets and databases into intuitive, interactive dashboards that empower your team to explore data, monitor Key Performance Indicators (KPIs), and derive insights in real-time. We work with you to understand your business objectives and design custom visual tools in Power BI and Tableau that drive smarter, faster decision-making. Move beyond static reports to a culture of self-service analytics.',
    icon: React.createElement(PresentationChartLineIcon),
    tools: ['Power BI', 'Tableau', 'Looker Studio', 'R Shiny', 'DAX', 'Data Storytelling'],
    industries: ['Corporate', 'Supply Chain', 'SMEs', 'Public Sector', 'Financial Services']
  },
  {
    id: 'mel-support',
    title: 'Monitoring, Evaluation & Learning (MEL)',
    shortDescription: 'Developing robust MEL systems to measure impact and drive adaptive management.',
    longDescription: 'In the development and social sectors, demonstrating impact is paramount. We help organizations design, implement, and refine comprehensive Monitoring, Evaluation, and Learning (MEL) frameworks. Our expertise spans the entire project lifecycle, from developing theories of change and logical frameworks, to conducting rigorous baseline/endline studies and impact evaluations (e.g., RCTs, Quasi-experimental designs). We help you not only to prove your effectiveness to stakeholders but also to foster a culture of adaptive management and continuous learning.',
    icon: React.createElement(CodeBracketIcon),
    tools: ['Theory of Change', 'Logframes', 'Impact Evaluation', 'Data Quality Audits (DQA)', 'GIS Mapping'],
    industries: ['NGOs', 'Foundations', 'Social Enterprises', 'Government', 'Impact Investing']
  },
  {
    id: 'academic-support',
    title: 'Corporate & Academic Training',
    shortDescription: 'Building data literacy and advanced analytical skills for teams and individuals.',
    longDescription: 'Invest in your team\'s greatest asset: their skills. We offer a comprehensive portfolio of scheduled courses and customized corporate training programs designed to enhance data literacy and proficiency in modern analytical tools. Our practical, hands-on training covers everything from foundational statistics to advanced data science in R and Python. We empower your staff to confidently tackle data challenges, fostering a data-driven culture and reducing reliance on external support for day-to-day analytical needs.',
    icon: React.createElement(AcademicCapIcon),
    tools: ['R Programming', 'Python for Data Science', 'SPSS/Stata', 'Power BI', 'Survey Design', 'NVivo'],
    industries: ['Corporate Teams', 'Researchers', 'Analysts', 'Students', 'Public Sector Staff']
  }
];

export const WHY_US_DATA: WhyUsItem[] = [
    {
        icon: React.createElement(LightBulbIcon),
        title: 'Deep Local Expertise',
        description: 'Based in Nairobi, we possess an unparalleled understanding of the East African market and development landscape, ensuring our solutions are contextually relevant.'
    },
    {
        icon: React.createElement(UsersIcon),
        title: 'Client-Centric Approach',
        description: 'We function as an extension of your team, fostering a collaborative partnership to ensure our outputs are perfectly aligned with your strategic goals.'
    },
    {
        icon: React.createElement(CheckCircleIcon),
        title: 'Commitment to Quality',
        description: 'We uphold the highest standards of methodological rigor and data ethics in all our projects, delivering insights you can trust.'
    }
];

export const CASE_STUDIES_DATA: CaseStudy[] = [
  {
    id: 'health-impact-dashboard',
    title: 'Real-Time Health Program Monitoring Dashboard',
    client: 'HealthNow International',
    sector: 'Healthcare',
    challenge: 'A leading international NGO struggled with a 3-month lag in field reporting, hindering their ability to make timely decisions for their community health programs across Kenya.',
    approach: 'We deployed a digital data collection system using KoBoToolbox and developed an integrated, real-time Power BI dashboard. The solution automated data aggregation and visualized KPIs, including patient outreach, vaccination coverage, and supply chain levels.',
    results: 'Enabled real-time decision-making, reducing program response time by over 80%. The automated reporting freed up 20+ hours of staff time per month, allowing them to focus on program delivery. The clarity of the data improved stakeholder communication and funding proposals.',
    imageUrl: 'https://picsum.photos/seed/health/800/600',
  },
  {
    id: 'market-entry-sme',
    title: 'Data-Driven Market Entry for a FinTech Innovator',
    client: 'PesaSmart Solutions',
    sector: 'FinTech',
    challenge: 'A Kenyan FinTech startup needed to identify the most viable customer segment for their new mobile lending app before a full-scale launch to optimize marketing spend.',
    approach: 'We conducted a multi-faceted market analysis, including competitor analysis, a quantitative survey of 1,200 potential users, and qualitative focus group discussions. We used cluster analysis in R to segment the market and identify the most promising early adopters.',
    results: 'Our analysis identified a specific niche of urban entrepreneurs as the key target segment. By focusing their launch campaign on this group, the client achieved a 50% lower customer acquisition cost than projected and secured 15,000 active users within three months.',
    imageUrl: 'https://picsum.photos/seed/finance/800/600',
  },
  {
    id: 'academic-research-support',
    title: 'Advanced Statistical Modeling for Climate Change Research',
    client: 'University of Nairobi, Dept. of Environmental Science',
    sector: 'Academia',
    challenge: 'A PhD researcher required complex spatial-temporal modeling to analyze the impact of climate change on crop yields in East Africa, a technique beyond their existing statistical expertise.',
    approach: 'Our lead data scientist provided one-on-one consultation, assisting with data wrangling and the implementation of a Geographically Weighted Regression (GWR) model in R. We also provided support in interpreting the model outputs and writing the methodology section.',
    results: 'The advanced modeling revealed nuanced local-level climate impacts previously masked in broader analyses. The researcher successfully defended their thesis and the resulting paper was accepted into a Q1-ranked academic journal, contributing significantly to climate science in the region.',
    imageUrl: 'https://picsum.photos/seed/academia/800/600',
  },
];

export const TESTIMONIALS_DATA: Testimonial[] = [
    {
        quote: "Stadi Research's work was transformative. Their Power BI dashboard gave us the real-time insights we desperately needed to optimize our programs. Their expertise in both data and the development sector is unmatched in Nairobi.",
        author: 'Dr. Aisha Njoroge',
        title: 'Country Director',
        company: 'HealthNow International',
        imageUrl: 'https://picsum.photos/seed/person1/100/100',
    },
    {
        quote: "The market segmentation analysis was the most valuable investment we made pre-launch. Stadi didn't just give us data; they gave us a clear, actionable strategy that saved us time and money.",
        author: 'Samuel Kirui',
        title: 'Founder & CEO',
        company: 'PesaSmart Solutions',
        imageUrl: 'https://picsum.photos/seed/person2/100/100',
    },
    {
        quote: "Working with Stadi was a true partnership. Their statistical support was crucial for my PhD research and elevated the quality of my analysis to a publication-worthy standard. I couldn't have done it without them.",
        author: 'B.K. Mûthoni',
        title: 'Doctoral Researcher',
        company: 'University of Nairobi',
        imageUrl: 'https://picsum.photos/seed/person3/100/100',
    }
];

export const TRAINING_COURSES_DATA: TrainingCourse[] = [
  {
    id: 'intro-r',
    title: 'Foundations of Data Science with R & Tidyverse',
    description: 'A practical, hands-on course designed for professionals looking to harness the power of R for data analysis. Go from zero to hero in data manipulation, visualization, and reporting.',
    outcomes: ['Master data wrangling with dplyr', 'Create publication-quality graphics with ggplot2', 'Conduct foundational statistical tests', 'Automate reporting with R Markdown'],
    prerequisites: 'No prior coding experience is necessary. A strong desire to learn and a laptop are required.',
    price: 'KES 30,000',
  },
  {
    id: 'python-data-science',
    title: 'Data Science with Python: NumPy, Pandas & Matplotlib',
    description: 'Unlock the potential of Python for data analysis. This course covers the essential libraries for data manipulation, analysis, and visualization.',
    outcomes: ['Manipulate data effectively with Pandas DataFrames', 'Perform numerical computations with NumPy', 'Create insightful charts with Matplotlib & Seaborn', 'Complete a full data analysis project'],
    prerequisites: 'Basic understanding of Python syntax (variables, loops, functions) is recommended.',
    price: 'KES 35,000',
  },
  {
    id: 'advanced-spss',
    title: 'Advanced Statistical Analysis with SPSS',
    description: 'Deepen your analytical capabilities with this course focused on advanced statistical modeling in SPSS. Ideal for researchers and analysts working with complex survey data.',
    outcomes: ['Implement and interpret multiple regression models', 'Understand and conduct ANOVA, MANOVA, and ANCOVA', 'Perform factor analysis and reliability testing', 'Confidently report complex statistical results'],
    prerequisites: 'A solid understanding of basic statistics and familiarity with the SPSS interface.',
    price: 'KES 35,000',
  },
  {
    id: 'survey-design-kobo',
    title: 'Mobile Data Collection with KoBoToolbox',
    description: 'Learn to design and manage professional digital surveys for field research using KoBoToolbox, the leading open-source platform for humanitarian and development work.',
    outcomes: ['Design complex forms with skip logic and validation rules', 'Deploy and manage surveys on mobile devices', 'Ensure data quality with real-time monitoring', 'Effectively manage and export clean datasets'],
    prerequisites: 'No prior experience with KoBoToolbox is needed. Familiarity with survey concepts is beneficial.',
    price: 'KES 25,000',
  },
  {
    id: 'power-bi-beginner',
    title: 'Power BI: From Data to Dashboard',
    description: 'Master Microsoft Power BI to transform raw data into compelling, interactive dashboards. This course covers the end-to-end workflow from connecting data to sharing insights.',
    outcomes: ['Connect to and transform data using Power Query', 'Build a relational data model', 'Create insightful visualizations and reports', 'Publish and share interactive dashboards'],
    prerequisites: 'Basic proficiency with Microsoft Excel. No prior Power BI experience required.',
    price: 'KES 30,000',
  },
  {
    id: 'power-bi-advanced',
    title: 'Advanced Power BI & DAX',
    description: 'Take your Power BI skills to the next level. This course focuses on advanced data modeling techniques and mastering the DAX formula language for complex calculations.',
    outcomes: ['Write powerful DAX measures and calculated columns', 'Understand evaluation context and filtering', 'Implement advanced data modeling techniques', 'Optimize dashboard performance'],
    prerequisites: 'Solid foundational knowledge of Power BI (equivalent to our beginner course).',
    price: 'KES 40,000',
  },
  {
    id: 'tableau-viz',
    title: 'Data Visualization with Tableau',
    description: 'Learn to create beautiful and insightful visualizations and dashboards with Tableau, a leader in the business intelligence industry.',
    outcomes: ['Connect to various data sources', 'Build a wide range of chart types', 'Combine visualizations into interactive dashboards', 'Effectively tell stories with data'],
    prerequisites: 'No prior Tableau experience required.',
    price: 'KES 35,000',
  },
  {
    id: 'sql-analyst',
    title: 'SQL for Data Analysts: Querying for Insights',
    description: 'Acquire the essential skill of SQL to extract, manipulate, and analyze data directly from databases. A must-have for any aspiring data professional.',
    outcomes: ['Write queries to retrieve and filter data', 'Join multiple tables to combine datasets', 'Perform aggregations and calculations', 'Solve real-world business problems with SQL'],
    prerequisites: 'No prior database or coding experience is needed.',
    price: 'KES 25,000',
  },
  {
    id: 'nvivo-qualitative',
    title: 'Qualitative Data Analysis with NVivo',
    description: 'Master NVivo to manage, code, and analyze qualitative data from interviews, focus groups, and documents. Turn unstructured text into structured insights.',
    outcomes: ['Organize and import qualitative data', 'Develop and apply a coding framework', 'Run queries to explore patterns and themes', 'Visualize and report qualitative findings'],
    prerequisites: 'Familiarity with qualitative research concepts is helpful but not required.',
    price: 'KES 40,000',
  },
  {
    id: 'impact-evaluation',
    title: 'Impact Evaluation & Causal Inference Methods',
    description: 'A rigorous course for M&E professionals and researchers on the methods used to measure the causal impact of programs and policies.',
    outcomes: ['Understand the theory behind causal inference', 'Learn methods like RCTs, Difference-in-Differences, and RDD', 'Critically assess evaluation reports', 'Design a basic impact evaluation plan'],
    prerequisites: 'Strong intermediate knowledge of statistics and regression is required.',
    price: 'KES 50,000',
  },
  {
    id: 'advanced-r',
    title: 'Advanced R Programming for Automation',
    description: 'Go beyond basic scripting. Learn to write efficient, reusable R code, build custom functions, and automate repetitive data analysis tasks.',
    outcomes: ['Master control structures and functional programming', 'Develop custom R packages', 'Perform web scraping with Rvest', 'Build interactive web apps with R Shiny'],
    prerequisites: 'Intermediate R knowledge (Tidyverse) is essential.',
    price: 'KES 45,000',
  },
  {
    id: 'ml-concepts',
    title: 'Practical Machine Learning Concepts',
    description: 'A conceptual and practical introduction to machine learning for managers, analysts, and anyone curious about AI. Focus is on understanding and application, not heavy theory.',
    outcomes: ['Differentiate between supervised and unsupervised learning', 'Understand key algorithms (e.g., Regression, Classification)', 'Know how to evaluate model performance', 'Manage a machine learning project workflow'],
    prerequisites: 'Basic data literacy. No advanced math or coding required.',
    price: 'KES 30,000',
  },
  {
    id: 'grant-writing',
    title: 'Grant Proposal & Technical Report Writing',
    description: 'Learn how to craft compelling, evidence-based grant proposals and technical reports that meet the high standards of donors and stakeholders.',
    outcomes: ['Structure a winning proposal', 'Develop a logical framework (LogFrame)', 'Clearly articulate project impact and methodology', 'Effectively present data in reports'],
    prerequisites: 'None. Ideal for project managers and M&E officers.',
    price: 'KES 25,000',
  },
  {
    id: 'data-ethics',
    title: 'Data Ethics & Governance in Practice',
    description: 'Navigate the complex ethical landscape of data collection and analysis. This course covers privacy, bias, and building responsible data workflows.',
    outcomes: ['Understand key data ethics principles (e.g., GDPR)', 'Identify and mitigate bias in algorithms', 'Develop an organizational data governance framework', 'Conduct an ethical review of a data project'],
    prerequisites: 'None.',
    price: 'KES 20,000',
  },
  {
    id: 'big-data-intro',
    title: 'Introduction to Big Data Technologies',
    description: 'A high-level overview of the big data ecosystem, including Hadoop, Spark, and cloud data platforms. For those looking to understand the landscape.',
    outcomes: ['Understand the challenges of big data', 'Differentiate between key technologies (Hadoop, Spark)', 'Learn the basics of cloud data services (AWS, Azure)', 'Grasp common big data architectures'],
    prerequisites: 'A general understanding of data and IT concepts.',
    price: 'KES 30,000',
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
    {
        name: 'Dr. Amina Mohamed',
        role: 'Founder & Lead Data Scientist',
        bio: 'With a PhD in Biostatistics and over 15 years of experience, Amina is a leading expert in statistical modeling and machine learning. She is passionate about using data to solve complex challenges in public health and finance across Africa.',
        imageUrl: 'https://picsum.photos/seed/team1/400/400',
    },
    {
        name: 'David Otieno, MA',
        role: 'Head of Research & M&E',
        bio: 'David is a seasoned mixed-methods researcher specializing in impact evaluation for the development sector. He has led over 30 large-scale studies in East Africa, focusing on education, agriculture, and governance.',
        imageUrl: 'https://picsum.photos/seed/team2/400/400',
    },
    {
        name: 'Faith Wanjiru',
        role: 'Senior BI & Visualization Analyst',
        bio: 'Faith is a certified Tableau and Power BI developer who excels at transforming complex datasets into intuitive and beautiful dashboards. She helps clients monitor KPIs and discover insights through the power of visualization.',
        imageUrl: 'https://picsum.photos/seed/team3/400/400',
    }
];

export const FAQ_DATA: FaqItem[] = [
    {
        question: 'What types of organizations do you typically work with?',
        answer: 'We work with a diverse range of clients including international and local NGOs, academic researchers, universities, private sector businesses (from startups to corporates), and government institutions. Our expertise is adaptable to any organization seeking to leverage data.'
    },
    {
        question: 'Our team has limited data skills. Can you still help us?',
        answer: 'Absolutely. A core part of our mission is capacity building. We can manage your data projects from end-to-end, and we also offer tailored training to upskill your team, enabling you to build a sustainable data culture within your organization.'
    },
    {
        question: 'Are your services available outside of Kenya?',
        answer: 'Yes. While we are based in Nairobi and have deep expertise in the East African context, we serve clients globally. We leverage remote collaboration tools to work seamlessly with organizations anywhere in the world.'
    },
    {
        question: 'How do you price your consulting services?',
        answer: 'Our pricing is project-based and depends on the scope, complexity, and duration of the engagement. We provide a detailed proposal with a clear breakdown of costs after an initial free consultation to understand your needs.'
    },
     {
        question: 'What makes Stadi different from other data consultancies?',
        answer: 'Our key differentiator is the combination of rigorous technical expertise with deep contextual understanding of the local landscape. We don\'t just deliver data; we deliver locally relevant, actionable insights. Our client-centric, partnership approach ensures we function as a true extension of your team.'
    },
];
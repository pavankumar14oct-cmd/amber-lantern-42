// Sample roles for the demo environment: every job area, in every GCC country, at every level.
// The companies are made up, so a sample can never be mistaken for a real company's advert.
type Level = 'entry' | 'mid' | 'senior' | 'leadership';
interface Area { industries: string[]; titles: [string, Level, number, number][]; does: string[]; brings: string[] }

/** Title, level, and monthly pay in thousands of AED. */
export const AREAS: Record<string, Area> = {
  Technology: { industries: ['Technology', 'Banking & Finance', 'Retail', 'Government'],
    titles: [['Junior Software Developer', 'entry', 8, 12], ['IT Support Specialist', 'entry', 6, 9], ['Full Stack Developer', 'mid', 18, 26], ['Data Analyst', 'mid', 15, 22], ['Cloud Solutions Architect', 'senior', 35, 46], ['Cybersecurity Manager', 'senior', 34, 45], ['Head of Product', 'senior', 42, 55], ['Chief Technology Officer', 'leadership', 75, 100]],
    does: ['Build and run systems that customers and colleagues use every day.', 'Work with product and design to ship in small, safe steps.', 'Keep services secure, monitored and well documented.'], brings: ['Hands-on experience with modern web or cloud technology.', 'Clear communication with technical and non-technical people.'] },
  Engineering: { industries: ['Energy', 'Real Estate', 'Conglomerate'],
    titles: [['Graduate Civil Engineer', 'entry', 8, 11], ['Site Engineer', 'entry', 9, 13], ['Mechanical Engineer', 'mid', 16, 23], ['Electrical Design Engineer', 'mid', 17, 24], ['MEP Manager', 'senior', 30, 40], ['Project Controls Manager', 'senior', 32, 42], ['Engineering Manager', 'senior', 36, 48], ['Director of Engineering', 'leadership', 65, 85]],
    does: ['Deliver designs and site work to specification, on time.', 'Coordinate with consultants, contractors and authorities.', 'Lead on safety and quality checks.'], brings: ['A degree in engineering and knowledge of GCC codes.', 'Experience on large building, energy or infrastructure projects.'] },
  Operations: { industries: ['Logistics', 'Retail', 'Conglomerate', 'Education'],
    titles: [['Operations Coordinator', 'entry', 6, 9], ['Facilities Assistant', 'entry', 5, 7], ['Operations Supervisor', 'mid', 13, 18], ['Process Improvement Specialist', 'mid', 16, 22], ['Operations Manager', 'senior', 28, 37], ['Head of Facilities', 'senior', 30, 40], ['Regional Operations Manager', 'senior', 35, 46], ['Chief Operating Officer', 'leadership', 80, 105]],
    does: ['Keep daily operations on time and within budget.', 'Find slow or costly steps and fix them.', 'Report clearly on service levels.'], brings: ['Experience running teams, sites or shifts.', 'Comfort with numbers and process tools.'] },
  Finance: { industries: ['Banking & Finance', 'Real Estate', 'Retail'],
    titles: [['Accounts Assistant', 'entry', 5, 8], ['Junior Auditor', 'entry', 7, 10], ['Financial Analyst', 'mid', 16, 22], ['Senior Accountant', 'mid', 14, 19], ['Finance Business Partner', 'senior', 28, 37], ['Treasury Manager', 'senior', 32, 42], ['Head of FP&A', 'senior', 40, 52], ['Group Finance Director', 'leadership', 70, 95]],
    does: ['Prepare accurate reports and forecasts.', 'Support decisions with clear analysis.', 'Keep controls, VAT and audit in order.'], brings: ['A finance degree, or progress towards ACCA, CPA or CMA.', 'Working knowledge of IFRS.'] },
  'Human Resources': { industries: ['Conglomerate', 'Government', 'Healthcare'],
    titles: [['HR Assistant', 'entry', 5, 8], ['Recruitment Coordinator', 'entry', 6, 9], ['HR Generalist', 'mid', 14, 19], ['Talent Acquisition Specialist', 'mid', 15, 21], ['HR Business Partner', 'senior', 27, 36], ['Compensation & Benefits Manager', 'senior', 30, 40], ['Learning & Development Manager', 'senior', 26, 35], ['Chief People Officer', 'leadership', 70, 92]],
    does: ['Support managers and employees through the whole employee journey.', 'Run fair, well-organised hiring and reviews.', 'Keep policies in line with local labour law.'], brings: ['Experience in HR within the GCC.', 'Discretion and good judgement.'] },
  Marketing: { industries: ['Retail', 'Technology', 'Real Estate'],
    titles: [['Marketing Assistant', 'entry', 5, 8], ['Social Media Executive', 'entry', 7, 10], ['Digital Marketing Specialist', 'mid', 14, 20], ['Content Manager', 'mid', 16, 22], ['Brand Manager', 'senior', 26, 35], ['Performance Marketing Manager', 'senior', 28, 38], ['Head of Communications', 'senior', 38, 50], ['Chief Marketing Officer', 'leadership', 72, 95]],
    does: ['Plan and run campaigns in English and Arabic.', 'Measure what works and move budget to it.', 'Keep the brand consistent everywhere.'], brings: ['A portfolio of campaigns you have worked on.', 'Confidence with analytics tools.'] },
  'Supply Chain': { industries: ['Logistics', 'Retail', 'Energy'],
    titles: [['Warehouse Coordinator', 'entry', 5, 7], ['Procurement Assistant', 'entry', 6, 9], ['Supply Planner', 'mid', 14, 20], ['Logistics Specialist', 'mid', 13, 18], ['Procurement Manager', 'senior', 28, 37], ['Warehouse Operations Manager', 'senior', 25, 34], ['Category Manager', 'senior', 29, 38], ['Director of Supply Chain', 'leadership', 62, 82]],
    does: ['Keep stock available at the right cost.', 'Manage suppliers, contracts and deliveries.', 'Plan ahead for demand and seasonal peaks.'], brings: ['Experience in procurement, planning or logistics.', 'Good command of ERP systems and Excel.'] },
  Healthcare: { industries: ['Healthcare'],
    titles: [['Registered Nurse', 'entry', 8, 12], ['Pharmacy Assistant', 'entry', 5, 8], ['Physiotherapist', 'mid', 13, 18], ['Clinical Pharmacist', 'mid', 16, 22], ['Nurse Manager', 'senior', 24, 32], ['Clinic Manager', 'senior', 28, 37], ['Quality & Patient Safety Manager', 'senior', 27, 36], ['Medical Director', 'leadership', 80, 110]],
    does: ['Give safe, respectful care to every patient.', 'Keep clear and complete records.', 'Work closely with doctors, nurses and support teams.'], brings: ['A licence, or eligibility for one, in the country of work.', 'Patient care experience.'] },
  'Sales & Service': { industries: ['Retail', 'Real Estate', 'Technology'],
    titles: [['Customer Service Representative', 'entry', 5, 7], ['Retail Sales Associate', 'entry', 5, 8], ['Account Executive', 'mid', 14, 20], ['Business Development Executive', 'mid', 15, 22], ['Key Account Manager', 'senior', 26, 35], ['Customer Success Manager', 'senior', 25, 34], ['Regional Sales Manager', 'senior', 33, 44], ['Sales Director', 'leadership', 60, 82]],
    does: ['Look after customers and grow lasting relationships.', 'Meet clear monthly targets.', 'Share what customers say with the rest of the company.'], brings: ['Experience in sales or customer service.', 'Good spoken English. Arabic is a plus.'] },
  Strategy: { industries: ['Conglomerate', 'Government', 'Banking & Finance'],
    titles: [['Strategy Analyst', 'entry', 10, 14], ['Research Associate', 'entry', 9, 13], ['Strategy Consultant', 'mid', 22, 30], ['Business Planning Specialist', 'mid', 20, 27], ['Strategy Manager', 'senior', 35, 46], ['Transformation Manager', 'senior', 38, 50], ['Head of Corporate Development', 'senior', 45, 60], ['Chief Strategy Officer', 'leadership', 78, 102]],
    does: ['Turn research into clear options for leaders.', 'Track key programmes and remove blockers.', 'Build business cases that stand up to questions.'], brings: ['Strong analysis and presentation skills.', 'Experience in consulting or corporate strategy.'] },
  'General Management': { industries: ['Conglomerate', 'Retail', 'Education', 'Real Estate'],
    titles: [['Management Trainee', 'entry', 8, 11], ['Office Administrator', 'entry', 5, 8], ['Branch Manager', 'mid', 17, 24], ['Project Manager', 'mid', 20, 28], ['Business Unit Manager', 'senior', 35, 46], ['Programme Manager', 'senior', 34, 45], ['Country Manager', 'leadership', 60, 80], ['General Manager', 'leadership', 65, 88]],
    does: ['Set goals and help the team reach them.', 'Own the budget and the results.', 'Work with every department to keep things moving.'], brings: ['Experience leading people or projects.', 'Good planning and follow-through.'] },
};

/** City, country, currency, and the value of one AED in that currency. */
const CITIES: [string, string, string, number][] = [['Dubai', 'AE', 'AED', 1], ['Riyadh', 'SA', 'SAR', 1.02], ['Doha', 'QA', 'QAR', 0.99], ['Muscat', 'OM', 'OMR', 0.105], ['Manama', 'BH', 'BHD', 0.103], ['Kuwait', 'KW', 'KWD', 0.084], ['Abu Dhabi', 'AE', 'AED', 1], ['Jeddah', 'SA', 'SAR', 1.02]];
const COMPANIES = ['Saffron Bay Group', 'Dune & Harbour', 'Palm Meridian', 'Najm Horizon', 'Blue Dhow Partners', 'Oryx Crest', 'Sandstone Works', 'Marjan Point', 'Falcon Ridge Co.', 'Amberline Gulf', 'Lulwa Systems', 'Wadi North'];

export function sampleJobs() {
  return Object.entries(AREAS).flatMap(([func, a], x) => Array.from({ length: 16 }, (_, i) => {
    // Two passes over the titles. The second starts elsewhere, so a title is never twice in one city, and each area reaches every country.
    const [title, level, lo, hi] = a.titles[i % 8];
    const [city, country, currency, rate] = CITIES[(i + x + (i >= 8 ? 3 : 0)) % 8];
    const employer = COMPANIES[(x * 5 + i * 7) % COMPANIES.length];
    const pay = (n: number) => { const v = n * 1000 * rate; const step = rate < 0.2 ? 50 : 500; return Math.round(v / step) * step; };
    const showPay = (i + x) % 6 !== 5;
    return { key: `${func.toLowerCase().replace(/[^a-z]+/g, '-')}-${i}`, func, title, level, city, country, employer, industry: a.industries[i % a.industries.length],
      remote: func === 'Technology' && i % 5 === 2, employmentType: i % 9 === 4 ? 'contract' : 'full-time',
      salaryMin: showPay ? pay(lo) : null, salaryMax: showPay ? pay(hi) : null, currency: showPay ? currency : null, ageDays: (i * 5 + x * 2) % 24,
      description: `${employer} is looking for a ${title} in ${city}.\n\nWhat you'll do\n${a.does.map((d) => `- ${d}`).join('\n')}\n\nWhat you bring\n${a.brings.map((d) => `- ${d}`).join('\n')}\n\n(Sample role for the demo environment.)` };
  }));
}

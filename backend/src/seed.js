import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './config/db.js';
import User from './models/User.js';
import Company from './models/Company.js';
import Job from './models/Job.js';

await connectDatabase();
async function ensureUser(email, details) {
  let user = await User.findOne({ email });
  if (!user) user = new User({ email, ...details });
  else Object.assign(user, details);
  await user.save();
  return user;
}
const [seeker, employer] = await Promise.all([
  ensureUser('seeker@hirehub.demo', { name: 'Jordan Lee', password: 'HireHubDemo123', role: 'seeker', location: 'Toronto, ON', skills: ['React', 'JavaScript', 'Node.js', 'CSS'] }),
  ensureUser('employer@hirehub.demo', { name: 'Taylor Morgan', password: 'HireHubDemo123', role: 'employer' }),
]);
await ensureUser('admin@hirehub.demo', { name: 'HireHub Admin', password: 'HireHubDemo123', role: 'admin' });
const company = await Company.findOneAndUpdate({ owner: employer._id }, {
  owner: employer._id, name: 'Northstar Digital', website: 'https://example.com',
  industry: 'Technology', size: '51–200 employees', location: 'Toronto, ON',
  description: 'We build thoughtful digital products that make work simpler.',
}, { upsert: true, new: true, runValidators: true });

const sampleJobs = [
  { title: 'Frontend Engineer', category: 'Engineering', employmentType: 'Full-time', location: 'Toronto, ON · Hybrid', salaryMin: 85000, salaryMax: 115000, experience: '2–4 years', skills: ['React', 'JavaScript', 'CSS', 'Accessibility'], description: 'Build accessible, high-quality product experiences with a collaborative engineering team.', responsibilities: ['Ship polished user-facing features', 'Partner with design and product', 'Improve performance and accessibility'], qualifications: ['2+ years building web applications', 'Strong React and JavaScript fundamentals'] },
  { title: 'Product Design Intern', category: 'Design', employmentType: 'Internship', location: 'Remote · Canada', salaryMin: 25, salaryMax: 32, experience: 'Entry level', skills: ['Figma', 'Prototyping', 'Research', 'Visual design'], description: 'Help shape clear and friendly experiences across our product suite.', responsibilities: ['Create wireframes and prototypes', 'Support research sessions'], qualifications: ['Portfolio demonstrating product thinking', 'Currently studying design or related field'] },
  { title: 'Node.js Developer', category: 'Engineering', employmentType: 'Remote', location: 'Remote · North America', salaryMin: 95000, salaryMax: 130000, experience: '3–5 years', skills: ['Node.js', 'Express', 'MongoDB', 'REST APIs'], description: 'Design reliable APIs and services for products used by growing teams.', responsibilities: ['Develop and maintain APIs', 'Improve data and service reliability'], qualifications: ['Production Node.js experience', 'Experience with MongoDB'] },
  { title: 'People Operations Coordinator', category: 'Human Resources', employmentType: 'Full-time', location: 'Vancouver, BC', salaryMin: 58000, salaryMax: 72000, experience: '1–3 years', skills: ['Recruiting', 'Communication', 'Organization'], description: 'Make the candidate and employee experience exceptional from day one.', responsibilities: ['Coordinate interviews', 'Support onboarding programs'], qualifications: ['Excellent communication skills', 'Detail-oriented and organized'] },
];
for (const item of sampleJobs) {
  await Job.findOneAndUpdate({ title: item.title, postedBy: employer._id }, {
    ...item, company: company._id, postedBy: employer._id, openings: 2,
    moderationStatus: 'approved', isActive: true,
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
  }, { upsert: true, new: true, runValidators: true });
}
console.log(`Demo data ready. Accounts: seeker@hirehub.demo, employer@hirehub.demo, admin@hirehub.demo / HireHubDemo123. Seeker ID: ${seeker._id}`);
await mongoose.disconnect();

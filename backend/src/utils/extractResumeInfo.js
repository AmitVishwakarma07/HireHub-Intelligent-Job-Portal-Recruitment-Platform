const knownSkills = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Python', 'Java',
  'SQL', 'HTML', 'CSS', 'AWS', 'Azure', 'Docker', 'Kubernetes', 'Figma', 'Product design',
  'Project management', 'Communication', 'Recruiting', 'Data analysis', 'Git',
];

export function extractResumeInfo(text = '') {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const phone = text.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/)?.[0] || '';
  const normalized = text.toLowerCase();
  const skills = knownSkills.filter((skill) => normalized.includes(skill.toLowerCase()));
  const findSection = (heading) => {
    const index = lines.findIndex((line) => new RegExp(`^${heading}(?:\\b|\\s|:)`, 'i').test(line));
    if (index < 0) return '';
    return lines.slice(index + 1, index + 4).join(' ').slice(0, 500);
  };
  return {
    name: lines.find((line) => line.length <= 80 && !line.includes('@') && !/\d{4}/.test(line)) || '',
    email,
    phone,
    skills,
    education: findSection('education'),
    experience: findSection('experience'),
  };
}

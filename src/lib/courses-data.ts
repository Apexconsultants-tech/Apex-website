// Course catalog sourced from Apex's published courses listing and the
// per-destination "Popular courses" tables. Duration is included only
// where the source displayed it explicitly.

export type CourseEntry = {
  slug: string;
  name: string;
  university: string;
  universitySlug: string;
  country: string;
  countrySlug: string;
  level?: "undergraduate" | "postgraduate" | "research";
  programUrl?: string;
  duration?: string;
};

export const courses: CourseEntry[] = [
  { slug: "business-administration", name: "Business Administration", university: "Johns Hopkins University", universitySlug: "johns-hopkins-university", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "business-management", name: "Business Management MA (Hons)", university: "The University of Edinburgh", universitySlug: "the-university-of-edinburgh", country: "United Kingdom", countrySlug: "study-in-uk", duration: "4 years", level: "undergraduate", programUrl: "https://study.ed.ac.uk/programmes/undergraduate/182-business-management" },
  { slug: "it-computer-science", name: "IT & Computer Science", university: "University of California, Los Angeles (UCLA)", universitySlug: "university-of-california-los-angeles-ucla", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "it-data-science", name: "IT & Data Science", university: "The University of Melbourne", universitySlug: "the-university-of-melbourne", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "engineering", name: "Engineering BA (Hons) and MEng", university: "University of Cambridge", universitySlug: "university-of-cambridge", country: "United Kingdom", countrySlug: "study-in-uk", level: "undergraduate", programUrl: "https://www.undergraduate.study.cam.ac.uk/courses/engineering-ba-hons-meng" },
  { slug: "engineering-1", name: "Engineering", university: "Johns Hopkins University", universitySlug: "johns-hopkins-university", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "engineering-2", name: "Engineering", university: "University of California, Los Angeles (UCLA)", universitySlug: "university-of-california-los-angeles-ucla", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "engineering-3", name: "Engineering", university: "UNSW Sydney", universitySlug: "unsw-sydney", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "biotechnology", name: "Biotechnology", university: "The University of Queensland", universitySlug: "the-university-of-queensland", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "business-administration-1", name: "Business Administration", university: "New York University", universitySlug: "new-york-university", country: "United States", countrySlug: "study-in-usa" },
  { slug: "computer-science", name: "Computer Science BSc", university: "King's College London", universitySlug: "kings-college-london", country: "United Kingdom", countrySlug: "study-in-uk", duration: "3 years", level: "undergraduate", programUrl: "https://www.kcl.ac.uk/study/undergraduate/courses/computer-science-bsc" },
  { slug: "computer-science-1", name: "Computer Science", university: "New York University", universitySlug: "new-york-university", country: "United States", countrySlug: "study-in-usa" },
  { slug: "finance", name: "Finance", university: "University of California, Los Angeles (UCLA)", universitySlug: "university-of-california-los-angeles-ucla", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "hospitality-tourism", name: "Hospitality & Tourism", university: "Johns Hopkins University", universitySlug: "johns-hopkins-university", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "law", name: "LLB Law", university: "University of Bristol", universitySlug: "university-of-bristol", country: "United Kingdom", countrySlug: "study-in-uk", duration: "3 years", level: "undergraduate", programUrl: "https://www.bristol.ac.uk/law/study/undergraduate/" },
  { slug: "nursing-physiotherapy", name: "Nursing & Physiotherapy", university: "The University of Sydney", universitySlug: "the-university-of-sydney", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "business-management-1", name: "Business & Management", university: "Monash University", universitySlug: "monash-university", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "data-science", name: "Data Science", university: "Johns Hopkins University", universitySlug: "johns-hopkins-university", country: "United States", countrySlug: "study-in-usa", duration: "3 years" },
  { slug: "education", name: "Education", university: "University of California, Los Angeles (UCLA)", universitySlug: "university-of-california-los-angeles-ucla", country: "United States", countrySlug: "study-in-usa" },
  { slug: "finance-1", name: "Finance", university: "The University of Edinburgh", universitySlug: "the-university-of-edinburgh", country: "United Kingdom", countrySlug: "study-in-uk", duration: "3 years" },
  { slug: "architecture", name: "Architecture", university: "University of Cambridge", universitySlug: "university-of-cambridge", country: "United Kingdom", countrySlug: "study-in-uk", duration: "3 years" },
  { slug: "architecture-phd", name: "Architecture PhD", university: "University of Cambridge", universitySlug: "university-of-cambridge", country: "United Kingdom", countrySlug: "study-in-uk", duration: "3 to 4 years full-time", level: "research", programUrl: "https://www.postgraduate.study.cam.ac.uk/courses/directory/aharpdahc/study" },
  { slug: "architecture-1", name: "Architecture", university: "The University of Western Australia", universitySlug: "the-university-of-western-australia", country: "Australia", countrySlug: "study-in-australia", duration: "3 years" },
  { slug: "biotechnology-1", name: "Biotechnology MS", university: "New York University", universitySlug: "new-york-university", country: "United States", countrySlug: "study-in-usa", level: "postgraduate", programUrl: "https://engineering.nyu.edu/academics/programs/biotechnology-ms" },
  { slug: "environmental-science", name: "Environmental Science", university: "New York University", universitySlug: "new-york-university", country: "United States", countrySlug: "study-in-usa" },
];

export const courseCountries = ["All countries", "United Kingdom", "United States", "Australia"];

export function getCourse(slug: string) {
  return courses.find((c) => c.slug === slug);
}

export function coursesForUniversity(universitySlug: string) {
  return courses.filter((c) => c.universitySlug === universitySlug);
}

import type { ReactNode, ReactElement } from 'react';

export interface NavLink {
  name: string;
  path: string;
}

export interface Service {
  id: string;
  title: string;
  shortDescription: string;
  longDescription: string;
  icon: ReactElement<{ className?: string }>;
  tools: string[];
  industries: string[];
}

export interface CaseStudy {
  id:string;
  title: string;
  client: string;
  sector: string;
  challenge: string;
  approach: string;
  results: string;
  imageUrl: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  title: string;
  company: string;
  imageUrl: string;
}

export interface TrainingCourse {
  id: string;
  title: string;
  description: string;
  outcomes: string[];
  prerequisites: string;
  price: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

export interface HeroSlide {
  id: number;
  imageUrl: string;
  headline: { text: string; highlighted: boolean }[];
  subhead: string;
}

export interface WhyUsItem {
  // Fix: Correctly type the icon to accept a className prop.
  icon: ReactElement<{ className?: string }>;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

import React from 'react';
import { TEAM_MEMBERS } from '../constants';

const OurValues: React.FC = () => (
    <div className="bg-white py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
                <h2 className="text-3xl font-bold font-heading text-primary">Our Core Values</h2>
                <p className="mt-4 text-lg text-gray-text">The principles that guide our work, our partnerships, and our commitment to excellence.</p>
            </div>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
                <div>
                    <h3 className="text-2xl font-bold font-heading text-secondary">Rigor</h3>
                    <p className="mt-2 text-gray-text">We are uncompromising in our commitment to methodological precision and ethical research, ensuring the highest quality and integrity in every analysis.</p>
                </div>
                <div>
                    <h3 className="text-2xl font-bold font-heading text-secondary">Partnership</h3>
                    <p className="mt-2 text-gray-text">We build lasting relationships by listening to our clients, understanding their context, and collaborating as a true extension of their team.</p>
                </div>
                 <div>
                    <h3 className="text-2xl font-bold font-heading text-secondary">Impact</h3>
                    <p className="mt-2 text-gray-text">We are driven by a desire to create tangible value, delivering not just data, but actionable insights that empower positive change and sustainable growth.</p>
                </div>
            </div>
        </div>
    </div>
);

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-gray-light min-h-screen">
      <div className="bg-primary">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-white animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-extrabold font-heading">About Stadi Research & Analytics</h1>
          <p className="mt-4 max-w-3xl mx-auto text-xl text-gray-300">
            We are a Nairobi-based data science and research firm dedicated to helping organizations across Africa harness the power of data.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <h2 className="text-3xl font-bold font-heading text-primary">Our Mission & Vision</h2>
            <p className="mt-4 text-lg text-gray-text leading-relaxed">
              <strong>Our mission</strong> is to empower organizations with the evidence and insights needed to make transformative, data-driven decisions. We strive to be the leading catalyst for data-driven growth and social impact in East Africa.
            </p>
             <p className="mt-4 text-lg text-gray-text leading-relaxed">
              <strong>Our vision</strong> is a future where data is not a barrier but a bridge to opportunity, efficiency, and sustainable development for all organizations in Africa.
            </p>
          </div>
          <div className="order-1 lg:order-2">
            <img src="https://picsum.photos/seed/nairobi/800/600" alt="A collaborative team working on data charts" className="rounded-lg shadow-lift"/>
          </div>
        </div>
      </div>
      
      <OurValues />

      <div className="bg-gray-light py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold font-heading text-primary">Meet Our Leadership</h2>
            <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-text">
              Our team combines decades of experience in data science, research, and sector-specific expertise.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
            {TEAM_MEMBERS.map(member => (
              <div key={member.name} className="text-center bg-white p-8 rounded-lg shadow-lift transition-shadow hover:shadow-xl">
                <img src={member.imageUrl} alt={member.name} className="w-40 h-40 mx-auto rounded-full object-cover shadow-lg border-4 border-white"/>
                <h3 className="mt-6 text-xl font-bold text-primary">{member.name}</h3>
                <p className="text-secondary font-semibold">{member.role}</p>
                <p className="mt-2 text-gray-text text-sm">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

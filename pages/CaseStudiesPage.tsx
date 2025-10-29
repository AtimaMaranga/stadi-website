
import React, { useState, useMemo, useEffect } from 'react';
import { CASE_STUDIES_DATA } from '../constants';
import type { CaseStudy } from '../types';
import { Button } from '../components/Button';
import { XIcon } from '../components/Icons';

const CaseStudyModal: React.FC<{ study: CaseStudy, onClose: () => void }> = ({ study, onClose }) => {
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    return (
        <div 
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div 
                className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative animate-slide-up"
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-primary transition">
                    <XIcon className="h-8 w-8" />
                </button>
                <img src={study.imageUrl} alt={study.title} className="w-full h-64 object-cover rounded-t-lg" />
                <div className="p-8 md:p-12">
                    <p className="text-sm font-semibold text-secondary uppercase tracking-wider">{study.sector} | {study.client}</p>
                    <h2 className="mt-2 text-3xl font-bold font-heading text-primary">{study.title}</h2>
                    
                    <div className="mt-8">
                        <h3 className="text-xl font-bold text-primary">The Challenge</h3>
                        <p className="mt-2 text-lg text-gray-text leading-relaxed">{study.challenge}</p>
                    </div>
                    <div className="mt-6">
                        <h3 className="text-xl font-bold text-primary">Our Approach</h3>
                        <p className="mt-2 text-lg text-gray-text leading-relaxed">{study.approach}</p>
                    </div>
                    <div className="mt-6">
                        <h3 className="text-xl font-bold text-primary">The Results</h3>
                        <p className="mt-2 text-lg text-gray-text leading-relaxed">{study.results}</p>
                    </div>
                    <div className="mt-10 text-right">
                        <Button variant="secondary" onClick={onClose}>Close</Button>
                    </div>
                </div>
            </div>
        </div>
    );
};


const CaseStudyCard: React.FC<{ study: CaseStudy, onReadMore: () => void }> = ({ study, onReadMore }) => (
  <div className="bg-white rounded-lg shadow-lift overflow-hidden group transition-all duration-300 hover:-translate-y-2">
    <div className="relative">
      <img src={study.imageUrl} alt={study.title} className="w-full h-56 object-cover" />
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors"></div>
    </div>
    <div className="p-6 flex flex-col flex-grow">
      <p className="text-sm font-semibold text-secondary">{study.sector}</p>
      <h3 className="mt-2 text-xl font-bold font-heading text-primary flex-grow">{study.title}</h3>
      <p className="mt-3 text-gray-text text-sm line-clamp-3 h-16">{study.challenge}</p>
      <button onClick={onReadMore} className="mt-4 text-sm font-semibold text-secondary group-hover:underline self-start">
        Read Full Case Study &rarr;
      </button>
    </div>
  </div>
);

export const CaseStudiesPage: React.FC = () => {
  const allSectors = ['All', ...Array.from(new Set(CASE_STUDIES_DATA.map(s => s.sector)))];
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedStudy, setSelectedStudy] = useState<CaseStudy | null>(null);

  const filteredStudies = useMemo(() => {
    if (activeFilter === 'All') {
      return CASE_STUDIES_DATA;
    }
    return CASE_STUDIES_DATA.filter(study => study.sector === activeFilter);
  }, [activeFilter]);

  return (
    <div className="bg-gray-light min-h-screen">
       {selectedStudy && <CaseStudyModal study={selectedStudy} onClose={() => setSelectedStudy(null)} />}
      <div className="bg-primary text-white py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-extrabold font-heading">Our Work in Action</h1>
          <p className="mt-4 max-w-3xl mx-auto text-lg text-gray-300">
            Discover how we've partnered with organizations to transform complex challenges into data-driven success stories.
          </p>
        </div>
      </div>
      
      <div className="py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center flex-wrap gap-3 mb-12">
            {allSectors.map(sector => (
              <button
                key={sector}
                onClick={() => setActiveFilter(sector)}
                className={`px-5 py-2 text-sm font-semibold rounded-full transition-colors duration-300 ${
                  activeFilter === sector
                    ? 'bg-secondary text-white shadow-md'
                    : 'bg-white text-gray-text hover:bg-accent hover:text-primary'
                }`}
              >
                {sector}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredStudies.map(study => (
              <CaseStudyCard key={study.id} study={study} onReadMore={() => setSelectedStudy(study)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

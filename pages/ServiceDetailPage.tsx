
import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { SERVICES_DATA } from '../constants';
import { NotFoundPage } from './NotFoundPage';
import { Button } from '../components/Button';

export const ServiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const service = SERVICES_DATA.find((s) => s.id === id);

  if (!service) {
    return <NotFoundPage />;
  }

  return (
    <div className="bg-white">
      <div className="bg-primary text-light py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/services" className="text-sm text-secondary hover:underline">
            &larr; Back to All Services
          </Link>
          <h1 className="mt-4 text-4xl md:text-5xl font-extrabold font-heading text-white">{service.title}</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold font-heading text-primary">Service Overview</h2>
            <div className="mt-6 text-lg text-gray-text leading-relaxed space-y-4 prose max-w-none">
                <p>{service.longDescription}</p>
            </div>
          </div>
          <div className="lg:col-span-1">
            <div className="bg-gray-light p-8 rounded-lg sticky top-28">
              <h3 className="text-2xl font-bold font-heading text-primary">Key Information</h3>
              
              <div className="mt-8">
                <h4 className="font-semibold text-primary tracking-wider uppercase text-sm">Tools We Use</h4>
                <div className="flex flex-wrap gap-2 mt-3">
                  {service.tools.map(tool => (
                    <span key={tool} className="bg-secondary/10 text-secondary text-sm font-medium px-3 py-1 rounded-full">{tool}</span>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <h4 className="font-semibold text-primary tracking-wider uppercase text-sm">Industries Served</h4>
                <ul className="mt-3 space-y-2 text-gray-text">
                    {service.industries.map(industry => (
                        <li key={industry} className="flex items-start">
                            <svg className="w-5 h-5 text-secondary mr-2 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            <span>{industry}</span>
                        </li>
                    ))}
                </ul>
              </div>

              <div className="mt-10">
                <Link to="/contact">
                    <Button variant="primary" className="w-full text-lg">Request a Quote</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

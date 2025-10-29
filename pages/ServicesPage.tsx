
import React from 'react';
import { Link } from 'react-router-dom';
import { SERVICES_DATA } from '../constants';
import { ChevronRightIcon } from '../components/Icons';

export const ServicesPage: React.FC = () => {
  return (
    <div className="bg-gray-light min-h-screen">
      <div className="bg-primary text-white py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-extrabold font-heading">Our Services</h1>
          <p className="mt-4 max-w-3xl mx-auto text-lg text-gray-300">
            We offer a comprehensive suite of research and data services designed to empower your organization with actionable insights and strategic clarity.
          </p>
        </div>
      </div>

      <div className="py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {SERVICES_DATA.map((service, index) => (
              <div
                key={service.id}
                className="group flex flex-col bg-white rounded-lg shadow-lift transition-all duration-300 hover:-translate-y-2"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="p-8 flex-grow flex flex-col">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-16 w-16 rounded-full bg-secondary/10 text-secondary">
                        {React.cloneElement(service.icon, { className: "h-8 w-8" })}
                    </div>
                    <h3 className="mt-6 text-xl font-bold font-heading text-primary">{service.title}</h3>
                  </div>
                  <p className="mt-2 text-gray-text flex-grow">{service.shortDescription}</p>
                </div>
                 <div className="p-8 pt-0 mt-auto">
                    <Link to={`/services/${service.id}`} className="font-semibold text-secondary flex items-center group-hover:underline">
                        Learn More <ChevronRightIcon className="ml-1 h-4 w-4" />
                    </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

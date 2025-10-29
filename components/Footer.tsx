
import React from 'react';
import { Link } from 'react-router-dom';
import { NAV_LINKS } from '../constants';
import { WhatsAppIcon, LinkedInIcon, TwitterIcon } from './Icons';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-primary text-light">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Company Info */}
          <div className="md:col-span-2 lg:col-span-1">
            <h3 className="text-2xl font-bold font-heading text-white">
              Stadi<span className="text-secondary">.</span>
            </h3>
            <p className="mt-4 text-sm text-gray-300 leading-relaxed">
              Actionable insights for Africa's leading organizations. We are a premier data science and research consultancy based in Nairobi, Kenya.
            </p>
            <div className="mt-6 flex space-x-4">
                <a href="#" aria-label="LinkedIn" className="text-gray-300 hover:text-secondary transition"><LinkedInIcon /></a>
                <a href="#" aria-label="Twitter" className="text-gray-300 hover:text-secondary transition"><TwitterIcon /></a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold text-white tracking-wider">Explore</h4>
            <ul className="mt-4 space-y-3">
              {NAV_LINKS.slice(1, 5).map((link) => (
                <li key={link.name}>
                  <Link to={link.path} className="text-sm text-gray-300 hover:text-secondary transition">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-lg font-semibold text-white tracking-wider">Get in Touch</h4>
            <ul className="mt-4 space-y-3 text-sm text-gray-300">
              <li>Nairobi, Kenya</li>
              <li><a href="mailto:contact@stadi.co.ke" className="hover:text-secondary">contact@stadi.co.ke</a></li>
              <li><a href="tel:+254700000000" className="hover:text-secondary">+254 700 000 000</a></li>
               <li>
                <a href="#" className="mt-2 inline-flex items-center gap-2 text-green-400 font-semibold hover:text-green-300 transition">
                  <WhatsAppIcon className="w-5 h-5" />
                  WhatsApp Us
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-lg font-semibold text-white tracking-wider">Join Our Newsletter</h4>
            <p className="mt-4 text-sm text-gray-300">Receive expert analysis, case studies, and updates directly to your inbox.</p>
            <form className="mt-4 flex">
              <input 
                type="email" 
                placeholder="Your email"
                className="w-full px-4 py-2 rounded-l-md text-gray-text bg-light border-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-secondary"
                aria-label="Email for newsletter"
              />
              <button type="submit" className="px-4 py-2 bg-secondary text-white font-semibold rounded-r-md hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-secondary transition-colors">
                Sign Up
              </button>
            </form>
          </div>
        </div>

        <div className="mt-16 border-t border-dark pt-8 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} Stadi Research & Analytics. All Rights Reserved.</p>
          <div className="flex space-x-4 mt-4 sm:mt-0">
            <Link to="#" className="hover:text-secondary">Privacy Policy</Link>
            <Link to="#" className="hover:text-secondary">Terms of Use</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

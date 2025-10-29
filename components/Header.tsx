
import React, { useState, useEffect } from 'react';
import { NavLink as RouterNavLink, useLocation, Link } from 'react-router-dom';
import { NAV_LINKS } from '../constants';
import { Button } from './Button';
import { MenuIcon, XIcon } from './Icons';
import { Logo } from './Logo';

export const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  useEffect(() => {
    setIsOpen(false);
  }, [location]);

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white/80 shadow-md backdrop-blur-sm' : 'bg-transparent'}`}>
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex-shrink-0">
            <Logo />
          </div>
          <div className="hidden md:flex md:items-center md:space-x-8">
            {NAV_LINKS.map((link) => (
              <RouterNavLink
                key={link.name}
                to={link.path}
                className={({ isActive }) =>
                  `font-medium transition-colors hover:text-secondary ${
                    isActive ? 'text-secondary' : 'text-primary'
                  }`
                }
              >
                {link.name}
              </RouterNavLink>
            ))}
          </div>
          <div className="hidden md:block">
            <Link to="/contact">
                <Button variant="primary" className="px-5 py-2 text-sm">Book a Consultation</Button>
            </Link>
          </div>
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-primary hover:text-secondary focus:outline-none"
              aria-label="Toggle mobile menu"
            >
              {isOpen ? <XIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </nav>
      {/* Mobile Menu */}
      <div className={`md:hidden absolute w-full bg-white shadow-lg transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'} overflow-hidden`}>
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {NAV_LINKS.map((link) => (
              <RouterNavLink
                key={link.name}
                to={link.path}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md text-base font-medium transition-colors hover:bg-gray-light hover:text-secondary ${
                    isActive ? 'text-secondary bg-gray-light' : 'text-primary'
                  }`
                }
              >
                {link.name}
              </RouterNavLink>
            ))}
          </div>
          <div className="px-4 py-3">
            <Link to="/contact">
              <Button variant="primary" className="w-full">Book a Consultation</Button>
            </Link>
          </div>
      </div>
    </header>
  );
};
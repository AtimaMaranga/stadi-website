import React from 'react';
import { Link } from 'react-router-dom';
import { LOGO_URL } from '../constants';

export const Logo: React.FC = () => (
  <Link to="/" aria-label="Stadi Research & Analytics Home">
    <img src={LOGO_URL} alt="Stadi Research & Analytics Logo" className="h-12 w-auto" />
  </Link>
);


import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-[70vh] bg-gray-light">
      <div className="text-center p-8">
        <h1 className="text-8xl font-extrabold text-secondary">404</h1>
        <h2 className="mt-4 text-4xl font-bold font-heading text-primary">Page Not Found</h2>
        <p className="mt-4 text-lg text-gray-text max-w-md mx-auto">
          Oops! The page you are looking for does not exist. It might have been moved or deleted.
        </p>
        <div className="mt-8">
          <Link to="/">
            <Button variant="primary" className="text-lg">Go Back Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

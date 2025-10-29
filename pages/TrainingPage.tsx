import React from 'react';
import { TRAINING_COURSES_DATA } from '../constants';
import { Button } from '../components/Button';
import type { TrainingCourse } from '../types';

const TrainingCourseCard: React.FC<{ course: TrainingCourse }> = ({ course }) => (
  <div className="bg-white p-8 rounded-lg shadow-lift transition-shadow hover:shadow-xl flex flex-col h-full">
    <h2 className="text-2xl font-bold font-heading text-primary">{course.title}</h2>
    <p className="mt-4 text-gray-text flex-grow">{course.description}</p>
    <div className="mt-6">
      <div className="text-3xl font-bold text-secondary">{course.price}</div>
      <div className="mt-6">
        <Button variant="primary" className="w-full">View Details</Button>
      </div>
    </div>
  </div>
);

export const TrainingPage: React.FC = () => {
  return (
    <div className="bg-gray-light min-h-screen">
      <div className="bg-secondary text-white py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-extrabold font-heading">Professional Development Training</h1>
          <p className="mt-4 max-w-3xl mx-auto text-lg">
            Elevate your team's capabilities with our practical, expert-led courses. Designed for real-world application, our training is available in-person in Nairobi and live online for global teams.
          </p>
        </div>
      </div>

      <div className="py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {TRAINING_COURSES_DATA.map((course) => (
              <TrainingCourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

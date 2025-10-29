
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { SERVICES_DATA, TESTIMONIALS_DATA, CASE_STUDIES_DATA, HERO_SLIDES_DATA, WHY_US_DATA } from '../constants';
import { ChevronRightIcon, ChevronLeftIcon, WhatsAppIcon } from '../components/Icons';

const HeroSection: React.FC = () => {
    const [currentSlide, setCurrentSlide] = useState(0);
    const slides = HERO_SLIDES_DATA;

    const nextSlide = useCallback(() => {
        setCurrentSlide(prev => (prev === slides.length - 1 ? 0 : prev + 1));
    }, [slides.length]);

    const prevSlide = () => {
        setCurrentSlide(prev => (prev === 0 ? slides.length - 1 : prev - 1));
    };

    const goToSlide = (index: number) => {
        setCurrentSlide(index);
    };

    useEffect(() => {
        const timer = setInterval(nextSlide, 5000);
        return () => clearInterval(timer);
    }, [nextSlide]);

    return (
        <div className="relative w-full h-[70vh] md:h-[90vh] overflow-hidden bg-primary">
            {slides.map((slide, index) => (
                <div
                    key={slide.id}
                    className={`absolute inset-0 w-full h-full bg-cover bg-center transition-opacity duration-1000 ease-in-out ${index === currentSlide ? 'opacity-100' : 'opacity-0'}`}
                    style={{ backgroundImage: `url(${slide.imageUrl})` }}
                >
                    <div className="absolute inset-0 bg-black/60"></div>
                    <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col items-center justify-center text-center animate-fade-in">
                        <h1 className="text-4xl md:text-6xl font-extrabold text-white font-heading leading-tight max-w-4xl">
                           {slide.headline.map((part, i) => (
                                <span key={i} className={part.highlighted ? 'text-secondary' : ''}>
                                    {part.text}
                                </span>
                            ))}
                        </h1>
                        <p className="mt-6 max-w-2xl mx-auto text-lg md:text-xl text-gray-200">
                            {slide.subhead}
                        </p>
                        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Link to="/contact"><Button variant="primary" className="w-full sm:w-auto">Book a Free Consultation</Button></Link>
                            <Button variant="secondary" className="w-full sm:w-auto"><WhatsAppIcon className="inline-block mr-2" /> WhatsApp Us</Button>
                        </div>
                    </div>
                </div>
            ))}
            <button onClick={prevSlide} className="absolute top-1/2 left-4 -translate-y-1/2 bg-black/30 text-white p-2 rounded-full hover:bg-black/50 transition z-10" aria-label="Previous slide"><ChevronLeftIcon className="h-6 w-6" /></button>
            <button onClick={nextSlide} className="absolute top-1/2 right-4 -translate-y-1/2 bg-black/30 text-white p-2 rounded-full hover:bg-black/50 transition z-10" aria-label="Next slide"><ChevronRightIcon className="h-6 w-6" /></button>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-2 z-10">
                {slides.map((_, index) => (
                    <button key={index} onClick={() => goToSlide(index)} className={`w-3 h-3 rounded-full transition ${index === currentSlide ? 'bg-secondary' : 'bg-white/50 hover:bg-white/75'}`} aria-label={`Go to slide ${index + 1}`}></button>
                ))}
            </div>
        </div>
    );
};

const ClientsSection: React.FC = () => (
    <div className="py-16 bg-light">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-center text-sm font-bold text-gray-text uppercase tracking-widest">
                Trusted by industry leaders & innovators
            </h3>
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 items-center text-gray-500">
                <div className="text-center font-semibold text-lg grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all">HealthNow</div>
                <div className="text-center font-semibold text-lg grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all">PesaSmart</div>
                <div className="text-center font-semibold text-lg grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all">DevSolutions</div>
                <div className="text-center font-semibold text-lg grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all">Africa Innovates</div>
                <div className="text-center font-semibold text-lg grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all">Univ. of Nairobi</div>
            </div>
        </div>
    </div>
);

const ServicesSection: React.FC = () => (
    <div className="py-24 bg-gray-light">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
                <h2 className="text-3xl md:text-4xl font-bold text-primary font-heading">End-to-End Data Solutions</h2>
                <p className="mt-4 text-lg text-gray-text">From strategy and data collection to advanced analytics and capacity building, we provide a holistic suite of services to meet your organization's unique needs.</p>
            </div>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {SERVICES_DATA.slice(0, 6).map((service) => (
                    <div key={service.id} className="bg-white p-8 rounded-lg shadow-lift transition-shadow group flex flex-col animate-slide-up">
                        <div className="flex-shrink-0">
                            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-secondary/10 text-secondary">
                                {React.cloneElement(service.icon, { className: "h-8 w-8" })}
                            </div>
                            <h3 className="mt-6 text-xl font-bold font-heading text-primary">{service.title}</h3>
                        </div>
                        <p className="mt-2 text-gray-text flex-grow">{service.shortDescription}</p>
                        <Link to={`/services/${service.id}`} className="mt-6 font-semibold text-secondary flex items-center group-hover:underline">
                            Explore Service <ChevronRightIcon className="ml-1 h-4 w-4" />
                        </Link>
                    </div>
                ))}
            </div>
             <div className="text-center mt-16">
                <Link to="/services">
                    <Button variant="outline">View All Services</Button>
                </Link>
            </div>
        </div>
    </div>
);

const WhyChooseUsSection: React.FC = () => (
    <div className="py-24 bg-primary text-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
             <div className="text-center max-w-3xl mx-auto">
                <h2 className="text-3xl md:text-4xl font-bold font-heading">Your Strategic Data Partner</h2>
                <p className="mt-4 text-lg text-gray-300">We deliver more than just data. We provide clarity, strategic direction, and a commitment to your success.</p>
            </div>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-12">
                {WHY_US_DATA.map(item => (
                    <div key={item.title} className="text-center">
                        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-secondary mx-auto">
                            {React.cloneElement(item.icon, { className: "h-8 w-8 text-white" })}
                        </div>
                        <h3 className="mt-6 text-xl font-bold font-heading">{item.title}</h3>
                        <p className="mt-2 text-gray-300">{item.description}</p>
                    </div>
                ))}
            </div>
        </div>
    </div>
);


const TestimonialsSection: React.FC = () => (
    <div className="py-24 bg-gray-light">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-primary font-heading">What Our Partners Say</h2>
            <div className="mt-16 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {TESTIMONIALS_DATA.map((testimonial) => (
                    <div key={testimonial.author} className="bg-white p-8 rounded-lg text-left shadow-lift">
                        <p className="text-gray-text italic text-lg leading-relaxed">"{testimonial.quote}"</p>
                        <div className="mt-6 flex items-center">
                            <img src={testimonial.imageUrl} alt={testimonial.author} className="h-14 w-14 rounded-full object-cover" />
                            <div className="ml-4">
                                <p className="font-bold text-primary text-lg">{testimonial.author}</p>
                                <p className="text-sm text-secondary font-semibold">{testimonial.title}, {testimonial.company}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

const CaseStudySection: React.FC = () => {
    const featuredStudy = CASE_STUDIES_DATA[0];
    return (
        <div className="py-24 bg-white">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div className="relative">
                        <img src={featuredStudy.imageUrl} alt={featuredStudy.title} className="rounded-lg shadow-lift w-full h-full object-cover"/>
                    </div>
                    <div>
                        <span className="text-secondary font-semibold uppercase tracking-wider text-sm">Featured Case Study</span>
                        <h2 className="mt-4 text-3xl font-bold font-heading text-primary">{featuredStudy.title}</h2>
                        <p className="mt-4 text-lg text-gray-text leading-relaxed">{featuredStudy.challenge}</p>
                        <p className="mt-4 text-lg text-gray-text leading-relaxed"><strong>Result:</strong> {featuredStudy.results}</p>
                        <Link to="/case-studies" className="mt-8 inline-block">
                            <Button variant="primary">Explore Our Work</Button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

const CtaSection: React.FC = () => (
    <div className="bg-accent">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-primary font-heading">Ready to Unlock Your Data's Potential?</h2>
            <p className="mt-4 max-w-2xl mx-auto text-lg text-primary/80">
                Let's discuss how our expertise can help you achieve your goals. Schedule a complimentary consultation with our experts today.
            </p>
            <div className="mt-8">
                 <Link to="/contact"><Button variant="primary" className="text-lg">Schedule Your Free Consultation</Button></Link>
            </div>
        </div>
    </div>
);

export const HomePage: React.FC = () => {
  return (
    <>
      <HeroSection />
      <ClientsSection />
      <ServicesSection />
      <WhyChooseUsSection />
      <TestimonialsSection />
      <CaseStudySection />
      <CtaSection />
    </>
  );
};

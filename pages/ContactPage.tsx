
import React, { useState } from 'react';
import { Button } from '../components/Button';
import { SERVICES_DATA, FAQ_DATA } from '../constants';
import { WhatsAppIcon, ChevronDownIcon } from '../components/Icons';

const FaqItem: React.FC<{ item: typeof FAQ_DATA[0], isOpen: boolean, onToggle: () => void }> = ({ item, isOpen, onToggle }) => {
    return (
        <div className="border-b border-gray-200 py-4">
            <button
                className="w-full flex justify-between items-center text-left text-lg font-semibold text-primary focus:outline-none"
                onClick={onToggle}
            >
                <span>{item.question}</span>
                <ChevronDownIcon className={`w-6 h-6 transform transition-transform duration-300 ${isOpen ? 'rotate-180 text-secondary' : 'text-gray-400'}`} />
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 mt-4' : 'max-h-0'}`}>
                <p className="text-gray-text leading-relaxed">{item.answer}</p>
            </div>
        </div>
    );
};

export const ContactPage: React.FC = () => {
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const toggleFaq = (index: number) => {
        setOpenFaq(openFaq === index ? null : index);
    };

  return (
    <div className="bg-gray-light min-h-screen">
      <div className="bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
            <h1 className="text-4xl md:text-5xl font-extrabold font-heading text-primary">Contact Us</h1>
            <p className="mt-4 max-w-3xl mx-auto text-xl text-gray-text">
                Have a project in mind, a question about our services, or want to explore a partnership? We're here to help.
            </p>
        </div>
      </div>

       <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-16">
          <div className="lg:col-span-3 bg-white p-8 rounded-lg shadow-lift">
            <h2 className="text-3xl font-bold font-heading text-primary">Send a Message</h2>
            <form className="mt-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-text">Full Name</label>
                  <input type="text" id="name" name="name" required className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-secondary focus:border-secondary"/>
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-text">Email Address</label>
                  <input type="email" id="email" name="email" required className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-secondary focus:border-secondary"/>
                </div>
              </div>
              <div>
                <label htmlFor="service" className="block text-sm font-medium text-gray-text">Service of Interest</label>
                <select id="service" name="service" className="mt-1 block w-full px-4 py-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-secondary focus:border-secondary">
                  <option>Select a service (optional)</option>
                  {SERVICES_DATA.map(s => <option key={s.id}>{s.title}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-text">Your Message</label>
                <textarea id="message" name="message" rows={5} required className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-secondary focus:border-secondary"></textarea>
              </div>
              <div>
                <Button type="submit" variant="primary" className="w-full text-lg py-4">Submit Form</Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-8">
            <div className="bg-primary text-white p-8 rounded-lg shadow-lift">
                <h3 className="text-2xl font-bold font-heading">Contact Details</h3>
                <div className="mt-6 space-y-4 text-gray-300">
                    <p><strong>Email:</strong> <a href="mailto:contact@stadi.co.ke" className="text-secondary hover:underline">contact@stadi.co.ke</a></p>
                    <p><strong>Phone:</strong> <a href="tel:+254700000000" className="text-secondary hover:underline">+254 700 000 000</a></p>
                    <p><strong>Location:</strong> Nairobi, Kenya</p>
                </div>
                 <a href="#" className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-green-500 text-white font-semibold rounded-md hover:bg-green-600 transition shadow-md">
                    <WhatsAppIcon className="w-5 h-5" />
                    Chat on WhatsApp
                </a>
            </div>
             <div className="bg-white h-64 rounded-lg shadow-lift flex items-center justify-center text-gray-text">
                [Google Maps Embed]
            </div>
          </div>
        </div>
       </div>

       <div className="bg-white py-24">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
                <div className="text-center">
                    <h2 className="text-3xl font-bold font-heading text-primary">Frequently Asked Questions</h2>
                </div>
                <div className="mt-12">
                    {FAQ_DATA.map((faq, index) => (
                        <FaqItem 
                            key={index}
                            item={faq}
                            isOpen={openFaq === index}
                            onToggle={() => toggleFaq(index)}
                        />
                    ))}
                </div>
            </div>
       </div>
    </div>
  );
};

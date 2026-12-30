import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { servicesData } from '../../data/services';
import { 
  Compass, 
  Layers, 
  Hammer, 
  Shield, 
  ArrowRight
} from 'lucide-react';

const icons = {
  Compass,
  Layers,
  Hammer,
  Shield
};

export function ServicesDropdown({ onClose }) {
  const [activeService, setActiveService] = useState(servicesData[0]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="absolute top-full left-1/2 -translate-x-1/2 pt-3 z-50 pointer-events-auto"
    >
      <div className="w-[460px] bg-earth-50/95 backdrop-blur-2xl rounded-2xl p-5 shadow-[0_25px_60px_-15px_rgba(47,31,19,0.22)] border border-earth-300/60 transition-all">
        
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-earth-200/70">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-clay animate-pulse" />
            <span className="text-[11px] uppercase tracking-widest font-mono font-semibold text-clay">
              Architectural Disciplines & Practices
            </span>
          </div>
          <span className="text-[11px] font-sans text-earth-600 font-light">
            Auroville • Ecological Master Building
          </span>
        </div>

        {/* Services List */}
        <div className="space-y-1.5">
            {servicesData.map((service) => {
              const IconComp = icons[service.icon] || Compass;
              const isSelected = activeService.id === service.id;

              return (
                <Link
                  key={service.id}
                  to={`/services/${service.slug}`}
                  onClick={onClose}
                  onMouseEnter={() => setActiveService(service)}
                  className={`group flex items-start gap-3 p-2.5 rounded-xl border transition-all duration-200 ${
                    isSelected
                      ? 'bg-white shadow-sm border-earth-300/80'
                      : 'hover:bg-white/70 border-transparent'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg transition-colors shrink-0 mt-0.5 ${
                      isSelected
                        ? 'bg-clay text-white shadow-sm'
                        : 'bg-earth-200/60 text-earth-800 group-hover:bg-clay group-hover:text-white'
                    }`}
                  >
                    <IconComp size={16} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4
                        className={`font-heading text-[16px] font-semibold leading-snug transition-colors ${
                          isSelected
                            ? 'text-clay'
                            : 'text-earth-900 group-hover:text-clay'
                        }`}
                      >
                        {service.title}
                      </h4>
                      <ArrowRight
                        size={13}
                        className={`text-clay transition-all duration-200 ${
                          isSelected
                            ? 'opacity-100 translate-x-0'
                            : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                        }`}
                      />
                    </div>
                    <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5 font-light">
                      {service.shortDesc}
                    </p>
                  </div>
                </Link>
              );
            })}
        </div>

        {/* Footer Bar */}
        <div className="mt-3.5 pt-3 border-t border-earth-200/70 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-stone-500 font-mono text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-sage" />
            <span>Zero-Carbon & Bioclimatic Architectural Unit</span>
          </div>
          <Link
            to="/services/architecture"
            onClick={onClose}
            className="text-clay font-medium hover:text-earth-900 transition-colors flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider"
          >
            <span>All Services</span>
            <ArrowRight size={12} />
          </Link>
        </div>

      </div>
    </motion.div>
  );
}

export default ServicesDropdown;

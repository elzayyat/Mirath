import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import heroPattern from '@/assets/hero-pattern.jpg';

// Ensure asset aliasing is resolved in tsconfig.json

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroPattern})` }}
      />
      <div className="absolute inset-0 bg-emerald-dark/80" />
      <div className="absolute inset-0 geometric-bg" />

      <div className="relative z-10 container mx-auto px-6 text-center">
        <p className="font-arabic text-gold text-2xl md:text-3xl mb-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
        </p>
        <h1 className="font-arabic text-4xl md:text-6xl lg:text-7xl font-bold mb-6 animate-fade-in text-primary-foreground" style={{ animationDelay: '0.2s' }}>
          Mirath
          <span className="block text-gold text-xl md:text-2xl mt-2 font-normal">ميراث</span>
        </h1>
        <p className="text-lg md:text-xl max-w-2xl mx-auto mb-4 text-primary-foreground/80 animate-fade-in font-sans" style={{ animationDelay: '0.3s' }}>
          Islamic Inheritance Calculator
        </p>
        <p className="text-sm md:text-base max-w-xl mx-auto mb-10 text-primary-foreground/60 animate-fade-in font-sans" style={{ animationDelay: '0.4s' }}>
          Accurate Sharia-compliant inheritance distribution based on the Holy Quran and Sunnah. Supporting all four Sunni madhabs.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <Button
            size="lg"
            className="gold-gradient text-emerald-dark font-semibold text-base px-8 py-6 hover:opacity-90 transition-opacity"
            onClick={() => navigate('/calculator')}
          >
            Start Calculation
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-gold/40 text-gold hover:bg-gold/10 text-base px-8 py-6"
            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Learn More
          </Button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

export default HeroSection;

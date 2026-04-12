import { BookOpen, FileText, Scale, Shield, type LucideIcon } from 'lucide-react';

const features: Array<{
  icon: LucideIcon;
  title: string;
  titleAr: string;
  description: string;
}> = [
  {
    icon: BookOpen,
    title: 'Precise Calculations',
    titleAr: 'حسابات دقيقة',
    description: 'Automated Faraidh calculations implementing fixed shares, Asaba, Hajb, Awl, and Radd rules.',
  },
  {
    icon: Scale,
    title: 'Multi-Madhab Support',
    titleAr: 'دعم المذاهب',
    description: 'Supporting Hanafi, Shafi\'i, Maliki, and Hanbali schools of jurisprudence.',
  },
  {
    icon: FileText,
    title: 'Quranic References',
    titleAr: 'المراجع القرآنية',
    description: 'Every calculation backed by references from Surah An-Nisa and authenticated Hadith.',
  },
  {
    icon: Shield,
    title: 'Sharia Compliant',
    titleAr: 'متوافق مع الشريعة',
    description: 'Calculations strictly adhering to Islamic jurisprudence with complete deduction order.',
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 px-6">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="font-arabic text-3xl md:text-4xl font-bold text-foreground mb-3">
            Why Mirath?
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Combining centuries of Islamic jurisprudence with modern technology
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, i) => (
            <div
              key={feature.title}
              className="group p-6 rounded-lg bg-card border border-border hover:border-accent/50 hover:shadow-lg transition-all duration-300 animate-fade-in"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="w-12 h-12 rounded-lg emerald-gradient flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <feature.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="font-arabic text-xl font-bold text-foreground mb-1">{feature.title}</h3>
              <p className="font-arabic text-sm text-gold mb-2">{feature.titleAr}</p>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;

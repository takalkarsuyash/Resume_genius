import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Search, MessageSquare, Sparkles, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import AdUnit from '@/components/AdUnit';

function Home() {
  const features = [
    {
      icon: FileText,
      title: 'AI Resume Builder',
      description: 'Create professional, ATS-friendly resumes with AI assistance',
      link: '/resume-builder',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      icon: Search,
      title: 'Real-Time Job Search',
      description: 'Find the latest job opportunities from thousands of sources',
      link: '/job-search',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      icon: Briefcase,
      title: 'Cover Letter Generator',
      description: 'Generate personalized cover letters tailored to each job',
      link: '/cover-letter',
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      icon: MessageSquare,
      title: 'Resume Analyzer',
      description: 'Get expert feedback and suggestions to improve your resume',
      link: '/resume-analyzer',
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ];

  const benefits = [
    'AI-powered resume creation and optimization',
    'Real-time job search across multiple platforms',
    'Personalized cover letters for each application',
    'Expert resume analysis and feedback',
    '24/7 AI career advisor chatbot',
    'ATS-friendly formatting',
  ];

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6" data-testid="hero-title">
              Your AI-Powered Career Assistant
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100" data-testid="hero-subtitle">
              Build perfect resumes, find jobs, and ace your applications with AI
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/resume-builder">
                <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100" data-testid="cta-resume-builder">
                  <FileText className="mr-2 h-5 w-5" />
                  Start Building Resume
                </Button>
              </Link>
              <Link to="/job-search">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10" data-testid="cta-job-search">
                  <Search className="mr-2 h-5 w-5" />
                  Search Jobs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4" data-testid="features-title">Everything You Need to Land Your Dream Job</h2>
          <p className="text-lg text-gray-600">Powered by cutting-edge AI technology</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Link to={feature.link} key={index} data-testid={`feature-card-${index}`}>
                <Card className="hover:shadow-lg transition-shadow h-full cursor-pointer">
                  <CardHeader>
                    <div className={`${feature.bgColor} ${feature.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
        
        {/* AdSense Unit */}
        <AdUnit />
      </div>

      {/* Benefits Section */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose Resume Genius?</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start space-x-3" data-testid={`benefit-${index}`}>
                <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0" />
                <span className="text-gray-700">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Take Your Career to the Next Level?</h2>
          <p className="text-xl mb-8 text-blue-100">Start using Resume Genius today and land your dream job faster</p>
          <Link to="/resume-builder">
            <Button size="lg" className="bg-white text-purple-600 hover:bg-gray-100" data-testid="cta-get-started">
              <Sparkles className="mr-2 h-5 w-5" />
              Get Started Now
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Home;

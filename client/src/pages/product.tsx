import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Brain, 
  Calendar, 
  Search, 
  BarChart3, 
  Shield, 
  Users, 
  Video, 
  FileText, 
  Mail, 
  CheckCircle, 
  Target, 
  Globe, 
  Clock,
  Zap,
  TrendingUp,
  MessageSquare,
  Settings,
  Database,
  Lock,
  Star,
  ArrowRight,
  Sparkles
} from "lucide-react";
import { Link } from "wouter";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function Product() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const aiFeatures = [
    {
      icon: <FileText className="h-6 w-6" />,
      title: t('product.features.transcription.title'),
      description: t('product.features.transcription.description'),
      category: 'AI Intelligence'
    },
    {
      icon: <Brain className="h-6 w-6" />,
      title: t('product.features.aiSummary.title'),
      description: t('product.features.aiSummary.description'),
      category: 'AI Intelligence'
    },
    {
      icon: <Search className="h-6 w-6" />,
      title: t('product.features.searchCopilot.title'),
      description: t('product.features.searchCopilot.description'),
      category: 'AI Intelligence'
    },
    {
      icon: <Target className="h-6 w-6" />,
      title: t('product.features.recommendations.title'),
      description: t('product.features.recommendations.description'),
      category: 'AI Intelligence'
    },
    {
      icon: <Mail className="h-6 w-6" />,
      title: t('product.features.emailIntelligence.title'),
      description: t('product.features.emailIntelligence.description'),
      category: 'AI Intelligence'
    },
    {
      icon: <CheckCircle className="h-6 w-6" />,
      title: t('product.features.preparationChecklist.title'),
      description: t('product.features.preparationChecklist.description'),
      category: 'AI Intelligence'
    }
  ];

  const coreFeatures = [
    {
      icon: <Calendar className="h-6 w-6" />,
      title: t('product.features.smartScheduling.title'),
      description: t('product.features.smartScheduling.description'),
      category: 'Core Platform'
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: t('product.features.clientManagement.title'),
      description: t('product.features.clientManagement.description'),
      category: 'Core Platform'
    },
    {
      icon: <Video className="h-6 w-6" />,
      title: t('product.features.videoConferencing.title'),
      description: t('product.features.videoConferencing.description'),
      category: 'Core Platform'
    },
    {
      icon: <BarChart3 className="h-6 w-6" />,
      title: t('product.features.analytics.title'),
      description: t('product.features.analytics.description'),
      category: 'Analytics'
    }
  ];

  const enterpriseFeatures = [
    {
      icon: <Shield className="h-6 w-6" />,
      title: t('product.features.enterpriseSecurity.title'),
      description: t('product.features.enterpriseSecurity.description'),
      category: 'Enterprise'
    },
    {
      icon: <Globe className="h-6 w-6" />,
      title: t('product.features.multiLanguage.title'),
      description: t('product.features.multiLanguage.description'),
      category: 'Enterprise'
    },
    {
      icon: <Database className="h-6 w-6" />,
      title: t('product.features.dataManagement.title'),
      description: t('product.features.dataManagement.description'),
      category: 'Enterprise'
    },
    {
      icon: <MessageSquare className="h-6 w-6" />,
      title: t('product.features.aiAssistant.title'),
      description: t('product.features.aiAssistant.description'),
      category: 'Enterprise'
    }
  ];

  const allFeatures = [...aiFeatures, ...coreFeatures, ...enterpriseFeatures];
  const featuresByCategory = allFeatures.reduce((acc, feature) => {
    if (!acc[feature.category]) {
      acc[feature.category] = [];
    }
    acc[feature.category].push(feature);
    return acc;
  }, {} as Record<string, typeof allFeatures>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(120,119,198,0.3),transparent_50%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,106,173,0.2),transparent_50%)]"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full filter blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/20 rounded-full filter blur-3xl"></div>
      
      {/* Navigation Header */}
      <nav className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex justify-between items-center">
          <Link href="/">
            <div className="flex items-center space-x-3 cursor-pointer group">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg relative">
                <div className="grid grid-cols-2 gap-0.5">
                  <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                  <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                  <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                  <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                </div>
                <svg className="absolute w-5 h-5" viewBox="0 0 20 20">
                  <path d="M5 5 L15 15 M15 5 L5 15" stroke="white" strokeWidth="1.5" opacity="0.7"/>
                  <path d="M5 5 L15 5 M5 15 L15 15" stroke="white" strokeWidth="1" opacity="0.5"/>
                </svg>
              </div>
              <span className="text-2xl font-bold group-hover:text-purple-200 transition-colors">Xilo</span>
            </div>
          </Link>
          <div className="flex items-center space-x-6">
            <LanguageSwitcher />
            <Link href="/">
              <Button 
                variant="ghost"
                className="text-white hover:text-purple-200 transition-colors"
                data-testid="nav-home"
              >
                Home
              </Button>
            </Link>
            <Button 
              onClick={() => window.location.href = '/product'}
              variant="ghost"
              className="text-purple-200 hover:text-white transition-colors"
              data-testid="nav-product"
            >
              Product
            </Button>
            <Link href="/use-cases">
              <Button 
                variant="ghost"
                className="text-white hover:text-purple-200 transition-colors"
                data-testid="nav-usecases"
              >
                Use Cases
              </Button>
            </Link>
            <Link href="/pricing">
              <Button 
                variant="ghost"
                className="text-white hover:text-purple-200 transition-colors"
                data-testid="nav-pricing"
              >
                {t('product.hero.viewPricing')}
              </Button>
            </Link>
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button 
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg"
                  data-testid="nav-dashboard"
                >
                  {t('product.hero.goToDashboard')}
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button 
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg"
                  data-testid="nav-login"
                >
                  {t('product.hero.getStarted')}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </nav>
      
      {/* Hero Section */}
      <div className="relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-8 py-4 mb-8">
              <Sparkles className="w-5 h-5 text-purple-300" />
              <span className="text-lg font-semibold bg-gradient-to-r from-purple-200 to-blue-200 bg-clip-text text-transparent">
                {t('product.hero.badge')}
              </span>
            </div>
            <h1 className="text-6xl lg:text-8xl font-extrabold mb-8 leading-tight">
              <span className="bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
                {t('product.hero.title')}
              </span>
            </h1>
            <p className="text-2xl lg:text-3xl text-slate-300 mb-6 max-w-4xl mx-auto leading-relaxed font-light">
              {t('product.hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center mt-12">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105 hover:-translate-y-1" data-testid="button-go-dashboard">
                    <Calendar className="h-6 w-6 mr-3" />
                    {t('product.hero.goToDashboard')}
                    <ArrowRight className="h-6 w-6 ml-3" />
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105 hover:-translate-y-1" data-testid="button-get-started">
                    <Zap className="h-6 w-6 mr-3" />
                    {t('product.hero.getStarted')}
                    <ArrowRight className="h-6 w-6 ml-3" />
                  </Button>
                </Link>
              )}
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="border-2 border-purple-400/50 text-purple-200 hover:bg-purple-500/20 backdrop-blur-sm px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300" data-testid="button-view-pricing">
                  {t('product.hero.viewPricing')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* AI Intelligence Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3 mb-8">
            <Brain className="w-5 h-5 text-purple-300" />
            <span className="text-sm font-medium text-purple-200">AI INTELLIGENCE</span>
          </div>
          <h2 className="text-5xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-6">
            {t('product.features.title')}
          </h2>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto">
            {t('product.features.subtitle')}
          </p>
        </div>

        {/* AI Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24">
          {aiFeatures.map((feature, index) => (
            <Card key={index} className="group bg-gradient-to-br from-slate-800/50 to-purple-900/30 backdrop-blur-sm border border-purple-500/20 hover:border-purple-400/40 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-500/20">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-purple-400/30 group-hover:scale-110 transition-all duration-300">
                    <div className="text-purple-300 group-hover:text-purple-200 transition-colors">
                      {feature.icon}
                    </div>
                  </div>
                  <CardTitle className="text-xl text-white group-hover:text-purple-200 transition-colors">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-300 leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Core Platform Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-blue-500/30 rounded-full px-6 py-3 mb-8">
            <Settings className="w-5 h-5 text-blue-300" />
            <span className="text-sm font-medium text-blue-200">CORE PLATFORM</span>
          </div>
          <h3 className="text-4xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent mb-4">
            Complete Meeting Management
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
          {coreFeatures.map((feature, index) => (
            <Card key={index} className="group bg-gradient-to-br from-slate-800/50 to-blue-900/30 backdrop-blur-sm border border-blue-500/20 hover:border-blue-400/40 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-blue-500/20">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-blue-400/30 group-hover:scale-110 transition-all duration-300">
                    <div className="text-blue-300 group-hover:text-blue-200 transition-colors">
                      {feature.icon}
                    </div>
                  </div>
                  <CardTitle className="text-xl text-white group-hover:text-blue-200 transition-colors">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-300 leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Enterprise Security Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-500/30 rounded-full px-6 py-3 mb-8">
            <Shield className="w-5 h-5 text-green-300" />
            <span className="text-sm font-medium text-green-200">ENTERPRISE SECURITY</span>
          </div>
          <h3 className="text-4xl font-bold bg-gradient-to-r from-white to-green-200 bg-clip-text text-transparent mb-4">
            Bank-Level Security & Compliance
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
          {enterpriseFeatures.map((feature, index) => (
            <Card key={index} className="group bg-gradient-to-br from-slate-800/50 to-green-900/30 backdrop-blur-sm border border-green-500/20 hover:border-green-400/40 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-green-500/20">
              <CardHeader className="pb-4">
                <div className="text-center mb-4">
                  <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-400/30 group-hover:scale-110 transition-all duration-300 mb-4">
                    <div className="text-green-300 group-hover:text-green-200 transition-colors">
                      {feature.icon}
                    </div>
                  </div>
                  <CardTitle className="text-lg text-white group-hover:text-green-200 transition-colors">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-slate-300 text-sm leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Key Benefits Section */}
      <div className="relative py-32 bg-gradient-to-br from-slate-800/50 to-purple-800/30 backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.1),transparent_70%)]"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-sm border border-orange-500/30 rounded-full px-6 py-3 mb-8">
              <Star className="w-5 h-5 text-orange-300" />
              <span className="text-sm font-medium text-orange-200">PREMIUM BENEFITS</span>
            </div>
            <h2 className="text-5xl font-bold bg-gradient-to-r from-white to-orange-200 bg-clip-text text-transparent mb-6">
              {t('product.benefits.title')}
            </h2>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              {t('product.benefits.subtitle')}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="group text-center transform hover:scale-105 transition-all duration-300">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-2xl">
                  <TrendingUp className="h-12 w-12" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-blue-200 transition-colors">{t('product.benefits.productivity.title')}</h3>
              <p className="text-slate-300 text-lg leading-relaxed">{t('product.benefits.productivity.description')}</p>
            </div>
            
            <div className="group text-center transform hover:scale-105 transition-all duration-300">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl">
                  <Brain className="h-12 w-12" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-purple-200 transition-colors">{t('product.benefits.intelligence.title')}</h3>
              <p className="text-slate-300 text-lg leading-relaxed">{t('product.benefits.intelligence.description')}</p>
            </div>
            
            <div className="group text-center transform hover:scale-105 transition-all duration-300">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 rounded-3xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-2xl">
                  <Shield className="h-12 w-12" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-green-200 transition-colors">{t('product.benefits.security.title')}</h3>
              <p className="text-slate-300 text-lg leading-relaxed">{t('product.benefits.security.description')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Excellence Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 backdrop-blur-sm border border-cyan-500/30 rounded-full px-6 py-3 mb-8">
            <Database className="w-5 h-5 text-cyan-300" />
            <span className="text-sm font-medium text-cyan-200">TECHNICAL EXCELLENCE</span>
          </div>
          <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent mb-6">
            {t('product.technical.title')}
          </h2>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto">
            {t('product.technical.subtitle')}
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <Card className="group bg-gradient-to-br from-slate-800/60 to-blue-900/40 backdrop-blur-sm border border-blue-500/20 hover:border-blue-400/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/20">
            <CardContent className="text-center pt-8 pb-6">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-blue-400/30 group-hover:scale-110 transition-all duration-300 mb-6">
                <Database className="h-8 w-8 text-blue-300 group-hover:text-blue-200 transition-colors" />
              </div>
              <h4 className="font-bold text-lg text-white mb-3 group-hover:text-blue-200 transition-colors">{t('product.technical.database.title')}</h4>
              <p className="text-slate-300 text-sm leading-relaxed">{t('product.technical.database.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="group bg-gradient-to-br from-slate-800/60 to-purple-900/40 backdrop-blur-sm border border-purple-500/20 hover:border-purple-400/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/20">
            <CardContent className="text-center pt-8 pb-6">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-400/30 group-hover:scale-110 transition-all duration-300 mb-6">
                <Brain className="h-8 w-8 text-purple-300 group-hover:text-purple-200 transition-colors" />
              </div>
              <h4 className="font-bold text-lg text-white mb-3 group-hover:text-purple-200 transition-colors">{t('product.technical.ai.title')}</h4>
              <p className="text-slate-300 text-sm leading-relaxed">{t('product.technical.ai.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="group bg-gradient-to-br from-slate-800/60 to-green-900/40 backdrop-blur-sm border border-green-500/20 hover:border-green-400/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-green-500/20">
            <CardContent className="text-center pt-8 pb-6">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-400/30 group-hover:scale-110 transition-all duration-300 mb-6">
                <Shield className="h-8 w-8 text-green-300 group-hover:text-green-200 transition-colors" />
              </div>
              <h4 className="font-bold text-lg text-white mb-3 group-hover:text-green-200 transition-colors">{t('product.technical.security.title')}</h4>
              <p className="text-slate-300 text-sm leading-relaxed">{t('product.technical.security.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="group bg-gradient-to-br from-slate-800/60 to-orange-900/40 backdrop-blur-sm border border-orange-500/20 hover:border-orange-400/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/20">
            <CardContent className="text-center pt-8 pb-6">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-orange-500/20 to-red-500/20 backdrop-blur-sm border border-orange-400/30 group-hover:scale-110 transition-all duration-300 mb-6">
                <Globe className="h-8 w-8 text-orange-300 group-hover:text-orange-200 transition-colors" />
              </div>
              <h4 className="font-bold text-lg text-white mb-3 group-hover:text-orange-200 transition-colors">{t('product.technical.platform.title')}</h4>
              <p className="text-slate-300 text-sm leading-relaxed">{t('product.technical.platform.description')}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Use Cases Section */}
      <div className="relative py-32 bg-gradient-to-br from-indigo-900/30 to-slate-800/50 backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,rgba(99,102,241,0.1),transparent_70%)]"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 backdrop-blur-sm border border-indigo-500/30 rounded-full px-6 py-3 mb-8">
              <Target className="w-5 h-5 text-indigo-300" />
              <span className="text-sm font-medium text-indigo-200">USE CASES</span>
            </div>
            <h2 className="text-5xl font-bold bg-gradient-to-r from-white to-indigo-200 bg-clip-text text-transparent mb-6">
              {t('product.useCases.title')}
            </h2>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              {t('product.useCases.subtitle')}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <Card className="group bg-gradient-to-br from-slate-800/70 to-blue-900/50 backdrop-blur-sm border border-blue-500/30 hover:border-blue-400/50 transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl hover:shadow-blue-500/25">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-blue-400/30 group-hover:scale-110 transition-all duration-300">
                    <TrendingUp className="h-8 w-8 text-blue-300 group-hover:text-blue-200 transition-colors" />
                  </div>
                  <CardTitle className="text-2xl text-white group-hover:text-blue-200 transition-colors">{t('product.useCases.startup.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-300 text-lg mb-6 leading-relaxed">{t('product.useCases.startup.description')}</p>
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.startup.feature1')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.startup.feature2')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.startup.feature3')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="group bg-gradient-to-br from-slate-800/70 to-purple-900/50 backdrop-blur-sm border border-purple-500/30 hover:border-purple-400/50 transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl hover:shadow-purple-500/25">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-400/30 group-hover:scale-110 transition-all duration-300">
                    <Users className="h-8 w-8 text-purple-300 group-hover:text-purple-200 transition-colors" />
                  </div>
                  <CardTitle className="text-2xl text-white group-hover:text-purple-200 transition-colors">{t('product.useCases.consultant.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-300 text-lg mb-6 leading-relaxed">{t('product.useCases.consultant.description')}</p>
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.consultant.feature1')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.consultant.feature2')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.consultant.feature3')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="group bg-gradient-to-br from-slate-800/70 to-green-900/50 backdrop-blur-sm border border-green-500/30 hover:border-green-400/50 transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl hover:shadow-green-500/25">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-400/30 group-hover:scale-110 transition-all duration-300">
                    <Target className="h-8 w-8 text-green-300 group-hover:text-green-200 transition-colors" />
                  </div>
                  <CardTitle className="text-2xl text-white group-hover:text-green-200 transition-colors">{t('product.useCases.enterprise.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-300 text-lg mb-6 leading-relaxed">{t('product.useCases.enterprise.description')}</p>
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.enterprise.feature1')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.enterprise.feature2')}</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-slate-300">{t('product.useCases.enterprise.feature3')}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Final CTA Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 mb-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 p-1">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-blue-500/20 backdrop-blur-sm"></div>
          <div className="relative bg-gradient-to-br from-slate-900/90 to-purple-900/90 backdrop-blur-sm rounded-3xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full filter blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full filter blur-2xl"></div>
            <div className="relative z-10 text-center py-20 px-8">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3 mb-8">
                <Sparkles className="w-5 h-5 text-purple-300" />
                <span className="text-sm font-medium text-purple-200">GET STARTED TODAY</span>
              </div>
              <h2 className="text-5xl lg:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-purple-100 to-blue-100 bg-clip-text text-transparent">
                {t('product.cta.title')}
              </h2>
              <p className="text-2xl text-slate-300 mb-12 max-w-3xl mx-auto font-light leading-relaxed">
                {t('product.cta.subtitle')}
              </p>
              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                {isAuthenticated ? (
                  <Link href="/dashboard">
                    <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105 hover:-translate-y-1" data-testid="button-dashboard-cta">
                      <Calendar className="h-6 w-6 mr-3" />
                      {t('product.cta.goToDashboard')}
                      <ArrowRight className="h-6 w-6 ml-3" />
                    </Button>
                  </Link>
                ) : (
                  <Link href="/login">
                    <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105 hover:-translate-y-1" data-testid="button-start-free-cta">
                      <Zap className="h-6 w-6 mr-3" />
                      {t('product.cta.startFree')}
                      <ArrowRight className="h-6 w-6 ml-3" />
                    </Button>
                  </Link>
                )}
                <Link href="/pricing">
                  <Button size="lg" variant="outline" className="border-2 border-purple-400/50 text-purple-200 hover:bg-purple-500/20 backdrop-blur-sm px-12 py-6 rounded-2xl font-semibold text-xl transition-all duration-300" data-testid="button-pricing-cta">
                    {t('product.cta.viewPricing')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-purple-500/20 bg-gradient-to-r from-slate-900/80 to-purple-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <p className="text-slate-400 text-sm">
              © 2025 Nexsys IA Consulting. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
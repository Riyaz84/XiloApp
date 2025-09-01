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
  Lock
} from "lucide-react";
import { Link } from "wouter";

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <Badge className="mb-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
              <Zap className="h-3 w-3 mr-1" />
              {t('product.hero.badge')}
            </Badge>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
              {t('product.hero.title')}
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
              {t('product.hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700" data-testid="button-go-dashboard">
                    <Calendar className="h-5 w-5 mr-2" />
                    {t('product.hero.goToDashboard')}
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700" data-testid="button-get-started">
                    <Zap className="h-5 w-5 mr-2" />
                    {t('product.hero.getStarted')}
                  </Button>
                </Link>
              )}
              <Link href="/pricing">
                <Button size="lg" variant="outline" data-testid="button-view-pricing">
                  {t('product.hero.viewPricing')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Overview */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            {t('product.features.title')}
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('product.features.subtitle')}
          </p>
        </div>

        {/* Feature Categories */}
        <div className="space-y-16">
          {Object.entries(featuresByCategory).map(([category, features]) => (
            <div key={category}>
              <div className="flex items-center mb-8">
                <div className="flex items-center gap-2">
                  {category === 'AI Intelligence' && <Brain className="h-6 w-6 text-purple-600" />}
                  {category === 'Core Platform' && <Settings className="h-6 w-6 text-blue-600" />}
                  {category === 'Analytics' && <TrendingUp className="h-6 w-6 text-green-600" />}
                  {category === 'Enterprise' && <Lock className="h-6 w-6 text-orange-600" />}
                  <h3 className="text-2xl font-bold text-foreground">{category}</h3>
                </div>
                <div className="flex-1 ml-4">
                  <Separator />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {features.map((feature, index) => (
                  <Card key={index} className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/20 dark:to-purple-900/20 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                          {feature.icon}
                        </div>
                        <CardTitle className="text-lg">{feature.title}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Key Benefits Section */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/10 dark:to-purple-900/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              {t('product.benefits.title')}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t('product.benefits.subtitle')}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white mb-4">
                <TrendingUp className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{t('product.benefits.productivity.title')}</h3>
              <p className="text-muted-foreground">{t('product.benefits.productivity.description')}</p>
            </div>
            
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-green-600 to-blue-600 text-white mb-4">
                <Brain className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{t('product.benefits.intelligence.title')}</h3>
              <p className="text-muted-foreground">{t('product.benefits.intelligence.description')}</p>
            </div>
            
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 text-white mb-4">
                <Shield className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{t('product.benefits.security.title')}</h3>
              <p className="text-muted-foreground">{t('product.benefits.security.description')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            {t('product.technical.title')}
          </h2>
          <p className="text-lg text-muted-foreground">
            {t('product.technical.subtitle')}
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="text-center">
            <CardContent className="pt-6">
              <Database className="h-8 w-8 mx-auto mb-3 text-blue-600" />
              <h4 className="font-semibold mb-2">{t('product.technical.database.title')}</h4>
              <p className="text-sm text-muted-foreground">{t('product.technical.database.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Brain className="h-8 w-8 mx-auto mb-3 text-purple-600" />
              <h4 className="font-semibold mb-2">{t('product.technical.ai.title')}</h4>
              <p className="text-sm text-muted-foreground">{t('product.technical.ai.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Shield className="h-8 w-8 mx-auto mb-3 text-green-600" />
              <h4 className="font-semibold mb-2">{t('product.technical.security.title')}</h4>
              <p className="text-sm text-muted-foreground">{t('product.technical.security.description')}</p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Globe className="h-8 w-8 mx-auto mb-3 text-orange-600" />
              <h4 className="font-semibold mb-2">{t('product.technical.platform.title')}</h4>
              <p className="text-sm text-muted-foreground">{t('product.technical.platform.description')}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Use Cases Section */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              {t('product.useCases.title')}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t('product.useCases.subtitle')}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <CardTitle>{t('product.useCases.startup.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">{t('product.useCases.startup.description')}</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.startup.feature1')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.startup.feature2')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.startup.feature3')}
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/20 text-purple-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <CardTitle>{t('product.useCases.consultant.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">{t('product.useCases.consultant.description')}</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.consultant.feature1')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.consultant.feature2')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.consultant.feature3')}
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20 text-green-600">
                    <Target className="h-6 w-6" />
                  </div>
                  <CardTitle>{t('product.useCases.enterprise.title')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">{t('product.useCases.enterprise.description')}</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.enterprise.feature1')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.enterprise.feature2')}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t('product.useCases.enterprise.feature3')}
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <CardContent className="text-center py-12">
            <h2 className="text-3xl font-bold mb-4">
              {t('product.cta.title')}
            </h2>
            <p className="text-xl mb-8 text-blue-100">
              {t('product.cta.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" variant="secondary" data-testid="button-dashboard-cta">
                    <Calendar className="h-5 w-5 mr-2" />
                    {t('product.cta.goToDashboard')}
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button size="lg" variant="secondary" data-testid="button-start-free-cta">
                    <Zap className="h-5 w-5 mr-2" />
                    {t('product.cta.startFree')}
                  </Button>
                </Link>
              )}
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-blue-600" data-testid="button-pricing-cta">
                  {t('product.cta.viewPricing')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
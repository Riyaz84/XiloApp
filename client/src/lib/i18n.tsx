import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Language = 'en' | 'fr';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const translations = {
  en: {
    // Navigation
    "nav.pricing": "Pricing",
    "nav.dashboard": "Dashboard", 
    "nav.signin": "Sign In",
    "nav.signout": "Sign Out",
    "nav.welcome": "Welcome",
    
    // Landing Page
    "landing.title": "Meet. Sync. Succeed.",
    "landing.subtitle": "Transform your client relationships with intelligent meeting management designed for ambitious entrepreneurs",
    "landing.description": "Schedule smarter, track better, grow faster with enterprise-grade tools",
    "landing.getStarted": "Get Started Free",
    "landing.viewPricing": "View Pricing",
    "landing.tryDashboard": "Try Dashboard",
    "landing.startFreeTrial": "Start Free Trial",
    "landing.goToDashboard": "Go to Dashboard",
    "landing.noCreditCard": "No credit card required",
    "landing.rating": "4.9/5 from 2,000+ users",
    "landing.enterpriseEdition": "Enterprise Edition",
    "landing.readyToTransform": "Ready to Transform Your Meetings?",
    "landing.joinThousands": "Join thousands of entrepreneurs who've revolutionized their client relationships",
    "landing.everythingYouNeed": "Everything You Need to Scale",
    
    // Features
    "features.smartScheduling": "Smart Scheduling",
    "features.smartSchedulingDesc": "AI-powered scheduling with automatic conflict detection, timezone management, and intelligent meeting suggestions",
    "features.clientIntelligence": "Client Intelligence", 
    "features.clientIntelligenceDesc": "Comprehensive client profiles with meeting history, preferences, and automated follow-up reminders",
    "features.growthAnalytics": "Growth Analytics",
    "features.growthAnalyticsDesc": "Advanced insights and reporting to track client relationships, meeting effectiveness, and business growth",
    "features.enterpriseSecurity": "Enterprise Security",
    "features.enterpriseSecurityDesc": "Bank-level encryption and compliance",
    "features.uptime": "99.9% Uptime",
    "features.uptimeDesc": "Reliable platform for critical meetings",
    "features.calendarSync": "Calendar Sync",
    "features.calendarSyncDesc": "Seamless integration with all calendars",
    "features.realTimeAnalytics": "Real-time Analytics",
    "features.realTimeAnalyticsDesc": "Live insights and performance metrics",
    
    // Login Page
    "login.title": "Welcome to MeetSync Pro",
    "login.subtitle": "Sign in to access your client meeting management dashboard",
    "login.continueWithGoogle": "Continue with Google",
    "login.continueWithApple": "Continue with Apple", 
    "login.termsAgreement": "By signing in, you agree to our terms of service and privacy policy.",
    "login.success": "Success!",
    "login.googleSuccess": "Signed in with Google successfully",
    "login.appleSuccess": "Signed in with Apple successfully",
    "login.signInFailed": "Sign-in Failed",
    "login.googleFailed": "Failed to sign in with Google",
    "login.appleFailed": "Failed to sign in with Apple",
    
    // Auth Messages
    "auth.signedOut": "Signed Out",
    "auth.signedOutSuccess": "You have been signed out successfully",
    "auth.signOutError": "Failed to sign out",
    
    // Dashboard
    "dashboard.title": "Dashboard",
    "dashboard.welcomeBack": "Welcome back",
    "dashboard.analytics": "Analytics",
    "dashboard.recentMeetings": "Recent Meetings",
    "dashboard.upcomingMeetings": "Upcoming Meetings",
    "dashboard.todaysMeetings": "Today's Meetings",
    "dashboard.thisWeeksMeetings": "This Week's Meetings", 
    "dashboard.totalClients": "Total Clients",
    "dashboard.completedMeetings": "Completed Meetings",
    "dashboard.noMeetingsToday": "No meetings scheduled for today",
    "dashboard.noMeetingsWeek": "No meetings this week",
    
    // Clients
    "clients.title": "Clients",
    "clients.addClient": "Add Client",
    "clients.searchClients": "Search clients...",
    "clients.noClients": "No clients found",
    "clients.addFirstClient": "Add your first client to get started",
    "clients.deleteConfirm": "Are you sure you want to delete this client? This action cannot be undone.",
    "clients.delete": "Delete",
    "clients.cancel": "Cancel",
    "clients.edit": "Edit",
    "clients.success": "Success",
    "clients.created": "Client created successfully",
    "clients.updated": "Client updated successfully", 
    "clients.deleted": "Client deleted successfully",
    "clients.error": "Error",
    "clients.createFailed": "Failed to create client",
    "clients.updateFailed": "Failed to update client",
    "clients.deleteFailed": "Failed to delete client",
    
    // Meetings
    "meetings.title": "Meetings",
    "meetings.addMeeting": "Add Meeting",
    "meetings.searchMeetings": "Search meetings...",
    "meetings.noMeetings": "No meetings found",
    "meetings.addFirstMeeting": "Schedule your first meeting to get started",
    "meetings.deleteConfirm": "Are you sure you want to delete this meeting? This action cannot be undone.",
    "meetings.delete": "Delete",
    "meetings.cancel": "Cancel", 
    "meetings.edit": "Edit",
    "meetings.success": "Success",
    "meetings.created": "Meeting created successfully",
    "meetings.updated": "Meeting updated successfully",
    "meetings.deleted": "Meeting deleted successfully",
    "meetings.error": "Error",
    "meetings.createFailed": "Failed to create meeting",
    "meetings.updateFailed": "Failed to update meeting",
    "meetings.deleteFailed": "Failed to delete meeting",
    
    // Forms
    "form.name": "Name",
    "form.email": "Email",
    "form.phone": "Phone",
    "form.company": "Company",
    "form.position": "Position",
    "form.notes": "Notes",
    "form.title": "Title",
    "form.description": "Description",
    "form.type": "Type",
    "form.date": "Date",
    "form.time": "Time",
    "form.duration": "Duration",
    "form.location": "Location",
    "form.followUpNotes": "Follow-up Notes",
    "form.save": "Save",
    "form.saving": "Saving...",
    
    // Chatbot
    "chat.title": "MeetSync Assistant",
    "chat.placeholder": "Ask me anything about MeetSync Pro...",
    "chat.welcome": "Hello! I'm here to help you with MeetSync Pro. Ask me about scheduling meetings, managing clients, or any features you need help with!",
    "chat.error": "Chat Error",
    "chat.errorMessage": "Failed to send message. Please try again.",
    "chat.connectionError": "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
    
    // Chatbot Setup
    "chatbotSetup.title": "MeetSync AI Assistant",
    "chatbotSetup.subtitle": "Set up your local LLaMA chatbot for personalized meeting assistance",
    "chatbotSetup.aiAssistantSetup": "AI Assistant Setup",
    "chatbotSetup.step1": "Step 1: Install Ollama",
    "chatbotSetup.step1Desc": "Download and install Ollama on your local machine",
    "chatbotSetup.step2": "Step 2: Download LLaMA Model",
    "chatbotSetup.step2Desc": "Pull the LLaMA 3.2 model for optimal performance",
    "chatbotSetup.step3": "Step 3: Start Ollama Server", 
    "chatbotSetup.step3Desc": "Run Ollama in the background to enable chat functionality",
    "chatbotSetup.allSet": "You're All Set!",
    "chatbotSetup.allSetDesc": "Once Ollama is running, the AI assistant will be available",
    "chatbotSetup.benefit1": "✓ Look for the purple chat button in the bottom-right corner of any dashboard page",
    "chatbotSetup.benefit2": "✓ The AI assistant can help with scheduling, client management, and app features",
    "chatbotSetup.benefit3": "✓ All conversations are private and processed locally on your machine",
    "chatbotSetup.goToDashboard": "Go to Dashboard",
    "chatbotSetup.ollamaDocs": "Ollama Documentation",
    
    // Advanced Features  
    "transcription.title": "Meeting Transcript",
    "transcription.generating": "Generating transcript...",
    "transcription.summary": "AI Summary",
    "transcription.keyPoints": "Key Points",
    "transcription.actionItems": "Action Items",
    "transcription.speakingTime": "Speaking Time",
    "transcription.engagement": "Engagement Score",
    
    "search.title": "Search Copilot",
    "search.placeholder": "Search meetings, clients, and notes...",
    "search.noResults": "No results found",
    "search.suggestions": "Search Suggestions",
    
    "analytics.title": "Meeting Analytics",
    "analytics.totalTime": "Total Meeting Time",
    "analytics.averageEngagement": "Average Engagement",
    "analytics.topClients": "Top Clients",
    "analytics.meetingTrends": "Meeting Trends",
    
    "recommendations.title": "AI Recommendations",
    "recommendations.preparation": "Meeting Preparation",
    "recommendations.followUp": "Follow-up Actions",
    "recommendations.scheduling": "Scheduling Insights",
    "recommendations.improvement": "Improvement Suggestions",
    
    "email.title": "Email Intelligence",
    "email.threadSummary": "Thread Summary",
    "email.smartReply": "Smart Reply",
    "email.keyDecisions": "Key Decisions",
    "email.nextSteps": "Next Steps",
    
    // Meeting Preparation
    "meetings.preparation.title": "Meeting Preparation",
    "meetings.preparation.noChecklist": "No preparation checklist found for this meeting.",
    "meetings.preparation.generating": "Generating checklist...",
    "meetings.preparation.generateChecklist": "Generate AI Checklist",
    "meetings.preparation.completed": "completed",
    "meetings.preparation.items": "items",
    "meetings.preparation.allComplete": "All preparation tasks completed!",
    "meetings.preparation.categories.preparation": "Preparation",
    "meetings.preparation.categories.technical": "Technical Setup",
    "meetings.preparation.categories.logistics": "Logistics",
    "meetings.preparation.categories.strategy": "Strategy",
    "meetings.preparation.categories.data": "Data & Analytics",
    "meetings.preparation.categories.sales": "Sales",
    "meetings.preparation.categories.research": "Research",
    "meetings.preparation.categories.follow-up": "Follow-up",
    "meetings.preparation.categories.contingency": "Contingency Planning",
    
    // Common
    "common.loading": "Loading...",
    "common.error": "Error",
    "common.success": "Success",
  },
  fr: {
    // Navigation
    "nav.pricing": "Tarifs",
    "nav.dashboard": "Tableau de bord",
    "nav.signin": "Se connecter",
    "nav.signout": "Se déconnecter",
    "nav.welcome": "Bienvenue",
    
    // Landing Page
    "landing.title": "Rencontrer. Synchroniser. Réussir.",
    "landing.subtitle": "Transformez vos relations clients avec une gestion intelligente des réunions conçue pour les entrepreneurs ambitieux",
    "landing.description": "Planifiez plus intelligemment, suivez mieux, grandissez plus vite avec des outils de niveau entreprise",
    "landing.getStarted": "Commencer gratuitement",
    "landing.viewPricing": "Voir les tarifs",
    "landing.tryDashboard": "Essayer le tableau de bord",
    "landing.startFreeTrial": "Commencer l'essai gratuit",
    "landing.goToDashboard": "Aller au tableau de bord",
    "landing.noCreditCard": "Aucune carte de crédit requise",
    "landing.rating": "4,9/5 de 2 000+ utilisateurs",
    "landing.enterpriseEdition": "Édition Enterprise",
    "landing.readyToTransform": "Prêt à transformer vos réunions ?",
    "landing.joinThousands": "Rejoignez des milliers d'entrepreneurs qui ont révolutionné leurs relations clients",
    "landing.everythingYouNeed": "Tout ce dont vous avez besoin pour grandir",
    
    // Features
    "features.smartScheduling": "Planification intelligente",
    "features.smartSchedulingDesc": "Planification alimentée par l'IA avec détection automatique des conflits, gestion des fuseaux horaires et suggestions de réunions intelligentes",
    "features.clientIntelligence": "Intelligence client",
    "features.clientIntelligenceDesc": "Profils clients complets avec historique des réunions, préférences et rappels de suivi automatisés",
    "features.growthAnalytics": "Analytiques de croissance",
    "features.growthAnalyticsDesc": "Insights avancés et rapports pour suivre les relations clients, l'efficacité des réunions et la croissance de l'entreprise",
    "features.enterpriseSecurity": "Sécurité d'entreprise",
    "features.enterpriseSecurityDesc": "Chiffrement et conformité au niveau bancaire",
    "features.uptime": "99,9% de disponibilité",
    "features.uptimeDesc": "Plateforme fiable pour les réunions critiques",
    "features.calendarSync": "Synchronisation calendrier",
    "features.calendarSyncDesc": "Intégration transparente avec tous les calendriers",
    "features.realTimeAnalytics": "Analytiques en temps réel",
    "features.realTimeAnalyticsDesc": "Insights en direct et métriques de performance",
    
    // Login Page
    "login.title": "Bienvenue sur MeetSync Pro",
    "login.subtitle": "Connectez-vous pour accéder à votre tableau de bord de gestion des réunions clients",
    "login.continueWithGoogle": "Continuer avec Google",
    "login.continueWithApple": "Continuer avec Apple",
    "login.termsAgreement": "En vous connectant, vous acceptez nos conditions d'utilisation et notre politique de confidentialité.",
    "login.success": "Succès !",
    "login.googleSuccess": "Connecté avec Google avec succès",
    "login.appleSuccess": "Connecté avec Apple avec succès", 
    "login.signInFailed": "Échec de connexion",
    "login.googleFailed": "Échec de connexion avec Google",
    "login.appleFailed": "Échec de connexion avec Apple",
    
    // Auth Messages
    "auth.signedOut": "Déconnecté",
    "auth.signedOutSuccess": "Vous avez été déconnecté avec succès",
    "auth.signOutError": "Échec de déconnexion",
    
    // Dashboard
    "dashboard.title": "Tableau de bord",
    "dashboard.welcomeBack": "Content de vous revoir",
    "dashboard.analytics": "Analytiques",
    "dashboard.recentMeetings": "Réunions récentes",
    "dashboard.upcomingMeetings": "Réunions à venir",
    "dashboard.todaysMeetings": "Réunions d'aujourd'hui",
    "dashboard.thisWeeksMeetings": "Réunions de cette semaine",
    "dashboard.totalClients": "Total des clients",
    "dashboard.completedMeetings": "Réunions terminées",
    "dashboard.noMeetingsToday": "Aucune réunion prévue pour aujourd'hui",
    "dashboard.noMeetingsWeek": "Aucune réunion cette semaine",
    
    // Clients
    "clients.title": "Clients",
    "clients.addClient": "Ajouter un client",
    "clients.searchClients": "Rechercher des clients...",
    "clients.noClients": "Aucun client trouvé",
    "clients.addFirstClient": "Ajoutez votre premier client pour commencer",
    "clients.deleteConfirm": "Êtes-vous sûr de vouloir supprimer ce client ? Cette action ne peut pas être annulée.",
    "clients.delete": "Supprimer",
    "clients.cancel": "Annuler",
    "clients.edit": "Modifier",
    "clients.success": "Succès",
    "clients.created": "Client créé avec succès",
    "clients.updated": "Client mis à jour avec succès",
    "clients.deleted": "Client supprimé avec succès",
    "clients.error": "Erreur",
    "clients.createFailed": "Échec de création du client",
    "clients.updateFailed": "Échec de mise à jour du client",
    "clients.deleteFailed": "Échec de suppression du client",
    
    // Meetings
    "meetings.title": "Réunions",
    "meetings.addMeeting": "Ajouter une réunion",
    "meetings.searchMeetings": "Rechercher des réunions...",
    "meetings.noMeetings": "Aucune réunion trouvée",
    "meetings.addFirstMeeting": "Planifiez votre première réunion pour commencer",
    "meetings.deleteConfirm": "Êtes-vous sûr de vouloir supprimer cette réunion ? Cette action ne peut pas être annulée.",
    "meetings.delete": "Supprimer",
    "meetings.cancel": "Annuler",
    "meetings.edit": "Modifier",
    "meetings.success": "Succès",
    "meetings.created": "Réunion créée avec succès",
    "meetings.updated": "Réunion mise à jour avec succès",
    "meetings.deleted": "Réunion supprimée avec succès",
    "meetings.error": "Erreur",
    "meetings.createFailed": "Échec de création de la réunion",
    "meetings.updateFailed": "Échec de mise à jour de la réunion",
    "meetings.deleteFailed": "Échec de suppression de la réunion",
    
    // Forms
    "form.name": "Nom",
    "form.email": "Email",
    "form.phone": "Téléphone",
    "form.company": "Entreprise",
    "form.position": "Poste",
    "form.notes": "Notes",
    "form.title": "Titre",
    "form.description": "Description",
    "form.type": "Type",
    "form.date": "Date",
    "form.time": "Heure",
    "form.duration": "Durée",
    "form.location": "Lieu",
    "form.followUpNotes": "Notes de suivi",
    "form.save": "Enregistrer",
    "form.saving": "Enregistrement...",
    
    // Chatbot
    "chat.title": "Assistant MeetSync",
    "chat.placeholder": "Demandez-moi n'importe quoi sur MeetSync Pro...",
    "chat.welcome": "Bonjour ! Je suis là pour vous aider avec MeetSync Pro. Posez-moi des questions sur la planification de réunions, la gestion des clients, ou toute fonctionnalité dont vous avez besoin d'aide !",
    "chat.error": "Erreur de chat",
    "chat.errorMessage": "Échec d'envoi du message. Veuillez réessayer.",
    "chat.connectionError": "Je suis désolé, j'ai des problèmes de connexion en ce moment. Veuillez réessayer dans un moment.",
    
    // Chatbot Setup
    "chatbotSetup.title": "Assistant IA MeetSync",
    "chatbotSetup.subtitle": "Configurez votre chatbot LLaMA local pour une assistance personnalisée aux réunions",
    "chatbotSetup.aiAssistantSetup": "Configuration de l'assistant IA",
    "chatbotSetup.step1": "Étape 1 : Installer Ollama",
    "chatbotSetup.step1Desc": "Téléchargez et installez Ollama sur votre machine locale",
    "chatbotSetup.step2": "Étape 2 : Télécharger le modèle LLaMA",
    "chatbotSetup.step2Desc": "Téléchargez le modèle LLaMA 3.2 pour des performances optimales",
    "chatbotSetup.step3": "Étape 3 : Démarrer le serveur Ollama",
    "chatbotSetup.step3Desc": "Exécutez Ollama en arrière-plan pour activer la fonctionnalité de chat",
    "chatbotSetup.allSet": "Vous êtes prêt !",
    "chatbotSetup.allSetDesc": "Une fois qu'Ollama fonctionne, l'assistant IA sera disponible",
    "chatbotSetup.benefit1": "✓ Cherchez le bouton de chat violet dans le coin inférieur droit de toute page du tableau de bord",
    "chatbotSetup.benefit2": "✓ L'assistant IA peut aider avec la planification, la gestion des clients et les fonctionnalités de l'application",
    "chatbotSetup.benefit3": "✓ Toutes les conversations sont privées et traitées localement sur votre machine",
    "chatbotSetup.goToDashboard": "Aller au tableau de bord",
    "chatbotSetup.ollamaDocs": "Documentation Ollama",
    
    // Advanced Features
    "transcription.title": "Transcription de réunion",
    "transcription.generating": "Génération de la transcription...",
    "transcription.summary": "Résumé IA",
    "transcription.keyPoints": "Points clés",
    "transcription.actionItems": "Actions à entreprendre",
    "transcription.speakingTime": "Temps de parole",
    "transcription.engagement": "Score d'engagement",
    
    "search.title": "Copilote de recherche",
    "search.placeholder": "Rechercher des réunions, clients et notes...",
    "search.noResults": "Aucun résultat trouvé",
    "search.suggestions": "Suggestions de recherche",
    
    "analytics.title": "Analytiques de réunion",
    "analytics.totalTime": "Temps total de réunion",
    "analytics.averageEngagement": "Engagement moyen",
    "analytics.topClients": "Meilleurs clients",
    "analytics.meetingTrends": "Tendances de réunion",
    
    "recommendations.title": "Recommandations IA",
    "recommendations.preparation": "Préparation de réunion",
    "recommendations.followUp": "Actions de suivi",
    "recommendations.scheduling": "Insights de planification",
    "recommendations.improvement": "Suggestions d'amélioration",
    
    "email.title": "Intelligence email",
    "email.threadSummary": "Résumé du fil",
    "email.smartReply": "Réponse intelligente",
    "email.keyDecisions": "Décisions clés",
    "email.nextSteps": "Prochaines étapes",
    
    // Meeting Preparation
    "meetings.preparation.title": "Préparation de réunion",
    "meetings.preparation.noChecklist": "Aucune liste de préparation trouvée pour cette réunion.",
    "meetings.preparation.generating": "Génération de la liste...",
    "meetings.preparation.generateChecklist": "Générer une liste IA",
    "meetings.preparation.completed": "terminé",
    "meetings.preparation.items": "éléments",
    "meetings.preparation.allComplete": "Toutes les tâches de préparation sont terminées !",
    "meetings.preparation.categories.preparation": "Préparation",
    "meetings.preparation.categories.technical": "Configuration technique",
    "meetings.preparation.categories.logistics": "Logistique",
    "meetings.preparation.categories.strategy": "Stratégie",
    "meetings.preparation.categories.data": "Données et analytiques",
    "meetings.preparation.categories.sales": "Ventes",
    "meetings.preparation.categories.research": "Recherche",
    "meetings.preparation.categories.follow-up": "Suivi",
    "meetings.preparation.categories.contingency": "Planification de contingence",
    
    // Common
    "common.loading": "Chargement...",
    "common.error": "Erreur",
    "common.success": "Succès",
  }
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('fr');

  useEffect(() => {
    const saved = localStorage.getItem('meetsync-language') as Language;
    if (saved && (saved === 'en' || saved === 'fr')) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('meetsync-language', lang);
  };

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations['en']] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
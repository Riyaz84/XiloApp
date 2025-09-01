import { Button } from "@/components/ui/button";
import { useLanguage, Language } from "@/lib/i18n";
import { Globe } from "lucide-react";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fr' : 'en');
  };

  return (
    <Button
      onClick={toggleLanguage}
      variant="ghost"
      size="sm"
      className="text-white hover:text-purple-200 transition-colors"
      data-testid="button-language-switch"
    >
      <Globe className="w-4 h-4 mr-2" />
      {language === 'en' ? 'FR' : 'EN'}
    </Button>
  );
}
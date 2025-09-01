import { Button } from "@/components/ui/button";
import { useLanguage, Language } from "@/lib/i18n";
import { Globe } from "lucide-react";

export function LanguageSwitcher({ variant = "default" }: { variant?: "default" | "dashboard" }) {
  const { language, setLanguage } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fr' : 'en');
  };

  const styles = variant === "dashboard" 
    ? "text-secondary-600 hover:text-primary-600 hover:bg-primary-50" 
    : "text-white hover:text-purple-200";

  return (
    <Button
      onClick={toggleLanguage}
      variant="ghost"
      size="sm"
      className={`transition-colors ${styles}`}
      data-testid="button-language-switch"
    >
      <Globe className="w-4 h-4 mr-2" />
      {language === 'en' ? 'FR' : 'EN'}
    </Button>
  );
}
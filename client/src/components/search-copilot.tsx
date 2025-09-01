import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Clock, Users, Mail, FileText, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface SearchResult {
  id: string;
  type: 'meeting' | 'client' | 'email' | 'note';
  title: string;
  content: string;
  date?: string;
  relevance: number;
}

export function SearchCopilot() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: results = [], isLoading } = useQuery<SearchResult[]>({
    queryKey: ["/api/search", debouncedQuery],
    queryFn: () => fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`).then(res => res.json()),
    enabled: debouncedQuery.length >= 2,
    retry: false,
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'meeting': return <Clock className="w-4 h-4" />;
      case 'client': return <Users className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      case 'note': return <FileText className="w-4 h-4" />;
      default: return <Search className="w-4 h-4" />;
    }
  };

  const getTypeBadge = (type: string) => {
    const variants = {
      meeting: "bg-blue-100 text-blue-800",
      client: "bg-green-100 text-green-800", 
      email: "bg-purple-100 text-purple-800",
      note: "bg-yellow-100 text-yellow-800",
    };
    return variants[type as keyof typeof variants] || "bg-gray-100 text-gray-800";
  };

  return (
    <Card className="bg-white border-secondary-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-secondary-600">
          <Sparkles className="w-5 h-5 text-purple-500" />
          {t('search.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-secondary-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search.placeholder')}
              className="pl-10"
              data-testid="input-search"
            />
          </div>

          {isLoading && query.length >= 2 && (
            <div className="text-center py-4 text-secondary-500">
              {t('common.loading')}
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {results.map((result) => (
                <div
                  key={result.id}
                  className="p-3 border border-secondary-200 rounded-lg hover:bg-secondary-50 cursor-pointer transition-colors"
                  data-testid={`search-result-${result.type}-${result.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(result.type)}
                      <h4 className="font-medium text-secondary-700">{result.title}</h4>
                    </div>
                    <Badge className={getTypeBadge(result.type)}>
                      {result.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-secondary-500 line-clamp-2">
                    {result.content.substring(0, 150)}...
                  </p>
                  {result.date && (
                    <p className="text-xs text-secondary-400 mt-1">{result.date}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {query.length >= 2 && results.length === 0 && !isLoading && (
            <div className="text-center py-8 text-secondary-500">
              <Search className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
              <p>{t('search.noResults')}</p>
            </div>
          )}

          {query.length < 2 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-secondary-600">{t('search.suggestions')}</p>
              <div className="flex flex-wrap gap-2">
                {["strategy meetings", "client follow-ups", "Q4 objectives", "product demos"].map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    onClick={() => setQuery(suggestion)}
                    className="text-xs"
                    data-testid={`search-suggestion-${suggestion.replace(' ', '-')}`}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
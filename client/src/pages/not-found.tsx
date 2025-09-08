import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Calendar } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(120,119,198,0.3),transparent_50%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,106,173,0.2),transparent_50%)]"></div>
      <div className="absolute top-0 right-0 w-48 h-48 sm:w-96 sm:h-96 bg-purple-500/20 rounded-full filter blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-40 h-40 sm:w-80 sm:h-80 bg-blue-500/20 rounded-full filter blur-3xl"></div>
      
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
        </div>
      </nav>

      {/* 404 Content */}
      <div className="relative z-10 flex items-center justify-center min-h-[calc(100vh-200px)]">
        <Card className="w-full max-w-lg mx-4 bg-gradient-to-br from-slate-800/50 to-purple-900/30 backdrop-blur-sm border border-purple-500/20">
          <CardContent className="pt-8 pb-6 text-center">
            <div className="flex justify-center mb-6">
              <div className="p-4 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-purple-400/30">
                <AlertCircle className="h-12 w-12 text-purple-300" />
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              404 - Page Not Found
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mb-6 sm:mb-8">
              The page you're looking for doesn't exist or has been moved.
            </p>
            <Link href="/">
              <Button 
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 sm:px-8 py-2 sm:py-3 rounded-lg font-medium transition-all duration-200 shadow-lg text-sm sm:text-base"
                data-testid="button-go-home"
              >
                Go Back Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-purple-500/20 bg-gradient-to-r from-slate-900/80 to-purple-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="mb-4">
              <Link 
                href="/contact" 
                className="text-purple-400 hover:text-purple-300 transition-colors cursor-pointer underline hover:underline"
                data-testid="link-contact-footer"
              >
                Contact Us
              </Link>
            </div>
            <p className="text-slate-400 text-sm">
              © 2025 Nexsys IA Consulting. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Palette, RotateCcw } from "lucide-react";

interface ColorPickerProps {
  onBackgroundChange: (color: string) => void;
  onTextChange: (color: string) => void;
  currentBackground: string;
  currentText: string;
}

const BACKGROUND_COLORS = [
  { name: "Classic Blue", value: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
  { name: "Ocean", value: "linear-gradient(135deg, #2E3192 0%, #1BFFFF 100%)" },
  { name: "Sunset", value: "linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)" },
  { name: "Forest", value: "linear-gradient(135deg, #134e5e 0%, #71b280 100%)" },
  { name: "Purple", value: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
  { name: "Dark Night", value: "linear-gradient(135deg, #0c0c0c 0%, #2d2d2d 100%)" },
  { name: "Midnight", value: "linear-gradient(135deg, #000428 0%, #004e92 100%)" },
  { name: "Rose", value: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" },
  { name: "Gold", value: "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)" },
  { name: "Green", value: "linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)" },
  { name: "Crimson", value: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)" },
  { name: "Arctic", value: "linear-gradient(135deg, #e6ddd4 0%, #d5cdc4 100%)" },
];

const TEXT_COLORS = [
  { name: "White", value: "#ffffff" },
  { name: "Black", value: "#000000" },
  { name: "Light Gray", value: "#f8f9fa" },
  { name: "Dark Gray", value: "#343a40" },
  { name: "Blue", value: "#007bff" },
  { name: "Green", value: "#28a745" },
  { name: "Yellow", value: "#ffc107" },
  { name: "Orange", value: "#fd7e14" },
  { name: "Red", value: "#dc3545" },
  { name: "Purple", value: "#6f42c1" },
  { name: "Pink", value: "#e83e8c" },
  { name: "Cyan", value: "#17a2b8" },
];

export function ColorPicker({ onBackgroundChange, onTextChange, currentBackground, currentText }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedBg, setSelectedBg] = useState(currentBackground);
  const [selectedText, setSelectedText] = useState(currentText);

  const handleBackgroundSelect = (color: string) => {
    setSelectedBg(color);
    onBackgroundChange(color);
  };

  const handleTextSelect = (color: string) => {
    setSelectedText(color);
    onTextChange(color);
  };

  const resetToDefaults = () => {
    const defaultBg = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
    const defaultText = "#ffffff";
    setSelectedBg(defaultBg);
    setSelectedText(defaultText);
    onBackgroundChange(defaultBg);
    onTextChange(defaultText);
  };

  return (
    <div className="relative">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="ghost"
        size="lg"
        className="text-white bg-black/20 hover:bg-black/40 px-4 py-2 border border-white/30"
        data-testid="color-picker-toggle"
        title="Customize colors"
      >
        <Palette className="w-6 h-6" />
      </Button>

      {isOpen && (
        <Card className="absolute top-full right-0 mt-2 w-96 z-50 bg-white dark:bg-gray-900 shadow-2xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center">
                <Palette className="w-5 h-5 mr-2" />
                Color Palette
              </CardTitle>
              <Button
                onClick={resetToDefaults}
                variant="outline"
                size="sm"
                data-testid="reset-colors"
                title="Reset to defaults"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Background Colors */}
            <div>
              <h4 className="font-medium mb-3 flex items-center">
                Background Colors
                <Badge variant="secondary" className="ml-2 text-xs">12 options</Badge>
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {BACKGROUND_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => handleBackgroundSelect(color.value)}
                    className={`w-16 h-12 rounded-lg border-2 transition-all hover:scale-105 ${
                      selectedBg === color.value 
                        ? 'border-blue-500 ring-2 ring-blue-500/20' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    style={{ background: color.value }}
                    title={color.name}
                    data-testid={`bg-color-${color.name.toLowerCase().replace(' ', '-')}`}
                  />
                ))}
              </div>
            </div>

            {/* Text Colors */}
            <div>
              <h4 className="font-medium mb-3 flex items-center">
                Text Colors
                <Badge variant="secondary" className="ml-2 text-xs">12 options</Badge>
              </h4>
              <div className="grid grid-cols-6 gap-2">
                {TEXT_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => handleTextSelect(color.value)}
                    className={`w-12 h-10 rounded-lg border-2 transition-all hover:scale-105 ${
                      selectedText === color.value 
                        ? 'border-blue-500 ring-2 ring-blue-500/20' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                    data-testid={`text-color-${color.name.toLowerCase().replace(' ', '-')}`}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div>
              <h4 className="font-medium mb-3">Preview</h4>
              <div 
                className="p-4 rounded-lg border"
                style={{ 
                  background: selectedBg,
                  color: selectedText 
                }}
              >
                <div className="text-2xl font-bold mb-1">05:30:45 PM</div>
                <div className="text-sm opacity-80">Timer Display Preview</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
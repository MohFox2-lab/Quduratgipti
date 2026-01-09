import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  BookOpen, 
  Calculator, 
  Lightbulb, 
  Search,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

export default function Standards() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [expandedStandards, setExpandedStandards] = useState(new Set());

  const { data: standards = [] } = useQuery({
    queryKey: ['standards'],
    queryFn: () => base44.entities.Standard.list(),
    initialData: [],
  });

  const toggleStandard = (standardId) => {
    setExpandedStandards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(standardId)) {
        newSet.delete(standardId);
      } else {
        newSet.add(standardId);
      }
      return newSet;
    });
  };

  const filteredStandards = standards
    .filter(s => {
      const matchCategory = selectedCategory === 'all' || s.category === selectedCategory;
      const matchSearch = !searchQuery || 
        s.name.includes(searchQuery) || 
        s.description?.includes(searchQuery);
      return matchCategory && matchSearch;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const verbalStandards = filteredStandards.filter(s => s.category === 'لفظي');
  const quantStandards = filteredStandards.filter(s => s.category === 'كمي');

  const StandardCard = ({ standard }) => {
    const isExpanded = expandedStandards.has(standard.id);
    const icon = standard.category === 'كمي' ? Calculator : BookOpen;
    const Icon = icon;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
      >
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  standard.category === 'كمي' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-blue-100 text-blue-600'
                }`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg mb-1">{standard.name}</CardTitle>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {standard.description?.split('\n')[0] || standard.description}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleStandard(standard.id)}
                className="flex-shrink-0"
              >
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
              </Button>
            </div>
          </CardHeader>

          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <CardContent className="pt-0 space-y-4">
                  {standard.description && standard.description.includes('\n') && (
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="flex items-start gap-2 mb-2">
                        <AlertCircle className="w-5 h-5 text-slate-600 mt-0.5 flex-shrink-0" />
                        <div className="font-bold text-slate-900">الشرح التفصيلي</div>
                      </div>
                      <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {standard.description}
                      </div>
                    </div>
                  )}

                  {standard.example_question && (
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                      <div className="font-bold text-amber-900 mb-2 flex items-center gap-2">
                        <span>📝</span> مثال توضيحي
                      </div>
                      <div className="text-sm text-amber-800 mb-2">
                        {standard.example_question}
                      </div>
                      {standard.example_solution && (
                        <div className="text-sm text-amber-700 bg-white/50 rounded-lg p-2">
                          <span className="font-bold">الحل:</span> {standard.example_solution}
                        </div>
                      )}
                    </div>
                  )}

                  {standard.tips && standard.tips.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <Lightbulb className="w-5 h-5 text-yellow-500" />
                        نصائح ذهبية
                      </div>
                      {standard.tips.map((tip, idx) => (
                        <div key={idx} className="bg-yellow-50 rounded-lg p-3 border border-yellow-200">
                          <div className="text-sm text-yellow-900">
                            <span className="font-bold">💡 {idx + 1}.</span> {tip}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">المعايير والشروحات</h1>
                <p className="text-gray-600">دليلك الشامل لجميع معايير اختبار القدرات</p>
              </div>
            </div>
            <Link to={createPageUrl('Home')}>
              <Button variant="outline" className="gap-2">
                <Home className="w-4 h-4" />
                الرئيسية
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Search & Filter */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="ابحث في المعايير..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={selectedCategory === 'all' ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory('all')}
                >
                  الكل ({standards.length})
                </Button>
                <Button
                  variant={selectedCategory === 'كمي' ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory('كمي')}
                  className="gap-2"
                >
                  <Calculator className="w-4 h-4" />
                  كمي ({quantStandards.length})
                </Button>
                <Button
                  variant={selectedCategory === 'لفظي' ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory('لفظي')}
                  className="gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  لفظي ({verbalStandards.length})
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Standards List */}
        <div className="space-y-6">
          {selectedCategory === 'all' || selectedCategory === 'كمي' ? (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">المعايير الكمية</h2>
                <span className="text-gray-500">({quantStandards.length})</span>
              </div>
              <div className="grid gap-4">
                {quantStandards.map(standard => (
                  <StandardCard key={standard.id} standard={standard} />
                ))}
              </div>
            </div>
          ) : null}

          {selectedCategory === 'all' || selectedCategory === 'لفظي' ? (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">المعايير اللفظية</h2>
                <span className="text-gray-500">({verbalStandards.length})</span>
              </div>
              <div className="grid gap-4">
                {verbalStandards.map(standard => (
                  <StandardCard key={standard.id} standard={standard} />
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {filteredStandards.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">لا توجد معايير تطابق البحث</p>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
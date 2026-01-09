import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, TrendingUp, Award, Calendar, Home, AlertTriangle, Target, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function Results() {
  const [filter, setFilter] = useState('all');

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: practices = [] } = useQuery({
    queryKey: ['practices', user?.email],
    queryFn: () => base44.entities.Practice.filter({ user_email: user.email }),
    enabled: !!user,
    initialData: [],
  });

  const completedPractices = practices.filter(p => p.completed);
  const recentPractices = [...practices]
    .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
    .slice(0, 10);

  const totalQuestions = practices.reduce((sum, p) => sum + (p.total_questions || 0), 0);
  const totalCorrect = practices.reduce((sum, p) => sum + (p.correct_answers || 0), 0);
  const averageScore = practices.length > 0
    ? Math.round(practices.reduce((sum, p) => sum + (p.score_percentage || 0), 0) / practices.length)
    : 0;

  const standardsPerformance = {};
  practices.forEach(p => {
    if (!standardsPerformance[p.standard]) {
      standardsPerformance[p.standard] = { correct: 0, total: 0 };
    }
    standardsPerformance[p.standard].correct += p.correct_answers || 0;
    standardsPerformance[p.standard].total += p.total_questions || 0;
  });

  // تحليل نقاط الضعف
  const weaknessAnalysis = Object.entries(standardsPerformance)
    .map(([standard, data]) => ({
      standard,
      percentage: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
      correct: data.correct,
      total: data.total
    }))
    .filter(item => item.total >= 3) // على الأقل 3 أسئلة للتحليل
    .sort((a, b) => a.percentage - b.percentage);

  const weakStandards = weaknessAnalysis.filter(item => item.percentage < 60);
  const needsImprovement = weaknessAnalysis.filter(item => item.percentage >= 60 && item.percentage < 80);
  const strongStandards = weaknessAnalysis.filter(item => item.percentage >= 80);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-orange-50 py-8">
      <div className="max-w-7xl mx-auto px-6">
        
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 md:mb-8"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">النتائج والإحصائيات</h1>
                <p className="text-sm sm:text-base text-gray-600">تتبع تقدمك وأدائك في التدريبات والاختبارات</p>
              </div>
            </div>
            <Link to={createPageUrl('Home')}>
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <Home className="w-4 h-4" />
                الرئيسية
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8"
        >
          <motion.div variants={item}>
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
              <CardContent className="pt-4 md:pt-6 pb-4 md:pb-6">
                <div className="flex items-center justify-between mb-1 md:mb-2">
                  <TrendingUp className="w-6 h-6 md:w-8 md:h-8 opacity-80" />
                  <div className="text-2xl md:text-3xl font-bold">{averageScore}%</div>
                </div>
                <div className="text-xs md:text-sm opacity-90">المعدل العام</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-0">
              <CardContent className="pt-4 md:pt-6 pb-4 md:pb-6">
                <div className="flex items-center justify-between mb-1 md:mb-2">
                  <Award className="w-6 h-6 md:w-8 md:h-8 opacity-80" />
                  <div className="text-2xl md:text-3xl font-bold">{totalCorrect}</div>
                </div>
                <div className="text-xs md:text-sm opacity-90">إجابات صحيحة</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
              <CardContent className="pt-4 md:pt-6 pb-4 md:pb-6">
                <div className="flex items-center justify-between mb-1 md:mb-2">
                  <BarChart3 className="w-6 h-6 md:w-8 md:h-8 opacity-80" />
                  <div className="text-2xl md:text-3xl font-bold">{totalQuestions}</div>
                </div>
                <div className="text-xs md:text-sm opacity-90">مجموع الأسئلة</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0">
              <CardContent className="pt-4 md:pt-6 pb-4 md:pb-6">
                <div className="flex items-center justify-between mb-1 md:mb-2">
                  <Calendar className="w-6 h-6 md:w-8 md:h-8 opacity-80" />
                  <div className="text-2xl md:text-3xl font-bold">{completedPractices.length}</div>
                </div>
                <div className="text-xs md:text-sm opacity-90">اختبارات مكتملة</div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* تحليل نقاط الضعف */}
        {practices.length >= 3 && (
          <Card className="mb-6 md:mb-8 border-2 border-red-200 bg-gradient-to-br from-red-50 to-orange-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5 md:w-6 md:h-6" />
                تحليل نقاط الضعف
              </CardTitle>
            </CardHeader>
            <CardContent>
              {weakStandards.length > 0 ? (
                <div className="space-y-4 md:space-y-6">
                  <div className="bg-red-100 border border-red-300 rounded-xl p-3 md:p-4">
                    <div className="flex items-start gap-2 md:gap-3">
                      <Target className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-bold text-red-900 mb-2 text-sm md:text-base">يحتاج إلى تحسين عاجل:</h4>
                        <div className="space-y-2">
                          {weakStandards.slice(0, 3).map((item) => (
                            <div key={item.standard} className="bg-white rounded-lg p-2 md:p-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-medium text-gray-900 text-sm md:text-base">{item.standard}</span>
                                <span className="text-red-600 font-bold text-sm md:text-base">{item.percentage}%</span>
                              </div>
                              <div className="text-xs md:text-sm text-gray-600 mb-2">
                                {item.correct} من {item.total} صحيحة
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-red-500 h-2 rounded-full transition-all"
                                  style={{ width: `${item.percentage}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {needsImprovement.length > 0 && (
                    <div className="bg-yellow-100 border border-yellow-300 rounded-xl p-3 md:p-4">
                      <div className="flex items-start gap-2 md:gap-3">
                        <Lightbulb className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold text-yellow-900 mb-2 text-sm md:text-base">يحتاج إلى تحسين:</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {needsImprovement.map((item) => (
                              <div key={item.standard} className="bg-white rounded-lg p-2 text-sm">
                                <div className="flex items-center justify-between">
                                  <span className="text-gray-900 font-medium">{item.standard}</span>
                                  <span className="text-yellow-600 font-bold">{item.percentage}%</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 md:p-4">
                    <div className="flex items-start gap-2 md:gap-3">
                      <Lightbulb className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm md:text-base text-blue-800">
                        <p className="font-bold mb-2">💡 نصائح للتحسين:</p>
                        <ul className="space-y-1 text-xs md:text-sm">
                          <li>• ركز على المعايير ذات الأداء المنخفض وخصص لها وقتاً أطول</li>
                          <li>• راجع شروحات المعايير الضعيفة في صفحة "المعايير والشروحات"</li>
                          <li>• حل 10 أسئلة على الأقل يومياً في المعايير الضعيفة</li>
                          <li>• استخدم الخيارات المتقدمة لإنشاء اختبار مخصص للمعايير الضعيفة</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 md:py-8">
                  <Award className="w-12 h-12 md:w-16 md:h-16 text-green-500 mx-auto mb-3 md:mb-4" />
                  <h3 className="text-lg md:text-xl font-bold text-green-800 mb-2">أداء ممتاز! 🎉</h3>
                  <p className="text-sm md:text-base text-gray-600">
                    لا توجد نقاط ضعف واضحة. استمر في المحافظة على هذا المستوى!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Performance by Standard */}
        <Card className="mb-6 md:mb-8">
          <CardHeader>
            <CardTitle className="text-base md:text-lg">الأداء حسب المعيار</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 md:space-y-4">
              {Object.entries(standardsPerformance).map(([standard, data]) => {
                const percentage = data.total > 0 
                  ? Math.round((data.correct / data.total) * 100) 
                  : 0;

                return (
                  <div key={standard} className="space-y-2">
                    <div className="flex items-center justify-between text-xs md:text-sm">
                      <span className="font-medium text-gray-700">{standard}</span>
                      <span className="text-gray-600">
                        {data.correct} / {data.total} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          percentage >= 80 ? 'bg-green-500' :
                          percentage >= 60 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              
              {Object.keys(standardsPerformance).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  لا توجد بيانات كافية بعد. ابدأ التدريب لتتبع تقدمك!
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base md:text-lg">النشاط الأخير</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 md:space-y-3">
              {recentPractices.map((practice) => (
                <div
                  key={practice.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 md:p-4 rounded-xl border bg-white hover:bg-gray-50 transition-colors gap-2 sm:gap-4"
                >
                  <div className="flex-1 w-full sm:w-auto">
                    <div className="font-medium text-gray-900 mb-1 text-sm md:text-base">
                      {practice.session_type}
                    </div>
                    <div className="text-xs md:text-sm text-gray-600">
                      {practice.standard} • {practice.total_questions} سؤال
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {practice.created_date && format(new Date(practice.created_date), 'dd MMMM yyyy', { locale: ar })}
                    </div>
                  </div>

                  <div className="text-right w-full sm:w-auto">
                    <div className={`text-xl md:text-2xl font-bold ${
                      practice.score_percentage >= 80 ? 'text-green-600' :
                      practice.score_percentage >= 60 ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {practice.score_percentage}%
                    </div>
                    <div className="text-xs text-gray-600">
                      {practice.correct_answers} / {practice.total_questions}
                    </div>
                  </div>
                </div>
              ))}
              
              {recentPractices.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  لا توجد أنشطة حتى الآن. ابدأ التدريب الآن!
                </div>
              )}
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
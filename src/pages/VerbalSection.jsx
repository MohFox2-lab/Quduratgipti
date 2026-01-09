import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import QuestionCard from "../components/QuestionCard";
import { BookOpen, ArrowRight, RotateCw, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

export default function VerbalSection() {
  const [selectedStandard, setSelectedStandard] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentStandard, setCurrentStandard] = useState(null);
  const [stats, setStats] = useState({ correct: 0, total: 0 });

  // جلب المعايير اللفظية
  const { data: standards = [] } = useQuery({
    queryKey: ['standards', 'لفظي'],
    queryFn: () => base44.entities.Standard.filter({ category: 'لفظي' }),
    initialData: [],
  });

  // جلب الأسئلة اللفظية
  const { data: questions = [], refetch } = useQuery({
    queryKey: ['questions', 'لفظي', selectedStandard, selectedDifficulty],
    queryFn: async () => {
      let filters = { question_type: 'لفظي' };
      if (selectedStandard !== 'all') filters.standard = selectedStandard;
      if (selectedDifficulty !== 'all') filters.difficulty = selectedDifficulty;
      return base44.entities.Question.filter(filters);
    },
    initialData: [],
  });

  // تحميل سؤال عشوائي
  const loadRandomQuestion = () => {
    if (questions.length === 0) return;
    
    const randomIndex = Math.floor(Math.random() * questions.length);
    const question = questions[randomIndex];
    setCurrentQuestion(question);
    
    // جلب معلومات المعيار
    const standard = standards.find(s => s.name === question.standard);
    setCurrentStandard(standard);
  };

  useEffect(() => {
    loadRandomQuestion();
  }, [questions]);

  const handleAnswer = async ({ isCorrect }) => {
    setStats(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1
    }));

    // حفظ النتيجة
    try {
      await base44.entities.Practice.create({
        user_email: (await base44.auth.me()).email,
        session_type: 'تدريب لفظي',
        standard: currentQuestion?.standard || 'عام',
        questions_answered: [{
          question_id: currentQuestion?.id,
          user_answer: isCorrect,
          is_correct: isCorrect,
          time_spent: 0
        }],
        total_questions: 1,
        correct_answers: isCorrect ? 1 : 0,
        score_percentage: isCorrect ? 100 : 0,
        completed: false
      });
    } catch (error) {
      console.error('Error saving practice:', error);
    }
  };

  const percentage = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">القسم اللفظي</h1>
                <p className="text-gray-600">تدرب على معايير اللفظي المختلفة</p>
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

        {/* Stats & Filters */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
            <CardContent className="pt-6">
              <div className="text-sm opacity-90 mb-1">الإجابات الصحيحة</div>
              <div className="text-3xl font-bold">{stats.correct} / {stats.total}</div>
              <div className="text-sm opacity-90 mt-1">{percentage}%</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <label className="text-sm text-gray-600 mb-2 block">المعيار</label>
              <Select value={selectedStandard} onValueChange={setSelectedStandard}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر المعيار" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المعايير</SelectItem>
                  {standards.map(standard => (
                    <SelectItem key={standard.id} value={standard.name}>
                      {standard.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <label className="text-sm text-gray-600 mb-2 block">الصعوبة</label>
              <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الصعوبة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المستويات</SelectItem>
                  <SelectItem value="سهل">سهل</SelectItem>
                  <SelectItem value="متوسط">متوسط</SelectItem>
                  <SelectItem value="صعب">صعب</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>

        {/* Question Card */}
        {currentQuestion ? (
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6"
          >
            <QuestionCard
              question={currentQuestion}
              standard={currentStandard}
              showStandard={true}
              showExplanation={true}
              onAnswer={handleAnswer}
              mode="practice"
            />
          </motion.div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">لا توجد أسئلة متاحة بالمعايير المحددة</p>
              <p className="text-sm text-gray-500 mt-2">جرب تغيير المعيار أو الصعوبة</p>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            onClick={loadRandomQuestion}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white"
          >
            <RotateCw className="w-4 h-4 ml-2" />
            سؤال جديد
          </Button>
        </div>

      </div>
    </div>
  );
}
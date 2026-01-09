import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import QuestionCard from "../components/QuestionCard";
import { Calculator, RotateCw, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

export default function QuantitativeSection() {
  const [selectedStandard, setSelectedStandard] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentStandard, setCurrentStandard] = useState(null);
  const [stats, setStats] = useState({ correct: 0, total: 0 });

  const { data: standards = [] } = useQuery({
    queryKey: ['standards', 'كمي'],
    queryFn: () => base44.entities.Standard.filter({ category: 'كمي' }),
    initialData: [],
  });

  const { data: questions = [] } = useQuery({
    queryKey: ['questions', 'كمي', selectedStandard, selectedDifficulty],
    queryFn: async () => {
      let filters = { question_type: 'كمي' };
      if (selectedStandard !== 'all') filters.standard = selectedStandard;
      if (selectedDifficulty !== 'all') filters.difficulty = selectedDifficulty;
      return base44.entities.Question.filter(filters);
    },
    initialData: [],
  });

  const loadRandomQuestion = () => {
    if (questions.length === 0) return;
    const randomIndex = Math.floor(Math.random() * questions.length);
    const question = questions[randomIndex];
    setCurrentQuestion(question);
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

    try {
      await base44.entities.Practice.create({
        user_email: (await base44.auth.me()).email,
        session_type: 'تدريب كمي',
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
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8">
      <div className="max-w-5xl mx-auto px-6">
        
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center">
                <Calculator className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">القسم الكمي</h1>
                <p className="text-gray-600">تدرب على معايير الكمي المختلفة</p>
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

        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-0">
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
              <Calculator className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">لا توجد أسئلة متاحة بالمعايير المحددة</p>
              <p className="text-sm text-gray-500 mt-2">جرب تغيير المعيار أو الصعوبة</p>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-3">
          <Button
            onClick={loadRandomQuestion}
            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
          >
            <RotateCw className="w-4 h-4 ml-2" />
            سؤال جديد
          </Button>
        </div>

      </div>
    </div>
  );
}
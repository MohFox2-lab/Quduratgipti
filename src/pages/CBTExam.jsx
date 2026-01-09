import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import QuestionCard from "../components/QuestionCard";
import { 
  Clock, ArrowLeft, ArrowRight, CheckCircle, 
  Bookmark, Monitor, AlertCircle, TrendingUp, Home, XCircle, Plus, Minus
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import confetti from 'canvas-confetti';

export default function CBTExam() {
  const [examStarted, setExamStarted] = useState(false);
  const [examType, setExamType] = useState('full'); // full, verbal, quantitative
  const [customTime, setCustomTime] = useState('');
  const [questionCount, setQuestionCount] = useState(30);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [selectedStandards, setSelectedStandards] = useState([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: allQuestions = [] } = useQuery({
    queryKey: ['questions'],
    queryFn: () => base44.entities.Question.list(),
    initialData: [],
  });

  const { data: allStandards = [] } = useQuery({
    queryKey: ['standards'],
    queryFn: () => base44.entities.Standard.list(),
    initialData: [],
  });

  const { data: bookmarks = [] } = useQuery({
    queryKey: ['bookmarks', user?.email],
    queryFn: () => base44.entities.BookmarkedQuestion.filter({ user_email: user.email }),
    enabled: !!user,
    initialData: [],
  });

  const bookmarkMutation = useMutation({
    mutationFn: ({ question_id, action }) => {
      if (action === 'add') {
        return base44.entities.BookmarkedQuestion.create({
          user_email: user.email,
          question_id: question_id
        });
      } else {
        const bookmark = bookmarks.find(b => b.question_id === question_id);
        return base44.entities.BookmarkedQuestion.delete(bookmark.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
    },
  });

  useEffect(() => {
    const bookmarkedSet = new Set(bookmarks.map(b => b.question_id));
    setBookmarkedIds(bookmarkedSet);
  }, [bookmarks]);

  useEffect(() => {
    if (examStarted && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleFinishExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [examStarted, timeRemaining]);

  const startExam = () => {
    let filtered = [];
    let timeInMinutes = 0;

    if (examType === 'verbal') {
      filtered = allQuestions.filter(q => q.question_type === 'لفظي');
      timeInMinutes = customTime ? parseInt(customTime) : 25;
    } else if (examType === 'quantitative') {
      filtered = allQuestions.filter(q => q.question_type === 'كمي');
      timeInMinutes = customTime ? parseInt(customTime) : 40;
    } else {
      filtered = allQuestions;
      timeInMinutes = customTime ? parseInt(customTime) : 65;
    }

    // Filter by standards if selected
    if (selectedStandards.length > 0) {
      filtered = filtered.filter(q => selectedStandards.includes(q.standard));
    }

    // Filter by difficulty if selected
    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(q => q.difficulty === selectedDifficulty);
    }

    // Balance between verbal and quantitative for full exam
    if (examType === 'full' && selectedStandards.length === 0) {
      const halfCount = Math.floor(questionCount / 2);
      const verbal = filtered.filter(q => q.question_type === 'لفظي').slice(0, halfCount);
      const quant = filtered.filter(q => q.question_type === 'كمي').slice(0, questionCount - halfCount);
      filtered = [...verbal, ...quant];
    } else {
      filtered = filtered.slice(0, questionCount);
    }

    const shuffled = filtered.sort(() => 0.5 - Math.random());
    setQuestions(shuffled);
    setAnswers(new Array(shuffled.length).fill(null));
    setCurrentIndex(0);
    setTimeRemaining(timeInMinutes * 60);
    setTotalTime(timeInMinutes * 60);
    setExamStarted(true);
    setShowResults(false);
  };

  const handleAnswer = ({ isCorrect, selectedIndex }) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = { isCorrect, selectedIndex, timeSpent: 0 };
    setAnswers(newAnswers);
  };

  const handleBookmark = () => {
    const currentQuestion = questions[currentIndex];
    const isBookmarked = bookmarkedIds.has(currentQuestion.id);
    
    bookmarkMutation.mutate({
      question_id: currentQuestion.id,
      action: isBookmarked ? 'remove' : 'add'
    });

    setBookmarkedIds(prev => {
      const newSet = new Set(prev);
      if (isBookmarked) {
        newSet.delete(currentQuestion.id);
      } else {
        newSet.add(currentQuestion.id);
      }
      return newSet;
    });
  };

  const handleFinishExam = async () => {
    const correctCount = answers.filter(a => a?.isCorrect).length;
    const percentage = Math.round((correctCount / questions.length) * 100);

    // تحليل الأداء حسب القسم
    const verbalQuestions = questions.filter(q => q.question_type === 'لفظي');
    const quantQuestions = questions.filter(q => q.question_type === 'كمي');
    
    const verbalCorrect = verbalQuestions.reduce((sum, q, idx) => {
      const qIndex = questions.indexOf(q);
      return sum + (answers[qIndex]?.isCorrect ? 1 : 0);
    }, 0);
    
    const quantCorrect = quantQuestions.reduce((sum, q, idx) => {
      const qIndex = questions.indexOf(q);
      return sum + (answers[qIndex]?.isCorrect ? 1 : 0);
    }, 0);

    try {
      await base44.entities.Practice.create({
        user_email: user.email,
        session_type: 'CBT - اختبار محوسب',
        standard: 'متنوع',
        questions_answered: questions.map((q, idx) => ({
          question_id: q.id,
          user_answer: answers[idx]?.selectedIndex || null,
          is_correct: answers[idx]?.isCorrect || false,
          time_spent: 0
        })),
        total_questions: questions.length,
        correct_answers: correctCount,
        score_percentage: percentage,
        time_taken: Math.round((totalTime - timeRemaining) / 60),
        completed: true,
        completed_date: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving exam:', error);
    }

    if (percentage >= 70) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    setShowResults(true);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentIndex];
  const answeredCount = answers.filter(a => a !== null).length;
  const correctCount = answers.filter(a => a?.isCorrect).length;
  const progress = (answeredCount / questions.length) * 100;

  // Setup Screen
  if (!examStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex items-center justify-between mb-12">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center flex-1"
            >
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Monitor className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900 mb-3">اختبار القدرات المحوسب (CBT)</h1>
              <p className="text-lg text-gray-600">تجربة محاكاة كاملة للاختبار المحوسب الفعلي</p>
            </motion.div>
            
            <Link to={createPageUrl('Home')}>
              <Button variant="outline" className="gap-2">
                <Home className="w-4 h-4" />
                الرئيسية
              </Button>
            </Link>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>اختر نوع الاختبار</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <button
                  onClick={() => setExamType('verbal')}
                  className={`p-6 rounded-2xl border-2 transition-all ${
                    examType === 'verbal' 
                      ? 'border-blue-500 bg-blue-50 shadow-lg' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-4xl mb-2">📚</div>
                  <div className="font-bold mb-1">لفظي</div>
                  <div className="text-sm text-gray-600">30 سؤال • 25 دقيقة</div>
                  <div className="text-xs text-blue-600 font-bold mt-2">
                    متاح: {allQuestions.filter(q => q.question_type === 'لفظي').length} سؤال
                  </div>
                </button>

                <button
                  onClick={() => setExamType('quantitative')}
                  className={`p-6 rounded-2xl border-2 transition-all ${
                    examType === 'quantitative' 
                      ? 'border-green-500 bg-green-50 shadow-lg' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-4xl mb-2">🔢</div>
                  <div className="font-bold mb-1">كمي</div>
                  <div className="text-sm text-gray-600">30 سؤال • 40 دقيقة</div>
                  <div className="text-xs text-green-600 font-bold mt-2">
                    متاح: {allQuestions.filter(q => q.question_type === 'كمي').length} سؤال
                  </div>
                </button>

                <button
                  onClick={() => setExamType('full')}
                  className={`p-6 rounded-2xl border-2 transition-all ${
                    examType === 'full' 
                      ? 'border-purple-500 bg-purple-50 shadow-lg' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-4xl mb-2">🎯</div>
                  <div className="font-bold mb-1">كامل</div>
                  <div className="text-sm text-gray-600">60 سؤال • 65 دقيقة</div>
                  <div className="text-xs text-purple-600 font-bold mt-2">
                    متاح: {allQuestions.length} سؤال
                  </div>
                </button>
              </div>

              {/* Question Count Stepper */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  عدد الأسئلة
                </label>
                <div className="flex items-center justify-center gap-4">
                  <Button
                    type="button"
                    onClick={() => {
                      const maxQuestions = examType === 'full' ? allQuestions.length :
                        examType === 'verbal' ? allQuestions.filter(q => q.question_type === 'لفظي').length :
                        allQuestions.filter(q => q.question_type === 'كمي').length;
                      if (questionCount < maxQuestions) {
                        setQuestionCount(questionCount + 1);
                      }
                    }}
                    disabled={
                      questionCount >= (examType === 'full' ? allQuestions.length :
                        examType === 'verbal' ? allQuestions.filter(q => q.question_type === 'لفظي').length :
                        allQuestions.filter(q => q.question_type === 'كمي').length)
                    }
                    className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-6 h-6" />
                  </Button>

                  <div className="px-8 py-4 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl shadow-lg">
                    <div className="text-4xl font-bold text-white text-center">
                      {questionCount}
                    </div>
                    <div className="text-xs text-amber-50 text-center mt-1">سؤال</div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => {
                      if (questionCount > 1) {
                        setQuestionCount(questionCount - 1);
                      }
                    }}
                    disabled={questionCount <= 1}
                    className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-6 h-6" />
                  </Button>
                </div>
                <p className="text-xs text-gray-500 text-center mt-3">
                  متاح: {examType === 'full' ? allQuestions.length :
                    examType === 'verbal' ? allQuestions.filter(q => q.question_type === 'لفظي').length :
                    allQuestions.filter(q => q.question_type === 'كمي').length} سؤال
                </p>
              </div>

              {/* Custom Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الوقت المخصص (بالدقائق) - اختياري
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    placeholder={
                      examType === 'verbal' ? '25 دقيقة (افتراضي)' :
                      examType === 'quantitative' ? '40 دقيقة (افتراضي)' :
                      '65 دقيقة (افتراضي)'
                    }
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                  />
                  {customTime && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCustomTime('')}
                      className="text-red-600"
                    >
                      إلغاء
                    </Button>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  اترك الحقل فارغاً لاستخدام الوقت الافتراضي
                </p>
              </div>

              {/* Advanced Options */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h3 className="font-bold text-blue-900 mb-3">خيارات متقدمة (تخصيص الاختبار)</h3>
                
                {/* Standards Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-blue-800 mb-2">
                    المعايير المحددة (اختياري)
                  </label>
                  <div className="max-h-48 overflow-y-auto border rounded-xl p-3 bg-white">
                    <div className="space-y-2">
                      {allStandards
                        .filter(s => 
                          examType === 'full' ? true :
                          examType === 'verbal' ? s.category === 'لفظي' :
                          s.category === 'كمي'
                        )
                        .map(standard => (
                          <label
                            key={standard.id}
                            className="flex items-center justify-between p-2 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={selectedStandards.includes(standard.name)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedStandards([...selectedStandards, standard.name]);
                                  } else {
                                    setSelectedStandards(selectedStandards.filter(s => s !== standard.name));
                                  }
                                }}
                                className="w-4 h-4 text-blue-600 rounded"
                              />
                              <span className="text-sm text-gray-700">{standard.name}</span>
                            </div>
                            <span className="text-xs text-gray-500">
                              ({allQuestions.filter(q => q.standard === standard.name).length} سؤال)
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Difficulty Selection */}
                <div>
                  <label className="block text-sm font-medium text-blue-800 mb-2">
                    مستوى الصعوبة
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => setSelectedDifficulty('all')}
                      className={`p-2 rounded-lg border-2 font-medium text-sm transition-all ${
                        selectedDifficulty === 'all' 
                          ? 'border-blue-500 bg-blue-100 text-blue-700' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      الكل
                    </button>
                    <button
                      onClick={() => setSelectedDifficulty('سهل')}
                      className={`p-2 rounded-lg border-2 font-medium text-sm transition-all ${
                        selectedDifficulty === 'سهل' 
                          ? 'border-green-500 bg-green-100 text-green-700' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      سهل
                    </button>
                    <button
                      onClick={() => setSelectedDifficulty('متوسط')}
                      className={`p-2 rounded-lg border-2 font-medium text-sm transition-all ${
                        selectedDifficulty === 'متوسط' 
                          ? 'border-yellow-500 bg-yellow-100 text-yellow-700' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      متوسط
                    </button>
                    <button
                      onClick={() => setSelectedDifficulty('صعب')}
                      className={`p-2 rounded-lg border-2 font-medium text-sm transition-all ${
                        selectedDifficulty === 'صعب' 
                          ? 'border-red-500 bg-red-100 text-red-700' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      صعب
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-amber-800">
                    <p className="font-bold mb-2">تعليمات مهمة:</p>
                    <ul className="space-y-1">
                      <li>• المؤقت سيبدأ تلقائيًا عند بدء الاختبار</li>
                      <li>• يمكنك حفظ الأسئلة الصعبة لمراجعتها لاحقًا</li>
                      <li>• لا يمكن إيقاف المؤقت أو العودة بعد الانتهاء</li>
                      <li>• ستظهر النتائج التفصيلية فور الانتهاء</li>
                    </ul>
                  </div>
                </div>
              </div>

              <Button
                onClick={startExam}
                className="w-full bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white text-lg py-6"
                disabled={allQuestions.length === 0}
              >
                <Monitor className="w-5 h-5 ml-2" />
                ابدأ الاختبار المحوسب
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Results Screen
  if (showResults) {
    const correctCount = answers.filter(a => a?.isCorrect).length;
    const percentage = Math.round((correctCount / questions.length) * 100);
    const timeSpent = Math.round((totalTime - timeRemaining) / 60);
    
    const verbalQuestions = questions.filter(q => q.question_type === 'لفظي');
    const quantQuestions = questions.filter(q => q.question_type === 'كمي');
    
    const verbalCorrect = verbalQuestions.reduce((sum, q) => {
      const qIndex = questions.indexOf(q);
      return sum + (answers[qIndex]?.isCorrect ? 1 : 0);
    }, 0);
    
    const quantCorrect = quantQuestions.reduce((sum, q) => {
      const qIndex = questions.indexOf(q);
      return sum + (answers[qIndex]?.isCorrect ? 1 : 0);
    }, 0);

    const verbalPercentage = verbalQuestions.length > 0 
      ? Math.round((verbalCorrect / verbalQuestions.length) * 100) 
      : 0;
    const quantPercentage = quantQuestions.length > 0 
      ? Math.round((quantCorrect / quantQuestions.length) * 100) 
      : 0;

    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-12">
        <div className="max-w-5xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="overflow-hidden mb-6">
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white text-center">
                <CheckCircle className="w-20 h-20 mx-auto mb-4" />
                <h2 className="text-3xl font-bold mb-2">انتهى الاختبار المحوسب!</h2>
                <p className="text-green-100">نتيجتك النهائية</p>
              </div>
              
              <CardContent className="p-8">
                <div className="grid md:grid-cols-4 gap-6 mb-8">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-green-600 mb-1">{percentage}%</div>
                    <div className="text-sm text-gray-600">النسبة المئوية</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900 mb-1">{correctCount}</div>
                    <div className="text-sm text-gray-600">إجابات صحيحة</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900 mb-1">{questions.length - correctCount}</div>
                    <div className="text-sm text-gray-600">إجابات خاطئة</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-bold text-blue-600 mb-1">{timeSpent}</div>
                    <div className="text-sm text-gray-600">دقيقة مستغرقة</div>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    تحليل الأداء حسب القسم
                  </h3>
                  
                  {verbalQuestions.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-gray-700 flex items-center gap-2">
                          📚 القسم اللفظي
                        </span>
                        <span className="text-gray-600">
                          {verbalCorrect} / {verbalQuestions.length} ({verbalPercentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className={`h-3 rounded-full transition-all ${
                            verbalPercentage >= 70 ? 'bg-green-500' :
                            verbalPercentage >= 50 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${verbalPercentage}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {quantQuestions.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-gray-700 flex items-center gap-2">
                          🔢 القسم الكمي
                        </span>
                        <span className="text-gray-600">
                          {quantCorrect} / {quantQuestions.length} ({quantPercentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className={`h-3 rounded-full transition-all ${
                            quantPercentage >= 70 ? 'bg-green-500' :
                            quantPercentage >= 50 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${quantPercentage}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={() => {
                      setExamStarted(false);
                      setShowResults(false);
                    }}
                    className="w-full bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white"
                  >
                    اختبار جديد
                  </Button>
                  <Link to={createPageUrl('Home')}>
                    <Button variant="outline" className="w-full gap-2">
                      <Home className="w-4 h-4" />
                      الصفحة الرئيسية
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  // Exam Screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 py-6">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Timer & Progress Bar */}
        <Card className="mb-6 sticky top-4 z-10 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${
                  timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  <Clock className="w-5 h-5" />
                  <span className="font-bold text-lg">{formatTime(timeRemaining)}</span>
                </div>
                <div className="text-sm text-gray-600">
                  سؤال <span className="font-bold text-gray-900">{currentIndex + 1}</span> من {questions.length}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-xs">
                      {correctCount}
                    </span>
                    <span className="text-gray-600">الإجابات الصحيحة</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center font-bold text-xs">
                      {questions.length - answeredCount}
                    </span>
                    <span className="text-gray-600">متبقي</span>
                  </div>
                </div>
                <Button
                  onClick={handleBookmark}
                  variant={bookmarkedIds.has(currentQuestion?.id) ? "default" : "outline"}
                  size="sm"
                  className="gap-2"
                >
                  <Bookmark className="w-4 h-4" />
                  {bookmarkedIds.has(currentQuestion?.id) ? 'محفوظ' : 'حفظ'}
                </Button>
              </div>
            </div>
            <Progress value={progress} className="h-2" />
          </CardContent>
        </Card>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          {currentQuestion && (
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="mb-6"
            >
              <QuestionCard
                question={currentQuestion}
                standard={null}
                showStandard={false}
                showExplanation={false}
                onAnswer={handleAnswer}
                mode="exam"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Button
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                variant="outline"
                className="gap-2"
              >
                <ArrowRight className="w-4 h-4" />
                السابق
              </Button>

              <Button
                onClick={() => setShowFinishDialog(true)}
                variant="destructive"
                className="gap-2 bg-orange-500 hover:bg-orange-600"
              >
                <XCircle className="w-4 h-4" />
                إنهاء الاختبار
              </Button>

              <Button
                onClick={() => setCurrentIndex(prev => prev + 1)}
                disabled={currentIndex >= questions.length - 1}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white"
              >
                التالي
                <ArrowLeft className="w-4 h-4 mr-2" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Finish Dialog */}
        <AlertDialog open={showFinishDialog} onOpenChange={setShowFinishDialog}>
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-10 h-10 text-amber-600" />
                </div>
              </div>
              <AlertDialogTitle className="text-center text-2xl text-amber-600">
                إنهاء التدريب
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center space-y-4">
                <p className="text-lg text-gray-900 font-medium">
                  هل أنت متأكد من إنهاء التدريب و إظهار النتيجة؟
                </p>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-600">
                    <span className="font-bold">تحذير:</span> سيتم اعتبار الأسئلة الغير مجابة إجابات خاطئة، مما سيؤثر على تقييمك النهائي بالسلب
                  </p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex gap-3 sm:gap-3">
              <AlertDialogCancel className="flex-1 bg-red-500 hover:bg-red-600 text-white">
                استكمال التدريب
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleFinishExam}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                إنهاء التدريب
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
    </div>
  );
}
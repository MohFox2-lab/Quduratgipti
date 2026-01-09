import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import QuestionCard from "../components/QuestionCard";
import { Trophy, ArrowRight, ArrowLeft, CheckCircle, Home, XCircle, AlertCircle, Clock, Bookmark, Plus, Minus } from 'lucide-react';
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

export default function MockExam() {
  const [examStarted, setExamStarted] = useState(false);
  const [examType, setExamType] = useState('verbal'); // verbal, quantitative, full
  const [questionCount, setQuestionCount] = useState(20);
  const [customTime, setCustomTime] = useState('');
  const [selectedStandards, setSelectedStandards] = useState([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [currentQuestions, setCurrentQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [standards, setStandards] = useState([]);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [showAnswers, setShowAnswers] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState(new Set());

  const urlParams = new URLSearchParams(window.location.search);
  const typeParam = urlParams.get('type');

  useEffect(() => {
    if (typeParam) {
      if (typeParam === 'verbal') setExamType('verbal');
      else if (typeParam === 'quantitative') setExamType('quantitative');
      else if (typeParam === 'full') setExamType('full');
    }
  }, [typeParam]);

  const { data: allQuestions = [] } = useQuery({
    queryKey: ['questions'],
    queryFn: () => base44.entities.Question.list(),
    initialData: [],
  });

  const { data: allStandards = [] } = useQuery({
    queryKey: ['standards'],
    queryFn: () => base44.entities.Standard.list(),
    initialData: [],
    onSuccess: (data) => setStandards(data)
  });

  const startExam = () => {
    let filtered = [];
    
    // Filter by question type
    if (examType === 'verbal') {
      filtered = allQuestions.filter(q => q.question_type === 'لفظي');
    } else if (examType === 'quantitative') {
      filtered = allQuestions.filter(q => q.question_type === 'كمي');
    } else if (examType === 'full') {
      filtered = allQuestions;
    }

    // Filter by standards if selected
    if (selectedStandards.length > 0) {
      filtered = filtered.filter(q => selectedStandards.includes(q.standard));
    }

    // Filter by difficulty if selected
    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(q => q.difficulty === selectedDifficulty);
    }

    // For full exam, balance between verbal and quantitative
    if (examType === 'full' && selectedStandards.length === 0) {
      const verbal = filtered.filter(q => q.question_type === 'لفظي');
      const quant = filtered.filter(q => q.question_type === 'كمي');
      const halfCount = Math.floor(questionCount / 2);
      filtered = [
        ...verbal.sort(() => 0.5 - Math.random()).slice(0, halfCount),
        ...quant.sort(() => 0.5 - Math.random()).slice(0, questionCount - halfCount)
      ].sort(() => 0.5 - Math.random());
    }

    const selected = filtered
      .sort(() => 0.5 - Math.random())
      .slice(0, questionCount);

    if (selected.length === 0) {
      alert('لا توجد أسئلة متاحة بناءً على المعايير المحددة');
      return;
    }

    setCurrentQuestions(selected);
    setAnswers(new Array(selected.length).fill(null));
    setShowAnswers(new Array(selected.length).fill(false));
    setCurrentIndex(0);
    
    // Set timer based on exam type or custom time
    let timeInMinutes = 0;
    if (customTime && parseInt(customTime) > 0) {
      timeInMinutes = parseInt(customTime);
    } else {
      if (examType === 'verbal') {
        timeInMinutes = Math.ceil(selected.length * 1.25); // 1.25 min per question
      } else if (examType === 'quantitative') {
        timeInMinutes = Math.ceil(selected.length * 1.33); // 1.33 min per question
      } else {
        timeInMinutes = Math.ceil(selected.length * 1.08); // 1.08 min per question
      }
    }
    setTimeRemaining(timeInMinutes * 60);
    
    setExamStarted(true);
    setShowResults(false);
    setBookmarkedQuestions(new Set());
    };

  const handleAnswer = ({ isCorrect, selectedIndex }) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = { isCorrect, selectedIndex };
    setAnswers(newAnswers);
  };

  const toggleShowAnswer = () => {
    const newShowAnswers = [...showAnswers];
    newShowAnswers[currentIndex] = !newShowAnswers[currentIndex];
    setShowAnswers(newShowAnswers);
  };

  const toggleBookmark = () => {
    const newBookmarked = new Set(bookmarkedQuestions);
    if (newBookmarked.has(currentIndex)) {
      newBookmarked.delete(currentIndex);
    } else {
      newBookmarked.add(currentIndex);
    }
    setBookmarkedQuestions(newBookmarked);
  };

  // Timer effect
  useEffect(() => {
    if (examStarted && !showResults && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            finishExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [examStarted, showResults, timeRemaining]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const nextQuestion = () => {
    if (currentIndex < currentQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const previousQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const finishExam = async () => {
    const correctCount = answers.filter(a => a?.isCorrect).length;
    const percentage = Math.round((correctCount / currentQuestions.length) * 100);

    try {
      const user = await base44.auth.me();
      await base44.entities.Practice.create({
        user_email: user.email,
        session_type: examType === 'verbal' ? 'اختبار محاكي لفظي' : 
                     examType === 'quantitative' ? 'اختبار محاكي كمي' : 'اختبار محاكي كامل',
        standard: 'متنوع',
        questions_answered: currentQuestions.map((q, idx) => ({
          question_id: q.id,
          user_answer: answers[idx]?.selectedIndex || null,
          is_correct: answers[idx]?.isCorrect || false,
          time_spent: 0
        })),
        total_questions: currentQuestions.length,
        correct_answers: correctCount,
        score_percentage: percentage,
        completed: true,
        completed_date: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving exam:', error);
    }

    setShowResults(true);
  };

  const currentQuestion = currentQuestions[currentIndex];
  const currentStandard = currentQuestion 
    ? standards.find(s => s.name === currentQuestion.standard) 
    : null;
  const correctCount = answers.filter(a => a?.isCorrect).length;
  const answeredCount = answers.filter(a => a !== null).length;
  const remainingCount = currentQuestions.length - answeredCount;
  const percentage = currentQuestions.length > 0 
    ? Math.round((correctCount / currentQuestions.length) * 100) 
    : 0;

  if (!examStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">الاختبار المحاكي</h1>
            <p className="text-lg text-gray-600">اختبر نفسك في بيئة مشابهة للاختبار الحقيقي</p>
            </motion.div>

            <Link to={createPageUrl('Home')}>
            <Button variant="outline" className="gap-2">
              <Home className="w-4 h-4" />
              الرئيسية
            </Button>
            </Link>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6" dir="rtl">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="basic">إعدادات الاختبار</TabsTrigger>
              <TabsTrigger value="advanced">خيارات متقدمة (تخصيص الاختبار)</TabsTrigger>
            </TabsList>

            <TabsContent value="basic">
              <Card>
                <CardContent className="pt-6 space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">نوع الاختبار</label>
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        onClick={() => {
                          setExamType('verbal');
                          setSelectedStandards([]);
                        }}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          examType === 'verbal' 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-bold mb-1">لفظي</div>
                        <div className="text-xs text-gray-600">اختبار القسم اللفظي فقط</div>
                        <div className="text-xs text-blue-600 font-bold mt-1">
                          متاح: {allQuestions.filter(q => q.question_type === 'لفظي').length} سؤال
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setExamType('quantitative');
                          setSelectedStandards([]);
                        }}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          examType === 'quantitative' 
                            ? 'border-green-500 bg-green-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-bold mb-1">كمي</div>
                        <div className="text-xs text-gray-600">اختبار القسم الكمي فقط</div>
                        <div className="text-xs text-green-600 font-bold mt-1">
                          متاح: {allQuestions.filter(q => q.question_type === 'كمي').length} سؤال
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setExamType('full');
                          setSelectedStandards([]);
                        }}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          examType === 'full' 
                            ? 'border-purple-500 bg-purple-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-bold mb-1">كامل</div>
                        <div className="text-xs text-gray-600">لفظي + كمي معاً</div>
                        <div className="text-xs text-purple-600 font-bold mt-1">
                          متاح: {allQuestions.length} سؤال
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">عدد الأسئلة</label>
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
                        className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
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
                        className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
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
                        placeholder="مثال: 30 دقيقة"
                        className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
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
                      اترك الحقل فارغاً لحساب الوقت تلقائياً بناءً على عدد الأسئلة
                    </p>
                  </div>

                  <Button
                    onClick={startExam}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white text-lg py-6"
                  >
                    <Trophy className="w-5 h-5 ml-2" />
                    ابدأ الاختبار
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="advanced">
              <Card>
                <CardContent className="pt-6 space-y-6">
                  {/* Standard Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      المعايير المحددة (اختياري)
                    </label>

                    {/* Verbal Standards */}
                    {(examType === 'verbal' || examType === 'full') && (
                      <details className="border rounded-xl bg-white mb-3">
                        <summary className="p-3 cursor-pointer font-medium text-blue-700 hover:bg-blue-50 rounded-xl flex items-center justify-between">
                          <span>📚 المعايير اللفظية</span>
                          <span className="text-xs text-gray-500">
                            ({allStandards.filter(s => s.category === 'لفظي').length} معيار)
                          </span>
                        </summary>
                        <div className="max-h-48 overflow-y-auto p-3 pt-0">
                          <div className="space-y-2">
                            {allStandards
                              .filter(s => s.category === 'لفظي')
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
                      </details>
                    )}

                    {/* Quantitative Standards */}
                    {(examType === 'quantitative' || examType === 'full') && (
                      <details className="border rounded-xl bg-white mb-3">
                        <summary className="p-3 cursor-pointer font-medium text-green-700 hover:bg-green-50 rounded-xl flex items-center justify-between">
                          <span>🔢 المعايير الكمية</span>
                          <span className="text-xs text-gray-500">
                            ({allStandards.filter(s => s.category === 'كمي').length} معيار)
                          </span>
                        </summary>
                        <div className="max-h-48 overflow-y-auto p-3 pt-0">
                          <div className="space-y-2">
                            {allStandards
                              .filter(s => s.category === 'كمي')
                              .map(standard => (
                                <label
                                  key={standard.id}
                                  className="flex items-center justify-between p-2 hover:bg-green-50 rounded-lg cursor-pointer transition-colors"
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
                                      className="w-4 h-4 text-green-600 rounded"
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
                      </details>
                    )}

                    {selectedStandards.length > 0 && (
                      <div className="mt-2 text-xs text-purple-600 bg-purple-50 p-2 rounded-lg">
                        ✓ تم اختيار {selectedStandards.length} معيار
                      </div>
                    )}
                  </div>

                  {/* Difficulty Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      مستوى الصعوبة
                    </label>
                    <div className="grid grid-cols-4 gap-3">
                      <button
                        onClick={() => setSelectedDifficulty('all')}
                        className={`p-3 rounded-xl border-2 font-medium transition-all ${
                          selectedDifficulty === 'all' 
                            ? 'border-purple-500 bg-purple-50 text-purple-700' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        الكل
                      </button>
                      <button
                        onClick={() => setSelectedDifficulty('سهل')}
                        className={`p-3 rounded-xl border-2 font-medium transition-all ${
                          selectedDifficulty === 'سهل' 
                            ? 'border-green-500 bg-green-50 text-green-700' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        سهل
                      </button>
                      <button
                        onClick={() => setSelectedDifficulty('متوسط')}
                        className={`p-3 rounded-xl border-2 font-medium transition-all ${
                          selectedDifficulty === 'متوسط' 
                            ? 'border-yellow-500 bg-yellow-50 text-yellow-700' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        متوسط
                      </button>
                      <button
                        onClick={() => setSelectedDifficulty('صعب')}
                        className={`p-3 rounded-xl border-2 font-medium transition-all ${
                          selectedDifficulty === 'صعب' 
                            ? 'border-red-500 bg-red-50 text-red-700' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        صعب
                      </button>
                    </div>
                  </div>

                  {/* Preview Count */}
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <span className="font-bold">عدد الأسئلة المتاحة: </span>
                        {(() => {
                          let filtered = allQuestions.filter(q => 
                            examType === 'full' ? true :
                            examType === 'verbal' ? q.question_type === 'لفظي' :
                            q.question_type === 'كمي'
                          );
                          if (selectedStandards.length > 0) {
                            filtered = filtered.filter(q => selectedStandards.includes(q.standard));
                          }
                          if (selectedDifficulty !== 'all') {
                            filtered = filtered.filter(q => q.difficulty === selectedDifficulty);
                          }
                          return filtered.length;
                        })()}
                        {' '}سؤال
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={startExam}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white text-lg py-6"
                  >
                    <Trophy className="w-5 h-5 ml-2" />
                    ابدأ الاختبار
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white text-center">
                <CheckCircle className="w-20 h-20 mx-auto mb-4" />
                <h2 className="text-3xl font-bold mb-2">انتهى الاختبار!</h2>
                <p className="text-green-100">نتيجتك النهائية</p>
              </div>
              
              <CardContent className="p-8">
                <div className="grid md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-gray-900 mb-1">{correctCount}</div>
                    <div className="text-sm text-gray-600">إجابات صحيحة</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-gray-900 mb-1">{currentQuestions.length - correctCount}</div>
                    <div className="text-sm text-gray-600">إجابات خاطئة</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-green-600 mb-1">{percentage}%</div>
                    <div className="text-sm text-gray-600">النسبة المئوية</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={() => {
                      setExamStarted(false);
                      setShowResults(false);
                    }}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white"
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 py-8">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Stats Bar */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              {/* Timer */}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${
                timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
              }`}>
                <Clock className="w-5 h-5" />
                <span className="font-bold text-lg">{formatTime(timeRemaining)}</span>
              </div>

              {/* Question Number */}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>سؤال</span>
                <span className="font-bold text-gray-900">{currentIndex + 1}</span>
                <span>من</span>
                <span className="font-bold text-gray-900">{currentQuestions.length}</span>
              </div>

              {/* Correct Answers */}
              <div className="flex items-center gap-2 px-3 py-2 bg-green-50 rounded-lg">
                <span className="text-sm text-gray-600">الإجابات الصحيحة</span>
                <span className="font-bold text-green-600">{correctCount}</span>
              </div>

              {/* Remaining */}
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">متبقي</span>
                <span className="font-bold text-gray-700">{remainingCount}</span>
              </div>

              {/* Bookmark Button */}
              <Button
                onClick={toggleBookmark}
                variant="outline"
                size="sm"
                className={`gap-2 ${bookmarkedQuestions.has(currentIndex) ? 'bg-amber-50 border-amber-500 text-amber-700' : ''}`}
              >
                <Bookmark className={`w-4 h-4 ${bookmarkedQuestions.has(currentIndex) ? 'fill-amber-500' : ''}`} />
                حفظ
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Question */}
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
                standard={currentStandard}
                showStandard={false}
                showExplanation={showAnswers[currentIndex]}
                onAnswer={handleAnswer}
                mode="exam"
              />

              {/* Show Answer Button */}
              {answers[currentIndex] !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4"
                >
                  <Button
                    onClick={toggleShowAnswer}
                    variant="outline"
                    className="w-full gap-2 bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700"
                  >
                    <AlertCircle className="w-4 h-4" />
                    {showAnswers[currentIndex] ? 'إخفاء الإجابة والشرح' : 'عرض الإجابة الصحيحة والشرح'}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex gap-3">
          <Button
            onClick={previousQuestion}
            disabled={currentIndex === 0}
            variant="outline"
          >
            <ArrowRight className="w-4 h-4 ml-2" />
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
            onClick={nextQuestion}
            disabled={currentIndex >= currentQuestions.length - 1}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white"
          >
            التالي
            <ArrowLeft className="w-4 h-4 mr-2" />
          </Button>
        </div>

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
                onClick={finishExam}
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
import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function QuestionCard({ 
  question, 
  standard, 
  showStandard = true, 
  showExplanation = true,
  onAnswer = null,
  mode = 'practice'
}) {
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showStandardDetails, setShowStandardDetails] = useState(showStandard);

  const handleAnswer = (index) => {
    if (isAnswered) return;
    
    setSelectedAnswer(index);
    setIsAnswered(true);
    
    const isCorrect = index === question.correct_answer;
    if (onAnswer) {
      onAnswer({ isCorrect, selectedIndex: index });
    }
  };

  const getChoiceClass = (index) => {
    if (!isAnswered) {
      return "border-gray-200 hover:border-blue-400 hover:bg-blue-50";
    }
    
    if (index === question.correct_answer) {
      return "border-green-400 bg-green-50";
    }
    
    if (index === selectedAnswer && selectedAnswer !== question.correct_answer) {
      return "border-red-400 bg-red-50";
    }
    
    return "border-gray-200 opacity-50";
  };

  const choices = ['a', 'b', 'c', 'd'];

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6 space-y-4">
        {/* Standard Explanation */}
        <AnimatePresence>
          {showStandard && standard && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-200 mb-4"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-bold text-amber-900 mb-2">{standard.name}</h4>
                  <p className="text-sm text-amber-800 leading-relaxed whitespace-pre-line">{standard.description}</p>
                  {standard.example_question && (
                    <div className="mt-3 bg-white/70 rounded-lg p-3">
                      <div className="text-xs font-bold text-amber-900 mb-1">مثال:</div>
                      <div className="text-sm text-amber-800">{standard.example_question}</div>
                      {standard.example_solution && (
                        <div className="text-xs text-amber-700 mt-1">
                          <span className="font-bold">الحل:</span> {standard.example_solution}
                        </div>
                      )}
                    </div>
                  )}
                  {standard.tips && standard.tips.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {standard.tips.map((tip, idx) => (
                        <div key={idx} className="text-xs text-amber-700 bg-white/50 rounded-lg p-2">
                          <span className="font-bold">💡 نصيحة {standard.tips.length > 1 ? idx + 1 : ''}:</span> {tip}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SVG Drawing */}
        {question.svg_drawing && (
          <div className="mb-4 p-4 rounded-xl border bg-white shadow-sm">
            <div 
              dangerouslySetInnerHTML={{ __html: question.svg_drawing }} 
              className="flex items-center justify-center"
            />
          </div>
        )}

        {/* Question Image */}
        {question.image_url && (
          <div className="rounded-xl overflow-hidden border bg-white p-3">
            <img 
              src={question.image_url} 
              alt="صورة السؤال" 
              className="w-full max-h-96 object-contain"
            />
          </div>
        )}

        {/* Question Text */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className="px-2 py-1 rounded-full bg-gray-100">
              {question.question_type}
            </span>
            <span className="px-2 py-1 rounded-full bg-gray-100">
              {question.difficulty}
            </span>
            <span className="px-2 py-1 rounded-full bg-gray-100">
              {question.standard}
            </span>
          </div>

          <p className="text-xl font-medium text-gray-900 leading-relaxed">
            {question.question_text}
          </p>
        </div>

        {/* Choices */}
        <div className="grid gap-3">
          {choices.map((choice, index) => {
            const optionKey = `option_${choice}`;
            const optionText = question[optionKey];
            
            if (!optionText) return null;

            return (
              <motion.button
                key={choice}
                whileHover={!isAnswered ? { scale: 1.01 } : {}}
                whileTap={!isAnswered ? { scale: 0.99 } : {}}
                onClick={() => handleAnswer(choice)}
                disabled={isAnswered}
                className={`
                  relative w-full text-right px-4 py-3 rounded-xl border-2 transition-all
                  ${getChoiceClass(choice)}
                  ${!isAnswered ? 'cursor-pointer' : 'cursor-default'}
                `}
              >
                <div className="flex items-center gap-3">
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0
                    ${isAnswered && choice === question.correct_answer 
                      ? 'bg-green-500 text-white' 
                      : isAnswered && choice === selectedAnswer 
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-700'
                    }
                  `}>
                    {choice.toUpperCase()}
                  </div>
                  <span className="text-base flex-1">{optionText}</span>
                  
                  {isAnswered && choice === question.correct_answer && (
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                  )}
                  {isAnswered && choice === selectedAnswer && choice !== question.correct_answer && (
                    <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Explanation */}
        <AnimatePresence>
          {showExplanation && isAnswered && question.explanation && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`
                rounded-2xl p-4 border-2
                ${selectedAnswer === question.correct_answer 
                  ? 'bg-green-50 border-green-300' 
                  : 'bg-red-50 border-red-300'
                }
              `}
            >
              <div className="flex items-start gap-2">
                {selectedAnswer === question.correct_answer ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <h5 className={`font-bold mb-2 ${
                    selectedAnswer === question.correct_answer ? 'text-green-900' : 'text-red-900'
                  }`}>
                    {selectedAnswer === question.correct_answer ? '✅ إجابة صحيحة!' : '❌ إجابة خاطئة'}
                  </h5>
                  <div className={`text-sm leading-relaxed ${
                    selectedAnswer === question.correct_answer ? 'text-green-800' : 'text-red-800'
                  }`}>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold mb-1">✅ لماذا الإجابة الصحيحة:</p>
                        <p className="whitespace-pre-line">{question.explanation}</p>
                      </div>
                      {question.wrong_reasons && (
                        <div>
                          <p className="font-semibold mb-1">❌ لماذا الخيارات الأخرى خاطئة:</p>
                          <p className="whitespace-pre-line text-xs">{question.wrong_reasons}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
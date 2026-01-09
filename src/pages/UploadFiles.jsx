import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, File, Trash2, CheckCircle, Loader2, Home, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

export default function UploadFiles() {
  const [uploading, setUploading] = useState(false);
  const [fileType, setFileType] = useState('نموذج سابق');
  const [category, setCategory] = useState('عام');
  const [description, setDescription] = useState('');
  const [isDirectImport, setIsDirectImport] = useState(false);
  const [importing, setImporting] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: files = [] } = useQuery({
    queryKey: ['files', user?.email],
    queryFn: () => base44.entities.UploadedFile.filter({ user_email: user.email }),
    enabled: !!user,
    initialData: [],
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.UploadedFile.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
    },
  });

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const supportedFormats = ['.csv', '.json', '.txt'];
    const isSupportedFormat = supportedFormats.some(ext => fileName.endsWith(ext));

    // Check if direct import is selected for unsupported files
    if (isDirectImport && !isSupportedFormat) {
      alert('الاستيراد المباشر متاح فقط لملفات: CSV, JSON, TXT\n(بدون ذكاء اصطناعي - معالجة مباشرة)');
      return;
    }

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Direct import of questions from supported files (NO AI - Pure parsing)
      if (isDirectImport && isSupportedFormat) {
        setImporting(true);
        
        try {
          const parseResult = await base44.functions.invoke('parseQuestionsFile', {
            file_url: file_url
          });

          if (parseResult.data.success && parseResult.data.questions) {
            const questions = parseResult.data.questions;
            
            // Add questions to database
            for (const q of questions) {
              await base44.entities.Question.create({
                question_text: q.question_text || '',
                question_type: q.question_type || category,
                standard: q.standard || 'غير محدد',
                difficulty: q.difficulty || 'متوسط',
                option_a: q.option_a || '',
                option_b: q.option_b || '',
                option_c: q.option_c || '',
                option_d: q.option_d || '',
                correct_answer: q.correct_answer || 'a',
                explanation: q.explanation || '',
                wrong_reasons: q.wrong_reasons || '',
                image_url: q.image_url || null,
                svg_drawing: q.svg_drawing || null,
                source: 'استيراد من ملف'
              });
            }

            queryClient.invalidateQueries({ queryKey: ['questions'] });
            setDescription('');
            setIsDirectImport(false);
            event.target.value = '';
            
            alert(`تم استيراد ${questions.length} سؤال بنجاح! ✅`);
          } else {
            alert(parseResult.data.error || 'حدث خطأ في استخراج الأسئلة من الملف. تأكد من التنسيق الصحيح.');
          }
        } catch (error) {
          alert('فشل في معالجة الملف: ' + error.message);
        }
        
        setImporting(false);
      } else {
        // Regular file upload
        await base44.entities.UploadedFile.create({
          user_email: user.email,
          file_name: file.name,
          file_url: file_url,
          file_type: fileType,
          category: category,
          description: description,
          processed: false
        });

        queryClient.invalidateQueries({ queryKey: ['files'] });
        setDescription('');
        event.target.value = '';
        
        alert('تم رفع الملف بنجاح! ✅');
      }
    } catch (error) {
      alert('حدث خطأ أثناء رفع الملف');
      console.error(error);
    } finally {
      setUploading(false);
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-8">
      <div className="max-w-5xl mx-auto px-6">
        
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center">
                <Upload className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">رفع الملفات</h1>
                <p className="text-gray-600">ارفع نماذج اختبارات سابقة وملفات تدريبية</p>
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

        {/* Upload Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>رفع ملف جديد</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">نوع الملف</label>
                <Select value={fileType} onValueChange={setFileType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="نموذج سابق">نموذج سابق</SelectItem>
                    <SelectItem value="شرح">شرح</SelectItem>
                    <SelectItem value="ملخص">ملخص</SelectItem>
                    <SelectItem value="أسئلة إضافية">أسئلة إضافية</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">التصنيف</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="لفظي">لفظي</SelectItem>
                    <SelectItem value="كمي">كمي</SelectItem>
                    <SelectItem value="عام">عام</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">وصف الملف</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="أضف وصفاً للملف..."
                rows={3}
              />
            </div>

            {/* Direct Import Option */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDirectImport}
                  onChange={(e) => setIsDirectImport(e.target.checked)}
                  className="w-5 h-5 mt-0.5 text-green-600 rounded"
                />
                <div className="flex-1">
                  <div className="font-bold text-green-900 mb-1">
                    📥 استيراد الأسئلة مباشرة من الملف
                  </div>
                  <div className="text-sm text-green-800">
                    قم بتحديد هذا الخيار إذا كان الملف يحتوي على أسئلة (يدعم: JSON, CSV, TXT منظم)، وسيتم إضافتها مباشرة إلى بنك الأسئلة.
                  </div>
                  <div className="mt-2 text-xs text-green-700 bg-green-100 rounded-lg p-2">
                    <strong>⚙️ بدون ذكاء اصطناعي - معالجة مباشرة!</strong><br/>
                    <strong>التنسيق المطلوب:</strong> يجب أن يحتوي الملف على: question_text, question_type, standard, difficulty, option_a, option_b, option_c, option_d, correct_answer, explanation
                  </div>
                </div>
              </label>
            </div>

            <div>
              <label
                htmlFor="file-upload"
                className={`
                  flex flex-col items-center justify-center w-full h-32 px-4 transition
                  border-2 border-dashed rounded-2xl cursor-pointer
                  ${uploading 
                    ? 'border-gray-300 bg-gray-50' 
                    : 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'
                  }
                `}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {uploading || importing ? (
                    <>
                      <Loader2 className="w-10 h-10 text-indigo-600 mb-3 animate-spin" />
                      <p className="text-sm text-gray-600">
                        {importing ? 'جاري استيراد الأسئلة...' : 'جاري رفع الملف...'}
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 text-indigo-600 mb-3" />
                      <p className="mb-2 text-sm text-gray-600">
                        <span className="font-semibold">اضغط للرفع</span> أو اسحب الملف هنا
                      </p>
                      <p className="text-xs text-gray-500">PDF, PNG, JPG, JSON, XLSX, DOCX, TXT (MAX. 10MB)</p>
                    </>
                  )}
                </div>
                <Input
                  id="file-upload"
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={uploading || importing}
                  accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv,.docx,.doc,.json,.txt"
                />
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Uploaded Files */}
        <Card>
          <CardHeader>
            <CardTitle>الملفات المرفوعة ({files.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {files.map((file) => (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-4 rounded-xl border bg-white hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <File className="w-5 h-5 text-indigo-600" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 truncate">{file.file_name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                          {file.file_type}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                          {file.category}
                        </span>
                        {file.processed && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            معالج
                          </span>
                        )}
                      </div>
                      {file.description && (
                        <div className="text-xs text-gray-600 mt-1 truncate">{file.description}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <a
                      href={file.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      عرض
                    </a>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm('هل أنت متأكد من حذف هذا الملف؟')) {
                          deleteMutation.mutate(file.id);
                        }
                      }}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}

              {files.length === 0 && (
                <div className="text-center py-12">
                  <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">لا توجد ملفات مرفوعة حتى الآن</p>
                  <p className="text-sm text-gray-500">ابدأ برفع ملفاتك الأولى!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
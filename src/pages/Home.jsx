import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { 
  BookOpen, 
  Calculator, 
  Trophy, 
  Upload, 
  BarChart3,
  FileText,
  Brain,
  Target,
  Monitor,
  Link as LinkIcon,
  Copy,
  Check
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const [copied, setCopied] = React.useState(false);
  
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const appUrl = window.location.origin;

  const copyLink = async () => {
    try {
      // Try modern Clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(appUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch (err) {
      console.log('Clipboard API failed, trying fallback');
    }
    
    // Fallback method
    const textArea = document.createElement('textarea');
    textArea.value = appUrl;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, textArea.value.length);
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        alert('يرجى نسخ الرابط يدوياً: ' + appUrl);
      }
    } catch (err) {
      alert('يرجى نسخ الرابط يدوياً: ' + appUrl);
    }
    
    document.body.removeChild(textArea);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-orange-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-l from-amber-500 to-orange-600 text-white">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <div className="flex items-center justify-center mb-6">
              <div className="w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                <Brain className="w-12 h-12" />
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-4 tracking-tight">
              اختبار القدرات
            </h1>
            <p className="text-xl md:text-2xl text-amber-100 max-w-3xl mx-auto">
              منصتك المتكاملة للتحضير لاختبار القدرات العامة
            </p>
            <p className="text-lg text-amber-50 mt-4">
              تدرب على آلاف الأسئلة المصنفة حسب المعايير مع شروحات تفصيلية
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        
        {/* Training Section */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mb-16"
        >
          <div className="flex items-center gap-3 mb-8">
            <Target className="w-8 h-8 text-amber-600" />
            <h2 className="text-3xl font-bold text-gray-900">التدريب</h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <motion.div variants={item}>
              <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-white overflow-hidden h-full">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <CardHeader className="relative">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <BookOpen className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-2xl text-gray-900">القسم اللفظي</CardTitle>
                  <p className="text-gray-600 mt-2">
                    يحتوي هذا القسم على تدريبات على القسم اللفظي مقسمة حسب فئات
                  </p>
                </CardHeader>
                <CardContent className="relative">
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <span>التناظر اللفظي</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <span>إكمال الجمل</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <span>الخطأ السياقي</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <span>استيعاب المقروء</span>
                    </div>
                  </div>
                  <Link to={createPageUrl('VerbalSection')}>
                    <Button className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white">
                      ابدأ التدريب
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={item}>
              <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-white overflow-hidden h-full">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <CardHeader className="relative">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Calculator className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-2xl text-gray-900">القسم الكمي</CardTitle>
                  <p className="text-gray-600 mt-2">
                    يحتوي هذا القسم على تدريبات القسم الكمي مقسمة حسب فئات
                  </p>
                </CardHeader>
                <CardContent className="relative">
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span>الجبر والمعادلات</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span>الهندسة والقياس</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span>النسب والتناسب</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span>الإحصاء والاحتمالات</span>
                    </div>
                  </div>
                  <Link to={createPageUrl('QuantitativeSection')}>
                    <Button className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white">
                      ابدأ التدريب
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>

        {/* CBT Section */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mb-16"
        >
          <div className="flex items-center gap-3 mb-8">
            <Monitor className="w-8 h-8 text-amber-600" />
            <h2 className="text-3xl font-bold text-gray-900">الاختبار المحوسب (CBT)</h2>
          </div>

          <motion.div variants={item}>
            <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-gradient-to-br from-indigo-500 to-blue-600 text-white overflow-hidden">
              <CardHeader className="relative">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Monitor className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-2xl">اختبار محوسب تفاعلي كامل</CardTitle>
                <p className="text-blue-100 mt-2">
                  تجربة محاكاة حقيقية للاختبار المحوسب مع مؤقت وحفظ الأسئلة الصعبة
                </p>
              </CardHeader>
              <CardContent className="relative">
                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>مؤقت يحاكي الاختبار الفعلي</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>تحليل مفصل للأداء في كل قسم</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>حفظ الأسئلة الصعبة للمراجعة</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>واجهة تفاعلية تحاكي الاختبار الحقيقي</span>
                  </div>
                </div>
                <Link to={createPageUrl('CBTExam')}>
                  <Button className="w-full bg-white text-indigo-600 hover:bg-blue-50">
                    ابدأ الاختبار المحوسب
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Mock Exams Section */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mb-16"
        >
          <div className="flex items-center gap-3 mb-8">
            <FileText className="w-8 h-8 text-amber-600" />
            <h2 className="text-3xl font-bold text-gray-900">الاختبارات المحاكية</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <motion.div variants={item}>
              <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-purple-50 to-purple-100">
                <CardHeader>
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <BookOpen className="w-7 h-7 text-white" />
                  </div>
                  <CardTitle className="text-xl">اختبار محاكي لفظي</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-4">
                    اختبار كامل للقسم اللفظي محاكي للاختبار الحقيقي
                  </p>
                  <Link to={createPageUrl('MockExam', 'type=verbal')}>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                      ابدأ الاختبار
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={item}>
              <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-teal-50 to-teal-100">
                <CardHeader>
                  <div className="w-14 h-14 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Calculator className="w-7 h-7 text-white" />
                  </div>
                  <CardTitle className="text-xl">اختبار محاكي كمي</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-4">
                    اختبار كامل للقسم الكمي محاكي للاختبار الحقيقي
                  </p>
                  <Link to={createPageUrl('MockExam', 'type=quantitative')}>
                    <Button className="w-full bg-teal-600 hover:bg-teal-700 text-white">
                      ابدأ الاختبار
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={item}>
              <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-rose-50 to-rose-100">
                <CardHeader>
                  <div className="w-14 h-14 bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Trophy className="w-7 h-7 text-white" />
                  </div>
                  <CardTitle className="text-xl">اختبار محاكي كامل</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-4">
                    اختبار كامل (لفظي + كمي) محاكي للاختبار الحقيقي
                  </p>
                  <Link to={createPageUrl('MockExam', 'type=full')}>
                    <Button className="w-full bg-rose-600 hover:bg-rose-700 text-white">
                      ابدأ الاختبار
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>

        {/* Additional Features */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
        >
          <div className="flex items-center gap-3 mb-8">
            <Trophy className="w-8 h-8 text-amber-600" />
            <h2 className="text-3xl font-bold text-gray-900">المزيد</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <motion.div variants={item}>
              <Link to={createPageUrl('Results')}>
                <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-white cursor-pointer h-full">
                  <CardContent className="pt-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <BarChart3 className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">النتائج والإحصائيات</h3>
                    <p className="text-gray-600 text-sm">
                      تابع أداءك وتقدمك في التدريبات والاختبارات
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            <motion.div variants={item}>
              <Link to={createPageUrl('UploadFiles')}>
                <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-white cursor-pointer h-full">
                  <CardContent className="pt-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Upload className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">رفع النماذج</h3>
                    <p className="text-gray-600 text-sm">
                      ارفع نماذج اختبارات سابقة وملفات تدريبية
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            <motion.div variants={item}>
              <Link to={createPageUrl('Standards')}>
                <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-white cursor-pointer h-full">
                  <CardContent className="pt-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <FileText className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">المعايير والشروحات</h3>
                    <p className="text-gray-600 text-sm">
                      دليل شامل لجميع المعايير مع شرح تفصيلي وأمثلة ونصائح ذهبية
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          </div>
        </motion.div>

        {/* Share Link Section - Bottom */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-16 mb-8"
        >
          <Card className="bg-gradient-to-br from-amber-500 to-orange-600 border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4">
                <LinkIcon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">شارك المنصة مع طلابك</h3>
              <p className="text-amber-50 mb-6">انسخ الرابط وأرسله للطلاب للتدريب والاختبار</p>
              
              <div className="max-w-2xl mx-auto">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                  <div className="flex-1 bg-white/90 backdrop-blur-sm rounded-xl px-4 py-4 text-gray-800 font-mono text-sm overflow-hidden text-ellipsis whitespace-nowrap">
                    {appUrl}
                  </div>
                  <Button
                    onClick={copyLink}
                    size="lg"
                    className={`${
                      copied 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-white hover:bg-gray-100 text-orange-600'
                    } font-bold transition-all shadow-lg sm:w-auto w-full`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-5 h-5 ml-2" />
                        تم النسخ ✓
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5 ml-2" />
                        نسخ الرابط
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}
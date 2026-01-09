import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { file_url } = await req.json();

    // Fetch file content
    const fileResponse = await fetch(file_url);
    const contentType = fileResponse.headers.get('content-type') || '';
    const fileName = file_url.split('/').pop().toLowerCase();

    let questions = [];

    // Handle JSON files
    if (fileName.endsWith('.json') || contentType.includes('json')) {
      const jsonContent = await fileResponse.text();
      const data = JSON.parse(jsonContent);
      questions = Array.isArray(data) ? data : [data];
    }
    
    // Handle CSV files
    else if (fileName.endsWith('.csv') || contentType.includes('csv')) {
      const csvContent = await fileResponse.text();
      questions = parseCSV(csvContent);
    }
    
    // Handle TXT files (structured format)
    else if (fileName.endsWith('.txt') || contentType.includes('text/plain')) {
      const txtContent = await fileResponse.text();
      questions = parseTXT(txtContent);
    }
    
    else {
      return Response.json({
        error: 'نوع الملف غير مدعوم. يرجى استخدام: JSON, CSV, أو TXT منظم'
      }, { status: 400 });
    }

    // Validate and clean questions
    const validQuestions = questions
      .filter(q => q.question_text && q.correct_answer)
      .map(q => ({
        question_text: q.question_text || '',
        question_type: q.question_type || 'عام',
        standard: q.standard || 'غير محدد',
        difficulty: q.difficulty || 'متوسط',
        option_a: q.option_a || '',
        option_b: q.option_b || '',
        option_c: q.option_c || '',
        option_d: q.option_d || '',
        correct_answer: (q.correct_answer || 'a').toLowerCase(),
        explanation: q.explanation || '',
        wrong_reasons: q.wrong_reasons || '',
        image_url: q.image_url || null,
        svg_drawing: q.svg_drawing || null
      }));

    return Response.json({
      success: true,
      questions: validQuestions,
      count: validQuestions.length
    });

  } catch (error) {
    return Response.json({
      error: error.message,
      success: false
    }, { status: 500 });
  }
});

// Parse CSV format
function parseCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const questions = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const question = {};
    
    headers.forEach((header, index) => {
      question[header] = values[index] || '';
    });
    
    questions.push(question);
  }

  return questions;
}

// Parse TXT format (structured)
function parseTXT(txtContent) {
  const questions = [];
  
  // Try JSON format first
  try {
    const jsonData = JSON.parse(txtContent);
    return Array.isArray(jsonData) ? jsonData : [jsonData];
  } catch (e) {
    // Not JSON, continue with structured parsing
  }

  // Split by question separators
  const questionBlocks = txtContent.split(/---+|\n\n\n+/);

  for (const block of questionBlocks) {
    if (!block.trim()) continue;

    const question = {};
    const lines = block.trim().split('\n');

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Parse key-value pairs
      if (trimmedLine.includes(':')) {
        const [key, ...valueParts] = trimmedLine.split(':');
        const value = valueParts.join(':').trim();
        const normalizedKey = key.trim().toLowerCase();

        if (normalizedKey.includes('سؤال') || normalizedKey === 'question_text' || normalizedKey === 'question') {
          question.question_text = value;
        } else if (normalizedKey.includes('نوع') || normalizedKey === 'question_type' || normalizedKey === 'type') {
          question.question_type = value;
        } else if (normalizedKey.includes('معيار') || normalizedKey === 'standard') {
          question.standard = value;
        } else if (normalizedKey.includes('صعوبة') || normalizedKey === 'difficulty') {
          question.difficulty = value;
        } else if (normalizedKey.includes('شرح') || normalizedKey === 'explanation') {
          question.explanation = value;
        }
      }
      
      // Parse options (أ) ب) ج) د) or a) b) c) d)
      else if (trimmedLine.match(/^[أابجد]\)|^[abcd]\)/i)) {
        const optionLetter = trimmedLine[0].toLowerCase();
        const optionText = trimmedLine.substring(2).trim();
        
        if (optionLetter === 'أ' || optionLetter === 'ا' || optionLetter === 'a') {
          question.option_a = optionText;
        } else if (optionLetter === 'ب' || optionLetter === 'b') {
          question.option_b = optionText;
        } else if (optionLetter === 'ج' || optionLetter === 'c') {
          question.option_c = optionText;
        } else if (optionLetter === 'د' || optionLetter === 'd') {
          question.option_d = optionText;
        }
      }
      
      // Parse correct answer
      else if (trimmedLine.includes('الإجابة') || trimmedLine.includes('الصحيح')) {
        const answerMatch = trimmedLine.match(/[أابجد]|[abcd]/i);
        if (answerMatch) {
          const ans = answerMatch[0].toLowerCase();
          question.correct_answer = 
            ans === 'أ' || ans === 'ا' ? 'a' :
            ans === 'ب' ? 'b' :
            ans === 'ج' ? 'c' :
            ans === 'د' ? 'd' : ans;
        }
      }
    }

    if (question.question_text) {
      questions.push(question);
    }
  }

  return questions;
}
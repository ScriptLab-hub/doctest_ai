/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileText, 
  X, 
  CheckCircle2, 
  AlertCircle,
  Play,
  FileUp,
  Loader2,
  BookOpen,
  ArrowLeft,
  BrainCircuit,
  ExternalLink,
  CheckCircle,
  Circle,
  Sparkles,
  MessageSquare,
  Send,
  User,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateTestFromText, generateSamjhaoSummary, chatWithAI, TestResult, SamjhaoResult, ChatMessage, MCQ } from './services/geminiService';

interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
}

export default function App() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [samjhaoResult, setSamjhaoResult] = useState<SamjhaoResult | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [isSamjhaoLoading, setIsSamjhaoLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError(null);
    
    if (files.length + acceptedFiles.length > 10) {
      setError("Maximum 10 files allowed.");
      return;
    }

    const newFiles = acceptedFiles.map(file => ({
      id: Math.random().toString(36).substring(7),
      file,
      name: file.name,
      size: file.size
    }));

    setFiles(prev => [...prev, ...newFiles]);
  }, [files]);

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 10,
    multiple: true,
    disabled: files.length >= 10
  } as any);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const handleStartExtraction = async () => {
    if (files.length === 0) return;
    
    setIsExtracting(true);
    setError(null);

    const formData = new FormData();
    files.forEach(f => {
      formData.append('files', f.file);
    });

    try {
      const response = await fetch('/api/extract-text', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to extract text');
      }

      const data = await response.json();
      setExtractedText(data.text);
      // Automatically trigger Samjhao (Learn Mode) after extraction
      handleGenerateSamjhao(data.text);
    } catch (err: any) {
      console.error('Extraction error:', err);
      setError(err.message || 'An error occurred during text extraction.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleGenerateTest = async () => {
    if (!extractedText) return;
    
    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateTestFromText(extractedText);
      setTestResult(result);
      setSamjhaoResult(null);
      setUserAnswers({});
      setShowResults(false);
      setCurrentQuestionIndex(0);
    } catch (err: any) {
      console.error('Generation error:', err);
      setError('Failed to generate test questions. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateSamjhao = async (textOverride?: string) => {
    const textToUse = textOverride || extractedText;
    if (!textToUse) return;
    
    setIsSamjhaoLoading(true);
    setError(null);

    try {
      const result = await generateSamjhaoSummary(textToUse);
      setSamjhaoResult(result);
      setTestResult(null);
    } catch (err: any) {
      console.error('Samjhao error:', err);
      setError('Failed to generate Samjhao summary. Please try again.');
    } finally {
      setIsSamjhaoLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !extractedText || isChatLoading) return;

    const userMessage: ChatMessage = { role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await chatWithAI(extractedText, chatInput, chatMessages);
      const aiMessage: ChatMessage = { role: 'model', text: response };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setError('Chat failed. Please try again.');
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAnswerSelect = (questionIndex: number, option: string) => {
    if (showResults) return;
    setUserAnswers(prev => ({
      ...prev,
      [questionIndex]: option
    }));
  };

  const calculateScore = () => {
    if (!testResult) return 0;
    let score = 0;
    testResult.questions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctAnswer) {
        score++;
      }
    });
    return score;
  };

  // View: Loading State (Extraction or Initial Learning)
  if (isExtracting || isSamjhaoLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-[40px] p-12 text-center shadow-2xl shadow-slate-200/60 border border-slate-100"
        >
          <div className="relative w-24 h-24 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full border-4 border-indigo-50" />
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent"
            />
            <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
              {isExtracting ? <FileUp size={32} /> : <Sparkles size={32} />}
            </div>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-4">
            {isExtracting ? "Extracting Knowledge..." : "Tutor is Preparing..."}
          </h2>
          <p className="text-slate-500 leading-relaxed">
            {isExtracting 
              ? "Hum aap ke documents se information nikal rahe hain. Bas aik lamha..." 
              : "AI Tutor aap ke liye summary aur concepts tayar kar raha hai. Sabr karein!"}
          </p>
          
          <div className="mt-8 flex justify-center gap-2">
            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" />
            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]" />
            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]" />
          </div>
        </motion.div>
      </div>
    );
  }

  // View: Samjhao Mode (AI Tutor / Learn Mode)
  if (samjhaoResult) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100 pb-20">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-8"
          >
            <button 
              onClick={() => setSamjhaoResult(null)}
              className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-semibold transition-colors"
            >
              <ArrowLeft size={20} />
              Back to Upload
            </button>
          </motion.div>

          {/* Tutor Header */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-indigo-600 rounded-[40px] p-10 text-white shadow-2xl mb-12 relative overflow-hidden"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
                  <Sparkles size={32} />
                </div>
                <h2 className="text-3xl font-black">AI Tutor: Samjhao Mode</h2>
              </div>
              <p className="text-indigo-100 text-lg leading-relaxed max-w-2xl italic">
                "{samjhaoResult.summary}"
              </p>
            </div>
            {/* Decorative circles */}
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
          </motion.div>

          {/* Key Concepts */}
          <div className="space-y-8 mb-12">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Summary & Key Concepts</h3>
            {samjhaoResult.keyConcepts.map((concept, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-3xl p-8 border border-slate-100 shadow-xl shadow-slate-200/50"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    {idx + 1}
                  </div>
                  <h4 className="text-xl font-bold text-slate-800">{concept.concept}</h4>
                </div>

                <div className="space-y-6">
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2">Main Point Kya Hai?</p>
                    <p className="text-slate-700 leading-relaxed font-medium">{concept.explanation}</p>
                  </div>
                  
                  <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-2">Asaan Misal</p>
                    <p className="text-slate-700 leading-relaxed italic">
                      <span className="text-emerald-600 font-bold mr-2">Analogy:</span>
                      {concept.example}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Resources */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 rounded-[40px] p-10 text-white shadow-2xl mb-12"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 rounded-2xl bg-indigo-600">
                <ExternalLink size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Yahan se mazeed parhein</h3>
                <p className="text-slate-400 text-sm">Deepen your knowledge with these verified sources.</p>
              </div>
            </div>
            
            <div className="grid gap-4">
              {samjhaoResult.resources.map((res, idx) => (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-5 bg-white/5 rounded-2xl hover:bg-white/10 transition-all border border-white/10 group"
                >
                  <span className="font-bold text-lg">{res.title}</span>
                  <div className="p-2 rounded-xl bg-white/10 group-hover:bg-indigo-600 transition-colors">
                    <ExternalLink size={18} />
                  </div>
                </a>
              ))}
            </div>
          </motion.div>

          {/* Reset Action */}
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={handleGenerateTest}
              disabled={isGenerating}
              className="px-12 py-5 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-3"
            >
              {isGenerating ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <BrainCircuit size={24} />
              )}
              Tayar Hoon! Start Test
            </button>
            <button
              onClick={() => {
                setSamjhaoResult(null);
                setExtractedText(null);
                setFiles([]);
              }}
              className="px-12 py-5 bg-slate-200 text-slate-700 rounded-2xl font-bold text-lg hover:bg-slate-300 transition-all"
            >
              Start New Session
            </button>
          </div>
        </div>
        {renderChat()}
      </div>
    );
  }

  // View: Generated Test (Quiz Interface)
  if (testResult && !showResults) {
    const q = testResult.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / testResult.questions.length) * 100;

    return (
      <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100 pb-20">
        <div className="max-w-3xl mx-auto px-6 py-12">
          {/* Header & Progress */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <button 
                onClick={() => setTestResult(null)}
                className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-semibold transition-colors"
              >
                <ArrowLeft size={20} />
                Wapas Samjhao Mode
              </button>
              <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                Question {currentQuestionIndex + 1} of {testResult.questions.length}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-indigo-600"
              />
            </div>
          </div>

          {/* Question Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestionIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-3xl p-8 md:p-12 shadow-xl shadow-slate-200/50 border border-slate-100"
            >
              <h3 className="text-2xl font-bold text-slate-800 leading-tight mb-8">
                {q.question}
              </h3>

              <div className="grid gap-4">
                {q.options.map((option, oIdx) => {
                  const isSelected = userAnswers[currentQuestionIndex] === option;
                  return (
                    <button
                      key={oIdx}
                      onClick={() => handleAnswerSelect(currentQuestionIndex, option)}
                      className={`
                        flex items-center gap-4 p-5 rounded-2xl text-left transition-all border-2
                        ${isSelected 
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-md shadow-indigo-100' 
                          : 'border-transparent bg-slate-50 hover:bg-slate-100 hover:border-slate-200'}
                      `}
                    >
                      <div className={`
                        w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors
                        ${isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 bg-white'}
                      `}>
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <span className={`text-lg font-medium ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-8 py-4 rounded-2xl font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>
            
            {currentQuestionIndex === testResult.questions.length - 1 ? (
              <button
                onClick={() => setShowResults(true)}
                disabled={!userAnswers[currentQuestionIndex]}
                className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 transition-all"
              >
                Finish & See Results
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                disabled={!userAnswers[currentQuestionIndex]}
                className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black disabled:opacity-50 transition-all"
              >
                Next Question
              </button>
            )}
          </div>
        </div>
        {renderChat()}
      </div>
    );
  }

  // View: Results Screen
  if (testResult && showResults) {
    const score = calculateScore();
    const percentage = (score / testResult.questions.length) * 100;

    return (
      <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100 pb-20">
        <div className="max-w-4xl mx-auto px-6 py-12">
          {/* Result Header */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[40px] p-12 text-center shadow-2xl shadow-slate-200/60 border border-slate-100 mb-12"
          >
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-indigo-50 text-indigo-600 mb-6">
              <CheckCircle size={48} />
            </div>
            <h2 className="text-4xl font-black text-slate-900 mb-2">Test Mukammal!</h2>
            <p className="text-slate-500 font-medium mb-8">Shabash! Aap ne test mukammal kar liya hai.</p>
            
            <div className="flex justify-center gap-12">
              <div className="text-center">
                <p className="text-5xl font-black text-indigo-600">{score}</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Score</p>
              </div>
              <div className="w-px h-16 bg-slate-100" />
              <div className="text-center">
                <p className="text-5xl font-black text-slate-900">{Math.round(percentage)}%</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Accuracy</p>
              </div>
            </div>
          </motion.div>

          {/* Question Review */}
          <div className="space-y-6 mb-12">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Question Review & Explanations</h3>
            {testResult.questions.map((q, idx) => {
              const isCorrect = userAnswers[idx] === q.correctAnswer;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`bg-white rounded-3xl p-8 border-2 ${isCorrect ? 'border-emerald-100' : 'border-red-100'}`}
                >
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`mt-1 p-1 rounded-full ${isCorrect ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                      {isCorrect ? <CheckCircle size={16} /> : <X size={16} />}
                    </div>
                    <h4 className="text-lg font-bold text-slate-800">{q.question}</h4>
                  </div>

                  <div className="ml-9 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Aap ka Jawab</p>
                        <p className={`font-bold ${isCorrect ? 'text-emerald-600' : 'text-red-600'}`}>{userAnswers[idx] || 'No answer'}</p>
                      </div>
                      {!isCorrect && (
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                          <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Sahi Jawab</p>
                          <p className="font-bold text-emerald-700">{q.correctAnswer}</p>
                        </div>
                      )}
                    </div>

                    <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                      <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2">Asaan Explanation (Roman Urdu)</p>
                      <p className="text-slate-700 text-sm leading-relaxed font-medium">{q.explanation}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Authentic Resources */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 rounded-[40px] p-10 text-white shadow-2xl mb-12"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 rounded-2xl bg-indigo-600">
                <ExternalLink size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Mazeed Parhein</h3>
                <p className="text-slate-400 text-sm">In links se aap mazeed maloomat hasil kar sakte hain.</p>
              </div>
            </div>
            
            <div className="grid gap-4">
              {testResult.resources.map((res, idx) => (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-5 bg-white/5 rounded-2xl hover:bg-white/10 transition-all border border-white/10 group"
                >
                  <span className="font-bold text-lg">{res.title}</span>
                  <div className="p-2 rounded-xl bg-white/10 group-hover:bg-indigo-600 transition-colors">
                    <ExternalLink size={18} />
                  </div>
                </a>
              ))}
            </div>
          </motion.div>

          {/* Reset Action */}
          <div className="flex justify-center">
            <button
              onClick={() => {
                setTestResult(null);
                setExtractedText(null);
                setFiles([]);
                setShowResults(false);
                setSamjhaoResult(null);
              }}
              className="px-12 py-5 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1 transition-all"
            >
              Start New Session
            </button>
          </div>
        </div>
        {renderChat()}
      </div>
    );
  }

  // Helper to render chat
  function renderChat() {
    if (!extractedText) return null;
    return (
      <>
        {/* Floating Chat Button */}
        <AnimatePresence>
          {!isChatOpen && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              onClick={() => setIsChatOpen(true)}
              className="fixed bottom-8 right-8 w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-indigo-700 hover:scale-110 transition-all z-40"
            >
              <MessageSquare size={28} />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Chat Interface Overlay */}
        <AnimatePresence>
          {isChatOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsChatOpen(false)}
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col"
              >
                {/* Chat Header */}
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold">Doubt Clearing Chat</h3>
                      <p className="text-xs text-indigo-100">AI Tutor is ready to help</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsChatOpen(false)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 text-indigo-600">
                        <Sparkles size={32} />
                      </div>
                      <p className="text-slate-500 font-medium">Sawal poochein! Main aap ke documents ke mutabiq jawab doon ga.</p>
                    </div>
                  )}
                  {chatMessages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-600 shadow-sm'
                        }`}>
                          {msg.role === 'user' ? <User size={16} /> : <Sparkles size={16} />}
                        </div>
                        <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                          msg.role === 'user' 
                            ? 'bg-indigo-600 text-white rounded-tr-none' 
                            : 'bg-white text-slate-700 shadow-sm border border-slate-100 rounded-tl-none'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-white text-indigo-600 shadow-sm flex items-center justify-center">
                          <Loader2 size={16} className="animate-spin" />
                        </div>
                        <div className="p-4 bg-white rounded-2xl rounded-tl-none shadow-sm border border-slate-100">
                          <div className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                            <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                            <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat Input */}
                <form onSubmit={handleSendMessage} className="p-6 border-t border-slate-100 bg-white">
                  <div className="relative">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Apna sawal yahan likhein..."
                      className="w-full pl-4 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="absolute right-2 top-2 bottom-2 px-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </form>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </>
    );
  }

  // View: Extracted Content (Secondary/Optional)
  if (extractedText && !samjhaoResult && !testResult) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100 pb-20">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-8"
          >
            <button 
              onClick={() => setExtractedText(null)}
              className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-semibold transition-colors"
            >
              <ArrowLeft size={20} />
              Back to Upload
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 rounded-2xl bg-indigo-600 text-white">
                <BookOpen size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Extracted Content</h2>
                <p className="text-slate-500 text-sm font-medium">
                  {files.length} documents processed successfully
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 max-h-[400px] overflow-y-auto border border-slate-100 font-mono text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {extractedText}
            </div>

            <div className="mt-8 flex justify-center">
              <button 
                onClick={() => handleGenerateSamjhao()}
                className="px-10 py-5 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-3"
              >
                <Sparkles size={24} />
                Go to Learn Mode
              </button>
            </div>
          </motion.div>
        </div>
        {renderChat()}
      </div>
    );
  }

  // View: Upload (Mobile Native Layout)
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100 flex flex-col">
      {/* Header Section */}
      <header className="px-6 py-6 bg-white border-b border-slate-100 flex items-center justify-between sticky top-0 z-30">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">DocTest AI</h1>
          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Mobile Dashboard</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <BrainCircuit size={18} />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-xl mx-auto px-6 py-8">
          
          {/* Big + Button (File Picker) */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-12"
          >
            <div {...getRootProps()}>
              <input {...getInputProps()} />
              <button 
                className={`
                  w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300
                  ${files.length >= 10 || isExtracting 
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                    : 'bg-indigo-600 text-white shadow-indigo-200 hover:scale-105 active:scale-95'}
                `}
              >
                <Plus size={48} strokeWidth={2.5} />
              </button>
            </div>
            <div className="mt-6 text-center">
              <h3 className="text-xl font-bold text-slate-800">Add Documents</h3>
              <p className="text-slate-500 text-sm mt-1">Pick up to 10 PDF files from storage</p>
            </div>
          </motion.div>

          {/* Horizontal File List */}
          <AnimatePresence mode="popLayout">
            {files.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-12"
              >
                <div className="flex items-center justify-between mb-4 px-2">
                  <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">
                    Uploaded Files ({files.length})
                  </h2>
                  <button 
                    onClick={() => setFiles([])}
                    className="text-[10px] font-bold text-red-500 uppercase tracking-widest"
                  >
                    Clear All
                  </button>
                </div>

                <div className="flex overflow-x-auto gap-4 pb-6 px-2 no-scrollbar snap-x">
                  {files.map((file) => (
                    <motion.div
                      key={file.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="min-w-[220px] max-w-[220px] bg-white p-5 rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/40 relative snap-center group"
                    >
                      <button
                        onClick={() => removeFile(file.id)}
                        className="absolute -top-2 -right-2 w-8 h-8 bg-white text-slate-400 hover:text-red-500 rounded-full shadow-lg border border-slate-50 flex items-center justify-center transition-all"
                      >
                        <X size={16} />
                      </button>
                      
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                        <FileText size={24} />
                      </div>
                      
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate mb-1">
                          {file.name}
                        </p>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          {formatSize(file.size)}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-1.5 text-emerald-500">
                        <CheckCircle2 size={12} />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Ready</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 bg-red-50 border border-red-100 rounded-3xl flex items-center gap-3 text-red-700 mb-8"
            >
              <AlertCircle size={20} />
              <p className="text-sm font-bold">{error}</p>
            </motion.div>
          )}
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="p-6 bg-white border-t border-slate-100 space-y-3 sticky bottom-0 z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
        <button
          onClick={handleStartExtraction}
          disabled={files.length === 0 || isExtracting}
          className={`
            w-full py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all
            ${files.length > 0 && !isExtracting
              ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100 active:scale-[0.98]' 
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
          `}
        >
          {isExtracting ? (
            <Loader2 size={24} className="animate-spin" />
          ) : (
            <Sparkles size={24} />
          )}
          Start Learning (AI Tutor)
        </button>
        
        <button
          onClick={handleGenerateTest}
          disabled={files.length === 0 || isExtracting || isGenerating}
          className={`
            w-full py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all border-2
            ${files.length > 0 && !isExtracting && !isGenerating
              ? 'bg-white text-slate-900 border-slate-900 active:scale-[0.98]' 
              : 'bg-white text-slate-300 border-slate-100 cursor-not-allowed'}
          `}
        >
          {isGenerating ? (
            <Loader2 size={24} className="animate-spin" />
          ) : (
            <BrainCircuit size={24} />
          )}
          Take Test
        </button>
      </footer>
      {renderChat()}
    </div>
  );
}

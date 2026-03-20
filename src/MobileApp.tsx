import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  TextInput
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Speech from 'expo-speech';
import { 
  Plus, 
  FileText, 
  Sparkles, 
  BrainCircuit, 
  Trash2, 
  Loader2, 
  Send, 
  Volume2, 
  User, 
  MessageSquare, 
  ArrowLeft as ArrowLeftIcon, 
  FileUp,
  Clock,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  ListFilter
} from 'lucide-react-native';
import { styled } from 'nativewind';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);

export default function MobileDashboard() {
  // Navigation & Core State
  const [currentScreen, setCurrentScreen] = useState('dashboard'); // dashboard, chat, quiz, result
  const [files, setFiles] = useState([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedText, setExtractedText] = useState('');

  // Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Quiz State
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const timerRef = useRef(null);

  // Timer Effect
  useEffect(() => {
    if (currentScreen === 'quiz' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && currentScreen === 'quiz') {
      handleNextQuestion(null); // Time out
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentScreen, timeLeft]);

  const speak = (text) => {
    Speech.speak(text, {
      language: 'ur-PK',
      pitch: 1.0,
      rate: 0.9,
    });
  };

  const handleSendMessage = async (customMessage = null) => {
    const messageText = customMessage || chatInput;
    if (!messageText.trim() || isChatLoading) return;

    const userMessage = { id: Date.now().toString(), role: 'user', text: messageText };
    setChatMessages(prev => [...prev, userMessage]);
    if (!customMessage) setChatInput('');
    setIsChatLoading(true);

    try {
      setTimeout(() => {
        let aiResponse = "";
        if (messageText.toLowerCase().includes('summarize')) {
          aiResponse = "Ji, ye rahi summary 3 points mein:\n\n1. Ye document bohot aham maloomat deta hai.\n2. Iska main maqsad student ko guide karna hai.\n3. Aap isse asani se samajh sakte hain.";
        } else {
          aiResponse = "Asalam-o-alaikum! Is document mein ye likha hai ke aap ko parhai par tawajjo deni chahiye. Kya main isse mazeed asaan alfaz mein samjhaon?";
        }
        
        const aiMessage = { 
          id: (Date.now() + 1).toString(), 
          role: 'model', 
          text: aiResponse,
          isLong: aiResponse.length > 50
        };
        setChatMessages(prev => [...prev, aiMessage]);
        setIsChatLoading(false);
      }, 1000);
    } catch (err) {
      Alert.alert("Error", "Chat mein masla hua.");
      setIsChatLoading(false);
    }
  };

  const startQuiz = async () => {
    setIsQuizLoading(true);
    try {
      // Mocking AI generated questions
      const mockQuestions = [
        {
          question: "Document ke mutabiq, sab se aham cheez kya hai?",
          options: ["Waqt", "Paisa", "Parhai", "Khel"],
          correctAnswer: "Parhai"
        },
        {
          question: "AI Tutor ka maqsad kya hai?",
          options: ["Entertainment", "Madad karna", "Test lena", "Sab kuch"],
          correctAnswer: "Madad karna"
        }
      ];
      setQuizQuestions(mockQuestions);
      setCurrentQuestionIndex(0);
      setScore(0);
      setTimeLeft(60);
      setCurrentScreen('quiz');
    } catch (err) {
      Alert.alert("Error", "Quiz load nahi ho saka.");
    } finally {
      setIsQuizLoading(false);
    }
  };

  const handleNextQuestion = (selectedOption) => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    if (selectedOption === quizQuestions[currentQuestionIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }

    if (currentQuestionIndex + 1 < quizQuestions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
      setTimeLeft(60);
    } else {
      setCurrentScreen('result');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        multiple: true,
      });

      if (result.canceled) return;

      if (result.assets) {
        if (files.length + result.assets.length > 10) {
          Alert.alert("Limit Exceeded", "Aap sirf 10 files tak upload kar sakte hain.");
          return;
        }

        const nonPdfs = result.assets.filter(asset => asset.mimeType !== 'application/pdf');
        if (nonPdfs.length > 0) {
          Alert.alert("Invalid Format", "Sirf PDF files hi allow hain.");
          return;
        }

        const newFiles = result.assets.map(asset => ({
          id: Math.random().toString(36).substring(7),
          name: asset.name,
          size: asset.size,
          uri: asset.uri,
          mimeType: asset.mimeType
        }));
        
        setFiles(prev => [...prev, ...newFiles]);
      }
    } catch (err) {
      Alert.alert("Error", "File pick karne mein masla hua.");
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setIsExtracting(true);
    try {
      // Mocking extraction
      setTimeout(() => {
        setExtractedText("Sample extracted text from PDFs...");
        setIsExtracting(false);
        Alert.alert("Success", "Documents extract ho gaye hain!");
      }, 2000);
    } catch (err) {
      setIsExtracting(false);
      Alert.alert("Upload Failed", "Server error.");
    }
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // --- RENDER SCREENS ---

  if (currentScreen === 'chat') {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
          <StyledView className="px-6 py-4 border-b border-slate-100 flex-row items-center justify-between bg-indigo-600">
            <StyledTouchableOpacity onPress={() => setCurrentScreen('dashboard')} className="flex-row items-center gap-2">
              <ArrowLeftIcon size={24} color="white" />
              <StyledView>
                <StyledText className="text-white font-bold text-lg">AI Tutor Chat</StyledText>
                <StyledText className="text-indigo-100 text-[10px] uppercase tracking-widest">Roman Urdu Mode</StyledText>
              </StyledView>
            </StyledTouchableOpacity>
          </StyledView>

          <FlatList
            data={chatMessages}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 20, gap: 16 }}
            renderItem={({ item }) => (
              <StyledView className={`flex-row ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <StyledView className={`max-w-[85%] flex-row gap-2 ${item.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <StyledView className={`w-8 h-8 rounded-full items-center justify-center ${item.role === 'user' ? 'bg-indigo-600' : 'bg-slate-100'}`}>
                    {item.role === 'user' ? <User size={16} color="white" /> : <Sparkles size={16} color="#4f46e5" />}
                  </StyledView>
                  <StyledView className="flex-1">
                    <StyledView className={`p-4 rounded-2xl ${item.role === 'user' ? 'bg-indigo-600 rounded-tr-none' : 'bg-slate-100 rounded-tl-none'}`}>
                      <StyledText className={`text-sm leading-relaxed ${item.role === 'user' ? 'text-white' : 'text-slate-800'}`}>
                        {item.text}
                      </StyledText>
                    </StyledView>
                    {item.role === 'model' && (
                      <StyledView className="flex-row gap-3 mt-2">
                        <StyledTouchableOpacity onPress={() => speak(item.text)} className="flex-row items-center gap-1">
                          <Volume2 size={14} color="#4f46e5" />
                          <StyledText className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Sunein</StyledText>
                        </StyledTouchableOpacity>
                        {item.isLong && (
                          <StyledTouchableOpacity 
                            onPress={() => handleSendMessage("Isse summarize kar dein 3 points mein.")} 
                            className="flex-row items-center gap-1 bg-indigo-50 px-2 py-1 rounded-full"
                          >
                            <ListFilter size={12} color="#4f46e5" />
                            <StyledText className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Summarize</StyledText>
                          </StyledTouchableOpacity>
                        )}
                      </StyledView>
                    )}
                  </StyledView>
                </StyledView>
              </StyledView>
            )}
          />

          <StyledView className="p-4 border-t border-slate-100 bg-white flex-row items-center gap-3">
            <StyledView className="flex-1 bg-slate-50 rounded-2xl px-4 py-2 border border-slate-200">
              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Apna sawal Roman Urdu mein likhein..."
                placeholderTextColor="#94a3b8"
                multiline
                className="text-slate-800 text-sm min-h-[40px]"
              />
            </StyledView>
            <StyledTouchableOpacity 
              onPress={() => handleSendMessage()}
              disabled={!chatInput.trim() || isChatLoading}
              className={`w-12 h-12 rounded-full items-center justify-center ${chatInput.trim() ? 'bg-indigo-600' : 'bg-slate-100'}`}
            >
              {isChatLoading ? <ActivityIndicator color="white" size="small" /> : <Send size={20} color={chatInput.trim() ? 'white' : '#94a3b8'} />}
            </StyledTouchableOpacity>
          </StyledView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'quiz') {
    const q = quizQuestions[currentQuestionIndex];
    return (
      <SafeAreaView className="flex-1 bg-slate-50">
        <StyledView className="px-6 py-4 bg-white border-b border-slate-100 flex-row items-center justify-between">
          <StyledTouchableOpacity onPress={() => setCurrentScreen('dashboard')}>
            <XCircle size={24} color="#94a3b8" />
          </StyledTouchableOpacity>
          <StyledView className="flex-row items-center gap-2 bg-amber-50 px-3 py-1 rounded-full">
            <Clock size={16} color="#d97706" />
            <StyledText className="text-amber-700 font-bold">{timeLeft}s</StyledText>
          </StyledView>
          <StyledText className="text-slate-400 font-bold">{currentQuestionIndex + 1}/{quizQuestions.length}</StyledText>
        </StyledView>

        <ScrollView className="flex-1 p-6">
          <StyledView className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 mb-8">
            <StyledText className="text-xl font-bold text-slate-900 leading-relaxed text-center">
              {q.question}
            </StyledText>
          </StyledView>

          <StyledView className="gap-4">
            {q.options.map((option, idx) => (
              <StyledTouchableOpacity 
                key={idx}
                onPress={() => handleNextQuestion(option)}
                className="bg-white p-6 rounded-2xl border-2 border-slate-100 active:border-indigo-600 active:bg-indigo-50"
              >
                <StyledText className="text-lg font-bold text-slate-800 text-center">{option}</StyledText>
              </StyledTouchableOpacity>
            ))}
          </StyledView>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'result') {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center p-6">
        <StyledView className="w-24 h-24 bg-green-100 rounded-full items-center justify-center mb-6">
          <CheckCircle2 size={48} color="#22c55e" />
        </StyledView>
        <StyledText className="text-3xl font-black text-slate-900">Quiz Complete!</StyledText>
        <StyledText className="text-slate-500 mt-2 text-lg">Aap ka score hai:</StyledText>
        
        <StyledView className="my-8 items-center">
          <StyledText className="text-7xl font-black text-indigo-600">{score}</StyledText>
          <StyledText className="text-slate-400 font-bold uppercase tracking-widest">Out of {quizQuestions.length}</StyledText>
        </StyledView>

        <StyledView className="w-full gap-4">
          <StyledTouchableOpacity 
            className="w-full bg-indigo-600 py-5 rounded-2xl flex-row items-center justify-center gap-3 shadow-xl shadow-indigo-100"
            onPress={() => Alert.alert("Download", "Aap ki performance PDF download ho rahi hai...")}
          >
            <Download size={24} color="white" />
            <StyledText className="text-white text-lg font-bold">Download Performance PDF</StyledText>
          </StyledTouchableOpacity>

          <StyledTouchableOpacity 
            onPress={() => setCurrentScreen('dashboard')}
            className="w-full bg-slate-100 py-5 rounded-2xl flex-row items-center justify-center gap-3"
          >
            <RotateCcw size={24} color="#64748b" />
            <StyledText className="text-slate-600 text-lg font-bold">Wapas Dashboard</StyledText>
          </StyledTouchableOpacity>
        </StyledView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <StyledView className="px-6 py-6 bg-white border-b border-slate-100 flex-row items-center justify-between">
        <StyledView>
          <StyledText className="text-2xl font-black text-slate-900">DocTest AI</StyledText>
          <StyledText className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Mobile Native</StyledText>
        </StyledView>
        <StyledView className="w-10 h-10 rounded-full bg-indigo-50 items-center justify-center">
          <BrainCircuit size={20} color="#4f46e5" />
        </StyledView>
      </StyledView>

      <ScrollView className="flex-1">
        <StyledView className="px-6 py-10 items-center">
          <StyledTouchableOpacity 
            onPress={pickDocument}
            disabled={isExtracting}
            className={`w-32 h-32 rounded-full items-center justify-center shadow-2xl shadow-indigo-300 ${isExtracting ? 'bg-slate-200' : 'bg-indigo-600'}`}
          >
            {isExtracting ? <ActivityIndicator color="#4f46e5" size="large" /> : <Plus size={48} color="white" strokeWidth={3} />}
          </StyledTouchableOpacity>
          
          <StyledView className="mt-6 items-center">
            <StyledText className="text-xl font-bold text-slate-800">{isExtracting ? "Extracting Text..." : "Add Documents"}</StyledText>
            <StyledText className="text-slate-500 text-sm mt-1">{isExtracting ? "Bas aik lamha, AI parh raha hai..." : "Pick up to 10 PDF files"}</StyledText>
          </StyledView>

          {files.length > 0 && !isExtracting && (
            <StyledView className="w-full mt-12">
              <StyledView className="flex-row items-center justify-between mb-4 px-2">
                <StyledText className="text-xs font-black text-slate-400 uppercase tracking-widest">Uploaded Files ({files.length})</StyledText>
                <StyledTouchableOpacity onPress={() => setFiles([])}><StyledText className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Clear All</StyledText></StyledTouchableOpacity>
              </StyledView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8, gap: 16 }}>
                {files.map((file) => (
                  <StyledView key={file.id} className="w-52 bg-white p-5 rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/40 relative">
                    <StyledTouchableOpacity onPress={() => removeFile(file.id)} className="absolute -top-2 -right-2 w-10 h-10 bg-white rounded-full shadow-lg border border-slate-100 items-center justify-center"><Trash2 size={18} color="#ef4444" /></StyledTouchableOpacity>
                    <StyledView className="w-12 h-12 rounded-2xl bg-indigo-50 items-center justify-center mb-4"><FileText size={24} color="#4f46e5" /></StyledView>
                    <StyledText className="font-bold text-slate-800 text-base" numberOfLines={1}>{file.name}</StyledText>
                    <StyledText className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{formatSize(file.size)}</StyledText>
                  </StyledView>
                ))}
              </ScrollView>
            </StyledView>
          )}
        </StyledView>
      </ScrollView>

      {extractedText !== '' && (
        <StyledTouchableOpacity 
          onPress={() => setCurrentScreen('chat')}
          className="absolute bottom-32 right-6 w-16 h-16 bg-indigo-600 rounded-full items-center justify-center shadow-2xl shadow-indigo-300 z-50"
        >
          <MessageSquare size={28} color="white" />
        </StyledTouchableOpacity>
      )}

      {files.length > 0 && (
        <StyledView className="p-6 bg-white border-t border-slate-100 gap-3 shadow-2xl">
          {extractedText === '' ? (
            <StyledTouchableOpacity 
              onPress={handleUpload}
              className={`w-full py-5 rounded-2xl flex-row items-center justify-center gap-3 ${!isExtracting ? 'bg-indigo-600' : 'bg-slate-100'}`}
              disabled={isExtracting}
            >
              {isExtracting ? <ActivityIndicator color="white" /> : <FileUp size={24} color="white" />}
              <StyledText className="text-lg font-bold text-white">{isExtracting ? "Processing..." : "Process Documents"}</StyledText>
            </StyledTouchableOpacity>
          ) : (
            <StyledTouchableOpacity 
              onPress={startQuiz}
              disabled={isQuizLoading}
              className="w-full py-5 rounded-2xl flex-row items-center justify-center gap-3 bg-slate-900 shadow-xl shadow-slate-200"
            >
              {isQuizLoading ? <ActivityIndicator color="white" /> : <BrainCircuit size={24} color="white" />}
              <StyledText className="text-lg font-bold text-white">Take Test Now</StyledText>
            </StyledTouchableOpacity>
          )}
        </StyledView>
      )}
    </SafeAreaView>
  );
}

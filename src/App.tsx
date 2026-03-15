import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, orderBy, limit, addDoc, getDocs } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { User, Quiz, Result } from './types';
import { LogIn, LayoutDashboard, PlusCircle, History, BarChart2, LogOut, BookOpen, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Context ---
interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// --- Components ---
const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-3 md:top-0 md:bottom-auto md:border-t-0 md:border-b flex justify-between items-center z-50">
      <div className="hidden md:flex items-center gap-2 font-bold text-blue-600 text-xl cursor-pointer" onClick={() => navigate('/')}>
        <BrainCircuit size={28} />
        <span>Smart Quiz AI</span>
      </div>
      <div className="flex justify-around w-full md:w-auto md:gap-8 items-center">
        <NavItem icon={<LayoutDashboard size={24} />} label="Home" onClick={() => navigate('/')} />
        <NavItem icon={<PlusCircle size={24} />} label="Create" onClick={() => navigate('/create')} />
        <NavItem icon={<History size={24} />} label="History" onClick={() => navigate('/history')} />
        <NavItem icon={<BarChart2 size={24} />} label="Stats" onClick={() => navigate('/stats')} />
        <button onClick={logout} className="p-2 text-gray-500 hover:text-red-500 transition-colors">
          <LogOut size={24} />
        </button>
      </div>
    </nav>
  );
};

const NavItem = ({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1 text-gray-500 hover:text-blue-600 transition-colors">
    {icon}
    <span className="text-[10px] font-medium uppercase tracking-wider md:hidden">{label}</span>
  </button>
);

// --- Pages (Placeholders for now) ---
const Login = () => {
  const { signIn } = useAuth();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-gray-100"
      >
        <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
          <BrainCircuit size={40} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Smart Quiz AI</h1>
        <p className="text-gray-500 mb-8">Transform your study notes into interactive quizzes instantly.</p>
        
        <button 
          onClick={signIn}
          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-200 py-4 rounded-2xl font-semibold text-gray-700 hover:bg-gray-50 transition-all active:scale-95"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          Continue with Google
        </button>
      </motion.div>
    </div>
  );
};

// Main App Component
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          setUser(userSnap.data() as User);
        } else {
          const newUser: User = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'Student',
            email: firebaseUser.email || '',
            photoURL: firebaseUser.photoURL || '',
            createdAt: new Date().toISOString(),
            totalQuizzesAttempted: 0
          };
          await setDoc(userRef, newUser);
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Sign in error', error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, logout }}>
      <Router>
        <div className="min-h-screen bg-gray-50 pb-20 md:pb-0 md:pt-16">
          <Navbar />
          <main className="max-w-4xl mx-auto p-4 md:p-8">
            <Routes>
              <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
              <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" />} />
              <Route path="/create" element={user ? <QuizCreator /> : <Navigate to="/login" />} />
              <Route path="/quiz/:quizId" element={user ? <QuizSession /> : <Navigate to="/login" />} />
              <Route path="/result/:resultId" element={user ? <ResultPage /> : <Navigate to="/login" />} />
              <Route path="/history" element={user ? <HistoryPage /> : <Navigate to="/login" />} />
              <Route path="/stats" element={user ? <PerformancePage /> : <Navigate to="/login" />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthContext.Provider>
  );
}

// --- Dashboard ---
const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, avg: 0 });

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'results'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      const results = snap.docs.map(d => d.data() as Result);
      if (results.length > 0) {
        const total = results.length;
        const avg = results.reduce((acc, curr) => acc + curr.score, 0) / total;
        setStats({ total, avg: Math.round(avg) });
      }
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name.split(' ')[0]}!</h1>
          <p className="text-gray-500">Ready to test your knowledge today?</p>
        </div>
        <img src={user?.photoURL} alt="Profile" className="w-12 h-12 rounded-full border-2 border-white shadow-sm" />
      </header>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-600 p-6 rounded-3xl text-white shadow-lg shadow-blue-100">
          <p className="text-blue-100 text-sm font-medium mb-1">Quizzes Done</p>
          <h2 className="text-3xl font-bold">{stats.total}</h2>
        </div>
        <div className="bg-purple-600 p-6 rounded-3xl text-white shadow-lg shadow-purple-100">
          <p className="text-purple-100 text-sm font-medium mb-1">Avg. Score</p>
          <h2 className="text-3xl font-bold">{stats.avg}%</h2>
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Quick Actions</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard 
            title="Create New Quiz" 
            desc="Upload notes or capture a photo" 
            icon={<PlusCircle className="text-blue-600" />} 
            onClick={() => navigate('/create')}
            color="bg-blue-50"
          />
          <ActionCard 
            title="Recent History" 
            desc="Review your past attempts" 
            icon={<History className="text-purple-600" />} 
            onClick={() => navigate('/history')}
            color="bg-purple-50"
          />
        </div>
      </section>

      <RecentQuizzes />
    </div>
  );
};

const ActionCard = ({ title, desc, icon, onClick, color }: any) => (
  <button onClick={onClick} className={`${color} p-6 rounded-3xl flex items-center gap-4 text-left transition-transform active:scale-95 w-full`}>
    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
      {icon}
    </div>
    <div>
      <h4 className="font-bold text-gray-900">{title}</h4>
      <p className="text-sm text-gray-500">{desc}</p>
    </div>
  </button>
);

const RecentQuizzes = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'quizzes'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(3));
    const unsubscribe = onSnapshot(q, (snap) => {
      setQuizzes(snap.docs.map(d => ({ id: d.id, ...d.data() } as Quiz)));
    });
    return () => unsubscribe();
  }, [user]);

  if (quizzes.length === 0) return null;

  return (
    <section>
      <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Quizzes</h3>
      <div className="space-y-3">
        {quizzes.map(q => (
          <div key={q.id} onClick={() => navigate(`/quiz/${q.id}`)} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between cursor-pointer hover:border-blue-200 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-blue-600">
                <BookOpen size={20} />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{q.topic}</h4>
                <p className="text-xs text-gray-400">{new Date(q.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <button className="text-blue-600 font-medium text-sm">Attempt</button>
          </div>
        ))}
      </div>
    </section>
  );
};

// --- Quiz Creator ---
import { extractTextFromImage, generateQuizFromText } from './services/geminiService';
import { Camera, Upload, Image as ImageIcon, Sparkles } from 'lucide-react';

const QuizCreator = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [image, setImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const createQuiz = async () => {
    if (!image || !user) return;
    setLoading(true);
    try {
      setStatus('Extracting text from image...');
      const text = await extractTextFromImage(image, 'image/jpeg');
      
      setStatus('Generating quiz questions...');
      const generated = await generateQuizFromText(text);
      
      setStatus('Saving quiz...');
      const quizRef = await addDoc(collection(db, 'quizzes'), {
        userId: user.uid,
        topic: generated.topic,
        createdAt: new Date().toISOString(),
        sourceText: text,
        sourceImageUrl: '' // In a real app, upload to storage
      });

      for (const q of generated.questions) {
        await addDoc(collection(db, `quizzes/${quizRef.id}/questions`), {
          quizId: quizRef.id,
          ...q
        });
      }

      navigate(`/quiz/${quizRef.id}`);
    } catch (error) {
      console.error(error);
      setStatus('Error creating quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Create New Quiz</h1>
        <p className="text-gray-500">Upload an image of your study material.</p>
      </header>

      <div className="bg-white p-8 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-center space-y-4">
        {image ? (
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gray-100">
            <img src={image} alt="Preview" className="w-full h-full object-contain" />
            <button onClick={() => setImage(null)} className="absolute top-2 right-2 bg-black/50 text-white p-2 rounded-full">
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
              <ImageIcon size={32} />
            </div>
            <div>
              <p className="font-bold text-gray-900">Capture or Upload</p>
              <p className="text-sm text-gray-500">Supports JPG, PNG, and handwritten notes</p>
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-semibold cursor-pointer hover:bg-blue-700 transition-colors">
                <Upload size={20} />
                Upload
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
              <label className="flex items-center gap-2 bg-gray-100 text-gray-700 px-6 py-3 rounded-2xl font-semibold cursor-pointer hover:bg-gray-200 transition-colors">
                <Camera size={20} />
                Camera
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
          </>
        )}
      </div>

      {image && !loading && (
        <button 
          onClick={createQuiz}
          className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
        >
          <Sparkles size={24} />
          Generate AI Quiz
        </button>
      )}

      {loading && (
        <div className="text-center space-y-4 py-8">
          <motion.div 
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mx-auto"
          >
            <Sparkles size={32} />
          </motion.div>
          <p className="text-blue-600 font-medium animate-pulse">{status}</p>
        </div>
      )}
    </div>
  );
};

// --- Quiz Session ---
import { Question as QuestionType } from './types';

const QuizSession = () => {
  const { quizId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuestionType[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!quizId) return;
      const qSnap = await getDoc(doc(db, 'quizzes', quizId));
      if (qSnap.exists()) {
        setQuiz({ id: qSnap.id, ...qSnap.data() } as Quiz);
        const qsSnap = await getDocs(collection(db, `quizzes/${quizId}/questions`));
        setQuestions(qsSnap.docs.map(d => ({ id: d.id, ...d.data() } as QuestionType)));
      }
      setLoading(false);
    };
    fetchQuiz();
  }, [quizId]);

  const handleAnswer = (ans: string) => {
    setAnswers(prev => ({ ...prev, [questions[currentIdx].id]: ans }));
  };

  const finishQuiz = async () => {
    if (!user || !quiz) return;
    const correctCount = questions.reduce((acc, q) => acc + (answers[q.id] === q.correctAnswer ? 1 : 0), 0);
    const score = Math.round((correctCount / questions.length) * 100);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);

    const resultData = {
      userId: user.uid,
      quizId: quiz.id,
      score,
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      wrongAnswers: questions.length - correctCount,
      studentAnswers: answers,
      createdAt: new Date().toISOString(),
      timeTaken
    };

    const resRef = await addDoc(collection(db, 'results'), resultData);
    navigate(`/result/${resRef.id}`);
  };

  if (loading) return <div className="text-center py-20">Loading Quiz...</div>;
  if (!quiz || questions.length === 0) return <div>Quiz not found.</div>;

  const currentQ = questions[currentIdx];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900 truncate max-w-[70%]">{quiz.topic}</h2>
        <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-sm font-bold">
          {currentIdx + 1} / {questions.length}
        </span>
      </div>

      <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          className="bg-blue-600 h-full"
        />
      </div>

      <motion.div 
        key={currentIdx}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100"
      >
        <h3 className="text-lg font-semibold text-gray-800 mb-6">{currentQ.text}</h3>
        <div className="space-y-3">
          {currentQ.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(opt)}
              className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                answers[currentQ.id] === opt 
                  ? 'border-blue-600 bg-blue-50 text-blue-700 font-medium' 
                  : 'border-gray-100 hover:border-gray-200 text-gray-600'
              }`}
            >
              <span className="inline-block w-8 h-8 rounded-lg bg-gray-50 text-center leading-8 mr-3 font-bold text-xs uppercase">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
            </button>
          ))}
        </div>
      </motion.div>

      <div className="flex gap-4">
        <button 
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx(prev => prev - 1)}
          className="flex-1 py-4 rounded-2xl font-bold border-2 border-gray-200 text-gray-500 disabled:opacity-50"
        >
          Previous
        </button>
        {currentIdx === questions.length - 1 ? (
          <button 
            onClick={finishQuiz}
            className="flex-1 py-4 rounded-2xl font-bold bg-blue-600 text-white shadow-lg shadow-blue-100"
          >
            Finish Quiz
          </button>
        ) : (
          <button 
            onClick={() => setCurrentIdx(prev => prev + 1)}
            className="flex-1 py-4 rounded-2xl font-bold bg-blue-600 text-white shadow-lg shadow-blue-100"
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
};

// --- Result Page ---
import { CheckCircle2, XCircle, Clock, Award } from 'lucide-react';

const ResultPage = () => {
  const { resultId } = useParams();
  const [result, setResult] = useState<Result | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuestionType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!resultId) return;
      const rSnap = await getDoc(doc(db, 'results', resultId));
      if (rSnap.exists()) {
        const rData = { id: rSnap.id, ...rSnap.data() } as Result;
        setResult(rData);
        const qSnap = await getDoc(doc(db, 'quizzes', rData.quizId));
        if (qSnap.exists()) {
          setQuiz({ id: qSnap.id, ...qSnap.data() } as Quiz);
          const qsSnap = await getDocs(collection(db, `quizzes/${rData.quizId}/questions`));
          setQuestions(qsSnap.docs.map(d => ({ id: d.id, ...d.data() } as QuestionType)));
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [resultId]);

  if (loading) return <div className="text-center py-20">Loading Results...</div>;
  if (!result || !quiz) return <div>Result not found.</div>;

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mx-auto">
          <Award size={48} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quiz Completed!</h1>
          <p className="text-gray-500">Great job completing the {quiz.topic} quiz.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Score" value={`${result.score}%`} color="text-blue-600" />
        <StatCard label="Correct" value={result.correctAnswers} color="text-green-600" />
        <StatCard label="Time" value={`${result.timeTaken}s`} color="text-purple-600" />
      </div>

      <section className="space-y-4">
        <h3 className="text-lg font-bold text-gray-900">Review Answers</h3>
        {questions.map((q, i) => {
          const studentAns = result.studentAnswers[q.id];
          const isCorrect = studentAns === q.correctAnswer;
          return (
            <div key={q.id} className="bg-white p-6 rounded-3xl border border-gray-100 space-y-4">
              <div className="flex gap-3">
                <span className="font-bold text-gray-400">Q{i + 1}.</span>
                <h4 className="font-semibold text-gray-800">{q.text}</h4>
              </div>
              <div className="space-y-2">
                <div className={`p-3 rounded-xl flex items-center justify-between ${isCorrect ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  <span className="text-sm">Your Answer: {studentAns || 'Skipped'}</span>
                  {isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                </div>
                {!isCorrect && (
                  <div className="p-3 rounded-xl bg-green-50 text-green-700 flex items-center justify-between">
                    <span className="text-sm">Correct Answer: {q.correctAnswer}</span>
                    <CheckCircle2 size={18} />
                  </div>
                )}
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl">
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Explanation</p>
                <p className="text-sm text-gray-600">{q.explanation}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

const StatCard = ({ label, value, color }: any) => (
  <div className="bg-white p-4 rounded-2xl text-center border border-gray-100">
    <p className="text-xs text-gray-400 font-bold uppercase mb-1">{label}</p>
    <p className={`text-xl font-bold ${color}`}>{value}</p>
  </div>
);

// --- History Page ---
const HistoryPage = () => {
  const { user } = useAuth();
  const [results, setResults] = useState<(Result & { quizTopic?: string })[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'results'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, async (snap) => {
      const resList = snap.docs.map(d => ({ id: d.id, ...d.data() } as Result));
      const withTopics = await Promise.all(resList.map(async (r) => {
        const qSnap = await getDoc(doc(db, 'quizzes', r.quizId));
        return { ...r, quizTopic: qSnap.exists() ? qSnap.data().topic : 'Unknown Quiz' };
      }));
      setResults(withTopics);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Quiz History</h1>
        <p className="text-gray-500">Review your past performance and learn from mistakes.</p>
      </header>

      <div className="space-y-3">
        {results.map(r => (
          <div key={r.id} onClick={() => navigate(`/result/${r.id}`)} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between cursor-pointer hover:border-blue-200 transition-colors">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold ${r.score >= 70 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                {r.score}%
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{r.quizTopic}</h4>
                <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()} • {r.timeTaken}s</p>
              </div>
            </div>
            <button className="text-gray-400"><PlusCircle size={20} className="rotate-45" /></button>
          </div>
        ))}
        {results.length === 0 && <p className="text-center py-10 text-gray-400">No history found.</p>}
      </div>
    </div>
  );
};

// --- Performance Page ---
const PerformancePage = () => {
  const { user } = useAuth();
  const [results, setResults] = useState<Result[]>([]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'results'), where('userId', '==', user.uid), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      setResults(snap.docs.map(d => d.data() as Result));
    });
    return () => unsubscribe();
  }, [user]);

  const avgScore = results.length > 0 ? Math.round(results.reduce((acc, r) => acc + r.score, 0) / results.length) : 0;
  const totalCorrect = results.reduce((acc, r) => acc + r.correctAnswers, 0);
  const totalQuestions = results.reduce((acc, r) => acc + r.totalQuestions, 0);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Performance Stats</h1>
        <p className="text-gray-500">Track your progress over time.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total Quizzes" value={results.length} color="text-blue-600" />
        <StatCard label="Avg. Score" value={`${avgScore}%`} color="text-purple-600" />
        <StatCard label="Accuracy" value={totalQuestions > 0 ? `${Math.round((totalCorrect / totalQuestions) * 100)}%` : '0%'} color="text-green-600" />
      </div>

      <section className="bg-white p-6 rounded-3xl border border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Score Trend</h3>
        <div className="h-48 flex items-end gap-2">
          {results.slice(-10).map((r, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <motion.div 
                initial={{ height: 0 }}
                animate={{ height: `${r.score}%` }}
                className={`w-full rounded-t-lg ${r.score >= 70 ? 'bg-blue-500' : 'bg-blue-300'}`}
              />
              <span className="text-[10px] text-gray-400 font-bold">{r.score}</span>
            </div>
          ))}
          {results.length === 0 && <p className="w-full text-center text-gray-400">Not enough data yet.</p>}
        </div>
      </section>

      <section className="bg-white p-6 rounded-3xl border border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Study Insights</h3>
        <div className="space-y-4">
          <InsightItem 
            title="Consistency" 
            desc={results.length > 5 ? "You're building a great study habit!" : "Keep going to build a streak."} 
            icon={<Award className="text-yellow-500" />} 
          />
          <InsightItem 
            title="Accuracy" 
            desc={avgScore > 80 ? "Excellent accuracy! You're mastering the topics." : "Focus on reviewing explanations to improve."} 
            icon={<CheckCircle2 className="text-green-500" />} 
          />
        </div>
      </section>
    </div>
  );
};

const InsightItem = ({ title, desc, icon }: any) => (
  <div className="flex gap-4 items-start">
    <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center shrink-0">
      {icon}
    </div>
    <div>
      <h4 className="font-bold text-gray-900">{title}</h4>
      <p className="text-sm text-gray-500">{desc}</p>
    </div>
  </div>
);

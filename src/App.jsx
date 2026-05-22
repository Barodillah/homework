import React, { useState, useEffect, useRef } from 'react';
import { LockClosedIcon, ArrowRightIcon, ChartBarSquareIcon, ChartBarIcon, CircleStackIcon, BuildingOfficeIcon, BoltIcon, HeartIcon, HandRaisedIcon, FireIcon, TruckIcon, PlayIcon, QuestionMarkCircleIcon, MoonIcon, ClipboardDocumentListIcon, TrashIcon, ClockIcon, XMarkIcon, CheckIcon, TrophyIcon, WrenchScrewdriverIcon, ChevronDownIcon, SparklesIcon, ChatBubbleLeftRightIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
import { gsap } from 'gsap';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Creating custom audio utility for the Rest Timer (Web Audio API)
const playBeep = (freq = 800, duration = 0.3) => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.frequency.value = freq;
        gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {
        console.warn("Web Audio API not allowed or supported yet:", e);
    }
};
function WorkoutSessionModal({ exercises, onClose, onFinishExercise, playBeep }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [currentSet, setCurrentSet] = useState(1);
    const [state, setState] = useState('working'); // 'working' or 'resting' or 'finished'

    // Rest State
    const [timeLeft, setTimeLeft] = useState(0);
    const timerRef = useRef(null);

    // Working State
    const [workTimeLeft, setWorkTimeLeft] = useState(0);
    const [workTotal, setWorkTotal] = useState(10);
    const [workType, setWorkType] = useState('reps');
    const workTimerRef = useRef(null);

    const currentEx = exercises[currentIndex];

    const parseTargetReps = (repsStr) => {
        if (!repsStr) return { type: 'reps', total: 10, interval: 1250 };
        const str = String(repsStr).toLowerCase().trim();
        if (str.endsWith('m')) {
            const val = parseFloat(str.replace('m', ''));
            return { type: 'time', total: Math.round(val * 60), interval: 1000 };
        } else if (str.endsWith('s')) {
            const val = parseFloat(str.replace('s', ''));
            return { type: 'time', total: Math.round(val), interval: 1000 };
        } else {
            const val = parseInt(str, 10);
            return { type: 'reps', total: isNaN(val) ? 10 : val, interval: 1250 };
        }
    };

    // Rest Timer Logic
    useEffect(() => {
        if (state === 'resting' && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        playBeep(900, 0.4);
                        finishRest();
                        return 0;
                    }
                    if (prev === 4) playBeep(500, 0.1);
                    if (prev === 3) playBeep(500, 0.1);
                    if (prev === 2) playBeep(500, 0.1);
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [state, timeLeft, playBeep]);

    const finishRest = () => {
        clearInterval(timerRef.current);
        const nextSet = currentSet + 1;
        if (nextSet > currentEx.target_sets) {
            onFinishExercise(currentEx);
            const nextIndex = currentIndex + 1;
            if (nextIndex >= exercises.length) {
                setState('finished');
            } else {
                setCurrentIndex(nextIndex);
                setCurrentSet(1);
                setState('working');
            }
        } else {
            setCurrentSet(nextSet);
            setState('working');
        }
    };

    const handleSelesaiSet = () => {
        clearInterval(workTimerRef.current);
        if (currentEx.rest_time > 0) {
            setTimeLeft(currentEx.rest_time);
            setState('resting');
        } else {
            finishRest();
        }
    };

    // Work Timer Logic
    useEffect(() => {
        if (state === 'working' && currentEx) {
            const parsed = parseTargetReps(currentEx.target_reps);
            setWorkType(parsed.type);
            setWorkTotal(parsed.total);
            setWorkTimeLeft(parsed.total);

            workTimerRef.current = setInterval(() => {
                setWorkTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(workTimerRef.current);
                        playBeep(800, 0.3); // Notify set finished
                        setTimeout(() => handleSelesaiSet(), 0);
                        return 0;
                    }
                    if (prev === 4 && parsed.type === 'time') playBeep(500, 0.1);
                    if (prev === 3 && parsed.type === 'time') playBeep(500, 0.1);
                    if (prev === 2 && parsed.type === 'time') playBeep(500, 0.1);
                    return prev - 1;
                });
            }, parsed.interval);
        }
        return () => clearInterval(workTimerRef.current);
    }, [state, currentIndex, currentSet, currentEx, playBeep]);

    if (state === 'finished') {
        return (
            <div className="fixed inset-0 z-[200] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-orange-500/50 p-8 rounded-3xl w-full max-w-md text-center shadow-2xl shadow-orange-500/20">
                    <TrophyIcon className="w-20 h-20 text-orange-500 mx-auto mb-4" />
                    <h2 className="text-3xl font-black text-white mb-2">WORKOUT SELESAI</h2>
                    <p className="text-slate-400 mb-6">Luar biasa! Semua latihan dalam sesi ini telah selesai.</p>
                    <button onClick={onClose} className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all">
                        Tutup & Simpan
                    </button>
                </div>
            </div>
        );
    }

    if (!currentEx) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl w-full max-w-lg shadow-2xl relative overflow-hidden flex flex-col items-center">

                {/* Progress bar di atas */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-800">
                    <div
                        className="h-full bg-orange-500 transition-all duration-500"
                        style={{ width: `${((currentIndex) / exercises.length) * 100}%` }}
                    ></div>
                </div>

                <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white bg-slate-800 rounded-full p-1 transition-colors">
                    <XMarkIcon className="w-5 h-5" />
                </button>

                <div className="text-center mb-6 w-full mt-2">
                    <span className="text-orange-500 font-bold tracking-widest uppercase text-xs">
                        {state === 'working' ? '🔥 SET AKTIF' : '⏳ WAKTU ISTIRAHAT'}
                    </span>
                    <h2 className="text-3xl font-black text-white mt-2 mb-1">{currentEx.exercise_name}</h2>
                    <div className="flex items-center justify-center gap-3 text-sm font-semibold text-slate-400">
                        <span className="bg-slate-800 px-3 py-1 rounded-lg">Set {currentSet} / {currentEx.target_sets}</span>
                        <span className="bg-slate-800 px-3 py-1 rounded-lg">{currentEx.target_reps} Reps</span>
                    </div>
                </div>

                {state === 'working' ? (
                    <div className="w-full flex flex-col items-center py-6">
                        <div className="relative w-40 h-40 flex items-center justify-center bg-slate-950 rounded-full border border-slate-800 mb-6 shadow-2xl">
                            <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                                <circle cx="80" cy="80" r="76" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-800" />
                                <circle cx="80" cy="80" r="76" stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray="477" strokeDashoffset={477 - (477 * (workTimeLeft / (workTotal || 1)))} className="text-orange-500 transition-all duration-1000 ease-linear" />
                            </svg>
                            <div className="flex flex-col items-center">
                                <span className="text-5xl font-black text-white">{workTimeLeft}</span>
                                <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">
                                    {workType === 'reps' ? 'Reps Tersisa' : 'Detik'}
                                </span>
                            </div>
                        </div>
                        <button
                            onClick={handleSelesaiSet}
                            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black text-lg py-4 rounded-2xl shadow-xl shadow-orange-500/20 transition-all transform hover:scale-[1.02]"
                        >
                            SELESAI 1 SET (SKIP)
                        </button>
                    </div>
                ) : (
                    <div className="w-full flex flex-col items-center py-6">
                        <div className="relative w-40 h-40 flex items-center justify-center bg-slate-950 rounded-full border border-slate-800 mb-6 shadow-2xl">
                            <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                                <circle cx="80" cy="80" r="76" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-800" />
                                <circle cx="80" cy="80" r="76" stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray="477" strokeDashoffset={477 - (477 * (timeLeft / currentEx.rest_time))} className="text-orange-500 transition-all duration-1000 ease-linear" />
                            </svg>
                            <div className="flex flex-col items-center">
                                <span className="text-5xl font-black text-white">{timeLeft}</span>
                                <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Detik</span>
                            </div>
                        </div>

                        <div className="flex gap-3 w-full">
                            <button
                                onClick={() => setTimeLeft(prev => Math.max(0, prev - 10))}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl transition-colors"
                            >
                                -10s
                            </button>
                            <button
                                onClick={finishRest}
                                className="flex-[2] bg-slate-200 hover:bg-white text-slate-900 font-black py-3 rounded-xl shadow-lg transition-colors"
                            >
                                SKIP REST
                            </button>
                            <button
                                onClick={() => setTimeLeft(prev => prev + 15)}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl transition-colors"
                            >
                                +15s
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function MainApp() {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = dayNames[new Date().getDay()];
    const [currentDay, setCurrentDay] = useState(todayName); // Mon, Tue, Wed, Thu, Fri, Sat, Sun
    const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'analytics', 'database_api', 'ai_motivation'

    // Helper to get target date for the current selected day within this week
    const getTargetDateForDay = (dayName) => {
        const now = new Date();
        const currentDayOfWeek = now.getDay();
        const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
        const daysArr = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const selectedDayIndex = daysArr.indexOf(dayName);
        
        const targetDate = new Date(now);
        targetDate.setDate(now.getDate() + diffToMonday + selectedDayIndex);
        
        // Manual formatting to ensure local time is preserved and YYYY-MM-DD
        const year = targetDate.getFullYear();
        const month = String(targetDate.getMonth() + 1).padStart(2, '0');
        const day = String(targetDate.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const [aiChat, setAiChat] = useState(() => {
        const saved = localStorage.getItem('fitTrack_aiChat');
        return saved ? JSON.parse(saved) : [];
    });
    const [aiInput, setAiInput] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);
    const chatContainerRef = useRef(null);

    useEffect(() => {
        localStorage.setItem('fitTrack_aiChat', JSON.stringify(aiChat));
    }, [aiChat]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [aiChat, isAiLoading, activeTab]);

    const handleAiRequest = async (isInitialInsight = false, event = null) => {
        if (event) event.preventDefault();
        if (!isInitialInsight && !aiInput.trim()) return;

        let userMessageContent = '';
        let isHidden = false;

        if (isInitialInsight) {
            const last7DaysLogs = workoutLogs.filter(log => {
                const diffDays = Math.floor((new Date() - new Date(log.date)) / (1000 * 60 * 60 * 24));
                return diffDays <= 7;
            });
            const last7DaysRuns = runLogs.filter(log => {
                const diffDays = Math.floor((new Date() - new Date(log.date)) / (1000 * 60 * 60 * 24));
                return diffDays <= 7;
            });
            
            const completedCount = last7DaysLogs.filter(l => l.status === 'Completed').length;
            const totalSets = last7DaysLogs.reduce((acc, l) => acc + (l.actual_sets || 0), 0);
            
            const totalRunDistance = last7DaysRuns.reduce((acc, l) => acc + parseFloat(l.distance || 0), 0).toFixed(1);
            const runCount = last7DaysRuns.length;
            
            // Generate detailed 7-day history grouped by date
            const groupedLogs = {};
            last7DaysLogs.forEach(log => {
                const logDate = log.date;
                if (!groupedLogs[logDate]) groupedLogs[logDate] = { completed: [], additional: [], skipped: false, overtime: false };
                
                if (log.status === 'Overtime_Skipped') {
                    groupedLogs[logDate].overtime = true;
                } else if (log.status === 'Skipped') {
                    groupedLogs[logDate].skipped = true;
                } else if (log.status === 'Completed') {
                    if (log.exercise_id !== null) {
                        const ex = exercises.find(e => e.id === log.exercise_id);
                        if (ex) {
                            groupedLogs[logDate].completed.push(ex.exercise_name);
                        } else {
                            groupedLogs[logDate].completed.push(`Latihan #${log.exercise_id}`);
                        }
                    } else if (log.notes && log.notes.startsWith('AI Generated:')) {
                        groupedLogs[logDate].additional.push(log.notes.replace('AI Generated:', '').trim());
                    }
                }
            });

            const idDayNames = {
                'Monday': 'Senin', 'Tuesday': 'Selasa', 'Wednesday': 'Rabu', 
                'Thursday': 'Kamis', 'Friday': 'Jumat', 'Saturday': 'Sabtu', 'Sunday': 'Minggu'
            };

            let detailedHistoryStr = '';
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dateStr = d.toISOString().split('T')[0];
                const dayNameEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
                const dayNameId = idDayNames[dayNameEn];
                
                // Get target schedule for this day
                const dayExercises = exercises.filter(ex => ex.day_name === dayNameEn);
                const targetExercises = dayExercises.map(ex => ex.exercise_name).join(', ') || 'Rest Day / Tidak ada jadwal utama';
                
                const logs = groupedLogs[dateStr];
                
                detailedHistoryStr += `- **Hari ${dayNameId}, ${dateStr}**\n`;
                detailedHistoryStr += `  Jadwal Seharusnya: ${targetExercises}\n`;
                if (logs) {
                    if (logs.overtime) detailedHistoryStr += `  Status Realisasi: Skip latihan murni karena LEMBUR KERJA\n`;
                    else if (logs.skipped) detailedHistoryStr += `  Status Realisasi: Skip latihan (istirahat/lainnya)\n`;
                    else {
                        const hasCompleted = logs.completed.length > 0;
                        const hasAdditional = logs.additional.length > 0;
                        if (hasCompleted) detailedHistoryStr += `  Telah Latihan: ${logs.completed.join(', ')}\n`;
                        if (hasAdditional) detailedHistoryStr += `  Tambahan AI/Lainnya: ${logs.additional.join(', ')}\n`;
                        if (!hasCompleted && !hasAdditional) detailedHistoryStr += `  Status Realisasi: Tercatat aktivitas, tapi kosong.\n`;
                    }
                } else {
                    detailedHistoryStr += `  Status Realisasi: Tidak ada record log latihan sama sekali\n`;
                }
            }

            // Generate context data
            const uniqueEquipments = [...new Set(exercises.map(ex => ex.equipment).filter(Boolean))].join(', ');
            const todayExercises = exercises.filter(ex => ex.day_name === todayName);
            const todaySchedule = todayExercises.length > 0 
                ? todayExercises.map(ex => `- **${ex.exercise_name}** (${ex.target_sets} sets x ${ex.target_reps}, Alat: ${ex.equipment})`).join('\n') 
                : 'Tidak ada jadwal spesifik untuk hari ini (Rest Day atau Freestyle).';

            userMessageContent = `Halo AI, nama saya Barod Manggala. Tolong berikan evaluasi performa dan saran latihan. 
Dalam 7 hari terakhir, secara total saya menyelesaikan ${completedCount} set latihan beban dan ${runCount} sesi lari (total jarak ${totalRunDistance} KM).

**Rincian Histori Latihan 7 Hari Terakhir (Jadwal Seharusnya vs Realisasi & AI):**
${detailedHistoryStr}

**Konteks Aturan & Ketersediaan Saya:**
- **Peralatan yang tersedia:** ${uniqueEquipments || 'Bodyweight (Tanpa Alat)'}
- **Aturan Lari (Cardio Running):** Saya Mampu dan memiliki potensi untuk melakukan sesi lari pada hari SEMINGGU MANAPUN, KECUALI hari Kamis dan Jumat (hari tersebut sama sekali tidak bisa lari).
- **Fokus Latihan Hari Ini (${idDayNames[todayName]}):**
${todaySchedule}

Tolong berikan insight utama yang inspiratif, tajam, dan memotivasi bergaya "Atomic Habits" tentang performa 7 hari terakhir saya. Khususnya soroti bagaimana kedisiplinan eksekusi saya dibandingkan jadwal seharusnya, analisis potensi waktu libur/istirahat, serta skip yang terjadi akibat lembur kerja. Berikan rekomendasi yang memasukkan jadwal lari saya secara optimal. Gunakan bahasa Indonesia yang asik, tidak kaku, dan format Markdown yang rapi.`;
            isHidden = true;
        } else {
            userMessageContent = aiInput;
            setAiInput('');
        }

        const newUserMsg = { role: 'user', content: userMessageContent, isHidden };
        const newHistory = [...aiChat, newUserMsg];
        setAiChat(newHistory);
        setIsAiLoading(true);

        try {
            const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
            const modelName = import.meta.env.VITE_OPENROUTER_MODEL || 'qwen/qwen3.5-flash-02-23';
            
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'HTTP-Referer': window.location.href,
                    'X-Title': 'FitTrack-Personal',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: modelName,
                    messages: [
                        { role: 'system', content: 'Kamu adalah pelatih kebugaran pribadi yang tegas tapi suportif, berfokus pada progres 1% setiap hari sesuai filosofi Atomic Habits.' },
                        ...newHistory.map(msg => ({ role: msg.role, content: msg.content }))
                    ]
                })
            });

            const data = await response.json();
            if (data.choices && data.choices[0] && data.choices[0].message) {
                const aiReply = data.choices[0].message.content;
                setAiChat(prev => [...prev, { role: 'assistant', content: aiReply, isPrimary: isInitialInsight }]);
            } else {
                setAiChat(prev => [...prev, { role: 'assistant', content: 'Maaf, sistem AI sedang beristirahat. Coba lagi nanti.' }]);
            }
        } catch (error) {
            console.error('AI Error:', error);
            setAiChat(prev => [...prev, { role: 'assistant', content: 'Terjadi kesalahan koneksi ke pelatih AI Anda.' }]);
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleClearChat = () => {
        setAiChat([]);
        setShowClearChatModal(false);
    };

    const handleExecuteResetLogs = () => {
        if (resetPinInput !== '2098') {
            setResetPinError(true);
            playBeep(150, 0.4);
            return;
        }

        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        fetch(`${apiUrl}/clear_logs.php`, { method: 'POST' })
            .then(res => res.json())
            .then(data => {
                addApiLog('POST', `${apiUrl}/clear_logs.php`, {}, data);
                setExercises(prev => prev.map(e => ({ ...e, completed: false })));
                setOvertimeMon(null);
                setOvertimeFri(null);
                setEnableWedRestCore(false);
                fetchWorkoutLogs();
                fetchRunLogs();
                playBeep(300, 0.4);
                setShowResetLogsModal(false);
                setResetPinInput('');
                setResetPinError(false);
            })
            .catch(err => {
                console.error(err);
                setShowResetLogsModal(false);
                setResetPinInput('');
                setResetPinError(false);
            });
    };

    const isActionsDisabled = currentDay !== todayName;

    // Simulated PHP API Call Logs
    const [apiLogs, setApiLogs] = useState([
        { timestamp: new Date().toLocaleTimeString(), method: 'GET', url: `/api/get_today_workout.php?day=${todayName}`, response: `200 OK - Loaded master database schedules for ${todayName}.` }
    ]);

    const addApiLog = (method, url, payload, response) => {
        const newLog = {
            timestamp: new Date().toLocaleTimeString(),
            method,
            url,
            payload: payload ? JSON.stringify(payload) : null,
            response: JSON.stringify(response, null, 2)
        };
        setApiLogs(prev => [newLog, ...prev].slice(0, 15)); // Keep last 15 logs
    };

    // Pre-seeded Exercises from MySQL Master DB
    const [exercises, setExercises] = useState([]);

    // AI Exercise Generator State
    const [showAiGenerateModal, setShowAiGenerateModal] = useState(false);
    const [aiGenContext, setAiGenContext] = useState('');
    const [aiGenIntensity, setAiGenIntensity] = useState('sedang'); // 'ringan', 'sedang', 'berat'
    const [aiGenResults, setAiGenResults] = useState([]); // generated exercises
    const [isAiGenerating, setIsAiGenerating] = useState(false);
    const [aiGenerated, setAiGenerated] = useState([]); // exercises added from AI to today's workout

    const handleGenerateAiExercises = async () => {
        if (!aiGenContext.trim()) return;
        setIsAiGenerating(true);
        setAiGenResults([]);

        const uniqueEquipments = [...new Set(exercises.map(ex => ex.equipment).filter(Boolean))].join(', ');
        const todayExercises = exercises.filter(ex => ex.day_name === currentDay);
        const todaySchedule = todayExercises.length > 0
            ? todayExercises.map(ex => `- ${ex.exercise_name} (${ex.target_sets}x${ex.target_reps}, ${ex.equipment})`).join('\n')
            : 'Belum ada latihan hari ini.';

        const intensityMap = {
            ringan: 'Ringan/Light (volume rendah, 2-3 gerakan, 2-3 set, fokus teknik)',
            sedang: 'Sedang/Medium (volume sedang, 3-5 gerakan, 3-4 set, seimbang)',
            berat: 'Berat/Heavy (volume tinggi, 4-6 gerakan, 4-5 set, latihan intens)'
        };

        const prompt = `Kamu adalah AI pelatih kebugaran pribadi. Pengguna meminta tambahan latihan untuk hari ini.

**Konteks dari pengguna:** "${aiGenContext}"
**Intensitas yang dipilih:** ${intensityMap[aiGenIntensity]}
**Peralatan yang tersedia:** ${uniqueEquipments || 'Bodyweight saja'}
**Latihan hari ini yang sudah dijadwalkan:**
${todaySchedule}

Berikan tambahan latihan yang TIDAK duplikat dengan latihan yang sudah ada. Setiap latihan harus realistis dan bisa dilakukan dengan peralatan yang tersedia.

PENTING: Responmu HARUS berupa JSON array murni tanpa markdown, tanpa backtick, tanpa penjelasan. Hanya JSON array saja.
Format response:
[{"exercise_name":"nama latihan","equipment":"alat","target_sets":3,"target_reps":"12","rest_time":60}]

Pastikan rest_time dalam detik (30-90). target_reps bisa berupa angka string ("12") atau durasi ("30s").`;

        try {
            const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
            const modelName = import.meta.env.VITE_OPENROUTER_MODEL || 'qwen/qwen3.5-flash-02-23';

            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'HTTP-Referer': window.location.href,
                    'X-Title': 'FitTrack-Personal',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: modelName,
                    messages: [
                        { role: 'system', content: 'Kamu adalah API endpoint yang HANYA mengembalikan JSON array. Jangan tambahkan teks apapun selain JSON.' },
                        { role: 'user', content: prompt }
                    ]
                })
            });

            const data = await response.json();
            if (data.choices && data.choices[0] && data.choices[0].message) {
                let raw = data.choices[0].message.content.trim();
                // Strip markdown code fences if present
                raw = raw.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
                // Also handle <think>...</think> tags from some models
                raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setAiGenResults(parsed.map((item, idx) => ({
                        ...item,
                        id: `ai_gen_${Date.now()}_${idx}`,
                        day_name: currentDay,
                        plan_type: 'AI Generated',
                        completed: false,
                        target_sets: parseInt(item.target_sets, 10) || 3,
                        rest_time: parseInt(item.rest_time, 10) || 60
                    })));
                }
            }
        } catch (error) {
            console.error('AI Generate Error:', error);
        } finally {
            setIsAiGenerating(false);
        }
    };

    const handleRemoveAiGenResult = (id) => {
        setAiGenResults(prev => prev.filter(ex => ex.id !== id));
    };

    const handleAddAiExercisesToWorkout = () => {
        if (aiGenResults.length === 0) return;
        setAiGenerated(prev => [...prev, ...aiGenResults]);
        setAiGenResults([]);
        setShowAiGenerateModal(false);
        setAiGenContext('');
        playBeep(600, 0.25);
    };

    const handleToggleAiGenCompleted = (ex) => {
        const isNowCompleted = !ex.completed;
        setAiGenerated(prev => prev.map(item => {
            if (item.id === ex.id) return { ...item, completed: isNowCompleted };
            return item;
        }));

        if (isNowCompleted) {
            playBeep(600, 0.25);

            setTimerTotal(ex.rest_time);
            setTimerSecondsLeft(ex.rest_time);
            setTimerExerciseName(ex.exercise_name);
            setTimerActive(true);

            // GSAP animate rest timer pop in
            if (window.gsap) {
                window.gsap.fromTo("#floating-timer", { y: 100, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.2)" });
            }

            // POST API to save workout log to DB
            const logPayload = {
                date: getTargetDateForDay(currentDay),
                exercise_id: ex.id,
                actual_sets: ex.target_sets,
                actual_reps: ex.target_reps,
                status: 'Completed',
                notes: `AI Generated: ${ex.exercise_name}`
            };

            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
            fetch(`${apiUrl}/save_workout_log.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(logPayload)
            })
                .then(res => res.json())
                .then(data => {
                    addApiLog('POST', `${apiUrl}/save_workout_log.php`, logPayload, data);
                    fetchWorkoutLogs();
                })
                .catch(err => console.error(err));
        }
    };

    const handleUpdateAiGenRep = (exerciseId, change) => {
        setAiGenerated(prev => prev.map(ex => {
            if (ex.id === exerciseId) {
                let currentVal = parseInt(ex.target_reps, 10);
                if (isNaN(currentVal)) return { ...ex, target_reps: change > 0 ? '12' : '8' };
                const newVal = Math.max(1, currentVal + change);
                const suffix = ex.target_reps.includes('s') ? 's' : ex.target_reps.includes('m') ? 'm' : '';
                return { ...ex, target_reps: `${newVal}${suffix}` };
            }
            return ex;
        }));
    };

    const handleUpdateAiGenSet = (exerciseId, change) => {
        setAiGenerated(prev => prev.map(ex => {
            if (ex.id === exerciseId) {
                const newVal = Math.max(1, ex.target_sets + change);
                return { ...ex, target_sets: newVal };
            }
            return ex;
        }));
    };

    const handleRemoveAiGenExercise = (id) => {
        setAiGenerated(prev => prev.filter(ex => ex.id !== id));
    };

    // Active Workout Session Modal State
    const [activeWorkoutSession, setActiveWorkoutSession] = useState(null);

    const handleStartWorkout = (exercisesArray) => {
        const uncompleted = exercisesArray.filter(e => !e.completed);
        if (uncompleted.length === 0) {
            alert("Semua latihan ini sudah selesai!");
            return;
        }
        setActiveWorkoutSession(uncompleted);
    };

    // Rest Day state for Wed, Overtime flags for Mon/Fri
    const [overtimeMon, setOvertimeMon] = useState(null); // null = undecided, true = Ya, false = Tidak
    const [overtimeFri, setOvertimeFri] = useState(null); // null = undecided, true = Ya, false = Tidak
    const [enableWedRestCore, setEnableWedRestCore] = useState(false);
    const [showRunCollapse, setShowRunCollapse] = useState(false);

    // Sunday run logs state
    const [runLogs, setRunLogs] = useState([]);

    // Run Input temporary states
    const [runDuration, setRunDuration] = useState('35');
    const [runType, setRunType] = useState('Easy Jogging');
    const [runDistance, setRunDistance] = useState('4.8');
    const [runNotes, setRunNotes] = useState('');

    // Daily logs (workout_logs)
    const [workoutLogs, setWorkoutLogs] = useState([]);

    // Interactive Floating Countdown Rest Timer state
    const [timerActive, setTimerActive] = useState(false);
    const [timerTotal, setTimerTotal] = useState(0);
    const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
    const [timerExerciseName, setTimerExerciseName] = useState('');
    const timerIntervalRef = useRef(null);
    // GSAP animation references
    const mainCardRef = useRef(null);
    const overtimeBannerRef = useRef(null);

    // Modal State for Exercise CRUD
    const [showExerciseModal, setShowExerciseModal] = useState(false);
    const [showClearChatModal, setShowClearChatModal] = useState(false);
    const [showResetLogsModal, setShowResetLogsModal] = useState(false);
    const [resetPinInput, setResetPinInput] = useState('');
    const [resetPinError, setResetPinError] = useState(false);
    const [showEquipmentDropdown, setShowEquipmentDropdown] = useState(false);
    const [showDayDropdown, setShowDayDropdown] = useState(false);
    const [showPlanTypeDropdown, setShowPlanTypeDropdown] = useState(false);
    const [exerciseModalMode, setExerciseModalMode] = useState('add');
    const [currentExercise, setCurrentExercise] = useState({
        id: null,
        day_name: 'Monday',
        plan_type: 'Main',
        exercise_name: '',
        equipment: 'Bodyweight',
        target_sets: 3,
        target_reps: '10',
        rest_time: 60
    });

    const handleOpenAddExercise = () => {
        setExerciseModalMode('add');
        setCurrentExercise({
            id: null,
            day_name: 'Monday',
            plan_type: 'Main',
            exercise_name: '',
            equipment: 'Bodyweight',
            target_sets: 3,
            target_reps: '10',
            rest_time: 60
        });
        setShowEquipmentDropdown(false);
        setShowDayDropdown(false);
        setShowPlanTypeDropdown(false);
        setShowExerciseModal(true);
    };

    const handleOpenEditExercise = (ex) => {
        setExerciseModalMode('edit');
        setCurrentExercise(ex);
        setShowEquipmentDropdown(false);
        setShowDayDropdown(false);
        setShowPlanTypeDropdown(false);
        setShowExerciseModal(true);
    };

    const handleSaveExercise = (e) => {
        e.preventDefault();
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        const endpoint = exerciseModalMode === 'add' ? `${apiUrl}/add_exercise.php` : `${apiUrl}/update_exercise.php`;

        fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentExercise)
        })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    fetchAllExercises();
                    setShowExerciseModal(false);
                } else {
                    alert(data.message);
                }
            })
            .catch(err => console.error(err));
    };

    const handleDeleteExercise = (id) => {
        if (!window.confirm('Apakah Anda yakin ingin menghapus latihan ini?')) return;
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        fetch(`${apiUrl}/delete_exercise.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    fetchAllExercises();
                } else {
                    alert(data.message);
                }
            })
            .catch(err => console.error(err));
    };

    const fetchWorkoutLogs = () => {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        const endpoint = `${apiUrl}/get_workout_logs.php`;
        fetch(endpoint)
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    addApiLog('GET', endpoint, null, data);
                    setWorkoutLogs(data.logs);
                }
            })
            .catch(err => {
                console.error(err);
                addApiLog('GET', endpoint, null, { status: 'error', message: 'Fetch workout logs failed', error: err.toString() });
            });
    };

    const fetchRunLogs = () => {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        const endpoint = `${apiUrl}/get_run_logs.php`;
        fetch(endpoint)
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    addApiLog('GET', endpoint, null, data);
                    setRunLogs(data.logs);
                }
            })
            .catch(err => {
                console.error(err);
                addApiLog('GET', endpoint, null, { status: 'error', message: 'Fetch run logs failed', error: err.toString() });
            });
    };

    const fetchAllExercises = () => {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        const endpoint = `${apiUrl}/get_exercises.php`;
        fetch(endpoint)
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    addApiLog('GET', endpoint, null, data);
                    setExercises(data.exercises);
                }
            })
            .catch(err => {
                console.error(err);
                addApiLog('GET', endpoint, null, { status: 'error', message: 'Fetch exercises failed', error: err.toString() });
            });
    };

    useEffect(() => {
        fetchAllExercises();
        fetchWorkoutLogs();
        fetchRunLogs();
    }, []);

    // Keep track of day and fetch
    useEffect(() => {
        const targetDateFormatted = getTargetDateForDay(currentDay);
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        const endpoint = `${apiUrl}/get_today_workout.php?day=${currentDay}&date=${targetDateFormatted}&optional=${enableWedRestCore}`;

        fetch(endpoint)
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    addApiLog('GET', endpoint, null, data);
                    setExercises(prev => {
                        const others = prev.filter(e => e.day_name !== currentDay);
                        return [...others, ...data.exercises];
                    });

                    if (data.ai_exercises) {
                        setAiGenerated(data.ai_exercises);
                    } else {
                        setAiGenerated([]);
                    }

                    if (data.daily_status) {
                        const st = data.daily_status.status;
                        if (currentDay === 'Monday') setOvertimeMon(st === 'Overtime_Skipped' ? true : false);
                        if (currentDay === 'Friday') setOvertimeFri(st === 'Overtime_Skipped' ? true : false);
                    } else {
                        if (currentDay === 'Monday') setOvertimeMon(null);
                        if (currentDay === 'Friday') setOvertimeFri(null);
                    }
                }
            })
            .catch(err => {
                console.error(err);
                addApiLog('GET', endpoint, null, { status: 'error', message: 'Fetch failed', error: err.toString() });
            });
    }, [currentDay, enableWedRestCore]);

    // REST Countdown clock effect
    useEffect(() => {
        if (timerActive && timerSecondsLeft > 0) {
            timerIntervalRef.current = setInterval(() => {
                setTimerSecondsLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerIntervalRef.current);
                        setTimerActive(false);
                        playBeep(900, 0.5); // high pitch end beep
                        return 0;
                    }
                    if (prev <= 4) {
                        playBeep(450, 0.1); // subtle warning tick
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            clearInterval(timerIntervalRef.current);
        }
        return () => clearInterval(timerIntervalRef.current);
    }, [timerActive, timerSecondsLeft]);

    const handleUpdateRep = (exerciseId, change) => {
        setExercises(prev => prev.map(ex => {
            if (ex.id === exerciseId) {
                // Handle strings like 'Max' or '10' or '45s'
                let currentVal = parseInt(ex.target_reps, 10);
                if (isNaN(currentVal)) {
                    // Fallback if not standard number
                    return { ...ex, target_reps: change > 0 ? '12' : '8' };
                }
                const newVal = Math.max(1, currentVal + change);
                const suffix = ex.target_reps.includes('s') ? 's' : ex.target_reps.includes('m') ? 'm' : '';
                return { ...ex, target_reps: `${newVal}${suffix}` };
            }
            return ex;
        }));
    };

    const handleUpdateSet = (exerciseId, change) => {
        setExercises(prev => prev.map(ex => {
            if (ex.id === exerciseId) {
                const newVal = Math.max(1, ex.target_sets + change);
                return { ...ex, target_sets: newVal };
            }
            return ex;
        }));
    };

    // Checkbox event triggers rest timer & logs into mock backend
    const handleToggleComplete = (ex) => {
        const isNowCompleted = !ex.completed;

        // Check if this is an AI-generated exercise
        const isAiExercise = String(ex.id).startsWith('ai_gen_');

        if (isAiExercise) {
            // Delegate to AI exercise handler
            handleToggleAiGenCompleted(ex);
            return;
        }

        // Update local state
        setExercises(prev => prev.map(item => {
            if (item.id === ex.id) {
                return { ...item, completed: isNowCompleted };
            }
            return item;
        }));

        if (isNowCompleted) {
            // Trigger Audio Beep & Open Rest Timer
            playBeep(600, 0.25);

            // Load and trigger the rest timer
            setTimerTotal(ex.rest_time);
            setTimerSecondsLeft(ex.rest_time);
            setTimerExerciseName(ex.exercise_name);
            setTimerActive(true);

            // GSAP animate rest timer pop in
            if (window.gsap) {
                window.gsap.fromTo("#floating-timer", { y: 100, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.2)" });
            }

            // POST API to save log
            const logPayload = {
                date: getTargetDateForDay(currentDay),
                exercise_id: ex.id,
                actual_sets: ex.target_sets,
                actual_reps: ex.target_reps,
                status: 'Completed',
                notes: 'Dibereskan tepat waktu'
            };

            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
            fetch(`${apiUrl}/save_workout_log.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(logPayload)
            })
                .then(res => res.json())
                .then(data => {
                    addApiLog('POST', `${apiUrl}/save_workout_log.php`, logPayload, data);
                    fetchWorkoutLogs();
                })
                .catch(err => console.error(err));
        }
    };

    const handleOvertimeDecision = (day, value) => {
        // GSAP Animation to collapse the main content when Yes is selected
        if (window.gsap && value === true) {
            window.gsap.to("#workout-content", {
                opacity: 0, y: -20, duration: 0.4, onComplete: () => {
                    if (day === 'Monday') setOvertimeMon(true);
                    if (day === 'Friday') setOvertimeFri(true);
                    setTimeout(() => {
                        window.gsap.fromTo("#overtime-banner", { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "bounce.out" });
                    }, 50);
                }
            });
        } else {
            if (day === 'Monday') setOvertimeMon(value);
            if (day === 'Friday') setOvertimeFri(value);
            setTimeout(() => {
                if (window.gsap) {
                    window.gsap.fromTo("#workout-content", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 });
                }
            }, 10);
        }

        // POST API log
        const logPayload = {
            date: getTargetDateForDay(day),
            exercise_id: null,
            status: value ? 'Overtime_Skipped' : 'Skipped',
            notes: `Lembur kerja hari ${day}`
        };

        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        fetch(`${apiUrl}/save_workout_log.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(logPayload)
        })
            .then(res => res.json())
            .then(data => {
                addApiLog('POST', `${apiUrl}/save_workout_log.php`, logPayload, data);
                fetchWorkoutLogs();
            })
            .catch(err => console.error(err));
    };

    // Handle Sunday run log submit
    const handleSaveRunLog = (e) => {
        e.preventDefault();
        const newRun = {
            date: getTargetDateForDay(currentDay),
            duration_minutes: parseInt(runDuration, 10),
            run_type: runType,
            distance_km: parseFloat(runDistance),
            notes: runNotes || 'Sesi lari minggu sehat.'
        };

        // Reset inputs
        setRunNotes('');

        // POST API Log for running
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost/WorkHome/api';
        fetch(`${apiUrl}/save_run_log.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newRun)
        })
            .then(res => res.json())
            .then(data => {
                addApiLog('POST', `${apiUrl}/save_run_log.php`, newRun, data);
                fetchRunLogs();
            })
            .catch(err => console.error(err));
    };

    // Calculations for dashboard indicators
    const getCompletedCountForDay = (day) => {
        return exercises.filter(e => e.day_name === day && e.completed).length;
    };

    const getTotalCountForDay = (day) => {
        return exercises.filter(e => e.day_name === day).length;
    };

    return (
        <div className="min-h-screen w-full overflow-x-clip bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-orange-600 selection:text-white pb-10">

            {/* Background Decor */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none"></div>

            {/* Sticky Header Wrapper */}
            <header 
                className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-900 w-full flex flex-col pb-4 shadow-2xl"
                style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' }}
            >
                <div className="px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-500 to-red-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-orange-500/20">
                        F
                    </div>
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                            FitTrack-Personal
                            <span className="text-xs bg-orange-500/10 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full font-medium">Single User</span>
                        </h1>
                        <p className="text-xs text-slate-400">Atlit Mandiri: <strong className="text-slate-200">Barod Manggala</strong></p>
                    </div>
                </div>

                {/* Global Nav Tabs */}
                <div className="grid grid-cols-4 sm:flex bg-slate-900 p-1 rounded-lg border border-slate-800 w-full sm:w-auto">
                    <button
                        onClick={() => setActiveTab('dashboard')}
                        className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'dashboard' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                        title="Just Do It">
                        <ChartBarSquareIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline">Just Do It</span>
                        <span className="hidden min-[480px]:inline md:hidden">Do It</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('analytics')}
                        className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'analytics' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                        title="Progress">
                        <ChartBarIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline">Progress</span>
                        <span className="hidden min-[480px]:inline md:hidden">Prog</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('database_api')}
                        className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'database_api' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                        title="Exercises Studio">
                        <CircleStackIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline">Exercises Studio</span>
                        <span className="hidden min-[480px]:inline md:hidden">Exerc</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('ai_motivation')}
                        className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'ai_motivation' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                        title="AI Motivation">
                        <SparklesIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline">AI Motivation</span>
                        <span className="hidden min-[480px]:inline md:hidden">AI</span>
                    </button>
                </div>
            </div>

            {/* Day Selector (Persistent on top of dashboard) */}
                <div className="max-w-5xl w-full mx-auto px-4 mt-4">
                    <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800 p-1.5 rounded-2xl flex overflow-x-auto gap-1 scrollbar-none shadow-inner">
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = currentDay === day;
                        const isActualToday = todayName === day;
                        const completed = getCompletedCountForDay(day);
                        const total = getTotalCountForDay(day);
                        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

                        // Short label & icon logic
                        let dayIcon = <BoltIcon className="w-6 h-6 mx-auto" />;
                        let shortLabel = day.substring(0, 3);
                        if (day === 'Monday') { dayIcon = <BuildingOfficeIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "SEN"; }
                        if (day === 'Tuesday') { dayIcon = <BoltIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "SEL"; }
                        if (day === 'Wednesday') { dayIcon = <HeartIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "RAB"; }
                        if (day === 'Thursday') { dayIcon = <HandRaisedIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "KAM"; }
                        if (day === 'Friday') { dayIcon = <FireIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "JUM"; }
                        if (day === 'Saturday') { dayIcon = <TruckIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "SAB"; }
                        if (day === 'Sunday') { dayIcon = <PlayIcon className="w-5 h-5 inline-block mr-1" />; shortLabel = "MIN"; }

                        return (
                            <button
                                key={day}
                                onClick={() => {
                                    setCurrentDay(day);
                                    setShowRunCollapse(false);
                                }}
                                className={`flex-1 min-w-[75px] py-2 px-1 rounded-xl text-center transition-all duration-300 flex flex-col items-center justify-between border ${isSelected
                                    ? 'bg-gradient-to-b from-orange-500/20 to-orange-600/10 border-orange-500 text-white shadow-lg'
                                    : 'bg-transparent border-transparent hover:bg-slate-900 text-slate-400 hover:text-slate-200'
                                    }`}>
                                <span className="text-[10px] uppercase font-bold tracking-wider flex items-center justify-center gap-1.5">
                                    {shortLabel}
                                    {isActualToday && (
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                        </span>
                                    )}
                                </span>
                                <span className="text-lg my-1">{dayIcon}</span>

                                {day === 'Wednesday' && !enableWedRestCore ? (
                                    <span className="text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-full">REST</span>
                                ) : (
                                    <div className="w-full px-1">
                                        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden mt-0.5">
                                            <div className="h-full bg-orange-500" style={{ width: `${percent}%` }}></div>
                                        </div>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-5xl w-full mx-auto px-4 flex-1 mt-6">

                {/* TAB 1: DASHBOARD */}
                {activeTab === 'dashboard' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        {/* Workout Tracker Component (Left/Middle Side) */}
                        <div className="lg:col-span-2 flex flex-col gap-6">

                            {/* Dynamic Header Badge for selected day */}
                            <div className="bg-gradient-to-r from-slate-900 to-slate-900/60 border border-slate-800/80 p-5 rounded-3xl relative overflow-hidden shadow-xl">
                                <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-orange-500/10 to-transparent pointer-events-none"></div>

                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className="text-xs bg-orange-500/10 text-orange-400 border border-orange-500/30 px-3 py-1 rounded-full font-bold uppercase tracking-widest">
                                            {currentDay === 'Monday' || currentDay === 'Friday' ? 'Overtime-Prone Training' : 'Planned Session'}
                                        </span>
                                        <h2 className="text-3xl font-black text-white mt-2 flex items-center gap-2">
                                            {currentDay === 'Monday' && <><BuildingOfficeIcon className="w-5 h-5 inline-block mr-1" /> Plan Cadangan Senin</>}
                                            {currentDay === 'Tuesday' && <><BoltIcon className="w-5 h-5 inline-block mr-1" /> Quick Upper Body</>}
                                            {currentDay === 'Wednesday' && <><HeartIcon className="w-5 h-5 inline-block mr-1" /> Wednesday Rest & Recovery</>}
                                            {currentDay === 'Thursday' && <><HandRaisedIcon className="w-5 h-5 inline-block mr-1" /> Cardio Boxing & Core</>}
                                            {currentDay === 'Friday' && <><FireIcon className="w-5 h-5 inline-block mr-1" /> Plan Cadangan Jumat</>}
                                            {currentDay === 'Saturday' && <><TruckIcon className="w-5 h-5 inline-block mr-1" /> Heavy Lower Body Focus</>}
                                            {currentDay === 'Sunday' && <><PlayIcon className="w-5 h-5 inline-block mr-1" /> Sunday Run & Finisher</>}
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {currentDay === 'Monday' && 'Desain modular khusus sela-sela kepulangan malam hari.'}
                                            {currentDay === 'Tuesday' && 'Pilar utama kekuatan bagian tubuh atas (Durasi: 25-30 Menit).'}
                                            {currentDay === 'Wednesday' && 'Hari istirahat aktif untuk menjaga mobilitas sendi.'}
                                            {currentDay === 'Thursday' && 'Latihan ketahanan jantung dan kekuatan inti tubuh.'}
                                            {currentDay === 'Friday' && 'Latihan fungsional kaki dan kardio pasca-kantor.'}
                                            {currentDay === 'Saturday' && 'Fokus pilar kekuatan kaki dengan ban alat berat (Energi Maksimum).'}
                                            {currentDay === 'Sunday' && 'Kombinasi lari terbuka luar ruangan & latihan penutup.'}
                                        </p>
                                    </div>

                                    {/* AI Generate Button */}
                                    <button
                                        onClick={() => setShowAiGenerateModal(true)}
                                        className="self-start mt-2 sm:mt-0 bg-gradient-to-r from-violet-600/20 to-violet-500/10 hover:from-violet-600/30 hover:to-violet-500/20 border border-violet-500/30 hover:border-violet-500/50 text-violet-400 hover:text-violet-300 p-2.5 rounded-xl transition-all duration-300 shadow-lg shadow-violet-500/10 hover:shadow-violet-500/20 group"
                                        title="Generate latihan tambahan dengan AI"
                                    >
                                        <SparklesIcon className="w-5 h-5 group-hover:animate-pulse" />
                                    </button>
                                </div>
                            </div>

                            {/* Dynamic Schedules and Toggles per Day */}

                            { }
                            {currentDay === 'Monday' && (
                                <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-5 shadow-xl">
                                    <div className="border-b border-slate-800/80 pb-4 flex justify-between items-center">
                                        <div>
                                            <h3 className="font-bold text-slate-200">Kondisional Senin: Deteksi Lembur</h3>
                                            <p className="text-xs text-slate-400">Pilih status kerja Anda malam ini:</p>
                                        </div>
                                        <div className="flex gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                                            <button
                                                disabled={isActionsDisabled}
                                                onClick={() => handleOvertimeDecision('Monday', true)}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${overtimeMon === true ? 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-inner' : 'text-slate-400 hover:text-white'} disabled:opacity-40 disabled:cursor-not-allowed`}>
                                                <BuildingOfficeIcon className="w-5 h-5 inline-block mr-1" /> YA, LEMBUR
                                            </button>
                                            <button
                                                disabled={isActionsDisabled}
                                                onClick={() => handleOvertimeDecision('Monday', false)}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${overtimeMon === false ? 'bg-green-500/20 text-green-400 border border-green-500/40 shadow-inner' : 'text-slate-400 hover:text-white'} disabled:opacity-40 disabled:cursor-not-allowed`}>
                                                <XMarkIcon className="w-4 h-4 inline-block mr-1" /> TIDAK, WORKOUT
                                            </button>
                                        </div>
                                    </div>

                                    {overtimeMon === null && (
                                        <div className="py-8 text-center bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
                                            <QuestionMarkCircleIcon className="w-12 h-12 mx-auto text-slate-500" />
                                            <p className="font-semibold text-slate-300 mt-3">Apakah Anda lembur hari ini?</p>
                                            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Sistem membutuhkan konfirmasi status lembur untuk membuka rencana latihan cadangan.</p>
                                        </div>
                                    )}

                                    {overtimeMon === true && (
                                        <div id="overtime-banner" className="py-8 px-6 text-center bg-red-950/20 rounded-2xl border border-red-500/20 flex flex-col items-center">
                                            <div className="w-14 h-14 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center text-red-400 text-2xl mb-3 shadow-lg">
                                                <MoonIcon className="w-8 h-8" />
                                            </div>
                                            <h4 className="font-bold text-red-400 text-lg">Mode Overtime_Skipped Aktif</h4>
                                            <p className="text-slate-300 text-sm mt-1 max-w-md">"Fokus istirahat, besok lanjut lagi!"</p>
                                            <p className="text-xs text-slate-500 mt-3 bg-red-500/5 px-3 py-1.5 rounded-lg">Database menyisipkan log skip otomatis untuk menyeimbangkan algoritma overload bulanan Anda.</p>
                                        </div>
                                    )}

                                    {overtimeMon === false && (
                                        <div id="workout-content" className="flex flex-col gap-4">
                                            <div className="flex justify-between items-center bg-orange-500/5 border border-orange-500/20 p-4 rounded-xl flex-wrap gap-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Plan Cadangan Aktif</span>
                                                    <button 
                                                        disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Monday' && ex.plan_type === 'Backup').every(e => e.completed)}
                                                        onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Monday' && ex.plan_type === 'Backup'))} 
                                                        className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                        <PlayIcon className="w-3 h-3" /> Mulai Semua
                                                    </button>
                                                </div>
                                                <span className="text-xs text-slate-400"><FireIcon className="w-5 h-5 inline-block mr-1" /> Push Focus - 25 Menit</span>
                                            </div>
                                            {exercises.filter(ex => ex.day_name === 'Monday' && ex.plan_type === 'Backup').map((ex) => (
                                                <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Tuesday Logic */}
                            {currentDay === 'Tuesday' && (
                                <div id="workout-content" className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-4 shadow-xl">
                                    <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-1 flex-wrap gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Jadwal Utama</span>
                                            <button 
                                                disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Tuesday').every(e => e.completed)}
                                                onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Tuesday'))} 
                                                className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                <PlayIcon className="w-3 h-3" /> Mulai Semua
                                            </button>
                                        </div>
                                        <span className="text-xs text-slate-400"><ClockIcon className="w-4 h-4 inline-block mr-1" /> Durasi Stabil ~30 Menit</span>
                                    </div>
                                    {exercises.filter(ex => ex.day_name === 'Tuesday').map((ex) => (
                                        <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                    ))}
                                </div>
                            )}

                            {/* Wednesday Rest & Stretching Logic */}
                            {currentDay === 'Wednesday' && (
                                <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-5 shadow-xl">
                                    <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-200">Wednesday Rest Day</h3>
                                            <p className="text-xs text-slate-400">Atur porsi pemulihan tengah minggu Anda</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                disabled={isActionsDisabled}
                                                checked={enableWedRestCore}
                                                onChange={(e) => {
                                                    setEnableWedRestCore(e.target.checked);
                                                    addApiLog('GET', `/api/get_today_workout.php?day=Wednesday&optional=${e.target.checked}`, null, {
                                                        status: 'success',
                                                        exercises: e.target.checked ? exercises.filter(ex => ex.day_name === 'Wednesday') : []
                                                    });
                                                }}
                                                className="sr-only peer"
                                            />
                                            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 peer-checked:after:bg-slate-900 peer-disabled:opacity-40 peer-disabled:cursor-not-allowed"></div>
                                            <span className={`ml-3 text-xs font-semibold ${isActionsDisabled ? 'text-slate-500' : 'text-slate-300'}`}>Aktifkan Core & Stretching?</span>
                                        </label>
                                    </div>

                                    {!enableWedRestCore ? (
                                        <div className="py-10 text-center bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
                                            <MoonIcon className="w-12 h-12 mx-auto text-slate-500" />
                                            <h4 className="font-bold text-slate-300 mt-3">Full Rest & Regeneration</h4>
                                            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Tubuh Anda berkembang saat tidur dan istirahat yang berkualitas tinggi. Nikmati hari libur kerja malam Anda.</p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-4">
                                            <div className="flex justify-between items-center bg-orange-500/5 border border-orange-500/20 p-4 rounded-xl flex-wrap gap-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Latihan Mobilitas & Core</span>
                                                    <button 
                                                        disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Wednesday' && ex.plan_type === 'Optional').every(e => e.completed)}
                                                        onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Wednesday' && ex.plan_type === 'Optional'))} 
                                                        className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                        <PlayIcon className="w-3 h-3" /> Mulai Semua
                                                    </button>
                                                </div>
                                                <span className="text-xs text-slate-400"><HeartIcon className="w-5 h-5 inline-block mr-1" /> 20 Menit Pemulihan</span>
                                            </div>
                                            {exercises.filter(ex => ex.day_name === 'Wednesday' && ex.plan_type === 'Optional').map((ex) => (
                                                <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Thursday Cardio & Core Logic */}
                            {currentDay === 'Thursday' && (
                                <div id="workout-content" className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-4 shadow-xl">
                                    <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-1 flex-wrap gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Jadwal Utama</span>
                                            <button 
                                                disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Thursday').every(e => e.completed)}
                                                onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Thursday'))} 
                                                className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                <PlayIcon className="w-3 h-3" /> Mulai Semua
                                            </button>
                                        </div>
                                        <span className="text-xs text-slate-400"><ClockIcon className="w-4 h-4 inline-block mr-1" /> Pulang Lebih Awal (17.30)</span>
                                    </div>
                                    {exercises.filter(ex => ex.day_name === 'Thursday').map((ex) => (
                                        <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                    ))}
                                </div>
                            )}

                            {/* Friday Logic */}
                            {currentDay === 'Friday' && (
                                <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-5 shadow-xl">
                                    <div className="border-b border-slate-800/80 pb-4 flex justify-between items-center">
                                        <div>
                                            <h3 className="font-bold text-slate-200">Kondisional Jumat: Deteksi Lembur</h3>
                                            <p className="text-xs text-slate-400">Pilih status kerja Anda malam ini:</p>
                                        </div>
                                        <div className="flex gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                                            <button
                                                disabled={isActionsDisabled}
                                                onClick={() => handleOvertimeDecision('Friday', true)}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${overtimeFri === true ? 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-inner' : 'text-slate-400 hover:text-white'} disabled:opacity-40 disabled:cursor-not-allowed`}>
                                                <BuildingOfficeIcon className="w-5 h-5 inline-block mr-1" /> YA, LEMBUR
                                            </button>
                                            <button
                                                disabled={isActionsDisabled}
                                                onClick={() => handleOvertimeDecision('Friday', false)}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${overtimeFri === false ? 'bg-green-500/20 text-green-400 border border-green-500/40 shadow-inner' : 'text-slate-400 hover:text-white'} disabled:opacity-40 disabled:cursor-not-allowed`}>
                                                <XMarkIcon className="w-4 h-4 inline-block mr-1" /> TIDAK, WORKOUT
                                            </button>
                                        </div>
                                    </div>

                                    {overtimeFri === null && (
                                        <div className="py-8 text-center bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
                                            <span className="text-4xl"><QuestionMarkCircleIcon className="w-10 h-10 mx-auto text-slate-500" /></span>
                                            <p className="font-semibold text-slate-300 mt-3">Apakah Anda lembur hari ini?</p>
                                            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Sistem membutuhkan konfirmasi status lembur untuk membuka rencana latihan cadangan.</p>
                                        </div>
                                    )}

                                    {overtimeFri === true && (
                                        <div id="overtime-banner" className="py-8 px-6 text-center bg-red-950/20 rounded-2xl border border-red-500/20 flex flex-col items-center">
                                            <div className="w-14 h-14 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center text-red-400 text-2xl mb-3 shadow-lg">
                                                <MoonIcon className="w-8 h-8" />
                                            </div>
                                            <h4 className="font-bold text-red-400 text-lg">Mode Overtime_Skipped Aktif</h4>
                                            <p className="text-slate-300 text-sm mt-1 max-w-md">"Fokus istirahat, besok lanjut lagi!"</p>
                                            <p className="text-xs text-slate-500 mt-3 bg-red-500/5 px-3 py-1.5 rounded-lg">Database menyisipkan log skip otomatis untuk menyeimbangkan algoritma overload bulanan Anda.</p>
                                        </div>
                                    )}

                                    {overtimeFri === false && (
                                        <div id="workout-content" className="flex flex-col gap-4">
                                            <div className="flex justify-between items-center bg-orange-500/5 border border-orange-500/20 p-4 rounded-xl flex-wrap gap-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Plan Cadangan Aktif</span>
                                                    <button 
                                                        disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Friday' && ex.plan_type === 'Backup').every(e => e.completed)}
                                                        onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Friday' && ex.plan_type === 'Backup'))} 
                                                        className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                        <PlayIcon className="w-3 h-3" /> Mulai Semua
                                                    </button>
                                                </div>
                                                <span className="text-xs text-slate-400"><FireIcon className="w-5 h-5 inline-block mr-1" /> Light Cardio & Legs - 30 Menit</span>
                                            </div>
                                            {exercises.filter(ex => ex.day_name === 'Friday' && ex.plan_type === 'Backup').map((ex) => (
                                                <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Saturday Heavy lower body logic */}
                            {currentDay === 'Saturday' && (
                                <div id="workout-content" className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-4 shadow-xl">
                                    <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-1 flex-wrap gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Jadwal Utama</span>
                                            <button 
                                                disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Saturday').every(e => e.completed)}
                                                onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Saturday'))} 
                                                className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                <PlayIcon className="w-3 h-3" /> Mulai Semua
                                            </button>
                                        </div>
                                        <span className="text-xs text-slate-400"><TruckIcon className="w-5 h-5 inline-block mr-1" /> Tyre & Band Focus (Energi Penuh)</span>
                                    </div>
                                    {exercises.filter(ex => ex.day_name === 'Saturday').map((ex) => (
                                        <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                    ))}
                                </div>
                            )}

                            {/* Sunday Outdoor cardio running & bodyweight finishing */}
                            {currentDay === 'Sunday' && (
                                <div className="flex flex-col gap-6">

                                    {/* Sunday Run Specific Input Panel */}
                                    <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl">
                                        <div className="border-b border-slate-800 pb-4 mb-4 flex items-center gap-2">
                                            <span className="text-xl"><PlayIcon className="w-5 h-5 inline-block mr-1" /></span>
                                            <div>
                                                <h3 className="font-bold text-slate-200">Sesi Lari Luar Ruangan (Cardio Out)</h3>
                                                <p className="text-xs text-slate-400">Input khusus log pelacakan lari hari Minggu</p>
                                            </div>
                                        </div>

                                        <form onSubmit={handleSaveRunLog} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Tipe Latihan</label>
                                                <select
                                                    disabled={isActionsDisabled}
                                                    value={runType}
                                                    onChange={(e) => setRunType(e.target.value)}
                                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed">
                                                    <option value="Easy Jogging"><PlayIcon className="w-5 h-5 inline-block mr-1" /> Easy Jogging (Z2 Aerobik)</option>
                                                    <option value="Interval Sprint"><BoltIcon className="w-5 h-5 inline-block mr-1" /> Interval Sprint (HIIT)</option>
                                                </select>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Durasi (Menit)</label>
                                                    <input
                                                        type="number"
                                                        disabled={isActionsDisabled}
                                                        value={runDuration}
                                                        onChange={(e) => setRunDuration(e.target.value)}
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                        min="1" max="180" required
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Jarak (KM)</label>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        disabled={isActionsDisabled}
                                                        value={runDistance}
                                                        onChange={(e) => setRunDistance(e.target.value)}
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                        min="0" max="50" required
                                                    />
                                                </div>
                                            </div>

                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Catatan Latihan</label>
                                                <input
                                                    type="text"
                                                    disabled={isActionsDisabled}
                                                    value={runNotes}
                                                    onChange={(e) => setRunNotes(e.target.value)}
                                                    placeholder="Contoh: Rute jalan aspal kering, angin sepoi, detak jantung stabil."
                                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                />
                                            </div>

                                            <div className="md:col-span-2 flex justify-end">
                                                <button
                                                    type="submit"
                                                    disabled={isActionsDisabled}
                                                    className="bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-orange-500/15 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                                                    💾 Simpan Log Lari Ke DB
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    {/* Sunday Finisher Workout */}
                                    <div id="workout-content" className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl flex flex-col gap-4 shadow-xl">
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-1 mt-6 flex-wrap gap-2">
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs text-orange-400 font-bold uppercase tracking-wider">Latihan Tambahan / Finisher</span>
                                                <button 
                                                    disabled={isActionsDisabled || exercises.filter(ex => ex.day_name === 'Sunday').every(e => e.completed)}
                                                    onClick={() => handleStartWorkout(exercises.filter(ex => ex.day_name === 'Sunday'))} 
                                                    className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                    <PlayIcon className="w-3 h-3" /> Mulai Semua
                                                </button>
                                            </div>
                                            <span className="text-xs text-slate-400"><BoltIcon className="w-4 h-4 inline-block mr-1" /> Intensitas Sedang</span>
                                        </div>
                                        {exercises.filter(ex => ex.day_name === 'Sunday').map((ex) => (
                                            <ExerciseCard key={ex.id} ex={ex} onToggleComplete={handleToggleComplete} onUpdateRep={handleUpdateRep} onUpdateSet={handleUpdateSet} disabled={isActionsDisabled} onStartWorkout={handleStartWorkout} />
                                        ))}
                                    </div>

                                </div>
                            )}

                            {/* AI Generated Extra Exercises Section */}
                            {aiGenerated.length > 0 && (
                                <div className="bg-gradient-to-br from-violet-500/5 to-slate-900/40 backdrop-blur-md border border-violet-500/20 p-6 rounded-3xl flex flex-col gap-4 shadow-xl">
                                    <div className="flex justify-between items-center border-b border-violet-500/10 pb-3 mb-1 flex-wrap gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-violet-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                                                <SparklesIcon className="w-3.5 h-3.5" /> AI Generated Exercises
                                            </span>
                                            <button 
                                                disabled={isActionsDisabled || aiGenerated.every(e => e.completed)}
                                                onClick={() => handleStartWorkout(aiGenerated)} 
                                                className="bg-violet-500 hover:bg-violet-600 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-violet-500/20 disabled:opacity-40 disabled:cursor-not-allowed">
                                                <PlayIcon className="w-3 h-3" /> Mulai Semua
                                            </button>
                                        </div>
                                        <span className="text-xs text-slate-400">
                                            {aiGenerated.filter(e => e.completed).length}/{aiGenerated.length} Selesai
                                        </span>
                                    </div>
                                    {aiGenerated.map((ex) => (
                                        <div key={ex.id} className="relative group">
                                            <ExerciseCard
                                                ex={ex}
                                                onToggleComplete={handleToggleAiGenCompleted}
                                                onUpdateRep={handleUpdateAiGenRep}
                                                onUpdateSet={handleUpdateAiGenSet}
                                                disabled={isActionsDisabled}
                                                onStartWorkout={handleStartWorkout}
                                            />
                                            <button
                                                onClick={() => handleRemoveAiGenExercise(ex.id)}
                                                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500/80 hover:bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg z-10"
                                                title="Hapus latihan"
                                            >
                                                <XMarkIcon className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {currentDay !== 'Sunday' && (
                                <div className="mt-2">
                                    <button
                                        disabled={isActionsDisabled}
                                        onClick={() => setShowRunCollapse(!showRunCollapse)}
                                        className="text-xs text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1.5 bg-slate-900/60 border border-slate-800/80 px-3 py-2 rounded-xl transition-all duration-300 active:scale-95 shadow-md disabled:opacity-40 disabled:cursor-not-allowed">
                                        <PlayIcon className="w-4 h-4 text-orange-500" />
                                        {showRunCollapse ? 'Tutup Catatan Lari' : 'Catat Sesi Lari Hari Ini'}
                                    </button>

                                    {showRunCollapse && (
                                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl mt-4">
                                            <div className="border-b border-slate-800 pb-4 mb-4 flex items-center gap-2">
                                                <span className="text-xl"><PlayIcon className="w-5 h-5 inline-block mr-1 text-orange-500" /></span>
                                                <div>
                                                    <h3 className="font-bold text-slate-200">Sesi Lari Tambahan ({currentDay})</h3>
                                                    <p className="text-xs text-slate-400">Input log pelacakan lari untuk hari ini</p>
                                                </div>
                                            </div>

                                            <form onSubmit={(e) => {
                                                handleSaveRunLog(e);
                                                setShowRunCollapse(false);
                                            }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Tipe Latihan</label>
                                                    <select
                                                        disabled={isActionsDisabled}
                                                        value={runType}
                                                        onChange={(e) => setRunType(e.target.value)}
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed">
                                                        <option value="Easy Jogging">Easy Jogging (Z2 Aerobik)</option>
                                                        <option value="Interval Sprint">Interval Sprint (HIIT)</option>
                                                    </select>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Durasi (Menit)</label>
                                                        <input
                                                            type="number"
                                                            disabled={isActionsDisabled}
                                                            value={runDuration}
                                                            onChange={(e) => setRunDuration(e.target.value)}
                                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                            min="1" max="180" required
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Jarak (KM)</label>
                                                        <input
                                                            type="number"
                                                            step="0.1"
                                                            disabled={isActionsDisabled}
                                                            value={runDistance}
                                                            onChange={(e) => setRunDistance(e.target.value)}
                                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                            min="0" max="50" required
                                                        />
                                                    </div>
                                                </div>

                                                <div className="md:col-span-2">
                                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Catatan Latihan</label>
                                                    <input
                                                        type="text"
                                                        disabled={isActionsDisabled}
                                                        value={runNotes}
                                                        onChange={(e) => setRunNotes(e.target.value)}
                                                        placeholder="Contoh: Rute jalan aspal kering, angin sepoi, detak jantung stabil."
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-40 disabled:cursor-not-allowed"
                                                    />
                                                </div>

                                                <div className="md:col-span-2 flex justify-end">
                                                    <button
                                                        type="submit"
                                                        disabled={isActionsDisabled}
                                                        className="bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-orange-500/15 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                                                        💾 Simpan Log Lari Ke DB
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    )}
                                </div>
                            )}

                        </div>

                        {/* Sidebar Details (Right Side) */}
                        <div className="flex flex-col gap-6">

                            {/* Gym Space & Profile Box */}
                            <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-5 rounded-3xl shadow-xl">
                                <h3 className="text-sm font-extrabold text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-800 pb-2 flex items-center gap-2">
                                    <TrophyIcon className="w-5 h-5 text-orange-500" /> Target Workout
                                </h3>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-xl border border-slate-800">
                                            <TrophyIcon className="w-5 h-5 text-slate-400" />
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-500 font-bold uppercase block">Tujuan Utama</span>
                                            <span className="text-xs font-bold text-slate-200">Progressive Overload & Konsistensi</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-xl border border-slate-800">
                                            <WrenchScrewdriverIcon className="w-5 h-5 text-slate-400" />
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-500 font-bold uppercase block">Peralatan Home Gym</span>
                                            <span className="text-xs font-bold text-slate-200">Pull bar, Bodymaster Band, Heavy Tyre</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-xl border border-slate-800">
                                            <ClockIcon className="w-4 h-4 inline-block mr-1" />
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-500 font-bold uppercase block">Durasi Rata-rata</span>
                                            <span className="text-xs font-bold text-slate-200">20 - 35 Menit per Sesi</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sunday Run Logs Summary Preview inside Dashboard sidebar */}
                            {runLogs.length > 0 && (
                                <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-5 rounded-3xl shadow-xl">
                                    <h3 className="text-sm font-extrabold text-slate-300 uppercase tracking-wider mb-3 border-b border-slate-800 pb-2"><PlayIcon className="w-5 h-5 inline-block mr-1" /> Log Lari Terkini</h3>
                                    <div className="space-y-3">
                                        {runLogs.slice(0, 2).map((run) => (
                                            <div key={run.id} className="bg-slate-950 p-3 rounded-2xl border border-slate-900 flex flex-col gap-1.5">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[10px] font-bold text-orange-400 bg-orange-500/5 border border-orange-500/20 px-2 py-0.5 rounded-full">{run.run_type}</span>
                                                    <span className="text-[9px] text-slate-500 font-semibold">{run.date}</span>
                                                </div>
                                                <div className="flex justify-between mt-1 text-slate-200 font-bold text-xs">
                                                    <span><ClockIcon className="w-4 h-4 inline-block mr-1" /> {run.duration_minutes} Mins</span>
                                                    <span>📏 {run.distance_km} KM</span>
                                                </div>
                                                <p className="text-[10px] text-slate-400 italic mt-1 line-clamp-1">"{run.notes}"</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Realtime Local Database State Overview */}
                            <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-5 rounded-3xl shadow-xl">
                                <h3 className="text-sm font-extrabold text-slate-300 uppercase tracking-wider mb-3 border-b border-slate-800 pb-2">📦 Status MySQL Lokal</h3>
                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between text-xs">
                                        <span className="text-slate-400">Master Exercises:</span>
                                        <span className="font-bold text-slate-200">{exercises.length} Baris</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-slate-400">Total Logs Latihan:</span>
                                        <span className="font-bold text-slate-200">{workoutLogs.length} Entri</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-slate-400">Sesi Lari Disimpan:</span>
                                        <span className="font-bold text-slate-200">{runLogs.length} Baris</span>
                                    </div>
                                    <div className="h-[1px] bg-slate-800 my-1"></div>
                                    <button
                                        onClick={() => setShowResetLogsModal(true)}
                                        className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-all border border-red-500/20 py-2 rounded-xl text-xs font-bold mt-1">
                                        <TrashIcon className="w-4 h-4 inline-block mr-1" /> Reset Ulang Log Data
                                    </button>
                                </div>
                            </div>

                        </div>

                    </div>
                )}

                {/* TAB 2: ANALYTICS & WEEKLY OVERLOAD */}
                {activeTab === 'analytics' && (
                    <div className="flex flex-col gap-6">

                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl">
                            <h2 className="text-2xl font-black text-white">Grafik Evaluasi & Progressive Overload</h2>
                            <p className="text-xs text-slate-400 mt-1">Diagram analitik disuplai oleh endpoint <code className="bg-slate-950 text-orange-400 px-1.5 py-0.5 rounded text-[11px]">GET /api/get_analytics.php</code></p>

                            {/* Simple Dynamic Bar Chart generated purely in CSS/Tailwind */}
                            <div className="mt-8 flex flex-col md:flex-row gap-6">

                                {/* Visual Sets Count Progress */}
                                <div className="flex-1 bg-slate-950/60 p-5 rounded-2xl border border-slate-900">
                                    <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-6">Akumulasi Set Sukses Mingguan</h3>
                                    {(() => {
                                        // Helper to get target sets dynamically
                                        const getTargetSetsForDay = (dayName) => {
                                            if (dayName === 'Monday' && overtimeMon) return 0;
                                            if (dayName === 'Friday' && overtimeFri) return 0;
                                            if (dayName === 'Wednesday' && !enableWedRestCore) return 0;

                                            const dayExercises = exercises.filter(ex => ex.day_name === dayName);
                                            if (dayExercises.length === 0) {
                                                // Fallbacks matching standard seeds
                                                if (dayName === 'Monday') return 9;
                                                if (dayName === 'Tuesday') return 11;
                                                if (dayName === 'Wednesday') return 7;
                                                if (dayName === 'Thursday') return 10;
                                                if (dayName === 'Friday') return 9;
                                                if (dayName === 'Saturday') return 18;
                                                if (dayName === 'Sunday') return 6;
                                            }
                                            return dayExercises.reduce((sum, ex) => sum + ex.target_sets, 0);
                                        };

                                        // Helper to calculate current week's dates (UTC YYYY-MM-DD to match database format)
                                        const now = new Date();
                                        const currentDayOfWeek = now.getDay();
                                        const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;

                                        const weekDates = {};
                                        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                                        for (let i = 0; i < 7; i++) {
                                            const d = new Date(now);
                                            d.setDate(now.getDate() + diffToMonday + i);
                                            weekDates[days[i]] = d.toISOString().split('T')[0];
                                        }

                                        // Helper to get completed sets for a day
                                        const getCompletedSetsForDay = (dayName) => {
                                            const targetDateString = weekDates[dayName];
                                            const dayLogs = workoutLogs.filter(log => log.date === targetDateString && log.status === 'Completed');
                                            return dayLogs.reduce((sum, log) => sum + (log.actual_sets || 0), 0);
                                        };

                                        const maxSets = 20;

                                        return (
                                            <div className="flex justify-between items-end h-48 gap-3 px-2 w-full">
                                                {[
                                                    { day: 'Sen', dayName: 'Monday', label: 'Push' },
                                                    { day: 'Sel', dayName: 'Tuesday', label: 'Upper' },
                                                    { day: 'Rab', dayName: 'Wednesday', label: 'Core' },
                                                    { day: 'Kam', dayName: 'Thursday', label: 'Cardio' },
                                                    { day: 'Jum', dayName: 'Friday', label: 'Legs' },
                                                    { day: 'Sab', dayName: 'Saturday', label: 'Heavy' },
                                                    { day: 'Min', dayName: 'Sunday', label: 'Finisher' }
                                                ].map((item, idx) => {
                                                    const target = getTargetSetsForDay(item.dayName);
                                                    const progress = getCompletedSetsForDay(item.dayName);
                                                    const active = currentDay === item.dayName;

                                                    const targetPercent = Math.min(100, Math.round((target / maxSets) * 100));
                                                    const progressPercent = Math.min(100, Math.round((progress / maxSets) * 100));

                                                    return (
                                                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
                                                            <div className={`w-full bg-slate-900/60 rounded-t-lg h-36 flex items-end justify-center relative overflow-hidden ${active ? 'ring-1 ring-orange-500/30 bg-slate-900' : ''}`}>
                                                                {/* Value tooltip */}
                                                                <span className="absolute -top-6 text-[10px] font-bold bg-slate-800 text-slate-300 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                                                    Progres: {progress} / {target} set
                                                                </span>

                                                                {/* Target Bar (Gray) */}
                                                                <div
                                                                    style={{ height: `${targetPercent}%` }}
                                                                    className="w-full bg-slate-800/80 hover:bg-slate-700/80 transition-all duration-500 rounded-t-md absolute bottom-0 left-0 right-0">
                                                                </div>

                                                                {/* Progress Bar (Orange) */}
                                                                <div
                                                                    style={{ height: `${progressPercent}%` }}
                                                                    className="w-full bg-gradient-to-t from-orange-600 to-orange-400 shadow-lg shadow-orange-500/20 absolute bottom-0 left-0 right-0 rounded-t-md transition-all duration-500 pointer-events-none">
                                                                </div>
                                                            </div>
                                                            <span className={`text-xs font-bold ${active ? 'text-orange-400' : 'text-slate-300'}`}>{item.day}</span>
                                                            <span className="text-[9px] text-slate-500 font-medium block">{item.label}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Overload Insights Card */}
                                {(() => {
                                    const now = new Date();
                                    const msInDay = 24 * 60 * 60 * 1000;

                                    let currentWeekSets = 0;
                                    let prevWeekSets = 0;
                                    let completedCount = 0;
                                    let totalLoggedCount = 0;

                                    workoutLogs.forEach(log => {
                                        const logDate = new Date(log.date);
                                        const diffDays = Math.floor((now - logDate) / msInDay);
                                        
                                        if (log.status === 'Completed') {
                                            if (diffDays <= 7) currentWeekSets += (log.actual_sets || 0);
                                            else if (diffDays > 7 && diffDays <= 14) prevWeekSets += (log.actual_sets || 0);
                                        }

                                        if (diffDays <= 30) {
                                            totalLoggedCount++;
                                            if (log.status === 'Completed') completedCount++;
                                        }
                                    });

                                    let overloadPercent = 0;
                                    if (prevWeekSets > 0) {
                                        overloadPercent = Math.round(((currentWeekSets - prevWeekSets) / prevWeekSets) * 100);
                                    } else if (currentWeekSets > 0) {
                                        overloadPercent = 100;
                                    }

                                    const isOverloadPositive = overloadPercent >= 0;
                                    
                                    let consistencyPercent = 0;
                                    if (totalLoggedCount > 0) {
                                        consistencyPercent = Math.round((completedCount / totalLoggedCount) * 100);
                                    }

                                    let energyLevel = 'Normal';
                                    let energyColor = 'text-slate-300';
                                    if (totalLoggedCount === 0) { 
                                        energyLevel = 'Belum Ada Data'; 
                                        energyColor = 'text-slate-500';
                                    } else if (consistencyPercent >= 80) { 
                                        energyLevel = 'Sangat Baik'; 
                                        energyColor = 'text-green-400'; 
                                    } else if (consistencyPercent >= 50) { 
                                        energyLevel = 'Optimal'; 
                                        energyColor = 'text-orange-400'; 
                                    } else { 
                                        energyLevel = 'Perlu Ditingkatkan'; 
                                        energyColor = 'text-red-400'; 
                                    }

                                    return (
                                        <div className="w-full md:w-80 bg-slate-950/60 p-5 rounded-2xl border border-slate-900 flex flex-col justify-between">
                                            <div>
                                                <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">Metrik Progres</h3>

                                                <div className="space-y-4">
                                                    <div>
                                                        <span className="text-xs text-slate-500 font-bold block">Status Overload (vs Minggu Lalu)</span>
                                                        <span className={`text-lg font-black ${isOverloadPositive ? 'text-green-400' : 'text-red-400'}`}>
                                                            {isOverloadPositive ? '+' : ''}{overloadPercent}% Volume Set
                                                        </span>
                                                        <p className="text-[11px] text-slate-400">
                                                            {isOverloadPositive ? 'Peningkatan volume latihan minggu ini.' : 'Penurunan volume latihan minggu ini.'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <span className="text-xs text-slate-500 font-bold block">Konsistensi 30 Hari Terakhir</span>
                                                        <span className={`text-lg font-black ${consistencyPercent >= 75 ? 'text-green-400' : consistencyPercent >= 50 ? 'text-orange-400' : 'text-red-400'}`}>
                                                            {consistencyPercent}% Selesai
                                                        </span>
                                                        <p className="text-[11px] text-slate-400">Rasio latihan selesai vs total rencana.</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-slate-900 text-center">
                                                <span className="text-[10px] text-slate-500 block">Evaluasi Bulanan Barod Manggala</span>
                                                <strong className={`text-xs ${energyColor}`}>Level Performa: {energyLevel} <FireIcon className="w-5 h-5 inline-block mr-1" /></strong>
                                            </div>
                                        </div>
                                    );
                                })()}

                            </div>
                        </div>

                        {/* Atomic Habit Progress Card */}
                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl">
                            <h3 className="text-xl font-black text-white flex items-center gap-2">
                                <TrophyIcon className="w-6 h-6 text-orange-500" /> Atomic Habit Progress (14 Hari)
                            </h3>
                            <p className="text-xs text-slate-400 mt-1 mb-6">Konsistensi 1% setiap hari. Selesaikan sesi penuh (+1%), jika tidak latihan sama sekali (-1%).</p>

                            {(() => {
                                if (workoutLogs.length === 0) {
                                    return (
                                        <div className="bg-orange-500/10 border border-orange-500/20 p-8 rounded-2xl text-center">
                                            <FireIcon className="w-12 h-12 text-orange-500 mx-auto mb-3 animate-pulse" />
                                            <h4 className="text-lg font-bold text-orange-400 mb-1">Belum Ada Data Tersimpan</h4>
                                            <p className="text-slate-300 text-sm">Segera mulai sesi latihan pertama Anda hari ini untuk membangun habit positif!</p>
                                            <button onClick={() => setActiveTab('dashboard')} className="mt-4 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-6 rounded-xl shadow-lg transition-all">Mulai Latihan</button>
                                        </div>
                                    );
                                }

                                const habitData = [];
                                let habitProgress = 0;
                                const todayHabit = new Date();
                                let minHabit = 0;
                                let maxHabit = 0;

                                const getTargetSets = (dayName) => {
                                    if (dayName === 'Monday' && overtimeMon) return 0;
                                    if (dayName === 'Friday' && overtimeFri) return 0;
                                    if (dayName === 'Wednesday' && !enableWedRestCore) return 0;
                                    const dayEx = exercises.filter(ex => ex.day_name === dayName);
                                    if (dayEx.length === 0) {
                                        if (dayName === 'Monday') return 9;
                                        if (dayName === 'Tuesday') return 11;
                                        if (dayName === 'Wednesday') return 7;
                                        if (dayName === 'Thursday') return 10;
                                        if (dayName === 'Friday') return 9;
                                        if (dayName === 'Saturday') return 18;
                                        if (dayName === 'Sunday') return 6;
                                    }
                                    return dayEx.reduce((sum, ex) => sum + ex.target_sets, 0);
                                };

                                for (let i = 13; i >= 0; i--) {
                                    const d = new Date(todayHabit);
                                    d.setDate(todayHabit.getDate() - i);
                                    const dateStr = d.toISOString().split('T')[0];
                                    const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()];
                                    
                                    let target = getTargetSets(dayName);
                                    const dayLogs = workoutLogs.filter(log => log.date === dateStr && log.status === 'Completed');
                                    const completed = dayLogs.reduce((sum, log) => sum + (log.actual_sets || 0), 0);
                                    
                                    let change = 0;
                                    if (target > 0) {
                                        if (completed >= target) change = 1;
                                        else if (completed === 0) change = -1;
                                    } else {
                                        if (completed > 0) change = 1;
                                    }
                                    
                                    habitProgress += change;
                                    minHabit = Math.min(minHabit, habitProgress);
                                    maxHabit = Math.max(maxHabit, habitProgress);
                                    
                                    habitData.push({
                                        date: dateStr,
                                        dayShort: ['Min','Sen','Sel','Rab','Kam','Jum','Sab'][d.getDay()],
                                        change,
                                        val: habitProgress,
                                        completed
                                    });
                                }

                                const svgWidth = 800;
                                const svgHeight = 260;
                                const pX = 40;
                                const pTop = 60;
                                const pBot = 40;
                                const rangeHabit = maxHabit - minHabit === 0 ? 10 : maxHabit - minHabit;
                                const getX = (idx) => pX + (idx * ((svgWidth - 2 * pX) / 13));
                                const getY = (val) => (svgHeight - pBot) - ((val - minHabit) / rangeHabit) * (svgHeight - pTop - pBot);

                                const pathD = habitData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.val)}`).join(' ');
                                const areaD = `${pathD} L ${getX(13)} ${svgHeight - pBot} L ${getX(0)} ${svgHeight - pBot} Z`;

                                return (
                                    <div className="relative w-full bg-slate-950/60 rounded-2xl border border-slate-800 mt-2">
                                        <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur border border-slate-800 p-3 rounded-xl z-10 pointer-events-none">
                                            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-widest">Tren Saat Ini</span>
                                            <span className={`text-2xl font-black ${habitProgress > 0 ? 'text-green-500' : habitProgress < 0 ? 'text-red-500' : 'text-slate-200'}`}>
                                                {habitProgress > 0 ? '+' : ''}{habitProgress}%
                                            </span>
                                        </div>
                                        
                                        <svg viewBox="0 0 800 260" className="w-full h-auto">
                                            <defs>
                                                <linearGradient id="habitGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                                                    <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                                                </linearGradient>
                                                <filter id="glow">
                                                    <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                                                    <feMerge>
                                                        <feMergeNode in="coloredBlur"/>
                                                        <feMergeNode in="SourceGraphic"/>
                                                    </feMerge>
                                                </filter>
                                            </defs>

                                            {/* Base Grid Lines */}
                                            {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                                                const yLine = pTop + ratio * (svgHeight - pTop - pBot);
                                                return <line key={ratio} x1={pX} y1={yLine} x2={svgWidth - pX} y2={yLine} stroke="#1e293b" strokeDasharray="4 4" />
                                            })}

                                            <path d={areaD} fill="url(#habitGradient)" />
                                            <path d={pathD} fill="none" stroke="#f97316" strokeWidth="4" filter="url(#glow)" strokeLinecap="round" strokeLinejoin="round" />

                                            {habitData.map((d, i) => (
                                                <g key={i} className="group cursor-crosshair">
                                                    {/* Invisible large circle for easier hover area */}
                                                    <circle cx={getX(i)} cy={getY(d.val)} r="15" fill="transparent" />
                                                    
                                                    <circle cx={getX(i)} cy={getY(d.val)} r="6" fill="#0f172a" stroke="#f97316" strokeWidth="3" className="transition-all group-hover:stroke-white" />
                                                    
                                                    <text x={getX(i)} y={svgHeight - 15} fill="#64748b" fontSize="12" textAnchor="middle" className="font-bold">
                                                        {d.dayShort}
                                                    </text>
                                                    
                                                    <text x={getX(i)} y={getY(d.val) - 15} fill="#f8fafc" fontSize="14" textAnchor="middle" className="font-black drop-shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                        {d.val > 0 ? '+' : ''}{d.val}%
                                                    </text>
                                                    <title>{d.date} | Set Selesai: {d.completed}</title>
                                                </g>
                                            ))}
                                        </svg>
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Run Logs Table */}
                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl">
                            <h3 className="text-lg font-extrabold text-slate-200 mb-4 flex items-center gap-2">
                                <span><PlayIcon className="w-5 h-5 inline-block mr-1" /></span> Riwayat Lari Hari Minggu (Tabel <code className="bg-slate-950 text-orange-400 px-1.5 py-0.5 rounded text-xs font-mono">run_logs</code>)
                            </h3>

                            {runLogs.length === 0 ? (
                                <div className="py-8 text-center text-slate-500 text-xs">Belum ada riwayat lari yang tersimpan.</div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-950 text-slate-400 uppercase font-black tracking-wider">
                                                <th className="p-3">Tanggal</th>
                                                <th className="p-3">Tipe</th>
                                                <th className="p-3 text-right">Durasi</th>
                                                <th className="p-3 text-right">Jarak</th>
                                                <th className="p-3">Catatan / Evaluasi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-900 text-slate-300">
                                            {runLogs.map((log) => (
                                                <tr key={log.id} className="hover:bg-slate-900/50">
                                                    <td className="p-3 font-semibold text-slate-400">{log.date}</td>
                                                    <td className="p-3">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${log.run_type === 'Interval Sprint' ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                                                            {log.run_type}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right font-bold text-slate-200">{log.duration_minutes} Menit</td>
                                                    <td className="p-3 text-right font-bold text-orange-400">{log.distance_km} KM</td>
                                                    <td className="p-3 italic text-slate-400">"{log.notes}"</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* General Workout Logs Table */}
                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl">
                            <h3 className="text-lg font-extrabold text-slate-200 mb-4 flex items-center gap-2">
                                <span><ClipboardDocumentListIcon className="w-6 h-6 inline-block mr-1" /></span> Log Aktivitas Latihan Harian (Tabel <code className="bg-slate-950 text-orange-400 px-1.5 py-0.5 rounded text-xs font-mono">workout_logs</code>)
                            </h3>

                            {workoutLogs.length === 0 ? (
                                <div className="py-8 text-center text-slate-500 text-xs">Belum ada log latihan tersimpan untuk minggu ini.</div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-950 text-slate-400 uppercase font-black tracking-wider">
                                                <th className="p-3">Tanggal / Waktu</th>
                                                <th className="p-3">Nama Gerakan</th>
                                                <th className="p-3 text-center">Set Aktual</th>
                                                <th className="p-3 text-center">Reps Aktual</th>
                                                <th className="p-3 text-center">Status DB</th>
                                                <th className="p-3">Catatan Log</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-900 text-slate-300">
                                            {workoutLogs.map((log) => {
                                                // Find matching exercise for display name
                                                const matchedEx = exercises.find(e => e.id === log.exercise_id);
                                                return (
                                                    <tr key={log.id} className="hover:bg-slate-900/50">
                                                        <td className="p-3 text-slate-400 font-semibold">{log.date}</td>
                                                        <td className="p-3 font-bold text-slate-200">{matchedEx ? matchedEx.exercise_name : 'Status Overtime (Libur)'}</td>
                                                        <td className="p-3 text-center font-bold text-orange-400">{log.actual_sets || '-'}</td>
                                                        <td className="p-3 text-center font-bold">{log.actual_reps || '-'}</td>
                                                        <td className="p-3 text-center">
                                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${log.status === 'Completed' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                                                {log.status}
                                                            </span>
                                                        </td>
                                                        <td className="p-3 text-slate-400 italic">"{log.notes || 'No extra notes'}"</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                    </div>
                )}

                {/* TAB 3: API & DATABASE STUDIO */}
                {activeTab === 'database_api' && (
                    <div className="grid grid-cols-1 gap-6">

                        {/* Master SQL tables editor */}
                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 p-6 rounded-3xl shadow-xl flex flex-col gap-6">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-black text-white flex items-center gap-2">
                                        <span><CircleStackIcon className="w-6 h-6 inline-block mr-1" /></span> Skema Database MySQL Lokal
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-1">Struktur tabel dan isi data sesuai dengan migrasi PHP Native & MySQL Anda.</p>
                                </div>
                                <button
                                    onClick={handleOpenAddExercise}
                                    className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2"
                                >
                                    + Tambah Latihan
                                </button>
                            </div>

                            {/* Exercises master table visualization */}
                            <div className="space-y-3">
                                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block">Tabel: `exercises`</span>
                                <div className="overflow-x-auto rounded-xl border border-slate-800 h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-950 text-slate-400 uppercase font-black sticky top-0 z-10">
                                                <th className="p-3">ID</th>
                                                <th className="p-3">Day Name</th>
                                                <th className="p-3">Plan Type</th>
                                                <th className="p-3">Exercise Name</th>
                                                <th className="p-3">Equipment</th>
                                                <th className="p-3 text-center">Sets</th>
                                                <th className="p-3 text-center">Reps</th>
                                                <th className="p-3 text-center">Rest (s)</th>
                                                <th className="p-3 text-center">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-900 text-slate-300">
                                            {exercises.map((ex) => (
                                                <tr key={ex.id} className="hover:bg-slate-900/50">
                                                    <td className="p-3 font-semibold text-slate-500">{ex.id}</td>
                                                    <td className="p-3 font-semibold text-orange-400">{ex.day_name}</td>
                                                    <td className="p-3">
                                                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${ex.plan_type === 'Main' ? 'bg-orange-500/10 text-orange-400' :
                                                            ex.plan_type === 'Backup' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'
                                                            }`}>
                                                            {ex.plan_type}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 font-bold text-slate-200">{ex.exercise_name}</td>
                                                    <td className="p-3 text-slate-400">{ex.equipment}</td>
                                                    <td className="p-3 text-center font-bold">{ex.target_sets}</td>
                                                    <td className="p-3 text-center font-bold text-orange-300">{ex.target_reps}</td>
                                                    <td className="p-3 text-center text-slate-400">{ex.rest_time}s</td>
                                                    <td className="p-3 text-center">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <button
                                                                onClick={() => handleOpenEditExercise(ex)}
                                                                className="text-blue-400 hover:text-blue-300 bg-blue-400/10 hover:bg-blue-400/20 px-2 py-1 rounded transition-colors"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteExercise(ex.id)}
                                                                className="text-red-400 hover:text-red-300 bg-red-400/10 hover:bg-red-400/20 px-2 py-1 rounded transition-colors"
                                                            >
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </div>

                    </div>
                )}

                {/* TAB 4: AI MOTIVATION */}
                {activeTab === 'ai_motivation' && (
                    <div className="flex flex-col gap-6 h-[75vh]">
                        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-900 rounded-3xl shadow-xl flex flex-col h-full overflow-hidden">
                            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
                                <div>
                                    <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                        <SparklesIcon className="w-6 h-6 text-orange-500" /> AI Coach Insight
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-1">Chat thread dengan pelatih personal AI berdasarkan performa latihan Anda.</p>
                                </div>
                                {aiChat.length > 0 && (
                                    <button onClick={() => setShowClearChatModal(true)} className="text-xs bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 px-3 py-1.5 rounded-lg transition-all border border-transparent hover:border-red-500/30">
                                        Bersihkan Obrolan
                                    </button>
                                )}
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-800" ref={chatContainerRef}>
                                {aiChat.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center">
                                        <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mb-4 border border-orange-500/20">
                                            <SparklesIcon className="w-10 h-10 text-orange-500 animate-pulse" />
                                        </div>
                                        <h3 className="text-xl font-bold text-white mb-2">Minta Insight Performa</h3>
                                        <p className="text-slate-400 text-sm max-w-md mb-6">Pelatih AI akan menganalisis data olahraga 7 hari terakhir Anda dan memberikan motivasi yang disesuaikan.</p>
                                        <button 
                                            onClick={() => handleAiRequest(true)}
                                            disabled={isAiLoading}
                                            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                                            {isAiLoading ? 'Menghasilkan Insight...' : 'Generate AI Insight Sekarang'}
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {aiChat.map((msg, idx) => {
                                            if (msg.isHidden) return null;
                                            return (
                                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`
                                                    ${msg.role === 'user' ? 'max-w-[80%] rounded-2xl p-4 bg-orange-500 text-white rounded-tr-sm shadow-lg shadow-orange-500/20' : ''}
                                                    ${msg.role !== 'user' && !msg.isPrimary ? 'max-w-[80%] rounded-2xl p-4 bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-sm' : ''}
                                                    ${msg.isPrimary ? 'w-full rounded-2xl p-6 bg-gradient-to-br from-orange-500/10 to-slate-900 border border-orange-500/30 text-slate-200 shadow-2xl relative overflow-hidden' : ''}
                                                `}>
                                                    {msg.isPrimary && (
                                                        <div className="absolute top-0 right-0 p-4 opacity-10">
                                                            <SparklesIcon className="w-24 h-24 text-orange-500" />
                                                        </div>
                                                    )}
                                                    
                                                    <span className={`text-[10px] uppercase font-black tracking-widest block mb-1 ${msg.isPrimary ? 'text-orange-400 mb-3 text-xs' : 'opacity-50'}`}>
                                                        {msg.role === 'user' ? 'Barod Manggala' : (msg.isPrimary ? '🔥 Insight Utama AI Coach' : 'AI Coach')}
                                                    </span>
                                                    <div className={`prose prose-sm prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-700 ${msg.isPrimary ? 'prose-h3:text-orange-400 prose-strong:text-orange-300' : ''}`}>
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                            {msg.content}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                            </div>
                                        )})}
                                        {isAiLoading && (
                                            <div className="flex justify-start">
                                                <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-tl-sm p-4 text-slate-400 text-sm flex items-center gap-2">
                                                    <SparklesIcon className="w-4 h-4 animate-spin text-orange-500" />
                                                    Pelatih AI sedang mengetik...
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {aiChat.length > 0 && (
                                <div className="p-4 bg-slate-950/80 border-t border-slate-800">
                                    <form onSubmit={(e) => handleAiRequest(false, e)} className="flex gap-3">
                                        <input 
                                            type="text" 
                                            value={aiInput}
                                            onChange={(e) => setAiInput(e.target.value)}
                                            placeholder="Balas insight pelatih..."
                                            disabled={isAiLoading}
                                            className="flex-1 bg-slate-900 border border-slate-700 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 disabled:opacity-50"
                                        />
                                        <button 
                                            type="submit" 
                                            disabled={!aiInput.trim() || isAiLoading}
                                            className="bg-orange-500 hover:bg-orange-600 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl px-6 font-bold flex items-center justify-center transition-all">
                                            <PaperAirplaneIcon className="w-5 h-5" />
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </main>

            {/* Active Workout Session Modal */}
            {activeWorkoutSession && (
                <WorkoutSessionModal
                    exercises={activeWorkoutSession}
                    onClose={() => setActiveWorkoutSession(null)}
                    onFinishExercise={handleToggleComplete}
                    playBeep={playBeep}
                />
            )}

            {/* Floating Interactive Rest Timer */}
            {timerActive && (
                <div
                    id="floating-timer"
                    className="fixed bottom-6 right-6 z-50 bg-slate-900/90 backdrop-blur-xl border border-orange-500/40 shadow-2xl p-4 rounded-2xl w-80 flex flex-col gap-3 shadow-orange-500/10 transition-all">
                    <div className="flex justify-between items-center">
                        <span className="text-xs text-orange-400 font-black tracking-widest uppercase"><ClockIcon className="w-4 h-4 inline-block mr-1" /> REST INTERVAL</span>
                        <button
                            onClick={() => {
                                setTimerActive(false);
                                playBeep(300, 0.15);
                            }}
                            className="text-slate-400 hover:text-white transition-colors text-xs bg-slate-950 w-5 h-5 rounded-full flex items-center justify-center">
                            <XMarkIcon className="w-4 h-4 inline-block" />
                        </button>
                    </div>

                    <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Gerakan Beres</span>
                        <span className="text-xs font-bold text-slate-200 block truncate">{timerExerciseName}</span>
                    </div>

                    <div className="flex items-center gap-4 py-2">
                        {/* Visual Circular Countdown representation */}
                        <div className="relative w-16 h-16 flex items-center justify-center bg-slate-950 rounded-full border border-slate-850">
                            <span className="text-xl font-black text-white">{timerSecondsLeft}</span>
                            <span className="text-[8px] text-slate-500 absolute bottom-2">detik</span>
                        </div>

                        <div className="flex-1 flex flex-col justify-center">
                            <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden mb-2">
                                <div
                                    className="h-full bg-orange-500 transition-all duration-1000"
                                    style={{ width: `${(timerSecondsLeft / timerTotal) * 100}%` }}>
                                </div>
                            </div>
                            <span className="text-[10px] text-slate-400">Silakan hirup nafas dalam, regangkan sendi Anda.</span>
                        </div>
                    </div>

                    {/* Skip or Add 15s controls */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => {
                                setTimerSecondsLeft(prev => Math.max(0, prev - 10));
                                playBeep(500, 0.1);
                            }}
                            className="flex-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 py-1.5 rounded-lg text-xs font-semibold">
                            -10s
                        </button>
                        <button
                            onClick={() => {
                                setTimerSecondsLeft(prev => prev + 15);
                                setTimerTotal(prev => prev + 15);
                                playBeep(650, 0.1);
                            }}
                            className="flex-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 py-1.5 rounded-lg text-xs font-semibold">
                            +15s
                        </button>
                    </div>
                </div>
            )}

            {/* Modal Tambah/Edit Latihan */}
            {showExerciseModal && (
                <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-600 to-orange-400"></div>
                        <h3 className="text-xl font-black text-white mb-4">
                            {exerciseModalMode === 'add' ? 'Tambah Latihan' : 'Edit Latihan'}
                        </h3>
                        <form onSubmit={handleSaveExercise} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                {/* Custom select for Hari */}
                                <div className="relative">
                                    <label className="block text-xs text-slate-400 mb-1">Hari</label>
                                    
                                    {/* Dropdown Button Header */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDayDropdown(!showDayDropdown);
                                            setShowPlanTypeDropdown(false);
                                            setShowEquipmentDropdown(false);
                                        }}
                                        className="w-full flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 hover:border-slate-700 transition-colors text-left focus:outline-none focus:border-orange-500"
                                    >
                                        <span>{currentExercise.day_name}</span>
                                        <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showDayDropdown ? 'transform rotate-180' : ''}`} />
                                    </button>

                                    {/* Dropdown Menu List */}
                                    {showDayDropdown && (
                                        <>
                                            {/* Click-outside backdrop to close */}
                                            <div 
                                                className="fixed inset-0 z-30" 
                                                onClick={() => setShowDayDropdown(false)}
                                            />
                                            
                                            <div className="absolute left-0 right-0 mt-1.5 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden max-h-60 flex flex-col">
                                                <div className="overflow-y-auto py-1 scrollbar-thin">
                                                    {[
                                                        'Monday',
                                                        'Tuesday',
                                                        'Wednesday',
                                                        'Thursday',
                                                        'Friday',
                                                        'Saturday',
                                                        'Sunday'
                                                    ].map((day) => {
                                                        const isSelected = currentExercise.day_name === day;
                                                        return (
                                                            <button
                                                                key={day}
                                                                type="button"
                                                                onClick={() => {
                                                                    setCurrentExercise({ ...currentExercise, day_name: day });
                                                                    setShowDayDropdown(false);
                                                                }}
                                                                className={`w-full text-left px-3 py-2 text-xs transition-colors hover:bg-slate-900 flex items-center justify-between ${isSelected ? 'text-orange-400 bg-slate-900/50 font-bold' : 'text-slate-355'}`}
                                                            >
                                                                <span>{day}</span>
                                                                {isSelected && <CheckIcon className="w-3.5 h-3.5 text-orange-400" />}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Custom select for Tipe Plan */}
                                <div className="relative">
                                    <label className="block text-xs text-slate-400 mb-1">Tipe Plan</label>
                                    
                                    {/* Dropdown Button Header */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowPlanTypeDropdown(!showPlanTypeDropdown);
                                            setShowDayDropdown(false);
                                            setShowEquipmentDropdown(false);
                                        }}
                                        className="w-full flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 hover:border-slate-700 transition-colors text-left focus:outline-none focus:border-orange-500"
                                    >
                                        <span>{currentExercise.plan_type}</span>
                                        <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showPlanTypeDropdown ? 'transform rotate-180' : ''}`} />
                                    </button>

                                    {/* Dropdown Menu List */}
                                    {showPlanTypeDropdown && (
                                        <>
                                            {/* Click-outside backdrop to close */}
                                            <div 
                                                className="fixed inset-0 z-30" 
                                                onClick={() => setShowPlanTypeDropdown(false)}
                                            />
                                            
                                            <div className="absolute left-0 right-0 mt-1.5 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden max-h-60 flex flex-col">
                                                <div className="overflow-y-auto py-1 scrollbar-thin">
                                                    {[
                                                        'Main',
                                                        'Backup',
                                                        'Optional'
                                                    ].map((plan) => {
                                                        const isSelected = currentExercise.plan_type === plan;
                                                        return (
                                                            <button
                                                                key={plan}
                                                                type="button"
                                                                onClick={() => {
                                                                    setCurrentExercise({ ...currentExercise, plan_type: plan });
                                                                    setShowPlanTypeDropdown(false);
                                                                }}
                                                                className={`w-full text-left px-3 py-2 text-xs transition-colors hover:bg-slate-900 flex items-center justify-between ${isSelected ? 'text-orange-400 bg-slate-900/50 font-bold' : 'text-slate-355'}`}
                                                            >
                                                                <span>{plan}</span>
                                                                {isSelected && <CheckIcon className="w-3.5 h-3.5 text-orange-400" />}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Nama Latihan</label>
                                <input
                                    type="text"
                                    required
                                    value={currentExercise.exercise_name}
                                    onChange={e => setCurrentExercise({ ...currentExercise, exercise_name: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 outline-none focus:border-orange-500 transition-colors"
                                    placeholder="Contoh: Push Up"
                                />
                            </div>
                            <div className="relative">
                                <label className="block text-xs text-slate-400 mb-1">Equipment</label>
                                
                                {/* Dropdown Button Header */}
                                <button
                                    type="button"
                                    onClick={() => setShowEquipmentDropdown(!showEquipmentDropdown)}
                                    className="w-full flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 hover:border-slate-700 transition-colors text-left focus:outline-none focus:border-orange-500"
                                >
                                    <span>{currentExercise.equipment || 'Pilih Equipment'}</span>
                                    <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showEquipmentDropdown ? 'transform rotate-180' : ''}`} />
                                </button>

                                {/* Dropdown Menu List */}
                                {showEquipmentDropdown && (
                                    <>
                                        {/* Click-outside backdrop to close */}
                                        <div 
                                            className="fixed inset-0 z-30" 
                                            onClick={() => setShowEquipmentDropdown(false)}
                                        />
                                        
                                        <div className="absolute left-0 right-0 mt-1.5 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden max-h-60 flex flex-col">
                                            <div className="overflow-y-auto py-1 scrollbar-thin">
                                                {[
                                                    'Bodyweight',
                                                    'Resistance Band',
                                                    'Pull-up Bar',
                                                    'Punching Bag',
                                                    'Heavy Tyre'
                                                ].map((eq) => {
                                                    const isSelected = currentExercise.equipment === eq;
                                                    return (
                                                        <button
                                                            key={eq}
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentExercise({ ...currentExercise, equipment: eq });
                                                                setShowEquipmentDropdown(false);
                                                            }}
                                                            className={`w-full text-left px-3 py-2 text-xs transition-colors hover:bg-slate-900 flex items-center justify-between ${isSelected ? 'text-orange-400 bg-slate-900/50 font-bold' : 'text-slate-355'}`}
                                                        >
                                                            <span>{eq}</span>
                                                            {isSelected && <CheckIcon className="w-3.5 h-3.5 text-orange-400" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            
                                            {/* Custom Input Field inside Dropdown */}
                                            <div className="p-2 border-t border-slate-900 bg-slate-950/80 flex flex-col gap-1">
                                                <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest px-1">Lainnya / Kustom</span>
                                                <input
                                                    type="text"
                                                    placeholder="Ketik kustom... (misal: Dumbbell)"
                                                    value={[
                                                        'Bodyweight',
                                                        'Resistance Band',
                                                        'Pull-up Bar',
                                                        'Punching Bag',
                                                        'Heavy Tyre'
                                                    ].includes(currentExercise.equipment) ? '' : currentExercise.equipment}
                                                    onChange={e => setCurrentExercise({ ...currentExercise, equipment: e.target.value })}
                                                    onClick={e => e.stopPropagation()} // Prevent closing dropdown on click
                                                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-orange-500 transition-colors"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs text-slate-400 mb-1">Sets</label>
                                    <input
                                        type="number"
                                        required min="1"
                                        value={currentExercise.target_sets}
                                        onChange={e => setCurrentExercise({ ...currentExercise, target_sets: parseInt(e.target.value, 10) || 1 })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 outline-none focus:border-orange-500 transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-slate-400 mb-1">Reps</label>
                                    <input
                                        type="text"
                                        required
                                        value={currentExercise.target_reps}
                                        onChange={e => setCurrentExercise({ ...currentExercise, target_reps: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 outline-none focus:border-orange-500 transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-slate-400 mb-1">Rest (s)</label>
                                    <input
                                        type="number"
                                        required min="0" step="15"
                                        value={currentExercise.rest_time}
                                        onChange={e => setCurrentExercise({ ...currentExercise, rest_time: parseInt(e.target.value, 10) || 0 })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 outline-none focus:border-orange-500 transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowExerciseModal(false)}
                                    className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition-colors"
                                >
                                    Simpan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Hapus Obrolan AI */}
            {showClearChatModal && (
                <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 to-orange-500"></div>
                        
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20 text-red-500">
                                <TrashIcon className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-black text-white">
                                Hapus Obrolan AI?
                            </h3>
                        </div>

                        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                            Apakah Anda yakin ingin menghapus semua riwayat obrolan dengan AI Coach? Tindakan ini akan menghapus semua pesan secara permanen dan tidak dapat dibatalkan.
                        </p>

                        <div className="flex justify-end gap-3 border-t border-slate-800/60 pt-4">
                            <button
                                type="button"
                                onClick={() => setShowClearChatModal(false)}
                                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleClearChat}
                                className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20 transition-colors"
                            >
                                Hapus Semua
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Reset Log Data dengan Verifikasi PIN */}
            {showResetLogsModal && (
                <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 to-orange-500"></div>
                        
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20 text-red-500">
                                <TrashIcon className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-black text-white">
                                Reset Ulang Log Data?
                            </h3>
                        </div>

                        <p className="text-sm text-slate-400 mb-5 leading-relaxed">
                            Apakah Anda yakin ingin menghapus semua riwayat log latihan dan sesi lari? Tindakan ini akan mengosongkan log database secara permanen dan tidak dapat dibatalkan.
                        </p>

                        <div className="mb-6">
                            <label className="block text-xs font-bold text-slate-400 mb-2">
                                Masukkan PIN Keamanan untuk Konfirmasi:
                            </label>
                            <input
                                type="password"
                                value={resetPinInput}
                                onChange={(e) => {
                                    setResetPinInput(e.target.value);
                                    if (resetPinError) setResetPinError(false);
                                }}
                                placeholder="••••"
                                maxLength={6}
                                inputMode="numeric"
                                className="w-full bg-slate-950 border border-slate-800 text-center text-xl tracking-[0.5em] text-white py-3 rounded-xl focus:outline-none focus:border-red-500 transition-colors"
                            />
                            {resetPinError && (
                                <p className="text-red-500 text-xs mt-2 text-center font-bold animate-pulse">
                                    PIN Keamanan Tidak Valid!
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 border-t border-slate-800/60 pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowResetLogsModal(false);
                                    setResetPinInput('');
                                    setResetPinError(false);
                                }}
                                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleExecuteResetLogs}
                                className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20 transition-colors"
                            >
                                Hapus Log
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal AI Exercise Generator */}
            {showAiGenerateModal && (
                <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-600 to-violet-400"></div>

                        {/* Header */}
                        <div className="flex items-center justify-between mb-5">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-violet-500/10 rounded-xl flex items-center justify-center border border-violet-500/20 text-violet-400">
                                    <SparklesIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">AI Exercise Generator</h3>
                                    <p className="text-[10px] text-slate-400">Generate tambahan latihan untuk {currentDay}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setShowAiGenerateModal(false);
                                    setAiGenResults([]);
                                    setAiGenContext('');
                                }}
                                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                            >
                                <XMarkIcon className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Input Section */}
                        <div className="flex-1 overflow-y-auto space-y-4 scrollbar-thin">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-2">Konteks Latihan</label>
                                <textarea
                                    value={aiGenContext}
                                    onChange={(e) => setAiGenContext(e.target.value)}
                                    placeholder="Contoh: Saya ingin tambahan latihan untuk mengecilkan perut dan memperkuat otot punggung..."
                                    rows={3}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-200 outline-none focus:border-violet-500 transition-colors resize-none placeholder:text-slate-600"
                                />
                            </div>

                            {/* Intensity Selector */}
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-2">Intensitas</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { key: 'ringan', label: 'Ringan', desc: '2-3 gerakan', color: 'emerald' },
                                        { key: 'sedang', label: 'Sedang', desc: '3-5 gerakan', color: 'orange' },
                                        { key: 'berat', label: 'Berat', desc: '4-6 gerakan', color: 'red' }
                                    ].map(opt => (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => setAiGenIntensity(opt.key)}
                                            className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-xs font-bold transition-all ${
                                                aiGenIntensity === opt.key
                                                    ? opt.key === 'ringan'
                                                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-inner'
                                                        : opt.key === 'sedang'
                                                        ? 'bg-orange-500/10 border-orange-500/40 text-orange-400 shadow-inner'
                                                        : 'bg-red-500/10 border-red-500/40 text-red-400 shadow-inner'
                                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                                            }`}
                                        >
                                            <span className="text-sm">{opt.key === 'ringan' ? '🌱' : opt.key === 'sedang' ? '🔥' : '💪'}</span>
                                            <span>{opt.label}</span>
                                            <span className="text-[9px] font-normal opacity-70">{opt.desc}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Generate Button */}
                            <button
                                onClick={handleGenerateAiExercises}
                                disabled={isAiGenerating || !aiGenContext.trim()}
                                className="w-full bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isAiGenerating ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        AI Sedang Berpikir...
                                    </>
                                ) : (
                                    <>
                                        <SparklesIcon className="w-4 h-4" /> Generate Latihan
                                    </>
                                )}
                            </button>

                            {/* Results */}
                            {aiGenResults.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-bold text-violet-400 flex items-center gap-1.5">
                                            <SparklesIcon className="w-4 h-4" /> Hasil Generate ({aiGenResults.length} latihan)
                                        </h4>
                                    </div>

                                    <div className="space-y-2 max-h-[35vh] overflow-y-auto scrollbar-thin pr-1">
                                        {aiGenResults.map((ex) => (
                                            <div key={ex.id} className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3 group hover:border-violet-500/30 transition-colors">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <h5 className="text-sm font-bold text-slate-200 truncate">{ex.exercise_name}</h5>
                                                        <span className="text-[9px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded-full border border-slate-800 whitespace-nowrap">
                                                            {ex.equipment}
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                                        {ex.target_sets} sets × {ex.target_reps} reps • Rest {ex.rest_time}s
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => handleRemoveAiGenResult(ex.id)}
                                                    className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    <XMarkIcon className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Add to Workout Button */}
                                    <button
                                        onClick={handleAddAiExercisesToWorkout}
                                        className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                                    >
                                        <CheckIcon className="w-4 h-4" /> Tambahkan ke Latihan Hari Ini ({aiGenResults.length})
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

function ExerciseCard({ ex, onToggleComplete, onUpdateRep, onUpdateSet, disabled, onStartWorkout }) {
    return (
        <div
            className={`p-4 rounded-2xl transition-all border ${ex.completed
                ? 'bg-orange-500/5 border-orange-500/20'
                : 'bg-slate-950 border-slate-900/80 hover:border-slate-800'
                } flex flex-col md:flex-row md:items-center justify-between gap-4`}>

            {/* Exercise Information & Equipment Badge */}
            <div className="flex items-center gap-4 flex-1">

                {/* Strike-through completed checkbox */}
                <button
                    disabled={disabled}
                    onClick={() => onToggleComplete(ex)}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${ex.completed
                        ? 'bg-orange-500 border-orange-500 text-slate-950'
                        : 'border-slate-700 hover:border-orange-500 text-transparent'
                        } disabled:opacity-40 disabled:cursor-not-allowed`}>
                    <CheckIcon className="w-4 h-4 font-bold" />
                </button>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className={`font-bold text-sm md:text-base transition-all truncate ${ex.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                            {ex.exercise_name}
                        </h4>
                        <span className="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded-full border border-slate-800">
                            {ex.equipment}
                        </span>
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                            <ClockIcon className="w-4 h-4 inline-block mr-1" /> Istirahat: <strong className="text-slate-200">{ex.rest_time}s</strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* Manual Progressive Overload Controller (Sets & Reps Modification) */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 justify-end bg-slate-900/30 p-2 rounded-xl border border-slate-900 w-full md:w-auto mt-3 md:mt-0">

                {/* Start Button */}
                <button
                    disabled={disabled || ex.completed}
                    onClick={() => onStartWorkout && onStartWorkout([ex])}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1 bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-white transition-colors px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed">
                    <PlayIcon className="w-4 h-4" /> Start
                </button>

                <div className="flex items-center gap-2 flex-1 sm:flex-none justify-between sm:justify-end">
                    {/* Sets modifier */}
                    <div className="flex items-center gap-1.5 bg-slate-950/40 px-2 py-1.5 rounded-lg border border-slate-800/50">
                        <span className="text-[10px] text-slate-500 font-extrabold uppercase mr-1">Sets</span>
                        <button
                            disabled={disabled || ex.completed}
                            onClick={() => onUpdateSet(ex.id, -1)}
                            className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-400 flex items-center justify-center text-xs hover:border-orange-500 disabled:opacity-30 disabled:cursor-not-allowed">
                            -
                        </button>
                        <span className="w-4 text-center font-bold text-xs text-white">{ex.target_sets}</span>
                        <button
                            disabled={disabled || ex.completed}
                            onClick={() => onUpdateSet(ex.id, 1)}
                            className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-400 flex items-center justify-center text-xs hover:border-orange-500 disabled:opacity-30 disabled:cursor-not-allowed">
                            +
                        </button>
                    </div>

                    {/* Reps modifier */}
                    <div className="flex items-center gap-1.5 bg-slate-950/40 px-2 py-1.5 rounded-lg border border-slate-800/50">
                        <span className="text-[10px] text-slate-500 font-extrabold uppercase mr-1">Reps</span>
                        <button
                            disabled={disabled || ex.completed}
                            onClick={() => onUpdateRep(ex.id, -1)}
                            className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-400 flex items-center justify-center text-xs hover:border-orange-500 disabled:opacity-30 disabled:cursor-not-allowed">
                            -
                        </button>
                        <span className="min-w-[1.5rem] px-0.5 text-center font-bold text-xs text-orange-400">{ex.target_reps}</span>
                        <button
                            disabled={disabled || ex.completed}
                            onClick={() => onUpdateRep(ex.id, 1)}
                            className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-400 flex items-center justify-center text-xs hover:border-orange-500 disabled:opacity-30 disabled:cursor-not-allowed">
                            +
                        </button>
                    </div>
                </div>

            </div>

        </div>
    );
}

export default function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        return sessionStorage.getItem('auth_pin') === '2098';
    });
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);
    const pinContainerRef = useRef(null);

    const handlePinSubmit = (e) => {
        e.preventDefault();
        if (pin === '2098') {
            sessionStorage.setItem('auth_pin', '2098');
            gsap.to(pinContainerRef.current, {
                opacity: 0,
                y: -50,
                duration: 0.5,
                ease: 'power2.in',
                onComplete: () => setIsAuthenticated(true)
            });
        } else {
            setError(true);
            setPin('');
            gsap.fromTo(pinContainerRef.current,
                { x: -10 },
                { x: 10, duration: 0.1, yoyo: true, repeat: 5, ease: 'linear' }
            );
            setTimeout(() => setError(false), 2000);
        }
    };

    if (isAuthenticated) {
        return <MainApp />;
    }

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div ref={pinContainerRef} className="bg-slate-900/80 backdrop-blur-md border border-slate-800 p-8 rounded-3xl w-full max-w-sm shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-600 to-orange-400"></div>
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-slate-950 rounded-2xl flex items-center justify-center border border-slate-800 mb-4 shadow-inner">
                        <LockClosedIcon className="w-8 h-8 text-orange-500" />
                    </div>
                    <h1 className="text-2xl font-black text-white text-center">FitTrack<span className="text-orange-500">Secure</span></h1>
                    <p className="text-slate-400 text-xs mt-2 text-center">Masukkan PIN Sesi Anda</p>
                </div>

                <form onSubmit={handlePinSubmit} className="flex flex-col gap-4">
                    <div className="relative">
                        <input
                            type="password"
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                            placeholder="****"
                            inputMode="numeric"
                            className="w-full bg-slate-950 border border-slate-800 text-center text-2xl tracking-[1em] text-white py-4 rounded-xl focus:outline-none focus:border-orange-500 transition-colors"
                            autoFocus
                        />
                        {error && <p className="text-red-400 text-xs text-center absolute -bottom-6 left-0 right-0">PIN Tidak Valid</p>}
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white font-bold py-4 rounded-xl mt-4 flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/20">
                        Akses Dashboard <ArrowRightIcon className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
}